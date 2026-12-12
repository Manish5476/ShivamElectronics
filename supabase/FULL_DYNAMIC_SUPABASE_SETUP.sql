-- ============================================================
-- SHIVAM ELECTRONICS - FULL DYNAMIC SUPABASE SETUP & SEED
-- ============================================================
-- Run this idempotent script in your Supabase SQL Editor to:
-- 1. Create all missing dynamic tables (media_assets, homepages,
--    homepage_sections, gallery_items, purchase_tokens, user_carts,
--    newsletter_subscribers, navigation_items, footer_links,
--    social_links, faqs, testimonials).
-- 2. Add missing columns to categories and banners.
-- 3. Configure RLS policies for public storefront reads/submissions
--    and authenticated admin management.
-- 4. Replace legacy placeholder settings (e.g. Mimiko Studio) with
--    Shivam Electronics branding & seed initial dynamic content
--    where tables are currently empty.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─── 1. Categories & Banners Columns ────────────────────────
ALTER TABLE IF EXISTS categories
  ADD COLUMN IF NOT EXISTS banner_image_url TEXT,
  ADD COLUMN IF NOT EXISTS show_on_landing BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;

ALTER TABLE IF EXISTS banners
  ADD COLUMN IF NOT EXISTS heading TEXT,
  ADD COLUMN IF NOT EXISTS subheading TEXT,
  ADD COLUMN IF NOT EXISTS button_text TEXT,
  ADD COLUMN IF NOT EXISTS button_link TEXT,
  ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS start_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS end_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS translations JSONB DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS ux_categories_slug ON categories(slug);
CREATE UNIQUE INDEX IF NOT EXISTS ux_banners_title ON banners(title);

-- ─── 2. Media Assets ────────────────────────────────────────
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

ALTER TABLE media_assets
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'URL',
  ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'image',
  ADD COLUMN IF NOT EXISTS url TEXT,
  ADD COLUMN IF NOT EXISTS storage_key TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS alt_text TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size BIGINT,
  ADD COLUMN IF NOT EXISTS width INTEGER,
  ADD COLUMN IF NOT EXISTS height INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS ux_media_assets_url ON media_assets(url);

-- ─── 3. Homepages & Dynamic Homepage Sections ───────────────
CREATE TABLE IF NOT EXISTS homepages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'published',
  published_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE UNIQUE INDEX IF NOT EXISTS ux_homepage_sections_homepage_type
  ON homepage_sections(homepage_id, type);

-- ─── 4. Showroom Gallery Items ──────────────────────────────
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

-- ─── 5. Purchase Tokens / Showroom Orders ───────────────────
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

CREATE INDEX IF NOT EXISTS idx_purchase_tokens_email ON purchase_tokens(lower(customer_email));
CREATE INDEX IF NOT EXISTS idx_purchase_tokens_code ON purchase_tokens(upper(token_code));

-- ─── 6. Customer Persistent Carts ───────────────────────────
CREATE TABLE IF NOT EXISTS user_carts (
  user_id TEXT PRIMARY KEY,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── 7. Newsletter Subscribers & Content Tables ─────────────
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ
);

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
  platform TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── 8. Clean Up Old Seed Branding & Configure Site Settings ──
INSERT INTO site_settings (key, value, description)
VALUES
  ('siteName', to_jsonb('Shivam Electronics'::text), 'Showroom display name'),
  ('siteTagline', to_jsonb('Appliances & Furniture • Surat'::text), 'Showroom tagline'),
  ('logoUrl', to_jsonb('Images/projectLogo.png'::text), 'Primary light logo'),
  ('logoDarkUrl', to_jsonb('Images/image copy.png'::text), 'Dark background logo'),
  ('faviconUrl', to_jsonb('Images/projectLogo.png'::text), 'Browser favicon'),
  ('contactEmail', to_jsonb('info@shivamelectronicsjolva.com'::text), 'Primary contact email'),
  ('instagramUrl', to_jsonb('https://instagram.com/shivamelectronicsjolva'::text), 'Instagram profile'),
  ('theme_preset', to_jsonb('shivam-showroom'::text), 'Active storefront theme preset'),
  ('font_family', to_jsonb('Oswald'::text), 'Active storefront heading font')
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = now();

