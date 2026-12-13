
-- Phase 2: atomic inventory, versioned CMS, product variant catalogue and permission checks.
create or replace function private.current_permissions(user_id uuid) returns text[] language sql stable security definer set search_path='' as $$
select coalesce(array_agg(distinct p.name),array[]::text[]) from public.users u join public.roles r on r.id=u.role_id cross join public.permissions p where u.id=$1 and $1=(select auth.uid()) and u.status='ACTIVE' and (r.name='SUPER_ADMIN' or exists(select 1 from public.role_permissions rp where rp.role_id=r.id and rp.permission_id=p.id));
$$;
revoke all on function private.current_permissions(uuid) from public,anon;
grant execute on function private.current_permissions(uuid) to authenticated;
create or replace function private.current_super_admin() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.users u join public.roles r on r.id=u.role_id where u.id=(select auth.uid()) and u.status='ACTIVE' and r.name='SUPER_ADMIN');
$$;
revoke all on function private.current_super_admin() from public,anon;
grant execute on function private.current_super_admin() to authenticated;
create or replace function public.get_user_permissions(user_id uuid) returns text[] language sql stable security invoker set search_path='' as $$ select private.current_permissions($1); $$;
create or replace function public.is_super_admin() returns boolean language sql stable security invoker set search_path='' as $$ select private.current_super_admin(); $$;
insert into public.permissions(name,description,module,action) values
('inventory.view','View stock balances and movement history','inventory','view'),
('inventory.adjust','Record atomic stock transactions','inventory','adjust'),
('variants.view','View variant catalogue','variants','view'),
('variants.manage','Manage product variants','variants','manage'),
('customers.view','View customer directory','customers','view')
on conflict(name) do nothing;
-- Existing product stock is preserved; a nonzero unallocated balance requires explicit reconciliation.
alter table public.inventory_items add constraint phase2_valid_stock check(quantity_on_hand>=0 and quantity_reserved>=0 and quantity_reserved<=quantity_on_hand) not valid;
create or replace function private.adjust_retail_stock(p_product uuid,p_location text,p_type text,p_quantity integer,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
declare it public.inventory_items%rowtype; prod public.products%rowtype; mv public.stock_movements%rowtype; onhand integer; reserved integer; total integer;
begin
 if not private.has_permission('inventory.adjust') then raise exception 'Inventory adjustment permission required' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>1000000 or nullif(trim(p_reason),'') is null then raise exception 'Positive quantity and reason required'; end if;
 select * into prod from public.products where id=p_product for update;
 if not found then raise exception 'Product not found'; end if;
 if not exists(select 1 from public.inventory_locations where id=p_location and status='ACTIVE') then raise exception 'Active location required'; end if;
 select * into it from public.inventory_items where product_id=p_product and location_id=p_location for update;
 if not found then
   if not exists(select 1 from public.inventory_items where product_id=p_product) and coalesce(prod.stock_quantity,0)>0 then raise exception 'Existing product stock must be reconciled to a location before adjustments'; end if;
   insert into public.inventory_items(product_id,location_id,quantity_on_hand,quantity_reserved,low_stock_threshold,reorder_level) values(p_product,p_location,0,0,3,5) returning * into it;
 end if;
 onhand:=coalesce(it.quantity_on_hand,0); reserved:=coalesce(it.quantity_reserved,0);
 case p_type when 'STOCK_IN' then onhand:=onhand+p_quantity; when 'RETURN' then onhand:=onhand+p_quantity;
 when 'STOCK_OUT' then onhand:=onhand-p_quantity; when 'SALE' then onhand:=onhand-p_quantity; when 'DAMAGE' then onhand:=onhand-p_quantity;
 when 'RESERVATION' then reserved:=reserved+p_quantity; when 'RELEASE' then reserved:=reserved-p_quantity;
 when 'ADJUSTMENT' then onhand:=p_quantity; else raise exception 'Unsupported movement'; end case;
 if onhand<0 or reserved<0 or reserved>onhand then raise exception 'Insufficient stock or invalid reservation'; end if;
 update public.inventory_items set quantity_on_hand=onhand,quantity_reserved=reserved,updated_at=now() where id=it.id;
 insert into public.stock_movements(product_id,location_id,movement_type,quantity,reason,performed_by) values(p_product,p_location,p_type,p_quantity,p_reason,auth.uid()::text) returning * into mv;
 select coalesce(sum(quantity_on_hand),0) into total from public.inventory_items where product_id=p_product;
 update public.products set stock_quantity=total,updated_at=now() where id=p_product;
 return jsonb_build_object('movement',to_jsonb(mv),'newQuantity',onhand);
end $$;
revoke all on function private.adjust_retail_stock(uuid,text,text,integer,text) from public,anon;
grant execute on function private.adjust_retail_stock(uuid,text,text,integer,text) to authenticated;
create function public.adjust_retail_stock(p_product uuid,p_location text,p_type text,p_quantity integer,p_reason text) returns jsonb language sql security invoker set search_path='' as $$ select private.adjust_retail_stock($1,$2,$3,$4,$5); $$;
revoke all on function public.adjust_retail_stock(uuid,text,text,integer,text) from public,anon;
grant execute on function public.adjust_retail_stock(uuid,text,text,integer,text) to authenticated;
revoke insert,update,delete on public.inventory_items,public.stock_movements from anon,authenticated;
alter policy retail_select on public.inventory_items using ((select private.has_permission('inventory.view')));
alter policy retail_select on public.stock_movements using ((select private.has_permission('inventory.view')));
-- Drafts are independent of the legacy published rows.
create table public.homepage_draft_sections (like public.homepage_sections including all);
insert into public.homepage_draft_sections select * from public.homepage_sections;
alter table public.homepage_draft_sections enable row level security;
grant select,insert,update,delete on public.homepage_draft_sections to authenticated;
create policy draft_read on public.homepage_draft_sections for select to authenticated using ((select private.has_permission('homepage.view')));
create policy draft_create on public.homepage_draft_sections for insert to authenticated with check ((select private.has_permission('homepage.create')));
create policy draft_edit on public.homepage_draft_sections for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy draft_delete on public.homepage_draft_sections for delete to authenticated using ((select private.has_permission('homepage.delete')));
revoke insert,update,delete on public.homepage_sections from anon,authenticated;
create table public.homepage_releases(id uuid primary key default gen_random_uuid(), sections jsonb not null check(jsonb_typeof(sections)='array'),is_current boolean not null default false, created_at timestamptz not null default now());
create unique index homepage_one_current on public.homepage_releases(is_current) where is_current;
insert into public.homepage_releases(sections,is_current) select coalesce(jsonb_agg(to_jsonb(s) order by s.sort_order,s.id),'[]'::jsonb),true from public.homepage_sections s where active and enabled;
alter table public.homepage_releases enable row level security;
grant select on public.homepage_releases to anon,authenticated;
create policy release_public on public.homepage_releases for select to anon,authenticated using(is_current);
create policy release_history on public.homepage_releases for select to authenticated using((select private.has_permission('homepage.view')));
create or replace function private.publish_homepage(p_restore uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare snap jsonb; new_id uuid;
begin
 if not private.has_permission('homepage.publish') then raise exception 'Publish permission required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(530051);
 if p_restore is null then
  select coalesce(jsonb_agg(to_jsonb(s) order by s.sort_order,s.id),'[]'::jsonb) into snap from public.homepage_draft_sections s where active and enabled;
 else select sections into snap from public.homepage_releases where id=p_restore; if not found then raise exception 'Version not found'; end if; end if;
 if jsonb_array_length(snap)>100 or octet_length(snap::text)>2000000 then raise exception 'Homepage configuration too large'; end if;
 update public.homepage_releases set is_current=false where is_current;
 insert into public.homepage_releases(sections,is_current) values(snap,true) returning id into new_id;
 return new_id;
end $$;
revoke all on function private.publish_homepage(uuid) from public,anon;
grant execute on function private.publish_homepage(uuid) to authenticated;
create function public.publish_homepage(p_restore uuid default null) returns uuid language sql security invoker set search_path='' as $$ select private.publish_homepage($1); $$;
revoke all on function public.publish_homepage(uuid) from public,anon;
grant execute on function public.publish_homepage(uuid) to authenticated;
-- Category-specific attribute combinations, no fabricated default variants.
create table public.product_variants(
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete restrict,
 sku text not null unique check(length(trim(sku))>0), attributes jsonb not null check(jsonb_typeof(attributes)='object' and attributes<>'{}'::jsonb),
 price numeric(12,2) not null check(price>=0), stock_quantity integer not null default 0 check(stock_quantity>=0),
 image_url text, active boolean not null default false,created_at timestamptz not null default now(),unique(product_id,attributes));
create index product_variants_product on public.product_variants(product_id);
alter table public.product_variants enable row level security;
grant select on public.product_variants to anon,authenticated; grant insert,update,delete on public.product_variants to authenticated;
create policy variant_public on public.product_variants for select to anon,authenticated using(active and exists(select 1 from public.products p where p.id=product_id and p.status='ACTIVE'));
create policy variant_staff_read on public.product_variants for select to authenticated using((select private.has_permission('variants.view')));
create policy variant_staff_write on public.product_variants for all to authenticated using((select private.has_permission('variants.manage'))) with check((select private.has_permission('variants.manage')));
notify pgrst,'reload schema';

