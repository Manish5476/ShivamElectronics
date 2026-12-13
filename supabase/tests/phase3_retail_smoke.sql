-- Rollback-only smoke checks. Run from authorized SQL editor.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','895fb93e-e82b-44b8-90bb-8454edc9ef47',true);
select (public.current_staff_profile()->>'role')='SUPER_ADMIN' as valid_profile,
 public.retail_dashboard()->'products' as product_summary,
 jsonb_array_length(public.retail_dashboard()->'recentProducts') as recent_rows;
select jsonb_array_length(public.retail_analytics(30)->'categories') as category_groups;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.current_staff_profile() is null as no_staff_profile,private.has_permission('dashboard.view') can_view_dashboard,
 private.has_permission('customers.edit') can_edit_customer, (select count(*) from public.customers) visible_customers;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','895fb93e-e82b-44b8-90bb-8454edc9ef47',true);
with variant as (
 insert into public.product_variants(product_id,sku,attributes,price,stock_quantity,active)
 select id,'ROLLBACK-TEST-'||gen_random_uuid(),'{"Color":"Test"}',1234,3,true from public.products where status='ACTIVE' limit 1 returning *
)
insert into public.purchase_tokens(token_code,customer_id,customer_name,customer_email,items,total_amount,total_mrp,total_savings,expires_at)
select 'ROLLBACK-'||gen_random_uuid(),auth.uid()::text,'Rollback test','test@example.invalid',
 jsonb_build_array(jsonb_build_object('productId',product_id,'variantId',id,'quantity',2,'sellingPrice',1)),1,1,0,now()
from variant returning total_amount,total_mrp,items->0->>'sku' is not null sku_saved;
rollback;
