import StorefrontDataSection from '../components/StorefrontDataSection';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  PackageSearch,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  CheckCircle2,
} from 'lucide-react';
import { bannersApi, categoriesApi, productsApi } from '../services/electronicsApi';
import { homepageApi, newsletterApi } from '../services/cmsApi';
import { isSupabaseConfigured } from '../lib/supabase';
import ProductCard from '../components/ProductCard';
import type { Banner, Category, Product } from '../types/electronics';
import { resolvePublicImageUrl } from '../lib/publicImages';

type LandingSection = {
  id: string;
  type: string;
  title?: string;
  active?: boolean;
  enabled?: boolean;
  sort_order?: number;
  settings?: Record<string, any>;
  config?: Record<string, any>;
};

const sectionSettings = (section: LandingSection) => ({ ...section.settings, ...section.config });

const DEFAULT_LANDING_SECTIONS: LandingSection[] = [
  { id: 'default-announcement', type: 'announcement', title: 'Announcement', active: true, sort_order: 1, settings: { text: 'Free Surat delivery & installation · 0% Easy EMI at Jolva Showroom', link: '/offers' } },
  { id: 'default-hero', type: 'hero', title: 'Hero Slider', active: true, sort_order: 2, settings: { autoplay: true, interval: 5500 } },
  { id: 'default-categories', type: 'category_grid', title: 'Shop by Category', active: true, sort_order: 3, settings: { count: 8, label: 'Showroom Departments' } },
  { id: 'default-featured', type: 'featured_products', title: 'Featured Products', active: true, sort_order: 4, settings: { count: 8, label: 'Curated Highlights' } },
  { id: 'default-promo', type: 'promo_banner', title: 'Festival & Combo Offers', active: true, sort_order: 5, settings: { image: 'Images/image copy 54.png', link: '/offers', buttonText: 'Explore Offers & EMI' } },
  { id: 'default-new', type: 'new_arrivals', title: 'New Arrivals', active: true, sort_order: 6, settings: { count: 8, label: 'Fresh in Showroom' } },
  { id: 'default-benefits', type: 'benefits', title: 'Why Shop With Us', active: true, sort_order: 7, settings: {} },
  { id: 'default-newsletter', type: 'newsletter', title: 'Stay Updated', active: true, sort_order: 8, settings: { placeholder: 'Enter your email address' } },
];

