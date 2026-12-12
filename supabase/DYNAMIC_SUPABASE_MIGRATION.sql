-- Shivam Electronics - dynamic storefront, CMS and media migration
-- Review-only migration. Run only after explicit approval.
-- This migration preserves existing rows and table names.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Media library
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  bucket TEXT NOT NULL DEFAULT 'media',
  path TEXT NOT NULL,
  public_url TEXT,
  alt_text TEXT NOT NULL DEFAULT '',
  size BIGINT,
  mime_type TEXT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE media_assets
  ADD COLUMN IF NOT EXISTS file_name TEXT,
  ADD COLUMN IF NOT EXISTS bucket TEXT,
  ADD COLUMN IF NOT EXISTS path TEXT,
  ADD COLUMN IF NOT EXISTS public_url TEXT,
  ADD COLUMN IF NOT EXISTS alt_text TEXT,
  ADD COLUMN IF NOT EXISTS size BIGINT,
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS width INTEGER,
  ADD COLUMN IF NOT EXISTS height INTEGER,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;

DO $$
BEGIN
  UPDATE media_assets
  SET
    file_name = COALESCE(file_name, id::text),
    bucket = COALESCE(bucket, 'media'),
    path = COALESCE(path, id::text),
    alt_text = COALESCE(alt_text, ''),
    created_at = COALESCE(created_at, now());

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'media_assets' AND column_name = 'name'
  ) THEN
    EXECUTE 'UPDATE media_assets SET file_name = COALESCE(file_name, name)';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'media_assets' AND column_name = 'url'
  ) THEN
    EXECUTE 'UPDATE media_assets SET public_url = COALESCE(public_url, url), path = COALESCE(path, split_part(url, ''/'', -1))';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'media_assets' AND column_name = 'storage_key'
  ) THEN
    EXECUTE 'UPDATE media_assets SET path = COALESCE(path, storage_key)';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'media_assets' AND column_name = 'file_size'
  ) THEN
    EXECUTE 'UPDATE media_assets SET size = COALESCE(size, file_size)';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'media_assets' AND column_name = 'mime_type'
  ) THEN
    EXECUTE 'UPDATE media_assets SET mime_type = COALESCE(mime_type, mime_type)';
  END IF;
END
$$;

ALTER TABLE media_assets
  ALTER COLUMN file_name SET NOT NULL,
  ALTER COLUMN bucket SET NOT NULL,
  ALTER COLUMN path SET NOT NULL,
  ALTER COLUMN alt_text SET NOT NULL,
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN created_at SET DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS ux_media_assets_bucket_path
  ON media_assets(bucket, path);
CREATE INDEX IF NOT EXISTS idx_media_assets_created
  ON media_assets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_assets_mime
  ON media_assets(mime_type);

-- 2. Extensible category and hero/banner models
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS card_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS banner_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS show_on_landing BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_categories_landing
  ON categories(status, show_on_landing, sort_order);

ALTER TABLE banners
  ADD COLUMN IF NOT EXISTS heading TEXT,
  ADD COLUMN IF NOT EXISTS subheading TEXT,
  ADD COLUMN IF NOT EXISTS button_text TEXT,
  ADD COLUMN IF NOT EXISTS button_link TEXT,
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS desktop_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS mobile_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS hero_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  desktop_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  mobile_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  heading TEXT NOT NULL,
  subheading TEXT,
  button_text TEXT,
  button_link TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hero_slides_active_order
  ON hero_slides(active, sort_order);

ALTER TABLE homepage_sections
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_homepage_sections_homepage_type
  ON homepage_sections(homepage_id, type);

-- 3. Company, navigation, content and SEO
ALTER TABLE company_profile
  ADD COLUMN IF NOT EXISTS logo_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS dark_logo_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS favicon_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cover_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT;

CREATE TABLE IF NOT EXISTS navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL,
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  parent_id UUID REFERENCES navigation_items(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL,
  url TEXT NOT NULL,
  icon_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(platform)
);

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

CREATE TABLE IF NOT EXISTS testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  content TEXT NOT NULL,
  rating NUMERIC(2,1),
  source TEXT,
  avatar_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  location_tag TEXT,
  source TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ,
  UNIQUE(email)
);

