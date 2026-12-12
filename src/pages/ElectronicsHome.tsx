import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, CreditCard, Store, PackageSearch } from 'lucide-react';
import { bannersApi, categoriesApi, productsApi } from '../services/electronicsApi';
import { homepageApi } from '../services/cmsApi';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import ProductCard from '../components/ProductCard';
import type { Banner, Category, Product } from '../types/electronics';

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

const sectionSettings = (section: LandingSection) => section.settings || section.config || {};

export default function ElectronicsHome() {
  const { settings } = useSiteSettings();
  const [sections, setSections] = useState<LandingSection[]>([]);
  const [slides, setSlides] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      homepageApi.getActive(),
      homepageApi.getAllSections(),
      bannersApi.getAll(),
      categoriesApi.getAll(),
      productsApi.getAll(),
    ]).then(([homepage, sectionResult, slideResult, categoryResult, productResult]) => {
      if (!mounted) return;
      if (sectionResult.success && sectionResult.data?.length) {
        setSections(
          sectionResult.data
            .filter((section: any) => section.active !== false && section.enabled !== false)
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        );
      } else if (homepage.success) {
        setSections([]);
      }
      if (slideResult.success) setSlides(slideResult.data || []);
      if (categoryResult.success) setCategories((categoryResult.data || []).filter(category =>
        category.status === 'ACTIVE' && category.showOnLanding !== false
      ));
      if (productResult.success) setProducts(productResult.data || []);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  const scheduledSlides = useMemo(() => {
    const now = new Date();
    return slides.filter(slide =>
      slide.active !== false &&
      slide.status !== 'PAUSED' &&
      slide.status !== 'DRAFT' &&
      (!slide.startDate || new Date(slide.startDate) <= now) &&
      (!slide.endDate || new Date(slide.endDate) >= now)
    ).sort((a, b) => (a.sortOrder ?? a.displayOrder ?? 0) - (b.sortOrder ?? b.displayOrder ?? 0));
  }, [slides]);

  useEffect(() => {
    if (scheduledSlides.length < 2) return;
    const timer = window.setInterval(() => {
      setSlideIndex(index => (index + 1) % scheduledSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [scheduledSlides.length]);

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

  const renderSection = (section: LandingSection) => {
    const settingsForSection = sectionSettings(section);
    switch (section.type) {
      case 'announcement':
        return settingsForSection.text ? (
          <section className="border-b border-[var(--border-default)] bg-[var(--surface-dark)] text-[var(--text-on-dark)]">
            <Link to={settingsForSection.link || '/offers'} className="mx-auto flex min-h-10 max-w-[1280px] items-center justify-center px-4 text-center text-xs font-bold">
              {settingsForSection.text}
            </Link>
          </section>
        ) : null;

      case 'hero':
        if (!activeSlide) {
          return (
            <section className="mx-auto max-w-[1280px] px-4 py-10">
              <div className="grid min-h-[420px] place-items-center rounded-[var(--se-radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card-muted)]">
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
          <section className="mx-auto max-w-[1280px] px-4 py-6 sm:py-10" aria-label={activeSlide.heading || activeSlide.title}>
            <div className="relative aspect-[16/9] min-h-[390px] overflow-hidden rounded-[var(--se-radius-lg)] bg-[var(--surface-card-muted)] sm:min-h-0">
              {activeSlide.desktopImageUrl || activeSlide.mobileImageUrl ? (
                <picture>
                  {activeSlide.mobileImageUrl && <source media="(max-width: 640px)" srcSet={activeSlide.mobileImageUrl} />}
                  <img
                    src={activeSlide.desktopImageUrl || activeSlide.mobileImageUrl}
                    alt={activeSlide.heading || activeSlide.title}
                    className="h-full w-full object-cover"
                    loading={slideIndex === 0 ? 'eager' : 'lazy'}
                    fetchPriority={slideIndex === 0 ? 'high' : 'auto'}
                    onError={event => { event.currentTarget.style.display = 'none'; }}
                  />
                </picture>
              ) : (
                <div className="grid h-full place-items-center text-sm text-[var(--text-muted)]">Missing hero image</div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[var(--surface-dark)]/80 via-[var(--surface-dark)]/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 max-w-xl p-6 text-[var(--text-on-dark)] sm:p-10">
                <h1 className="font-display text-4xl leading-none sm:text-6xl">{activeSlide.heading || activeSlide.title}</h1>
                {(activeSlide.subheading || activeSlide.subtitle) && (
                  <p className="mt-4 max-w-lg text-sm sm:text-base">{activeSlide.subheading || activeSlide.subtitle}</p>
                )}
                {activeSlide.ctaText && (
                  <Link to={activeSlide.ctaLink || '/categories'} className="btn btn-accent mt-6">
                    {activeSlide.ctaText} <ArrowRight size={15} />
                  </Link>
                )}
              </div>
              {scheduledSlides.length > 1 && (
                <div className="absolute bottom-5 right-5 flex gap-2" role="tablist" aria-label="Hero slides">
                  {scheduledSlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={slideIndex === index}
                      aria-label={`Show ${slide.heading || slide.title}`}
                      onClick={() => setSlideIndex(index)}
                      className={`h-2 rounded-full transition-all ${slideIndex === index ? 'w-8 bg-[var(--se-cream)]' : 'w-2 bg-white/60'}`}
                    />
                  ))}
                </div>
              )}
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
            <SectionHeading title={section.title || settingsForSection.heading || 'Shop by Category'} label={settingsForSection.label} />
            {visibleCategories.length ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {visibleCategories.map(category => (
                  <Link key={category.id} to={`/category/${category.slug}`} className="group overflow-hidden rounded-[var(--se-radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)]">
                    <div className="aspect-[4/3] overflow-hidden bg-[var(--surface-card-muted)]">
                      {category.imageUrl ? (
                        <img src={category.imageUrl} alt={category.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                      ) : (
                        <MissingImage label={category.name} />
                      )}
                    </div>
                    <div className="flex items-center justify-between p-4">
                      <h3 className="font-display text-lg sm:text-xl">{category.name}</h3>
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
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
            <SectionHeading title={section.title || settingsForSection.heading || 'Featured Products'} label={settingsForSection.label} />
            {featured.length ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{featured.map(product => <ProductCard key={product.id} product={product} />)}</div>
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
          <section className="border-y border-[var(--border-default)] bg-[var(--surface-card-muted)]">
            <div className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
              <SectionHeading title={section.title || settingsForSection.heading || 'New Arrivals'} label={settingsForSection.label} />
              {arrivals.length ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{arrivals.map(product => <ProductCard key={product.id} product={product} />)}</div>
              ) : (
                <EmptyState title="No new arrivals" />
              )}
            </div>
          </section>
        );
      }

      case 'promo_banner': {
        const image = settingsForSection.image || settingsForSection.backgroundImage?.url;
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <div className="relative min-h-[300px] overflow-hidden rounded-[var(--se-radius-lg)] bg-[var(--surface-dark)]">
              {image ? (
                <img src={image} alt={settingsForSection.heading || section.title || 'Promotional offer'} loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-75" />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-sm text-[var(--text-on-dark)]/60">Missing promotion image</div>
              )}
              <div className="absolute inset-0 flex items-end p-6 sm:p-10">
                <div className="max-w-xl text-[var(--text-on-dark)]">
                  <h2 className="font-display text-4xl sm:text-5xl">{section.title || settingsForSection.heading}</h2>
                  {settingsForSection.description && <p className="mt-3">{settingsForSection.description}</p>}
                  {settingsForSection.link && (
                    <Link to={settingsForSection.link} className="btn btn-accent mt-5">{settingsForSection.buttonText || 'View offers'} <ArrowRight size={15} /></Link>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'benefits':
        return (
          <section className="mx-auto max-w-[1280px] px-4 py-[var(--se-space-section)]">
            <SectionHeading title={section.title || settingsForSection.heading || 'Why shop with us'} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[{ icon: Store, title: 'Local showroom', text: 'See products in person' }, { icon: CreditCard, title: 'Easy EMI', text: 'Flexible payment options' }, { icon: Truck, title: 'Surat delivery', text: 'Home delivery and installation' }, { icon: ShieldCheck, title: 'Brand support', text: 'Warranty and after-sales guidance' }].map(item => (
                <article key={item.title} className="rounded-[var(--se-radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
                  <item.icon size={24} className="mb-4 text-[var(--action-primary)]" />
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">{item.text}</p>
                </article>
              ))}
            </div>
          </section>
        );

      case 'newsletter':
        return (
          <section className="bg-[var(--surface-dark)] text-[var(--text-on-dark)]">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-3xl">{section.title || settingsForSection.heading || 'Stay updated'}</h2>
              </div>
              <form className="flex w-full max-w-lg gap-2" onSubmit={event => {
                event.preventDefault();
                const form = event.currentTarget;
                const email = new FormData(form).get('email');
                if (typeof email === 'string' && email) {
                  const saved = JSON.parse(localStorage.getItem('shivam_newsletter_signups') || '[]');
                  localStorage.setItem('shivam_newsletter_signups', JSON.stringify([...saved.filter((item: string) => item !== email), email]));
                  form.reset();
                }
              }}>
                <input name="email" type="email" required placeholder={settingsForSection.placeholder || 'Email address'} className="input min-w-0 flex-1" aria-label="Email address" />
                <button type="submit" className="btn btn-accent shrink-0">Submit</button>
              </form>
            </div>
          </section>
        );

      case 'footer':
      case 'contact':
        return null;
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen">
      {sections.length ? sections.map(section => (
        <div key={section.id}>{renderSection(section)}</div>
      )) : (
        <div className="mx-auto max-w-[1280px] px-4 py-12">
          <EmptyState title="Landing page is not configured" />
        </div>
      )}
    </main>
  );
}

function SectionHeading({ title, label }: { title: string; label?: string }) {
  return (
    <div className="mb-7">
      {label && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--action-primary)]">{label}</p>}
      <h2 className="font-display text-3xl sm:text-5xl">{title}</h2>
    </div>
  );
}

function MissingImage({ label }: { label: string }) {
  return <div className="grid h-full place-items-center p-4 text-center text-xs text-[var(--text-muted)]">{label}</div>;
}

function EmptyState({ title }: { title: string }) {
  return (
    <div className="rounded-[var(--se-radius-md)] border border-dashed border-[var(--border-default)] bg-[var(--surface-card)] px-5 py-12 text-center">
      <p className="font-bold">{title}</p>
      <p className="mt-1 text-sm text-[var(--text-muted)]">Check the admin content controls.</p>
    </div>
  );
}
