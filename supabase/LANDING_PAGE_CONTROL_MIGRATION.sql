-- Dynamic landing page and category controls for Shivam Electronics
-- Idempotent migration: existing ecommerce/catalogue data is preserved.

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS banner_image_url TEXT,
  ADD COLUMN IF NOT EXISTS show_on_landing BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS translations JSONB;

ALTER TABLE media_assets
  ADD COLUMN IF NOT EXISTS type TEXT,
  ADD COLUMN IF NOT EXISTS alt_text TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS width INTEGER,
  ADD COLUMN IF NOT EXISTS height INTEGER,
  ADD COLUMN IF NOT EXISTS file_size INTEGER,
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT;

ALTER TABLE banners
  ADD COLUMN IF NOT EXISTS heading TEXT,
  ADD COLUMN IF NOT EXISTS subheading TEXT,
  ADD COLUMN IF NOT EXISTS button_text TEXT,
  ADD COLUMN IF NOT EXISTS button_link TEXT,
  ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS end_date TIMESTAMPTZ;

ALTER TABLE homepage_sections
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS ux_media_assets_url ON media_assets(url);
CREATE UNIQUE INDEX IF NOT EXISTS ux_banners_title ON banners(title);
CREATE UNIQUE INDEX IF NOT EXISTS ux_categories_slug ON categories(slug);
CREATE UNIQUE INDEX IF NOT EXISTS ux_homepages_name ON homepages(name);
CREATE UNIQUE INDEX IF NOT EXISTS ux_homepage_sections_homepage_type
  ON homepage_sections(homepage_id, type);

UPDATE media_assets SET type = COALESCE(type, source_type);
UPDATE categories SET show_on_landing = COALESCE(show_on_landing, true);
UPDATE banners SET
  heading = COALESCE(heading, title),
  subheading = COALESCE(subheading, subtitle),
  button_text = COALESCE(button_text, cta_text),
  button_link = COALESCE(button_link, cta_link),
  active = CASE WHEN status = 'ACTIVE' THEN true ELSE false END,
  sort_order = COALESCE(sort_order, display_order);
UPDATE homepage_sections SET
  title = COALESCE(title, initcap(replace(type, '_', ' '))),
  settings = COALESCE(settings, config, '{}'::jsonb),
  active = COALESCE(active, enabled);

CREATE OR REPLACE FUNCTION public.user_has_permission(required_permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.role_permissions rp ON rp.role_id = u.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE u.id = auth.uid()
      AND u.status = 'ACTIVE'
      AND p.name = required_permission
  );
$$;

GRANT EXECUTE ON FUNCTION public.user_has_permission(text) TO authenticated;

-- Media and landing writes require explicit RBAC permissions.
DROP POLICY IF EXISTS "Admin can manage media" ON media_assets;
CREATE POLICY "Permission manage media" ON media_assets
  FOR ALL TO authenticated
  USING (public.user_has_permission('media.edit') OR public.user_has_permission('media.upload') OR public.user_has_permission('media.delete'))
  WITH CHECK (public.user_has_permission('media.edit') OR public.user_has_permission('media.upload'));

DROP POLICY IF EXISTS "Admin manage categories" ON categories;
CREATE POLICY "Permission manage categories" ON categories
  FOR ALL TO authenticated
  USING (public.user_has_permission('collections.edit') OR public.user_has_permission('collections.create') OR public.user_has_permission('collections.delete'))
  WITH CHECK (public.user_has_permission('collections.edit') OR public.user_has_permission('collections.create'));

DROP POLICY IF EXISTS "Admin manage banners" ON banners;
CREATE POLICY "Permission manage banners" ON banners
  FOR ALL TO authenticated
  USING (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.create'))
  WITH CHECK (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.create'));

DROP POLICY IF EXISTS "Admin can manage sections" ON homepage_sections;
CREATE POLICY "Permission manage landing sections" ON homepage_sections
  FOR ALL TO authenticated
  USING (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.create') OR public.user_has_permission('homepage.delete') OR public.user_has_permission('homepage.reorder'))
  WITH CHECK (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.create'));

DROP POLICY IF EXISTS "Admin can manage homepages" ON homepages;
CREATE POLICY "Permission manage homepages" ON homepages
  FOR ALL TO authenticated
  USING (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.publish'))
  WITH CHECK (public.user_has_permission('homepage.edit') OR public.user_has_permission('homepage.publish'));

DROP POLICY IF EXISTS "Admin can manage site settings" ON site_settings;
CREATE POLICY "Permission manage site settings" ON site_settings
  FOR ALL TO authenticated
  USING (public.user_has_permission('settings.edit'))
  WITH CHECK (public.user_has_permission('settings.edit'));

-- Storage write validation: image MIME and 10 MB maximum.
DROP POLICY IF EXISTS "Admin can upload media files" ON storage.objects;
CREATE POLICY "Permission upload media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND public.user_has_permission('media.upload')
    AND (storage.objects.metadata->>'mimetype') LIKE 'image/%'
    AND COALESCE(((storage.objects.metadata->>'size')::bigint), 0) <= 10485760
  );

DROP POLICY IF EXISTS "Admin can delete media files" ON storage.objects;
CREATE POLICY "Permission delete media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'media'
    AND public.user_has_permission('media.delete')
  );
