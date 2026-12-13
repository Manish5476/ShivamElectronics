
create function public.current_staff_profile() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('id',u.id,'email',u.email,'name',u.name,'role',r.name,'status',u.status,'permissions',case when u.status='ACTIVE' then to_jsonb(public.get_user_permissions((select auth.uid()))) else '[]'::jsonb end)
from public.users u left join public.roles r on r.id=u.role_id where u.id=(select auth.uid());
$$;
revoke all on function public.current_staff_profile() from public,anon;
grant execute on function public.current_staff_profile() to authenticated;
create function public.retail_dashboard() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare products jsonb; stock jsonb; customers bigint; request_stats jsonb; enquiry_stats jsonb; recent_products jsonb; recent_enquiries jsonb; category_count bigint; brand_count bigint; offer_count bigint;
begin
 if not private.has_permission('dashboard.view') then raise exception 'Dashboard permission required' using errcode='42501'; end if;
 select jsonb_build_object('total',count(*),'active',count(*) filter(where status='ACTIVE'),'low',count(*) filter(where stock_quantity between 1 and 3),'out',count(*) filter(where stock_quantity=0)) into products from public.products;
 select count(*) into category_count from public.categories; select count(*) into brand_count from public.brands; select count(*) into offer_count from public.offers where status='ACTIVE';
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into recent_products from (select id,name,sku,stock_quantity,status,created_at from public.products order by created_at desc limit 5)x;
 if private.has_permission('inventory.view') then select jsonb_build_object('onHand',coalesce(sum(quantity_on_hand),0),'reserved',coalesce(sum(quantity_reserved),0),'locations',count(distinct location_id)) into stock from public.inventory_items; end if;
 if private.has_permission('customers.view') or private.has_permission('bookings.view') then select count(*) into customers from public.customers; end if;
 if private.has_permission('bookings.view') then
  select jsonb_build_object('total',count(*),'active',count(*) filter(where status='ACTIVE'),'quotedValue',coalesce(sum(total_amount) filter(where status='ACTIVE'),0)) into request_stats from public.purchase_tokens;
  select jsonb_build_object('new',count(*) filter(where status='NEW'),'today',count(*) filter(where created_at::date=current_date)) into enquiry_stats from public.enquiries;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into recent_enquiries from (select id,customer_name,enquiry_type,status,created_at from public.enquiries order by created_at desc limit 5)x;
 end if;
 return jsonb_build_object('products',products,'stock',stock,'customers',customers,'requests',request_stats,'enquiries',enquiry_stats,'recentProducts',recent_products,'recentEnquiries',recent_enquiries,'categories',category_count,'brands',brand_count,'offers',offer_count);
end $$;
revoke all on function public.retail_dashboard() from public,anon;
grant execute on function public.retail_dashboard() to authenticated;
notify pgrst,'reload schema';