const DEFAULT_LANDING_CATEGORIES: Category[] = [
  { id: 'televisions', name: 'Televisions', slug: 'televisions', description: 'Smart 4K televisions and home entertainment.', imageUrl: 'Images/image copy 20.png', bannerImageUrl: 'Images/image copy 49.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 1, createdAt: '', updatedAt: '' },
  { id: 'refrigerators-cooling', name: 'Refrigerators & Cooling', slug: 'refrigerators', description: 'Refrigerators, split ACs, air coolers and comfort products.', imageUrl: 'Images/image copy 53.png', bannerImageUrl: 'Images/image copy 50.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 2, createdAt: '', updatedAt: '' },
  { id: 'washing-machines', name: 'Washing Machines', slug: 'washing-machines', description: 'Front load, top load and everyday fabric care.', imageUrl: 'Images/image copy 34.png', bannerImageUrl: 'Images/image copy 50.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 3, createdAt: '', updatedAt: '' },
  { id: 'kitchen-flour-mills', name: 'Kitchen & Flour Mills', slug: 'kitchen-flour-mills', description: 'Flour mills, stoves and kitchen appliances.', imageUrl: 'Images/image copy 35.png', bannerImageUrl: 'Images/image copy 23.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 4, createdAt: '', updatedAt: '' },
  { id: 'beds-wardrobes', name: 'Beds & Wardrobes', slug: 'beds', description: 'Bedroom furniture, beds and wardrobes.', imageUrl: 'Images/image copy 19.png', bannerImageUrl: 'Images/image copy 59.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 5, createdAt: '', updatedAt: '' },
  { id: 'pooja-mandirs', name: 'Pooja Mandirs', slug: 'home-mandir', description: 'Sacred mandirs and devotional furniture.', imageUrl: 'Images/image copy 56.png', bannerImageUrl: 'Images/image copy 58.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 6, createdAt: '', updatedAt: '' },
  { id: 'tv-phones-dth', name: 'TV, Phones & DTH', slug: 'smartphones', description: 'Televisions, smartphones and connected entertainment.', imageUrl: 'Images/image copy 45.png', bannerImageUrl: 'Images/image copy 49.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 7, createdAt: '', updatedAt: '' },
  { id: 'tower-speakers-audio', name: 'Tower Speakers & Audio', slug: 'audio-speakers', description: 'Tower speakers, soundbars and home audio.', imageUrl: 'Images/image copy 46.png', bannerImageUrl: 'Images/image copy 47.png', status: 'ACTIVE', featured: true, showOnLanding: true, sortOrder: 8, createdAt: '', updatedAt: '' },
];

const DEFAULT_LANDING_SLIDES: Banner[] = [
  { id: 'default-living', title: 'Upgrade Your Living Space', heading: 'Complete Home Appliances & Furniture', subheading: 'Explore 4K Smart TVs, Inverter Cooling, Laundry & Handcrafted Furniture', desktopImageUrl: 'Images/image copy 57.png', mobileImageUrl: 'Images/image copy 4.png', ctaText: 'Shop Collection', ctaLink: '/products', status: 'ACTIVE', active: true, displayOrder: 1, sortOrder: 1, priority: 1, backgroundType: 'IMAGE', overlayOpacity: 0, createdAt: '', updatedAt: '' },
  { id: 'default-tvs', title: '4K Smart LED TVs', heading: '4K Smart LED TVs & Soundbars', subheading: 'Live theater experience at our Jolva showroom', desktopImageUrl: 'Images/image copy 49.png', mobileImageUrl: 'Images/image copy 18.png', ctaText: 'Explore TVs', ctaLink: '/categories/televisions', status: 'ACTIVE', active: true, displayOrder: 2, sortOrder: 2, priority: 2, backgroundType: 'IMAGE', overlayOpacity: 0, createdAt: '', updatedAt: '' },
  { id: 'default-cooling', title: 'Smart Cooling & Laundry', heading: 'Refrigerators & Front-Load Washers', subheading: 'Energy-efficient 5-Star inverter appliances with instant warranty', desktopImageUrl: 'Images/image copy 50.png', mobileImageUrl: 'Images/image copy 2.png', ctaText: 'Shop Appliances', ctaLink: '/categories/refrigerators', status: 'ACTIVE', active: true, displayOrder: 3, sortOrder: 3, priority: 3, backgroundType: 'IMAGE', overlayOpacity: 0, createdAt: '', updatedAt: '' },
  { id: 'default-furniture', title: 'Mandirs & Home Furniture', heading: 'Carved Mandirs, Beds & Wardrobes', subheading: 'Craftsmanship, comfort & style built for generations', desktopImageUrl: 'Images/image copy 58.png', mobileImageUrl: 'Images/image copy 38.png', ctaText: 'View Furniture', ctaLink: '/categories', status: 'ACTIVE', active: true, displayOrder: 4, sortOrder: 4, priority: 4, backgroundType: 'IMAGE', overlayOpacity: 0, createdAt: '', updatedAt: '' },
  { id: 'default-festive', title: 'Festive Offers & Warranty', heading: 'Festive Offers & Brand Warranty', subheading: 'Zero-Cost EMI, instant exchange bonuses & free Surat delivery', desktopImageUrl: 'Images/image copy 52.png', mobileImageUrl: 'Images/image copy 41.png', ctaText: 'View Offers', ctaLink: '/offers', status: 'ACTIVE', active: true, displayOrder: 5, sortOrder: 5, priority: 5, backgroundType: 'IMAGE', overlayOpacity: 0, createdAt: '', updatedAt: '' },
];

export default function ElectronicsHome() {
  const [sections, setSections] = useState<LandingSection[]>([]);
  const [slides, setSlides] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');

  useEffect(() => {
    let mounted = true;
    const configured = isSupabaseConfigured();
    Promise.all([
      homepageApi.getPublishedSections(),
      bannersApi.getAll({ activeOnly: true }),
      categoriesApi.getAll(),
      productsApi.getAll(),
    ]).then(([sectionResult, slideResult, categoryResult, productResult]) => {
      if (!mounted) return;
      if (sectionResult.success) {
        setSections(
          (sectionResult.data || [])
            .filter((section: any) => section.active !== false && section.enabled !== false)
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        );
      } else if (!configured) {
        setSections(DEFAULT_LANDING_SECTIONS);
      }

      if (slideResult.success) {
        setSlides(slideResult.data || []);
      } else if (!configured) {
        setSlides(DEFAULT_LANDING_SLIDES);
      }

      if (categoryResult.success) {
        setCategories(
          (categoryResult.data || []).filter(
            category => category.status === 'ACTIVE' && category.showOnLanding !== false
          )
        );
      } else if (!configured) {
        setCategories(DEFAULT_LANDING_CATEGORIES);
      }

      if (productResult.success) setProducts(productResult.data || []);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const scheduledSlides = useMemo(() => {
    const now = new Date();
    return slides
      .filter(
        slide =>
          slide.active !== false &&
          slide.status !== 'PAUSED' &&
          slide.status !== 'DRAFT' &&
          (!slide.startDate || new Date(slide.startDate) <= now) &&
          (!slide.endDate || new Date(slide.endDate) >= now)
      )
      .sort((a, b) => (a.sortOrder ?? a.displayOrder ?? 0) - (b.sortOrder ?? b.displayOrder ?? 0));
  }, [slides]);

  useEffect(() => {
    if (scheduledSlides.length < 2 || heroPaused) return;
    const timer = window.setInterval(() => {
      setSlideIndex(index => (index + 1) % scheduledSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [scheduledSlides.length, heroPaused]);

  useEffect(() => {
    if (slideIndex >= scheduledSlides.length) setSlideIndex(0);
  }, [scheduledSlides.length, slideIndex]);

  if (loading) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
          <span className="h-9 w-9 animate-spin rounded-full border-4 border-[var(--border-default)] border-t-[var(--action-primary)]" />
          <p className="text-sm font-bold">Loading showroom...</p>
        </div>
      </main>
    );
  }

  const activeSlide = scheduledSlides[slideIndex];

  const prevSlide = () => {
    if (!scheduledSlides.length) return;
    setSlideIndex(i => (i - 1 + scheduledSlides.length) % scheduledSlides.length);
  };

  const nextSlide = () => {
    if (!scheduledSlides.length) return;
    setSlideIndex(i => (i + 1) % scheduledSlides.length);
  };

  const renderSection = (section: LandingSection) => {
    const settingsForSection = sectionSettings(section);
    switch (section.type) {
      case 'announcement':
        return settingsForSection.text ? (
          <section className="border-b border-[var(--border-default)] bg-[var(--card-surface-alt)] text-[var(--text-primary)]">
            <Link
              to={settingsForSection.link || '/offers'}
              className="mx-auto flex min-h-9 max-w-[1280px] items-center justify-center gap-2 px-4 text-center text-xs font-bold hover:opacity-80 transition-opacity"
            >
              <Sparkles size={13} className="text-[var(--action-primary)] shrink-0" />
              <span>{settingsForSection.text}</span>
              <ArrowRight size={13} className="text-[var(--action-primary)] shrink-0" />
            </Link>
          </section>
        ) : null;

      case 'hero':
        if (!activeSlide) {
          return (
            <section className="mx-auto max-w-[1280px] px-4 py-8">
              <div className="grid min-h-[380px] place-items-center rounded-[var(--se-radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card-muted)]">
                <div className="text-center">
                  <PackageSearch className="mx-auto mb-3 text-[var(--text-muted)]" />
                  <p className="font-bold">{section.title || 'Hero'}</p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">No active hero slides are scheduled.</p>
                </div>
              </div>
            </section>
          );
        }
        return (
          <section
            className="mx-auto max-w-[1280px] px-4 pt-5 pb-4 sm:pt-8 sm:pb-6"
            aria-label={activeSlide.heading || activeSlide.title}
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
          >
            <div
              className="relative aspect-[16/10] sm:aspect-[16/9] overflow-hidden rounded-[var(--se-radius-lg)] border shadow-medium bg-[var(--surface-card-muted)]"
              style={{ borderColor: 'var(--border-default)' }}
            >
              {activeSlide.desktopImageUrl || activeSlide.mobileImageUrl ? (
                <picture>
                  {activeSlide.mobileImageUrl && (
                    <source
                      media="(max-width: 640px)"
                      srcSet={resolvePublicImageUrl(activeSlide.mobileImageUrl)}
                    />
                  )}
                  <img
                    src={resolvePublicImageUrl(activeSlide.desktopImageUrl || activeSlide.mobileImageUrl)}
                    alt={activeSlide.heading || activeSlide.title}
                    className="h-full w-full object-contain sm:object-cover"
                    loading="eager"

                  />
                </picture>
              ) : (
                <div className="grid h-full place-items-center text-sm text-[var(--text-muted)]">
                  Missing hero image
                </div>
              )}

              {/* Prev / Next Navigation Controls */}
              {scheduledSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass-pill flex items-center justify-center shadow-md hover:scale-105 transition-transform cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass-pill flex items-center justify-center shadow-md hover:scale-105 transition-transform cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}

              {/* Compact Bottom Action Bar (leaves poster artwork unobstructed) */}
              <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 flex flex-wrap items-center justify-between gap-3">
                <div className="glass-pill rounded-xl px-3 py-2 flex items-center gap-2 shadow-md max-w-full">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold truncate" style={{ color: 'var(--text-primary)' }}>
                      {activeSlide.heading || activeSlide.title}
                    </p>
                  </div>
                  {activeSlide.ctaText && (
                    <Link
                      to={activeSlide.ctaLink || '/categories'}
                      className="btn btn-primary py-1.5 px-3.5 text-[11px] sm:text-xs shrink-0"
                    >
                      <span>{activeSlide.ctaText}</span>
                      <ArrowRight size={13} />
                    </Link>
                  )}
                </div>

                {scheduledSlides.length > 1 && (
                  <div
                    className="glass-pill px-3 py-2 rounded-full flex items-center gap-1.5 shadow-sm"
                    role="tablist"
                    aria-label="Hero slides"
                  >
                    {scheduledSlides.map((slide, index) => (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={slideIndex === index}
                        aria-label={`Show ${slide.heading || slide.title}`}
                        onClick={() => setSlideIndex(index)}
                        className="h-2 rounded-full transition-all cursor-pointer"
                        style={{
                          width: slideIndex === index ? '24px' : '8px',
                          backgroundColor:
                            slideIndex === index
                              ? 'var(--action-primary, #9E2A0B)'
                              : 'color-mix(in srgb, var(--text-primary, #3B1004) 28%, transparent)',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Showroom Trust Strip */}
            <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {[
                { icon: Store, title: 'Jolva Flagship Showroom', sub: 'Live in-store appliance demo' },
                { icon: CreditCard, title: '0% Easy EMI', sub: 'Instant Bajaj & bank finance' },
                { icon: Truck, title: 'Free Surat Delivery', sub: '24–48 hr home installation' },
                { icon: ShieldCheck, title: '100% Genuine Brands', sub: 'Official GST bill & warranty' },
              ].map(badge => (
                <div
                  key={badge.title}
                  className="flex items-center gap-3 px-2.5 sm:px-4 py-3 rounded-xl border shadow-2xs"
                  style={{
                    backgroundColor: 'var(--surface-card)',
                    borderColor: 'var(--border-default)',
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--card-surface-alt)', color: 'var(--action-primary)' }}
                  >
                    <badge.icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{badge.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">{badge.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'category_grid':
      case 'categories':
      case 'collection_grid': {
        const count = Number(settingsForSection.count || categories.length);
        const visibleCategories = categories.slice(0, count);
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <SectionHeading
              title={section.title || settingsForSection.heading || 'Shop by Category'}
              label={settingsForSection.label || 'Departments'}
              actionHref="/categories"
              actionLabel="All Collections"
            />
            {visibleCategories.length ? (
              <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
                {visibleCategories.map(category => (
                  <Link
                    key={category.id}
                    to={`/category/${category.slug}`}
                    className="group overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] shadow-2xs hover:shadow-medium hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-square overflow-hidden bg-[var(--surface-card-muted)]">
                      {category.imageUrl ? (
                        <img
                          src={resolvePublicImageUrl(category.imageUrl)}
                          alt={category.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <MissingImage label={category.name} />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 p-2.5 sm:p-4">
                      <h3 className="font-display text-sm sm:text-xl font-bold break-words">{category.name}</h3>
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5"
                        style={{ backgroundColor: 'var(--card-surface-alt)', color: 'var(--action-primary)' }}
                      >
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="No categories on landing" />
            )}
          </section>
        );
      }

      case 'featured_products': {
        const count = Number(settingsForSection.count || 8);
        const featured = products.filter(product => product.featured || product.popular).slice(0, count);
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <SectionHeading
              title={section.title || settingsForSection.heading || 'Featured Products'}
              label={settingsForSection.label || 'Curated Picks'}
              actionHref="/products"
              actionLabel="Browse Catalogue"
            />
            {featured.length ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {featured.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState title="No featured products" />
            )}
          </section>
        );
      }

      case 'new_arrivals': {
        const count = Number(settingsForSection.count || 8);
        const arrivals = products.filter(product => product.newArrival).slice(0, count);
        return (
          <section className="border-y border-[var(--border-default)] bg-[var(--surface-card-muted)]/60">
            <div className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
              <SectionHeading
                title={section.title || settingsForSection.heading || 'New Arrivals'}
                label={settingsForSection.label || 'Fresh Stock'}
                actionHref="/products"
                actionLabel="View All New"
              />
              {arrivals.length ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                  {arrivals.map(product => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <EmptyState title="No new arrivals" />
              )}
            </div>
          </section>
        );
      }

      case 'promo_banner': {
        const primaryPromo = resolvePublicImageUrl(
          settingsForSection.image || settingsForSection.backgroundImage?.url || 'Images/image copy 54.png'
        );
        const warrantySpotlight = resolvePublicImageUrl('Images/image copy 55.png');
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Link
                to={settingsForSection.link || '/offers'}
                className="group relative overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] shadow-soft hover:shadow-medium transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={primaryPromo}
                    alt={settingsForSection.heading || section.title || 'Easy EMI & Exchange Offer'}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex items-center justify-between gap-4 border-t border-[var(--border-default)]">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl">{section.title || 'Easy EMI & Exchange Offers'}</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {settingsForSection.description || 'Instant paperless Bajaj Finserv & upgrade exchange bonus'}
                    </p>
                  </div>
                  <span className="btn btn-primary py-2 px-4 text-xs shrink-0">
                    {settingsForSection.buttonText || 'View Offers'} <ArrowRight size={14} />
                  </span>
                </div>
              </Link>

              <Link
                to="/contact?tab=booking"
                className="group relative overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] shadow-soft hover:shadow-medium transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={warrantySpotlight}
                    alt="Genuine Brand Warranty & Extended Protection"
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex items-center justify-between gap-4 border-t border-[var(--border-default)]">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl">100% Genuine Brand Warranty</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Authorized dealer assurance + book a live showroom demo
                    </p>
                  </div>
                  <span className="btn btn-outline py-2 px-4 text-xs shrink-0">
                    Book Visit <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            </div>
          </section>
        );
      }

      case 'benefits':
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <SectionHeading title={section.title || settingsForSection.heading || 'Why Shop With Us'} label="The Shivam Promise" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Store, title: 'Local Showroom', text: 'Inspect TVs, appliances & wood finish in person at Jolva.' },
                { icon: CreditCard, title: 'Easy Zero-Cost EMI', text: 'Flexible Bajaj Finserv, HDB & credit card plans.' },
                { icon: Truck, title: 'Free Surat Delivery', text: 'Safe padded transport and setup in 24–48 hours.' },
                { icon: ShieldCheck, title: 'Brand Support', text: 'Official manufacturer warranty & service guidance.' },
              ].map(item => (
                <article
                  key={item.title}
                  className="rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 shadow-2xs"
                >
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4"
                    style={{ backgroundColor: 'var(--card-surface-alt)', color: 'var(--action-primary)' }}
                  >
                    <item.icon size={22} />
                  </div>
                  <h3 className="font-bold text-base">{item.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">{item.text}</p>
                </article>
              ))}
            </div>
          </section>
        );

      case 'newsletter':
        return (
          <section className="bg-[var(--surface-dark)] text-[var(--text-on-dark)]">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 py-12 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
                  Festive Deals &amp; Combo Alerts
                </p>
                <h2 className="font-display text-3xl">{section.title || settingsForSection.heading || 'Stay updated'}</h2>
              </div>
              {newsletterDone ? (
                <div className="flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-5 py-3 text-xs font-bold text-emerald-200">
                  <CheckCircle2 size={16} />
                  <span>Subscribed! We&apos;ll notify you about upcoming festive showroom offers.</span>
                </div>
              ) : (
                <form
                  className="flex w-full max-w-lg flex-col gap-2"
                  onSubmit={async event => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const email = new FormData(form).get('email');
                    if (typeof email === 'string' && email.trim()) {
                      setNewsletterSubmitting(true);
                      setNewsletterError('');
                      const res = await newsletterApi.subscribe(email.trim());
                      setNewsletterSubmitting(false);
                      if (res.success) {
                        form.reset();
                        setNewsletterDone(true);
                      } else {
                        setNewsletterError(res.error || 'Subscription failed. Please try again.');
                      }
                    }
                  }}
                >
                  <div className="flex w-full gap-2">
                    <input
                      name="email"
                      type="email"
                      required
                      disabled={newsletterSubmitting}
                      placeholder={settingsForSection.placeholder || 'Email address'}
                      className="input min-w-0 flex-1"
                      aria-label="Email address"
                    />
                    <button type="submit" disabled={newsletterSubmitting} className="btn btn-accent shrink-0">
                      {newsletterSubmitting ? 'Saving...' : 'Subscribe'}
                    </button>
                  </div>
                  {newsletterError && (
                    <p className="text-xs font-medium text-rose-300" role="alert">
                      {newsletterError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </section>
        );

      case 'brands':
      case 'faqs':
      case 'testimonials':
      case 'festival_promotions':
        return <StorefrontDataSection kind={section.type} title={section.title || settingsForSection.heading || section.type.replace(/_/g,' ')} />;
      case 'contact':
        return <section className="mx-auto max-w-[1280px] px-4 py-8"><div className="rounded-xl p-6 border bg-[var(--surface-card)]"><h2 className="font-display text-2xl">{section.title || 'Visit the showroom'}</h2><Link to="/contact" className="btn btn-primary mt-4">Contact & directions</Link></div></section>;
      case 'footer':
        return null;
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen">
      {sections.length ? (
        sections.map(section => <div key={section.id}>{renderSection(section)}</div>)
      ) : (
        <div className="mx-auto max-w-[1280px] px-4 py-12">
          <EmptyState title="Landing page is not configured" />
        </div>
      )}
    </main>
  );
}

function SectionHeading({
  title,
  label,
  actionHref,
  actionLabel,
}: {
  title: string;
  label?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {label && (
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--action-primary)]">
            {label}
          </p>
        )}
        <h2 className="font-display text-3xl sm:text-5xl leading-none">{title}</h2>
      </div>
      {actionHref && actionLabel && (
        <Link
          to={actionHref}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] text-xs font-bold hover:border-[var(--action-primary)] transition-colors"
        >
          <span>{actionLabel}</span>
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

function MissingImage({ label }: { label: string }) {
  return (
    <div className="grid h-full place-items-center p-4 text-center text-xs text-[var(--text-muted)]">
      {label}
    </div>
  );
}

function EmptyState({ title }: { title: string }) {
  return (
    <div className="rounded-[var(--se-radius-md)] border border-dashed border-[var(--border-default)] bg-[var(--surface-card)] px-5 py-12 text-center">
      <p className="font-bold">{title}</p>
      <p className="mt-1 text-sm text-[var(--text-muted)]">Check the admin content controls.</p>
    </div>
  );
}
