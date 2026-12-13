-- Run in SQL editor as an administrative database operator, against the configured project.
-- Each mutation is rolled back. Substitute an approved test staff UUID when needed.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select private.has_permission('designs.edit') as can_edit, public.is_super_admin() as is_admin;
with changed as (update public.products set name=name where id=(select id from public.products limit 1) returning id)
select count(*) as unauthorized_updates from changed;
select count(*) as visible_tokens from public.purchase_tokens;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','895fb93e-e82b-44b8-90bb-8454edc9ef47',true);
select private.has_permission('designs.edit') as can_edit, public.is_super_admin() as is_admin;
select cardinality(public.get_user_permissions('895fb93e-e82b-44b8-90bb-8454edc9ef47')) as grants;
with changed as (update public.products set name=name where id=(select id from public.products limit 1) returning id)
select count(*) as authorized_updates from changed;
insert into public.user_carts(user_id,items) values('895fb93e-e82b-44b8-90bb-8454edc9ef47','[]')
on conflict(user_id) do update set items=excluded.items;
select count(*) as owned_cart from public.user_carts;
rollback;

begin;
set local role anon;
select count(*) as published_sections from public.homepage_sections;
rollback;
