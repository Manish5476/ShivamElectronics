import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCategories, useProducts } from '../hooks/useElectronicsData';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedValue } from '../lib/localization';
import ProductCard from '../components/ProductCard';
import { ArrowLeft, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { resolvePublicImageUrl } from '../lib/publicImages';

export default function CategoryDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { categories } = useCategories();
  const { products } = useProducts();
  const { language, t } = useLanguage();

  const category = categories.find(c => c.slug === slug);
  const categoryProducts = products.filter(p => p.categoryId === category?.id);
  const categoryName = category
    ? getLocalizedValue(category.name, category.translations, 'name', language)
    : '';
  const categoryDescription = category
    ? getLocalizedValue(category.description, category.translations, 'description', language)
    : '';

  const filterableAttributes = useMemo(() => {
    const attributesMap = new Map();
    categoryProducts.forEach(product => {
      product.specifications?.forEach(spec => {
        if (spec.attribute?.isFilterable) {
          if (!attributesMap.has(spec.attribute.id)) {
            attributesMap.set(spec.attribute.id, {
              ...spec.attribute,
              values: new Set()
            });
          }
          attributesMap.get(spec.attribute.id).values.add(spec.value);
        }
      });
    });
    
    return Array.from(attributesMap.values()).map(attr => ({
      ...attr,
      values: Array.from(attr.values as Set<string>).sort()
    }));
  }, [categoryProducts]);

  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'newest'>('featured');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const handleFilterChange = (attributeId: string, value: string) => {
    setActiveFilters(prev => {
      const newFilters = { ...prev };
      if (newFilters[attributeId] === value || value === "") {
        delete newFilters[attributeId];
      } else {
        newFilters[attributeId] = value;
      }
      return newFilters;
    });
  };

  const filteredProducts = categoryProducts.filter(product => {
    return Object.entries(activeFilters).every(([attrId, value]) => {
      return product.specifications?.some(spec => spec.attribute?.id === attrId && spec.value === value);
    });
  });

  useEffect(() => {
    setPage(1);
  }, [slug, activeFilters, sortBy]);

  useEffect(() => {
    if (!category) return;
    document.title = `${categoryName} | Shivam Electronics`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', categoryDescription || `${categoryName} at Shivam Electronics, Surat.`);
  }, [category, categoryName, categoryDescription]);

  const sortedProducts = useMemo(() => {
    const copy = [...filteredProducts];
    if (sortBy === 'price-low') return copy.sort((a, b) => (a.sellingPrice || a.mrp || 0) - (b.sellingPrice || b.mrp || 0));
    if (sortBy === 'price-high') return copy.sort((a, b) => (b.sellingPrice || b.mrp || 0) - (a.sellingPrice || a.mrp || 0));
    if (sortBy === 'newest') return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return copy.sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [filteredProducts, sortBy]);

  const subcategories = categories.filter(item => item.parentId === category?.id && item.status === 'ACTIVE');
  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize));
  const paginatedProducts = sortedProducts.slice((page - 1) * pageSize, page * pageSize);

  if (!category) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center p-6">
        <div className="glass-panel p-12 rounded-[2.5rem] text-center max-w-md shadow-soft">
          <h1 className="text-2xl font-bold text-[var(--color-text)] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>{t('Category Not Found')}</h1>
          <Link to="/categories" className="btn btn-primary py-2.5 px-6 text-xs font-bold">{t('Back to Collections')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-background)] min-h-screen py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Editorial Showroom Hero Frame */}
        <section className="relative overflow-hidden rounded-[2.5rem] md:rounded-[3.5rem] p-8 sm:p-14 lg:p-20 mb-10 border border-[var(--color-border)] shadow-soft" style={{ background: 'var(--gradient-hero)' }}>
          {(category.bannerImageUrl || category.imageUrl) && (
            <div className="absolute inset-0 z-0 pointer-events-none opacity-15">
              <img
                src={resolvePublicImageUrl(category.bannerImageUrl || category.imageUrl)}
                alt={categoryName}
                className="w-full h-full object-cover"
                loading="eager"
                fetchPriority="high"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
          )}

          <div className="relative z-10 max-w-3xl">
            <Link
              to="/categories"
              className="glass-pill inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] hover:text-[var(--color-primary)] mb-6 transition-colors shadow-sm"
            >
              <ArrowLeft size={13} /> {t('All Collections')}
            </Link>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 text-[var(--color-text)]" style={{ fontFamily: 'var(--font-heading)' }}>
              {categoryName}
            </h1>

            {categoryDescription && (
              <p className="text-sm sm:text-base lg:text-lg leading-relaxed text-[var(--color-text-muted)] max-w-2xl">
                {categoryDescription}
              </p>
            )}
          </div>
        </section>

        {subcategories.length > 0 && (
          <section className="mb-8" aria-labelledby="subcategory-heading">
            <h2 id="subcategory-heading" className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">Subcategories</h2>
            <div className="flex flex-wrap gap-2">
              {subcategories.map(subcategory => (
                <Link key={subcategory.id} to={`/category/${subcategory.slug}`} className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm font-bold hover:border-[var(--action-primary)]">
                  {getLocalizedValue(subcategory.name, subcategory.translations, 'name', language)}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Dynamic Filters Toolbar & Product Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start mb-16">
          
          {/* Sidebar / Filter Pills */}
          {filterableAttributes.length > 0 && (
            <aside className="w-full lg:w-72 flex-shrink-0">
              <div className="glass-panel p-6 rounded-[2rem] border border-white/60 shadow-soft sticky top-24 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-[var(--color-text)] flex items-center gap-2">
                    <SlidersHorizontal size={14} /> {t('Filter Specs')}
                  </span>
                  {Object.keys(activeFilters).length > 0 && (
                    <button
                      onClick={() => setActiveFilters({})}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      {t('Reset')}
                    </button>
                  )}
                </div>

                {filterableAttributes.map(attr => (
                  <div key={attr.id} className="space-y-2">
                    <span className="text-xs font-bold text-[var(--color-text-muted)] block uppercase tracking-wider">
                      {attr.name}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {attr.values.map((val: string) => {
                        const isSelected = activeFilters[attr.id] === val;
                        return (
                          <button
                            key={val}
                            onClick={() => handleFilterChange(attr.id, val)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-[var(--color-primary)] text-white shadow-sm'
                                : 'glass-pill text-[var(--color-text)] hover:border-[var(--color-primary)]'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}

          {/* Product Cards Grid */}
          <div className="flex-1 w-full">
            <div className="flex items-center justify-between mb-6 px-1">
              <div className="flex w-full items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {t('Showing')} <strong className="text-[var(--color-text)]">{sortedProducts.length}</strong> {t('items in this department')}
                </p>
                <label className="text-xs font-bold text-[var(--color-text-muted)]">
                  <span className="sr-only">Sort products</span>
                  <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className="glass-input px-3 py-2 text-xs">
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                    <option value="newest">Newest</option>
                  </select>
                </label>
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="glass-panel p-16 rounded-[2.5rem] text-center max-w-xl mx-auto shadow-soft">
                <p className="text-sm text-[var(--color-text-muted)] mb-4">{t('No products found matching these exact specifications.')}</p>
                <button
                  onClick={() => setActiveFilters({})}
                  className="btn btn-primary py-2 px-5 text-xs font-bold"
                >
                  {t('Clear Specifications')}
                </button>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {paginatedProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {totalPages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Category pagination">
                  <button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="btn btn-outline py-2 disabled:opacity-40">Previous</button>
                  <span className="px-3 text-xs font-bold">Page {page} of {totalPages}</span>
                  <button type="button" disabled={page >= totalPages} onClick={() => setPage(value => Math.min(totalPages, value + 1))} className="btn btn-outline py-2 disabled:opacity-40">Next</button>
                </nav>
              )}
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