UPDATE company_profile
SET
  logo_url = COALESCE(NULLIF(logo_url, ''), 'Images/projectLogo.png'),
  cover_image_url = CASE
    WHEN cover_image_url IS NULL OR cover_image_url = '' OR cover_image_url LIKE '%unsplash.com%'
    THEN 'Images/image copy 57.png'
    ELSE cover_image_url
  END,
  updated_at = now()
WHERE id = 'shivam-electronics-primary';

-- ─── 9. Seed Homepage & Sections (if missing) ───────────────
INSERT INTO homepages (name, status)
VALUES ('Main Homepage', 'published')
ON CONFLICT (name) DO NOTHING;

DO $$
DECLARE
  hp_id UUID;
BEGIN
  SELECT id INTO hp_id FROM homepages WHERE name = 'Main Homepage' LIMIT 1;
  IF hp_id IS NOT NULL THEN
    INSERT INTO homepage_sections (homepage_id, type, title, config, settings, enabled, active, sort_order)
    VALUES
      (hp_id, 'announcement', 'Announcement Bar', '{"text":"Free Surat delivery & installation · 0% Easy EMI at Jolva Showroom","link":"/offers"}'::jsonb, '{"text":"Free Surat delivery & installation · 0% Easy EMI at Jolva Showroom","link":"/offers"}'::jsonb, true, true, 1),
      (hp_id, 'hero', 'Hero Slider', '{"autoplay":true,"interval":5500}'::jsonb, '{"autoplay":true,"interval":5500}'::jsonb, true, true, 2),
      (hp_id, 'category_grid', 'Shop by Category', '{"count":8,"label":"Showroom Departments"}'::jsonb, '{"count":8,"label":"Showroom Departments"}'::jsonb, true, true, 3),
      (hp_id, 'featured_products', 'Featured Products', '{"count":8,"label":"Curated Highlights"}'::jsonb, '{"count":8,"label":"Curated Highlights"}'::jsonb, true, true, 4),
      (hp_id, 'promo_banner', 'Festival & Combo Offers', '{"image":"Images/image copy 54.png","link":"/offers","buttonText":"Explore Offers & EMI"}'::jsonb, '{"image":"Images/image copy 54.png","link":"/offers","buttonText":"Explore Offers & EMI"}'::jsonb, true, true, 5),
      (hp_id, 'new_arrivals', 'New Arrivals', '{"count":8,"label":"Fresh in Showroom"}'::jsonb, '{"count":8,"label":"Fresh in Showroom"}'::jsonb, true, true, 6),
      (hp_id, 'benefits', 'Why Shop With Us', '{}'::jsonb, '{}'::jsonb, true, true, 7),
      (hp_id, 'newsletter', 'Stay Updated', '{"placeholder":"Enter your email address"}'::jsonb, '{"placeholder":"Enter your email address"}'::jsonb, true, true, 8)
    ON CONFLICT (homepage_id, type) DO NOTHING;
  END IF;
END $$;

-- ─── 10. Seed Hero Slides (only if banners is empty) ────────
INSERT INTO banners (title, heading, subheading, subtitle, description, desktop_image_url, mobile_image_url, cta_text, button_text, cta_link, button_link, status, active, display_order, sort_order)
SELECT * FROM (
  VALUES
    ('Upgrade Your Living Space', 'Complete Home Appliances & Furniture', 'Explore 4K Smart TVs, Inverter Cooling, Laundry & Handcrafted Furniture', 'Complete Home Appliances & Furniture', 'Explore 4K Smart TVs, Inverter Cooling, Laundry & Handcrafted Furniture', 'Images/image copy 57.png', 'Images/image copy 4.png', 'Shop Collection', 'Shop Collection', '/products', '/products', 'ACTIVE', true, 1, 1),
    ('4K Smart LED TVs', '4K Smart LED TVs & Soundbars', 'Live theater experience at our Jolva showroom', '4K Smart LED TVs & Soundbars', 'Live theater experience at our Jolva showroom', 'Images/image copy 49.png', 'Images/image copy 18.png', 'Explore TVs', 'Explore TVs', '/categories/televisions', '/categories/televisions', 'ACTIVE', true, 2, 2),
    ('Smart Cooling & Laundry', 'Refrigerators & Front-Load Washers', 'Energy-efficient 5-Star inverter appliances with instant warranty', 'Refrigerators & Front-Load Washers', 'Energy-efficient 5-Star inverter appliances with instant warranty', 'Images/image copy 50.png', 'Images/image copy 2.png', 'Shop Appliances', 'Shop Appliances', '/categories/refrigerators', '/categories/refrigerators', 'ACTIVE', true, 3, 3),
    ('Mandirs & Home Furniture', 'Carved Mandirs, Beds & Wardrobes', 'Craftsmanship, comfort & style built for generations', 'Carved Mandirs, Beds & Wardrobes', 'Craftsmanship, comfort & style built for generations', 'Images/image copy 58.png', 'Images/image copy 38.png', 'View Furniture', 'View Furniture', '/categories', '/categories', 'ACTIVE', true, 4, 4),
    ('Festive Offers & Warranty', 'Festive Offers & Brand Warranty', 'Zero-Cost EMI, instant exchange bonuses & free Surat delivery', 'Festive Offers & Brand Warranty', 'Zero-Cost EMI, instant exchange bonuses & free Surat delivery', 'Images/image copy 52.png', 'Images/image copy 41.png', 'View Offers', 'View Offers', '/offers', '/offers', 'ACTIVE', true, 5, 5)
) AS v(title, heading, subheading, subtitle, description, desktop_image_url, mobile_image_url, cta_text, button_text, cta_link, button_link, status, active, display_order, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM banners LIMIT 1);

