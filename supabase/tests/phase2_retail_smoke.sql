-- Execute in the database SQL editor as an authorized operator. All mutations are rolled back.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','895fb93e-e82b-44b8-90bb-8454edc9ef47',true);
select public.publish_homepage() is not null as publish_success;
select count(*) filter(where is_current) current_versions,count(*) total_versions from public.homepage_releases;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select private.has_permission('inventory.adjust') can_adjust,private.has_permission('homepage.publish') can_publish,
 (select count(*) from public.homepage_draft_sections) drafts_visible;
rollback;

begin;
set local role anon;
select count(*) as visible_releases from public.homepage_releases;
rollback;

-- Skip automatically when no unallocated opening balance remains.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','895fb93e-e82b-44b8-90bb-8454edc9ef47',true);
select (public.adjust_retail_stock(p.id,l.id,'OPENING_BALANCE',p.stock_quantity,'Rollback-only opening balance test')->>'newQuantity')::int=p.stock_quantity as reconciled
from (select id,stock_quantity from public.products where stock_quantity>0 and not exists(select 1 from public.inventory_items i where i.product_id=products.id) limit 1) p
cross join (select id from public.inventory_locations where status='ACTIVE' limit 1) l;
rollback;
