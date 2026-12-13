create or replace function private.adjust_retail_stock(p_product uuid,p_location text,p_type text,p_quantity integer,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
declare it public.inventory_items%rowtype; prod public.products%rowtype; mv public.stock_movements%rowtype; onhand integer; reserved integer; total integer;
begin
 if not private.has_permission('inventory.adjust') then raise exception 'Inventory adjustment permission required' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>1000000 or nullif(trim(p_reason),'') is null then raise exception 'Positive quantity and reason required'; end if;
 select * into prod from public.products where id=p_product for update;
 if not found then raise exception 'Product not found'; end if;
 if not exists(select 1 from public.inventory_locations where id=p_location and status='ACTIVE') then raise exception 'Active location required'; end if;
 select * into it from public.inventory_items where product_id=p_product and location_id=p_location for update;
 if found and p_type='OPENING_BALANCE' then raise exception 'Location balance already exists'; end if;
 if not found then
   if not exists(select 1 from public.inventory_items where product_id=p_product) and coalesce(prod.stock_quantity,0)>0 and p_type<>'OPENING_BALANCE' then raise exception 'Reconcile existing stock with Opening balance first'; end if;
 if p_type='OPENING_BALANCE' and (exists(select 1 from public.inventory_items where product_id=p_product) or p_quantity is distinct from prod.stock_quantity) then raise exception 'Opening balance must equal the current unallocated product quantity'; end if;
   insert into public.inventory_items(product_id,location_id,quantity_on_hand,quantity_reserved,low_stock_threshold,reorder_level) values(p_product,p_location,0,0,3,5) returning * into it;
 end if;
 if p_type='OPENING_BALANCE' and exists(select 1 from public.stock_movements where product_id=p_product and movement_type='OPENING_BALANCE') then raise exception 'Opening balance already recorded'; end if;
 onhand:=coalesce(it.quantity_on_hand,0); reserved:=coalesce(it.quantity_reserved,0);
 case p_type when 'OPENING_BALANCE' then if onhand<>0 or reserved<>0 or p_quantity is distinct from prod.stock_quantity then raise exception 'Invalid opening balance'; end if; onhand:=p_quantity; when 'STOCK_IN' then onhand:=onhand+p_quantity; when 'RETURN' then onhand:=onhand+p_quantity;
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

create policy customer_granular_read on public.customers for select to authenticated using((select private.has_permission('customers.view')));
-- Metadata deletion is refused for referenced images; files themselves are retained.
create or replace function private.check_media_reference() returns trigger language plpgsql security definer set search_path='' as $$
declare t text; referenced boolean;
begin
 if not private.has_permission('media.delete') then raise exception 'Media deletion permission required' using errcode='42501'; end if;
 foreach t in array array['products','product_images','product_variants','categories','brands','banners','about_sections','gallery_items','company_profile','company_documents','offers','homepage_sections','homepage_draft_sections','homepage_releases','site_settings'] loop
 execute format('select exists(select 1 from public.%I x where jsonb_path_exists(to_jsonb(x), ''$.** ? (@ == $url)'', jsonb_build_object(''url'', $1)))',t) into referenced using old.url;
 if referenced then raise exception 'Asset is referenced by %; remove references before deleting metadata',t; end if;
 end loop;
 return old;
end $$;
revoke all on function private.check_media_reference() from public,anon,authenticated;
create trigger protect_media_reference before delete on public.media_assets for each row execute function private.check_media_reference();
create policy prevent_unchecked_media_removal on storage.objects as restrictive for delete to authenticated using(bucket_id<>'media');
notify pgrst,'reload schema';