-- ─── 11. Seed Gallery Items (only if gallery_items is empty) ─
INSERT INTO gallery_items (title, category, image_url, description, location_tag, featured, aspect_ratio, source, likes_count, sort_order)
SELECT * FROM (
  VALUES
    ('Shivam Electronics Jolva — Showroom Entrance & Displays', 'showroom', 'https://lh3.googleusercontent.com/gps-cs-s/ANWiy9RMh-IsqZ2nDU6W94_-_QES_yEIZJEsJzRga6Tr2wYM8Z1UfRJJfj0HSYdWp9OQvLlm3iVVJzJ2bQprW4_7wIYt1gX8_fF-p0v0Z0RW_4KUbKVFrlWvCmAAYs8j0tmrlmfP0vaZ=w1600', 'Verified photograph from our official Google Maps listing at Panchratna Complex, Kadodara - Bardoli Road, Jolva.', 'Official Google Maps Photo', true, 'landscape', 'GOOGLE_MAPS', 98, 1),
    ('4K QLED & OLED Smart Television Display Wall', 'televisions', 'Images/image copy 49.png', 'Experience side-by-side color accuracy and Dolby Atmos surround sound across 43", 55", 65", and 75" screens.', 'Audio-Visual Zone', true, 'landscape', 'STORE_CAMERA', 89, 2),
    ('Solid Teakwood Storage Bed & Bedroom Showcase', 'furniture', 'Images/image copy 59.png', 'Handcrafted king size wooden bed with hydraulic storage, paired with matching wardrobe and lounge chair.', 'Furniture Gallery, 1st Floor', true, 'landscape', 'STORE_CAMERA', 64, 3),
    ('French Door & Side-by-Side Smart Refrigerators', 'appliances', 'Images/image copy 50.png', 'Energy-efficient 5-star inverter refrigerators from LG, Samsung, Whirlpool, and Haier with instant showroom warranty.', 'Cooling Appliances Section', true, 'landscape', 'STORE_CAMERA', 62, 4),
    ('Front-Load & Top-Load Washing Machine Aisle', 'appliances', 'Images/image copy 34.png', 'Bosch, IFB, LG, and Samsung eco-bubble washing machines with free on-site demo and installation support.', 'Laundry Care Aisle', false, 'square', 'STORE_CAMERA', 37, 5),
    ('Designer Steel Almirahs & Multi-Door Wardrobes', 'furniture', 'Images/image copy 14.png', 'Heavy gauge powder-coated steel wardrobes with secure locker units and custom mirror placements.', 'Storage & Almirah Section', false, 'portrait', 'STORE_CAMERA', 29, 6),
    ('Handcrafted Sheesham Wood Temple / Mandir', 'furniture', 'Images/image copy 56.png', 'Artisanal carved home temples with drawer storage, bell accents, and moisture-resistant teak polish.', 'Sacred Living & Mandir Zone', true, 'square', 'STORE_CAMERA', 78, 7),
    ('Flagship Living Lounge & Home Entertainment Experience', 'showroom', 'Images/image copy 57.png', 'Complete home living concept combining smart 4K TV, appliances, and plush living room furniture.', 'Flagship Experience Suite', true, 'landscape', 'STORE_CAMERA', 95, 8),
    ('High-Wattage Party Speakers & Wireless Audio Demos', 'televisions', 'Images/image copy 46.png', 'Tower speakers with deep bass, karaoke mics, and RGB sync lights. Available for live testing before purchase.', 'Party Audio Station', false, 'square', 'STORE_CAMERA', 44, 9),
    ('Kitchen Appliances & Domestic Flour Mills', 'appliances', 'Images/image copy 23.png', 'Domestic gharghanti flour mills, gas stoves, and kitchen appliances ready for doorstep delivery.', 'Kitchen & Gharghanti Counter', false, 'landscape', 'STORE_CAMERA', 33, 10),
    ('Safe Padded Transport & Free Surat Delivery', 'deliveries', 'Images/image copy 37.png', 'Every appliance and furniture piece is double-cushioned and delivered safely to your doorstep in Jolva & Surat.', 'Dispatch & Logistics Bay', true, 'landscape', 'STORE_CAMERA', 66, 11)
) AS v(title, category, image_url, description, location_tag, featured, aspect_ratio, source, likes_count, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM gallery_items LIMIT 1);

