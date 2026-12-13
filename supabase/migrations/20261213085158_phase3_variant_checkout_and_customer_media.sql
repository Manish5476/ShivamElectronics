
-- Phase 3: validate each selected configuration server-side; showroom tokens are quotations, not reservations.
create or replace function private.validate_token() returns trigger language plpgsql set search_path='' as $$
declare item jsonb; p public.products%rowtype; v public.product_variants%rowtype; qty integer; result jsonb:='[]'; amount numeric:=0; original numeric:=0; price numeric; mrp numeric; vid uuid; line_key text; seen text[]:=array[]::text[]; image text; sku text; label text;
begin
 if new.customer_id is distinct from (select auth.uid())::text or auth.uid() is null then raise exception 'Invalid token owner'; end if;
 if jsonb_typeof(new.items)<>'array' or jsonb_array_length(new.items) not between 1 and 100 then raise exception 'Invalid cart'; end if;
 for item in select value from jsonb_array_elements(new.items) loop
  qty:=(item->>'quantity')::integer; if qty is null or qty not between 1 and 99 then raise exception 'Invalid quantity'; end if;
  select * into p from public.products where id=(item->>'productId')::uuid and status='ACTIVE';
  if not found then raise exception 'Product is not available'; end if;
  vid:=nullif(item->>'variantId','')::uuid; line_key:=p.id::text||coalesce(':'||vid::text,'');
  if line_key=any(seen) then raise exception 'Duplicate cart line'; end if; seen:=array_append(seen,line_key);
  select image_url into image from public.product_images where product_id=p.id order by is_primary desc nulls last,sort_order nulls last limit 1;
  label:=p.name; sku:=p.sku;
  if vid is not null then
   select * into v from public.product_variants where id=vid and product_id=p.id and active;
   if not found or v.stock_quantity<qty then raise exception 'Configuration unavailable or insufficient stock'; end if;
   price:=v.price; mrp:=v.price; sku:=v.sku; image:=coalesce(v.image_url,image); label:=p.name||' - '||v.sku;
  else
   if p.availability='OUT_OF_STOCK' or coalesce(p.stock_quantity,0)<qty then raise exception 'Product unavailable or insufficient stock'; end if;
   price:=coalesce(p.selling_price,p.mrp); mrp:=coalesce(p.mrp,price);
  end if;
  if price is null or price<0 then raise exception 'Price must be confirmed in showroom'; end if;
  result:=result||jsonb_build_array(jsonb_build_object('productId',p.id,'variantId',vid,'sku',sku,'name',label,'slug',p.slug,'quantity',qty,'sellingPrice',price,'mrp',mrp,'imageUrl',coalesce(image,'')));
  amount:=amount+price*qty; original:=original+mrp*qty;
 end loop;
 new.items:=result; new.total_amount:=amount; new.total_mrp:=original; new.total_savings:=greatest(0,original-amount); new.estimated_monthly_emi:=null; new.expires_at:=now()+interval '7 days'; new.created_at:=now(); new.status:='ACTIVE';
 return new;
end $$;
insert into public.permissions(name,description,module,action) values ('customers.edit','Edit customer profile and contact information','customers','edit') on conflict(name) do nothing;
create policy customer_granular_edit on public.customers for update to authenticated using((select private.has_permission('customers.edit'))) with check((select private.has_permission('customers.edit')));
-- Reference visibility does not disclose the underlying private rows.
create function private.media_usage(p_asset uuid) returns text[] language plpgsql stable security definer set search_path='' as $$
declare t text; referenced boolean; target text; matches text[]:=array[]::text[];
begin
 if not private.has_permission('media.view') then raise exception 'Media view permission required' using errcode='42501'; end if;
 select url into target from public.media_assets where id=p_asset;
 if not found then raise exception 'Asset not found'; end if;
 foreach t in array array['products','product_images','product_variants','categories','brands','banners','about_sections','gallery_items','company_profile','company_documents','offers','homepage_sections','homepage_draft_sections','homepage_releases','site_settings','purchase_tokens','user_carts'] loop
 execute format('select exists(select 1 from public.%I x where jsonb_path_exists(to_jsonb(x), ''$.** ? (@ == $url)'', jsonb_build_object(''url'', $1)))',t) into referenced using target;
 if referenced then matches:=array_append(matches,t); end if;
 end loop;
 return matches;
end $$;
revoke all on function private.media_usage(uuid) from public,anon;
grant execute on function private.media_usage(uuid) to authenticated;
create function public.media_usage(p_asset uuid) returns text[] language sql stable security invoker set search_path='' as $$ select private.media_usage($1); $$;
revoke all on function public.media_usage(uuid) from public,anon;
grant execute on function public.media_usage(uuid) to authenticated;
notify pgrst,'reload schema';

