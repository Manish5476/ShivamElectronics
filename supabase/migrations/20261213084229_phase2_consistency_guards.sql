create or replace function private.enforce_inventory_total() returns trigger language plpgsql security definer set search_path='' as $$
declare total integer;
begin
 if new.stock_quantity is not distinct from old.stock_quantity then return new; end if;
 if new.stock_quantity<0 then raise exception 'Stock cannot be negative'; end if;
 if exists(select 1 from public.inventory_items where product_id=new.id) then
 select coalesce(sum(quantity_on_hand),0) into total from public.inventory_items where product_id=new.id;
 if new.stock_quantity is distinct from total then raise exception 'Managed stock must be adjusted through inventory ledger'; end if;
 end if;
 return new;
end $$;
revoke all on function private.enforce_inventory_total() from public,anon,authenticated;
create trigger enforce_managed_stock before update of stock_quantity on public.products for each row execute function private.enforce_inventory_total();
create function public.reorder_homepage_draft(p_ids uuid[]) returns void language plpgsql security invoker set search_path='' as $$
begin
 if not private.has_permission('homepage.reorder') or not private.has_permission('homepage.edit') then raise exception 'Reorder permission required' using errcode='42501'; end if;
 if p_ids is null or cardinality(p_ids)<>(select count(*) from public.homepage_draft_sections) or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x) or exists(select 1 from unnest(p_ids) x where not exists(select 1 from public.homepage_draft_sections s where s.id=x)) then raise exception 'Section list changed; reload and retry'; end if;
 update public.homepage_draft_sections s set sort_order=u.position::integer,updated_at=now() from unnest(p_ids) with ordinality u(id,position) where s.id=u.id;
end $$;
revoke all on function public.reorder_homepage_draft(uuid[]) from public,anon;
grant execute on function public.reorder_homepage_draft(uuid[]) to authenticated;
notify pgrst,'reload schema';