-- ─── 12. Seed Offers (only if offers is empty) ──────────────
INSERT INTO offers (name, description, offer_type, discount_value, applicable_to, status, priority)
SELECT * FROM (
  VALUES
    ('Zero-Cost EMI & Exchange Festival', 'Instant paperless Bajaj Finserv & bank card EMI plus extra exchange bonus on 4K TVs, refrigerators, and washing machines.', 'PERCENTAGE', 15, 'ALL', 'ACTIVE', 10),
    ('Shaadi & New Home Combo Savings', 'Special bundle pricing when pairing bedroom furniture, steel almirah, refrigerator, and smart TV in one showroom visit.', 'FIXED', 10000, 'ALL', 'ACTIVE', 8),
    ('Free Jolva & Surat Delivery + Setup', 'Complimentary padded doorstep transport and on-site installation across Kadodara, Jolva, Bardoli, and Surat.', 'FIXED', 1500, 'ALL', 'ACTIVE', 6)
) AS v(name, description, offer_type, discount_value, applicable_to, status, priority)
WHERE NOT EXISTS (SELECT 1 FROM offers LIMIT 1);

-- ─── 13. Row Level Security Policies ────────────────────────
ALTER TABLE IF EXISTS media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS homepages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS purchase_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS navigation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS footer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS testimonials ENABLE ROW LEVEL SECURITY;

-- Helper check: safe even if rbac tables exist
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

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'media_assets','homepages','homepage_sections','gallery_items',
    'navigation_items','footer_links','social_links','faqs','testimonials'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Public read ' || t, t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admin manage ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT USING (true)', 'Public read ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', 'Admin manage ' || t, t);
  END LOOP;
END $$;

-- Newsletter: anyone can subscribe, admins manage
DROP POLICY IF EXISTS "Public subscribe newsletter" ON newsletter_subscribers;
DROP POLICY IF EXISTS "Admin manage newsletter" ON newsletter_subscribers;
CREATE POLICY "Public subscribe newsletter" ON newsletter_subscribers
  FOR INSERT TO anon, authenticated WITH CHECK (length(trim(email)) > 3);
CREATE POLICY "Admin manage newsletter" ON newsletter_subscribers
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Purchase tokens: customers can create & look up tokens; admins manage all
DROP POLICY IF EXISTS "Public create purchase token" ON purchase_tokens;
DROP POLICY IF EXISTS "Public read purchase token" ON purchase_tokens;
DROP POLICY IF EXISTS "Admin manage purchase tokens" ON purchase_tokens;
CREATE POLICY "Public create purchase token" ON purchase_tokens
  FOR INSERT TO anon, authenticated WITH CHECK (length(trim(token_code)) >= 4);
CREATE POLICY "Public read purchase token" ON purchase_tokens
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin manage purchase tokens" ON purchase_tokens
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- User carts: authenticated users manage their own cart row
DROP POLICY IF EXISTS "Users manage own cart" ON user_carts;
CREATE POLICY "Users manage own cart" ON user_carts
  FOR ALL TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);
