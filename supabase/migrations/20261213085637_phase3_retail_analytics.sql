
create function public.retail_analytics(p_days integer default 30) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare since timestamptz; categories jsonb; availability jsonb; requests jsonb; movement jsonb; customers jsonb;
begin
 if not private.has_permission('dashboard.view') then raise exception 'Dashboard permission required' using errcode='42501'; end if;
 if p_days is null or p_days not in (7,30,90,365) then raise exception 'Unsupported date range'; end if;
 since:=now()-make_interval(days=>p_days);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.count desc),'[]'::jsonb) into categories from (select coalesce(c.name,'Uncategorized') label,count(*) count from public.products p left join public.categories c on c.id=p.category_id group by 1) x;
 select jsonb_build_object('inStock',count(*) filter(where stock_quantity>3),'low',count(*) filter(where stock_quantity between 1 and 3),'out',count(*) filter(where coalesce(stock_quantity,0)=0)) into availability from public.products;
 if private.has_permission('bookings.view') then
 select coalesce(jsonb_agg(to_jsonb(x) order by x."day"),'[]'::jsonb) into requests from (select created_at::date as "day",count(*) count from public.purchase_tokens where created_at>=since group by 1)x;
 end if;
 if private.has_permission('inventory.view') then
 select coalesce(jsonb_agg(to_jsonb(x) order by x."day"),'[]'::jsonb) into movement from (select created_at::date as "day",count(*) count from public.stock_movements where created_at>=since group by 1)x;
 end if;
 if private.has_permission('customers.view') or private.has_permission('bookings.view') then
 select coalesce(jsonb_agg(to_jsonb(x) order by x."day"),'[]'::jsonb) into customers from (select created_at::date as "day",count(*) count from public.customers where created_at>=since group by 1)x;
 end if;
 return jsonb_build_object('categories',categories,'availability',availability,'requests',requests,'movements',movement,'customers',customers);
end $$;
revoke all on function public.retail_analytics(integer) from public,anon;
grant execute on function public.retail_analytics(integer) to authenticated;
notify pgrst,'reload schema';

