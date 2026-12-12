const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function readEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return {};
  return Object.fromEntries(
    fs.readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .filter(line => line.includes('='))
      .map(line => {
        const index = line.indexOf('=');
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, '$2')];
      })
  );
}

const env = readEnv();
const url = env.VITE_SUPABASE_URL;
const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = env.VITE_SUPABASE_ANON_KEY;

if (!url || (!secretKey && !anonKey) || url.includes('placeholder')) {
  console.error('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or a server-only service role key) before seeding.');
  process.exit(1);
}

const supabase = createClient(url, secretKey || anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function pngDimensions(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (buffer.length < 24 || buffer.toString('ascii', 1, 4) !== 'PNG') return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

const imageDescriptions = {
  'projectLogo.png': ['logo', 'Shivam Electronics official crest logo'],
  'image.png': ['logo', 'Square Shivam Electronics house emblem'],
  'image copy.png': ['logo', 'Shivam Electronics wide showroom logo'],
  'image copy 49.png': ['hero', '4K Smart LED TVs showcase banner'],
  'image copy 50.png': ['hero', 'Smart Cooling and Laundry hero banner'],
  'image copy 51.png': ['hero', 'Mandir and Home Furniture hero banner'],
  'image copy 52.png': ['hero', 'Festive Offers and Warranty hero banner'],
  'image copy 53.png': ['category', 'ACs and Air Coolers category card'],
  'image copy 54.png': ['promo', 'Easy EMI and Exchange Offer promo banner'],
  'image copy 55.png': ['promo', 'Genuine Brand Warranty assurance banner'],
  'image copy 56.png': ['category', 'Wooden Mandirs category card'],
  'image copy 57.png': ['hero', 'Upgrade Your Living Space hero banner'],
  'image copy 58.png': ['hero', 'Mandirs and Furniture craftsmanship banner'],
  'image copy 59.png': ['hero', 'Bedroom and Living beds and wardrobes banner'],
  'image copy 60.png': ['hero', 'Trusted Since Day One genuine brands banner'],
  'image copy 2.png': ['category', 'Smart washing and laundry campaign'],
  'image copy 3.png': ['promo', 'Home comfort furniture and appliance campaign'],
  'image copy 4.png': ['promo', 'Complete home appliance and furniture campaign'],
  'image copy 5.png': ['category', 'Sacred pooja space creative'],
  'image copy 6.png': ['category', 'Divine Grace pooja mandir creative'],
  'image copy 7.png': ['category', 'Peaceful Devotion pooja mandir creative'],
  'image copy 8.png': ['category', 'Divine Collection pooja mandir creative'],
  'image copy 9.png': ['category', 'Fresh flour mill and kitchen creative'],
  'image copy 10.png': ['category', 'Fresh cooling and BLDC comfort campaign'],
  'image copy 11.png': ['category', 'Power Breeze pedestal fan campaign'],
  'image copy 12.png': ['category', 'Stay Cool air comfort campaign'],
  'image copy 13.png': ['category', 'Steel Elegance refrigerator and storage creative'],
  'image copy 14.png': ['category', 'Smart storage steel almirah creative'],
  'image copy 15.png': ['hero', 'Complete home living wide showroom banner'],
  'image copy 16.png': ['category', 'Home upgrade furniture and appliance banner'],
  'image copy 17.png': ['category', 'Room goals bedroom furniture creative'],
  'image copy 18.png': ['category', 'TV and smartphones campaign'],
  'image copy 19.png': ['category', 'Home furniture bedroom showcase'],
  'image copy 20.png': ['category', 'TV and phones entertainment banner'],
  'image copy 21.png': ['hero', 'Trusted Shivam Electronics showroom'],
  'image copy 22.png': ['category', 'Living, cooling and home comfort banner'],
  'image copy 23.png': ['category', 'Kitchen and flour mill zone'],
  'image copy 24.png': ['category', 'Smart technology for home with TV and furniture'],
  'image copy 25.png': ['category', 'Bedroom and sacred space furniture combo'],
  'image copy 26.png': ['hero', 'Wedding and new home furniture combo'],
  'image copy 27.png': ['category', 'Everyday appliances showcase'],
  'image copy 28.png': ['category', 'Entertain in style sound and TV collection'],
  'image copy 29.png': ['category', 'Warmth and storage bedroom furniture creative'],
  'image copy 30.png': ['promo', 'Easy EMI and free Surat delivery campaign'],
  'image copy 31.png': ['hero', 'Shivam showroom living room banner'],
  'image copy 32.png': ['promo', 'Shaadi and home furniture combo'],
  'image copy 33.png': ['category', 'Refrigerators and cooling products'],
  'image copy 34.png': ['category', 'Washing and laundry appliances'],
  'image copy 35.png': ['category', 'Stoves and flour mill kitchen zone'],
  'image copy 36.png': ['category', 'Duplicate of stoves and flour mill kitchen zone'],
  'image copy 37.png': ['promo', 'Free home delivery and installation'],
  'image copy 38.png': ['category', 'Sacred mandir vertical creative'],
  'image copy 39.png': ['category', 'Pooja mandirs collection'],
  'image copy 40.png': ['category', 'Home and mandirs furniture banner'],
  'image copy 41.png': ['promo', 'Festive mega offer campaign'],
  'image copy 42.png': ['promo', 'Festive specials appliance offer'],
  'image copy 43.png': ['hero', 'Festive mega offer wide campaign'],
  'image copy 44.png': ['hero', 'Grand festive sale wide campaign'],
  'image copy 45.png': ['category', 'Next generation smartphones campaign'],
  'image copy 46.png': ['category', 'Tower speakers collection'],
  'image copy 47.png': ['category', 'Sound bars and home audio collection'],
  'image copy 48.png': ['category', 'Home audio collection banner'],
};

const categorySeeds = [
  { name: 'Televisions', slug: 'televisions', description: 'Smart 4K televisions and home entertainment.', sortOrder: 1, card: 'Images/image copy 20.png', banner: 'Images/image copy 24.png' },
  { name: 'Refrigerators & Cooling', slug: 'refrigerators-cooling', description: 'Refrigerators, split ACs, air coolers and comfort appliances.', sortOrder: 2, card: 'Images/image copy 33.png', banner: 'Images/image copy 22.png' },
  { name: 'Washing Machines', slug: 'washing-machines', description: 'Front load, top load and semi-automatic washing machines.', sortOrder: 3, card: 'Images/image copy 34.png', banner: 'Images/image copy 2.png' },
  { name: 'Kitchen & Flour Mills', slug: 'kitchen-flour-mills', description: 'Domestic flour mills, stoves and everyday kitchen appliances.', sortOrder: 4, card: 'Images/image copy 23.png', banner: 'Images/image copy 35.png' },
  { name: 'Beds & Wardrobes', slug: 'beds-wardrobes', description: 'Beds, wardrobes, storage and complete bedroom furniture.', sortOrder: 5, card: 'Images/image copy 19.png', banner: 'Images/image copy 29.png' },
  { name: 'Pooja Mandirs', slug: 'pooja-mandirs', description: 'Home mandirs and sacred furniture for every prayer space.', sortOrder: 6, card: 'Images/image copy 39.png', banner: 'Images/image copy 40.png' },
  { name: 'TV, Phones & DTH', slug: 'tv-phones-dth', description: 'Televisions, smartphones and connected home entertainment.', sortOrder: 7, card: 'Images/image copy 18.png', banner: 'Images/image copy 20.png' },
  { name: 'Tower Speakers & Audio', slug: 'tower-speakers-audio', description: 'Tower speakers, soundbars and party audio systems.', sortOrder: 8, card: 'Images/image copy 46.png', banner: 'Images/image copy 47.png' },
];

const slideSeeds = [
  { title: 'Trusted Showroom', heading: 'Complete Home Living', subheading: 'Appliances and furniture for modern Surat homes', desktop: 'Images/image copy 21.png', mobile: 'Images/image copy 15.png', buttonText: 'Explore categories', buttonLink: '#/categories', order: 1 },
  { title: 'Festive Mega Offer', heading: 'Festive Mega Offer', subheading: 'Seasonal offers across appliances and furniture', desktop: 'Images/image copy 43.png', mobile: 'Images/image copy 41.png', buttonText: 'View offers', buttonLink: '#/offers', order: 2 },
  { title: 'Shaadi & Home Combo', heading: 'Shaadi & Home Combo', subheading: 'Build a complete home with coordinated bundles', desktop: 'Images/image copy 32.png', mobile: 'Images/image copy 26.png', buttonText: 'Ask for combo prices', buttonLink: '#/offers', order: 3 },
  { title: 'Easy EMI & Free Delivery', heading: 'Easy EMI & Free Surat Delivery', subheading: 'Flexible payments and installation across Surat', desktop: 'Images/image copy 30.png', mobile: 'Images/image copy 37.png', buttonText: 'See easy EMI', buttonLink: '#/offers', order: 4 },
];

async function upsertCategory(category) {
  const payload = {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image_url: category.card,
    banner_image_url: category.banner,
    show_on_landing: true,
    status: 'ACTIVE',
    featured: true,
    sort_order: category.sortOrder,
  };
  const { error } = await supabase.from('categories').upsert(payload, { onConflict: 'slug' });
  if (error) throw new Error(`Category ${category.slug}: ${error.message}`);
}

async function seed() {
  console.log('Seeding Shivam storefront content...');

  const imageDir = path.resolve(process.cwd(), 'public', 'Images');
  const seenHashes = new Set();
  let mediaCount = 0;

  for (const fileName of Object.keys(imageDescriptions).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
    const filePath = path.join(imageDir, fileName);
    if (!fs.existsSync(filePath)) continue;

    const bytes = fs.readFileSync(filePath);
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    if (seenHashes.has(hash)) {
      console.log(`Skipped exact duplicate: ${fileName}`);
      continue;
    }
    seenHashes.add(hash);

    const dimensions = pngDimensions(filePath);
    const [type, description] = imageDescriptions[fileName];
    const payload = {
      source_type: 'URL',
      type,
      url: `Images/${encodeURI(fileName)}`,
      alt_text: description,
      name: fileName,
      mime_type: 'image/png',
      width: dimensions?.width,
      height: dimensions?.height,
      file_size: bytes.length,
    };
    const { error } = await supabase.from('media_assets').upsert(payload, { onConflict: 'url' });
    if (error) throw new Error(`Media ${fileName}: ${error.message}`);
    mediaCount += 1;
  }

  for (const category of categorySeeds) await upsertCategory(category);

  for (const slide of slideSeeds) {
    const payload = {
      title: slide.title,
      heading: slide.heading,
      subheading: slide.subheading,
      subtitle: slide.subheading,
      description: slide.subheading,
      desktop_image_url: slide.desktop,
      mobile_image_url: slide.mobile,
      cta_text: slide.buttonText,
      button_text: slide.buttonText,
      cta_link: slide.buttonLink,
      button_link: slide.buttonLink,
      status: 'ACTIVE',
      active: true,
      sort_order: slide.order,
      display_order: slide.order,
      priority: slide.order,
    };
    const { error } = await supabase.from('banners').upsert(payload, { onConflict: 'title' });
    if (error) throw new Error(`Hero slide ${slide.title}: ${error.message}`);
  }

  const { data: homepage, error: homepageError } = await supabase
    .from('homepages')
    .upsert({ name: 'Main Homepage', status: 'published' }, { onConflict: 'name' })
    .select('id')
    .single();
  if (homepageError) throw new Error(`Homepage: ${homepageError.message}`);

  const sections = [
    ['announcement', 'Announcement Bar', { text: 'Free Surat delivery and installation', link: '#/offers' }],
    ['hero', 'Hero Slider', { autoplay: true, interval: 5500 }],
    ['category_grid', 'Shop by Category', { columnsDesktop: 4, columnsMobile: 2 }],
    ['featured_products', 'Featured Products', { count: 8, source: 'featured' }],
    ['new_arrivals', 'New Arrivals', { count: 8, source: 'new_arrival' }],
    ['promo_banner', 'Festival & Combo Offers', { image: 'Images/image copy 44.png', link: '#/offers' }],
    ['benefits', 'Why Shop With Us', {}],
    ['newsletter', 'Newsletter', { placeholder: 'Enter your email address' }],
    ['footer', 'Footer', { footerText: 'Appliances & Furniture • Surat' }],
  ];

  for (let index = 0; index < sections.length; index += 1) {
    const [type, title, settings] = sections[index];
    const payload = {
      homepage_id: homepage.id,
      type,
      title,
      settings,
      config: settings,
      enabled: true,
      active: true,
      sort_order: index,
    };
    const { error } = await supabase
      .from('homepage_sections')
      .upsert(payload, { onConflict: 'homepage_id,type' });
    if (error) throw new Error(`Landing section ${type}: ${error.message}`);
  }

  console.log(`Seed complete: ${mediaCount} unique media assets, ${categorySeeds.length} categories, ${slideSeeds.length} hero slides, ${sections.length} landing sections.`);
}

seed().catch(error => {
  console.error(error.message);
  process.exit(1);
});
