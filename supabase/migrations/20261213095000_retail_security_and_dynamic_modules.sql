-- Non-destructive repair of existing retail tables and permissions.
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.has_permission(required text) returns boolean language sql stable security definer set search_path = '' as $$
select exists(select 1 from public.users u join public.roles r on r.id=u.role_id where u.id=(select auth.uid()) and u.status='ACTIVE' and (r.name='SUPER_ADMIN' or exists(select 1 from public.role_permissions rp join public.permissions p on p.id=rp.permission_id where rp.role_id=r.id and p.name=required)));
$$;
revoke all on function private.has_permission(text) from public,anon;
grant execute on function private.has_permission(text) to authenticated;
create or replace function public.is_super_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.users u join public.roles r on r.id=u.role_id where u.id=(select auth.uid()) and u.status='ACTIVE' and r.name='SUPER_ADMIN'); $$;
revoke execute on function public.is_super_admin() from public,anon;
grant execute on function public.is_super_admin() to authenticated;
create or replace function public.get_user_permissions(user_id uuid) returns text[] language sql stable security definer set search_path='' as $$ select coalesce(array_agg(distinct p.name),array[]::text[]) from public.users u join public.roles r on r.id=u.role_id cross join public.permissions p where u.id=$1 and $1=(select auth.uid()) and u.status='ACTIVE' and (r.name='SUPER_ADMIN' or exists(select 1 from public.role_permissions rp where rp.role_id=r.id and rp.permission_id=p.id)); $$;
revoke execute on function public.get_user_permissions(uuid) from public,anon;
grant execute on function public.get_user_permissions(uuid) to authenticated;
create or replace function public.user_has_permission(user_id uuid, permission_name text) returns boolean language sql stable security invoker set search_path='' as $$ select coalesce($1=(select auth.uid()) and private.has_permission($2),false); $$;
revoke execute on function public.user_has_permission(uuid,text) from public,anon;
grant execute on function public.user_has_permission(uuid,text) to authenticated;
revoke execute on function public.log_audit_event(uuid,text,text,text,uuid,jsonb) from public,anon,authenticated;
alter function public.log_audit_event(uuid,text,text,text,uuid,jsonb) set search_path=public;
alter function public.update_updated_at() set search_path=pg_catalog;
alter policy "Allow users insert own profile" on public.users with check (public.is_super_admin() or (id=(select auth.uid()) and role_id is null and status='ACTIVE'));
alter policy "Allow users update own profile" on public.users using (public.is_super_admin()) with check (public.is_super_admin());
alter policy "Allow authenticated insert audit logs" on public.audit_logs with check (user_id=(select auth.uid()) and private.has_permission('dashboard.view'));
drop policy if exists "Admin can manage products" on public.products;
drop policy if exists "Admin manage products" on public.products;
create policy retail_select on public.products for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.products for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.products for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.products for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Admin manage images" on public.product_images;
drop policy if exists "Admin manage product images" on public.product_images;
create policy retail_select on public.product_images for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.product_images for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.product_images for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.product_images for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Admin manage product specs" on public.product_specifications;
drop policy if exists "Admin manage specs" on public.product_specifications;
create policy retail_select on public.product_specifications for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.product_specifications for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.product_specifications for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.product_specifications for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Admin can manage categories" on public.categories;
drop policy if exists "Admin manage categories" on public.categories;
create policy retail_select on public.categories for SELECT to authenticated using ((select private.has_permission('collections.view'))) ;
create policy retail_insert on public.categories for INSERT to authenticated  with check ((select private.has_permission('collections.create')));
create policy retail_update on public.categories for UPDATE to authenticated using ((select private.has_permission('collections.edit'))) with check ((select private.has_permission('collections.edit')));
create policy retail_delete on public.categories for DELETE to authenticated using ((select private.has_permission('collections.delete'))) ;
drop policy if exists "Admin can manage brands" on public.brands;
drop policy if exists "Admin manage brands" on public.brands;
create policy retail_select on public.brands for SELECT to authenticated using ((select private.has_permission('collections.view'))) ;
create policy retail_insert on public.brands for INSERT to authenticated  with check ((select private.has_permission('collections.create')));
create policy retail_update on public.brands for UPDATE to authenticated using ((select private.has_permission('collections.edit'))) with check ((select private.has_permission('collections.edit')));
create policy retail_delete on public.brands for DELETE to authenticated using ((select private.has_permission('collections.delete'))) ;
drop policy if exists "Admin manage attributes" on public.category_attributes;
create policy retail_select on public.category_attributes for SELECT to authenticated using ((select private.has_permission('collections.view'))) ;
create policy retail_insert on public.category_attributes for INSERT to authenticated  with check ((select private.has_permission('collections.create')));
create policy retail_update on public.category_attributes for UPDATE to authenticated using ((select private.has_permission('collections.edit'))) with check ((select private.has_permission('collections.edit')));
create policy retail_delete on public.category_attributes for DELETE to authenticated using ((select private.has_permission('collections.delete'))) ;
drop policy if exists "Admin manage banners" on public.banners;
create policy retail_select on public.banners for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.banners for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.banners for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.banners for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Admin manage offers" on public.offers;
create policy retail_select on public.offers for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.offers for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.offers for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.offers for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Admin manage offer_brand" on public.offer_brands;
create policy retail_select on public.offer_brands for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.offer_brands for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.offer_brands for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.offer_brands for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Admin manage offer_cat" on public.offer_categories;
create policy retail_select on public.offer_categories for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.offer_categories for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.offer_categories for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.offer_categories for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Admin manage offer_prod" on public.offer_products;
create policy retail_select on public.offer_products for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.offer_products for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.offer_products for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.offer_products for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Full access about_sections" on public.about_sections;
create policy retail_select on public.about_sections for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.about_sections for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.about_sections for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.about_sections for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Full access business_highlights" on public.business_highlights;
create policy retail_select on public.business_highlights for SELECT to authenticated using ((select private.has_permission('homepage.view'))) ;
create policy retail_insert on public.business_highlights for INSERT to authenticated  with check ((select private.has_permission('homepage.create')));
create policy retail_update on public.business_highlights for UPDATE to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy retail_delete on public.business_highlights for DELETE to authenticated using ((select private.has_permission('homepage.delete'))) ;
drop policy if exists "Full access company_documents" on public.company_documents;
create policy retail_select on public.company_documents for SELECT to authenticated using ((select private.has_permission('settings.view'))) ;
create policy retail_insert on public.company_documents for INSERT to authenticated  with check ((select private.has_permission('settings.edit')));
create policy retail_update on public.company_documents for UPDATE to authenticated using ((select private.has_permission('settings.edit'))) with check ((select private.has_permission('settings.edit')));
create policy retail_delete on public.company_documents for DELETE to authenticated using ((select private.has_permission('settings.edit'))) ;
drop policy if exists "Full access company_policies" on public.company_policies;
create policy retail_select on public.company_policies for SELECT to authenticated using ((select private.has_permission('settings.view'))) ;
create policy retail_insert on public.company_policies for INSERT to authenticated  with check ((select private.has_permission('settings.edit')));
create policy retail_update on public.company_policies for UPDATE to authenticated using ((select private.has_permission('settings.edit'))) with check ((select private.has_permission('settings.edit')));
create policy retail_delete on public.company_policies for DELETE to authenticated using ((select private.has_permission('settings.edit'))) ;
drop policy if exists "Admin can manage company profile" on public.company_profile;
drop policy if exists "Full access company_profile" on public.company_profile;
create policy retail_select on public.company_profile for SELECT to authenticated using ((select private.has_permission('settings.view'))) ;
create policy retail_insert on public.company_profile for INSERT to authenticated  with check ((select private.has_permission('settings.edit')));
create policy retail_update on public.company_profile for UPDATE to authenticated using ((select private.has_permission('settings.edit'))) with check ((select private.has_permission('settings.edit')));
create policy retail_delete on public.company_profile for DELETE to authenticated using ((select private.has_permission('settings.edit'))) ;
drop policy if exists "Full access contact_channels" on public.contact_channels;
create policy retail_select on public.contact_channels for SELECT to authenticated using ((select private.has_permission('settings.view'))) ;
create policy retail_insert on public.contact_channels for INSERT to authenticated  with check ((select private.has_permission('settings.edit')));
create policy retail_update on public.contact_channels for UPDATE to authenticated using ((select private.has_permission('settings.edit'))) with check ((select private.has_permission('settings.edit')));
create policy retail_delete on public.contact_channels for DELETE to authenticated using ((select private.has_permission('settings.edit'))) ;
drop policy if exists "Full access customers" on public.customers;
create policy retail_select on public.customers for SELECT to authenticated using ((select private.has_permission('bookings.view'))) ;
create policy retail_insert on public.customers for INSERT to authenticated  with check ((select private.has_permission('bookings.edit')));
create policy retail_update on public.customers for UPDATE to authenticated using ((select private.has_permission('bookings.edit'))) with check ((select private.has_permission('bookings.edit')));
create policy retail_delete on public.customers for DELETE to authenticated using ((select private.has_permission('bookings.delete'))) ;
drop policy if exists "Full access bookings" on public.bookings;
create policy retail_select on public.bookings for SELECT to authenticated using ((select private.has_permission('bookings.view'))) ;
create policy retail_insert on public.bookings for INSERT to authenticated  with check ((select private.has_permission('bookings.edit')));
create policy retail_update on public.bookings for UPDATE to authenticated using ((select private.has_permission('bookings.edit'))) with check ((select private.has_permission('bookings.edit')));
create policy retail_delete on public.bookings for DELETE to authenticated using ((select private.has_permission('bookings.delete'))) ;
drop policy if exists "Admin can delete enquiries" on public.enquiries;
drop policy if exists "Admin can update enquiries" on public.enquiries;
drop policy if exists "Admin can view all enquiries" on public.enquiries;
drop policy if exists "Admin delete enquiries" on public.enquiries;
drop policy if exists "Admin update enquiries" on public.enquiries;
drop policy if exists "Admin view enquiries" on public.enquiries;
create policy retail_select on public.enquiries for SELECT to authenticated using ((select private.has_permission('bookings.view'))) ;
create policy retail_insert on public.enquiries for INSERT to authenticated  with check ((select private.has_permission('bookings.edit')));
create policy retail_update on public.enquiries for UPDATE to authenticated using ((select private.has_permission('bookings.edit'))) with check ((select private.has_permission('bookings.edit')));
create policy retail_delete on public.enquiries for DELETE to authenticated using ((select private.has_permission('bookings.delete'))) ;
drop policy if exists "Full access enquiry_events" on public.enquiry_events;
create policy retail_select on public.enquiry_events for SELECT to authenticated using ((select private.has_permission('bookings.view'))) ;
create policy retail_insert on public.enquiry_events for INSERT to authenticated  with check ((select private.has_permission('bookings.edit')));
create policy retail_update on public.enquiry_events for UPDATE to authenticated using ((select private.has_permission('bookings.edit'))) with check ((select private.has_permission('bookings.edit')));
create policy retail_delete on public.enquiry_events for DELETE to authenticated using ((select private.has_permission('bookings.delete'))) ;
drop policy if exists "Full access inventory_items" on public.inventory_items;
create policy retail_select on public.inventory_items for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.inventory_items for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.inventory_items for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.inventory_items for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Full access inventory_locations" on public.inventory_locations;
create policy retail_select on public.inventory_locations for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.inventory_locations for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.inventory_locations for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.inventory_locations for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Full access stock_movements" on public.stock_movements;
create policy retail_select on public.stock_movements for SELECT to authenticated using ((select private.has_permission('designs.view'))) ;
create policy retail_insert on public.stock_movements for INSERT to authenticated  with check ((select private.has_permission('designs.create')));
create policy retail_update on public.stock_movements for UPDATE to authenticated using ((select private.has_permission('designs.edit'))) with check ((select private.has_permission('designs.edit')));
create policy retail_delete on public.stock_movements for DELETE to authenticated using ((select private.has_permission('designs.delete'))) ;
drop policy if exists "Admin can manage site settings" on public.site_settings;
drop policy if exists "Full access site_settings" on public.site_settings;
create policy retail_select on public.site_settings for SELECT to authenticated using ((select private.has_permission('settings.view'))) ;
create policy retail_insert on public.site_settings for INSERT to authenticated  with check ((select private.has_permission('settings.edit')));
create policy retail_update on public.site_settings for UPDATE to authenticated using ((select private.has_permission('settings.edit'))) with check ((select private.has_permission('settings.edit')));
create policy retail_delete on public.site_settings for DELETE to authenticated using ((select private.has_permission('settings.edit'))) ;
-- Preserve public lead inserts, but restrict internal fields.
alter policy "Public can create enquiries" on public.enquiries with check (status='NEW' and notes is null);
alter policy "Public create enquiries" on public.enquiries with check (status='NEW' and notes is null);
-- Storage mutation policies for existing buckets.
do $$ declare p record; begin for p in select policyname,cmd,qual,with_check from pg_policies where schemaname='storage' and tablename='objects' and cmd in ('INSERT','UPDATE','DELETE','ALL') loop
execute format('drop policy %I on storage.objects',p.policyname); end loop; end $$;
create policy retail_media_insert on storage.objects for insert to authenticated with check (bucket_id in ('media','products','banners','categories','brands','designs','Designs') and (select private.has_permission('media.upload')));
create policy retail_media_update on storage.objects for update to authenticated using (bucket_id in ('media','products','banners','categories','brands','designs','Designs') and (select private.has_permission('media.edit'))) with check (bucket_id in ('media','products','banners','categories','brands','designs','Designs') and (select private.has_permission('media.edit')));
create policy retail_media_delete on storage.objects for delete to authenticated using (bucket_id in ('media','products','banners','categories','brands','designs','Designs') and (select private.has_permission('media.delete')));

CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL DEFAULT 'URL',
  type TEXT DEFAULT 'image',
  url TEXT NOT NULL,
  storage_key TEXT,
  name TEXT,
  alt_text TEXT DEFAULT '',
  mime_type TEXT,
  file_size BIGINT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.media_assets enable row level security;

CREATE TABLE IF NOT EXISTS homepages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'published',
  published_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.homepages enable row level security;

CREATE TABLE IF NOT EXISTS homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homepage_id UUID REFERENCES homepages(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT,
  theme TEXT DEFAULT 'light',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.homepage_sections enable row level security;

CREATE TABLE IF NOT EXISTS gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'showroom',
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  location_tag TEXT DEFAULT 'Shivam Electronics Jolva',
  source TEXT DEFAULT 'STORE_CAMERA',
  aspect_ratio TEXT DEFAULT 'landscape',
  likes_count INTEGER NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.gallery_items enable row level security;

CREATE TABLE IF NOT EXISTS purchase_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_code TEXT NOT NULL UNIQUE,
  customer_id TEXT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT DEFAULT '',
  customer_address TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  total_mrp NUMERIC NOT NULL DEFAULT 0,
  total_savings NUMERIC NOT NULL DEFAULT 0,
  estimated_monthly_emi NUMERIC,
  fulfillment_type TEXT NOT NULL DEFAULT 'SHOWROOM_PICKUP',
  payment_preference TEXT NOT NULL DEFAULT 'PAY_AT_SHOWROOM',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  notes TEXT,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.purchase_tokens enable row level security;

CREATE TABLE IF NOT EXISTS user_carts (
  user_id TEXT PRIMARY KEY,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.user_carts enable row level security;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ
);
alter table public.newsletter_subscribers enable row level security;

CREATE TABLE IF NOT EXISTS navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL,
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.navigation_items enable row level security;

CREATE TABLE IF NOT EXISTS footer_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  column_name TEXT NOT NULL,
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.footer_links enable row level security;

CREATE TABLE IF NOT EXISTS social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.social_links enable row level security;

CREATE TABLE IF NOT EXISTS faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.faqs enable row level security;

CREATE TABLE IF NOT EXISTS testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  content TEXT NOT NULL,
  rating NUMERIC(2,1),
  source TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
alter table public.testimonials enable row level security;
alter table public.categories add column if not exists banner_image_url text, add column if not exists show_on_landing boolean default true;
alter table public.banners add column if not exists heading text, add column if not exists subheading text, add column if not exists button_text text, add column if not exists button_link text, add column if not exists active boolean default true, add column if not exists sort_order integer default 0;
alter table public.user_carts add constraint cart_items_array check (jsonb_typeof(items)='array');
alter table public.purchase_tokens add constraint token_items_array check (jsonb_typeof(items)='array' and jsonb_array_length(items)>0), add constraint token_status_valid check(status in ('ACTIVE','REDEEMED','EXPIRED')), add constraint token_amount_valid check(total_amount>=0 and total_mrp>=0 and total_savings>=0);
create index on public.purchase_tokens(customer_id, created_at desc);
create index on public.homepage_sections(sort_order);
grant select,insert,update,delete on public.user_carts to authenticated;
create policy cart_owner on public.user_carts for all to authenticated using (user_id=(select auth.uid())::text) with check (user_id=(select auth.uid())::text);
grant select,insert,update,delete on public.purchase_tokens to authenticated;
create policy token_owner_read on public.purchase_tokens for select to authenticated using (customer_id=(select auth.uid())::text or (select private.has_permission('bookings.view')));
create policy token_owner_create on public.purchase_tokens for insert to authenticated with check (customer_id=(select auth.uid())::text and status='ACTIVE');
create policy token_staff_update on public.purchase_tokens for update to authenticated using ((select private.has_permission('bookings.edit'))) with check ((select private.has_permission('bookings.edit')));
create policy token_staff_delete on public.purchase_tokens for delete to authenticated using ((select private.has_permission('bookings.delete')));
create or replace function private.validate_token() returns trigger language plpgsql set search_path='' as $$
declare item jsonb; p public.products%rowtype; qty integer; result jsonb:='[]'; amount numeric:=0; original numeric:=0; price numeric;
begin
 if new.customer_id is distinct from (select auth.uid())::text then raise exception 'Invalid token owner'; end if;
 if jsonb_typeof(new.items)<>'array' or jsonb_array_length(new.items) not between 1 and 100 then raise exception 'Invalid cart'; end if;
 for item in select value from jsonb_array_elements(new.items) loop
 qty:=(item->>'quantity')::integer;
 if qty is null or qty not between 1 and 99 then raise exception 'Invalid quantity'; end if;
 select * into p from public.products where id=(item->>'productId')::uuid and status='ACTIVE';
 if not found or p.availability='OUT_OF_STOCK' then raise exception 'Product is not available'; end if;
 price:=coalesce(p.selling_price,p.mrp);
 if price is null or price<0 then raise exception 'Price must be confirmed in showroom'; end if;
 result:=result||jsonb_build_array(item||jsonb_build_object('name',p.name,'sellingPrice',price,'mrp',coalesce(p.mrp,price)));
 amount:=amount+price*qty; original:=original+coalesce(p.mrp,price)*qty;
 end loop;
 new.items:=result; new.total_amount:=amount; new.total_mrp:=original; new.total_savings:=greatest(0,original-amount); new.estimated_monthly_emi:=null; new.expires_at:=now()+interval '7 days'; new.created_at:=now(); new.status:='ACTIVE';
 return new;
end $$;
create trigger validate_token before insert on public.purchase_tokens for each row execute function private.validate_token();
grant select on public.homepages to anon,authenticated; grant insert,update,delete on public.homepages to authenticated;
create policy public_visible on public.homepages for select to anon,authenticated using (status='published');
create policy staff_read on public.homepages for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.homepages for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.homepages for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.homepages for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.homepage_sections to anon,authenticated; grant insert,update,delete on public.homepage_sections to authenticated;
create policy public_visible on public.homepage_sections for select to anon,authenticated using (active and enabled);
create policy staff_read on public.homepage_sections for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.homepage_sections for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.homepage_sections for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.homepage_sections for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.gallery_items to anon,authenticated; grant insert,update,delete on public.gallery_items to authenticated;
create policy public_visible on public.gallery_items for select to anon,authenticated using (active);
create policy staff_read on public.gallery_items for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.gallery_items for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.gallery_items for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.gallery_items for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.navigation_items to anon,authenticated; grant insert,update,delete on public.navigation_items to authenticated;
create policy public_visible on public.navigation_items for select to anon,authenticated using (active);
create policy staff_read on public.navigation_items for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.navigation_items for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.navigation_items for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.navigation_items for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.footer_links to anon,authenticated; grant insert,update,delete on public.footer_links to authenticated;
create policy public_visible on public.footer_links for select to anon,authenticated using (active);
create policy staff_read on public.footer_links for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.footer_links for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.footer_links for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.footer_links for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.social_links to anon,authenticated; grant insert,update,delete on public.social_links to authenticated;
create policy public_visible on public.social_links for select to anon,authenticated using (active);
create policy staff_read on public.social_links for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.social_links for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.social_links for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.social_links for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.faqs to anon,authenticated; grant insert,update,delete on public.faqs to authenticated;
create policy public_visible on public.faqs for select to anon,authenticated using (active);
create policy staff_read on public.faqs for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.faqs for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.faqs for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.faqs for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.testimonials to anon,authenticated; grant insert,update,delete on public.testimonials to authenticated;
create policy public_visible on public.testimonials for select to anon,authenticated using (active);
create policy staff_read on public.testimonials for select to authenticated using ((select private.has_permission('homepage.view')));
create policy staff_insert on public.testimonials for insert to authenticated  with check ((select private.has_permission('homepage.create')));
create policy staff_update on public.testimonials for update to authenticated using ((select private.has_permission('homepage.edit'))) with check ((select private.has_permission('homepage.edit')));
create policy staff_delete on public.testimonials for delete to authenticated using ((select private.has_permission('homepage.delete'))) ;
grant select on public.media_assets to anon,authenticated; grant insert,update,delete on public.media_assets to authenticated;
create policy public_visible on public.media_assets for select to anon,authenticated using (false);
create policy staff_read on public.media_assets for select to authenticated using ((select private.has_permission('media.view')));
create policy staff_insert on public.media_assets for insert to authenticated  with check ((select private.has_permission('media.upload')));
create policy staff_update on public.media_assets for update to authenticated using ((select private.has_permission('media.edit'))) with check ((select private.has_permission('media.edit')));
create policy staff_delete on public.media_assets for delete to authenticated using ((select private.has_permission('media.delete'))) ;
grant insert on public.newsletter_subscribers to anon,authenticated;
create policy newsletter_signup on public.newsletter_subscribers for insert to anon,authenticated with check(status='ACTIVE');
grant select on public.newsletter_subscribers to authenticated;
create policy newsletter_staff on public.newsletter_subscribers for select to authenticated using ((select private.has_permission('homepage.view')));
insert into public.homepages(name,status) values ('Storefront','published') on conflict(name) do nothing;
insert into public.homepage_sections(homepage_id,type,title,sort_order,settings) select h.id,v.type,v.title,v.ord,v.settings::jsonb from public.homepages h cross join (values
('hero','Hero Slider',1,'{}'),('category_grid','Shop by Category',2,'{"count":8}'),('featured_products','Featured Products',3,'{"count":8}'),('new_arrivals','New Arrivals',4,'{"count":8}'),('benefits','Why Shop With Us',5,'{}'),('newsletter','Stay Updated',6,'{}')) v(type,title,ord,settings) where h.name='Storefront' and not exists(select 1 from public.homepage_sections s where s.homepage_id=h.id and s.type=v.type);
update public.users set role_id=(select id from public.roles where name='SUPER_ADMIN'),status='ACTIVE' where id='895fb93e-e82b-44b8-90bb-8454edc9ef47' and exists(select 1 from public.roles where name='SUPER_ADMIN');
notify pgrst,'reload schema';