CREATE TABLE IF NOT EXISTS theme_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  preset_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  colors JSONB NOT NULL DEFAULT '{}'::jsonb,
  typography JSONB NOT NULL DEFAULT '{}'::jsonb,
  geometry JSONB NOT NULL DEFAULT '{}'::jsonb,
  active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS page_seo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL UNIQUE,
  title TEXT,
  description TEXT,
  og_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_code TEXT NOT NULL,
  content_key TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(language_code, content_key)
);

-- 4. Media relations on existing catalogue tables
ALTER TABLE product_images
  ADD COLUMN IF NOT EXISTS media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL;

ALTER TABLE brands
  ADD COLUMN IF NOT EXISTS logo_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE offers
  ADD COLUMN IF NOT EXISTS image_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE about_sections
  ADD COLUMN IF NOT EXISTS media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE company_policies
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_faqs_active_order ON faqs(active, sort_order);
CREATE INDEX IF NOT EXISTS idx_testimonials_active_featured ON testimonials(active, featured, sort_order);
CREATE INDEX IF NOT EXISTS idx_gallery_items_active_featured ON gallery_items(active, featured, sort_order);
CREATE INDEX IF NOT EXISTS idx_navigation_location_order ON navigation_items(location, active, sort_order);
CREATE INDEX IF NOT EXISTS idx_footer_links_column_order ON footer_links(column_name, active, sort_order);

-- 5. Admin permission helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.id = auth.uid()
      AND u.status = 'ACTIVE'
      AND r.name IN ('SUPER_ADMIN', 'CONTENT_ADMIN', 'EDITOR', 'MEDIA_MANAGER', 'SEO_MANAGER')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 6. Storage buckets
INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('media', 'media', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif','application/pdf']),
  ('products', 'products', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('categories', 'categories', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('banners', 'banners', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('gallery', 'gallery', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('avatars', 'avatars', false, 2097152, ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('documents', 'documents', false, 20971520, ARRAY['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 7. Row Level Security
ALTER TABLE IF EXISTS media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS products ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS homepages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS company_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS about_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS company_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS navigation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS footer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS theme_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS page_seo ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS translations ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  table_name text;
  policy_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'media_assets','categories','brands','products','product_images','banners','hero_slides',
    'offers','homepage_sections','homepages','site_settings','company_profile','about_sections',
    'company_policies','navigation_items','footer_links','social_links','faqs','testimonials',
    'gallery_items','theme_settings','page_seo','translations'
  ]
  LOOP
    IF to_regclass('public.' || table_name) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Public read ' || table_name, table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admin manage ' || table_name, table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT USING (true)', 'Public read ' || table_name, table_name);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())',
        'Admin manage ' || table_name,
        table_name
      );
    END IF;
  END LOOP;
END
$$;

-- Public can subscribe, but only admins can read or manage subscribers.
ALTER TABLE IF EXISTS newsletter_subscribers ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF to_regclass('public.newsletter_subscribers') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Public create newsletter subscriber" ON newsletter_subscribers;
    DROP POLICY IF EXISTS "Admin manage newsletter subscribers" ON newsletter_subscribers;
    CREATE POLICY "Public create newsletter subscriber"
      ON newsletter_subscribers FOR INSERT TO anon, authenticated
      WITH CHECK (length(trim(email)) > 3);
    CREATE POLICY "Admin manage newsletter subscribers"
      ON newsletter_subscribers FOR ALL TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END
$$;

-- Public reads only for public buckets; writes/deletes require an admin.
DROP POLICY IF EXISTS "Public read public media buckets" ON storage.objects;
CREATE POLICY "Public read public media buckets"
  ON storage.objects FOR SELECT USING (
    bucket_id IN ('media','products','categories','banners','gallery')
  );

DROP POLICY IF EXISTS "Admin upload content media" ON storage.objects;
CREATE POLICY "Admin upload content media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    AND bucket_id IN ('media','products','categories','banners','gallery','avatars','documents')
  );

DROP POLICY IF EXISTS "Admin update content media" ON storage.objects;
CREATE POLICY "Admin update content media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete content media" ON storage.objects;
CREATE POLICY "Admin delete content media"
  ON storage.objects FOR DELETE TO authenticated
  USING (public.is_admin());
