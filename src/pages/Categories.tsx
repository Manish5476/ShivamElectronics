import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../hooks/useElectronicsData';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedValue } from '../lib/localization';
import {
  ArrowRight, ShieldCheck,
  CheckCircle2, Search, SlidersHorizontal, MapPin, Truck, Sparkles
} from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import { resolvePublicImageUrl } from '../lib/publicImages';

// ─── Local Studio Showroom Photography Fallbacks ─────────────────────────────
const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'televisions': 'Images/image copy 20.png',
  'refrigerators': 'Images/image copy 33.png',
  'refrigerators-cooling': 'Images/image copy 53.png',
  'washing-machines': 'Images/image copy 34.png',
  'air-conditioners': 'Images/image copy 53.png',
  'smartphones': 'Images/image copy 45.png',
  'home-appliances': 'Images/image copy 35.png',
  'kitchen-flour-mills': 'Images/image copy 23.png',
  'furniture': 'Images/image copy 59.png',
  'beds': 'Images/image copy 19.png',
  'beds-wardrobes': 'Images/image copy 19.png',
  'almirahs': 'Images/image copy 14.png',
  'home-mandir': 'Images/image copy 56.png',
  'pooja-mandirs': 'Images/image copy 56.png',
  'water-purifiers': 'Images/image copy 27.png',
  'fans-coolers': 'Images/image copy 53.png',
  'audio-speakers': 'Images/image copy 46.png',
};

const CATEGORY_EYEBROWS: Record<string, string> = {
  'televisions': 'Cinema & 4K Display',
  'refrigerators': 'Inverter Cooling & Freshness',
  'washing-machines': 'Fabric Care & AI Laundry',
  'air-conditioners': 'Climate & Inverter Cooling',
  'smartphones': '5G Devices & Mobile Tech',
  'home-appliances': 'Kitchen & Culinary Living',
  'furniture': 'Living Room & Solid Timber',
  'beds': 'Master Bedroom & Storage',
  'almirahs': 'CRCA Steel Wardrobes',
  'home-mandir': 'Handcrafted Sacred Temple',
  'water-purifiers': 'Health & Mineral RO Care',
  'fans-coolers': 'BLDC Energy-Saving Airflow',
  'audio-speakers': 'Party Sound & High Fidelity',
};

const CATEGORY_TAGS_MAP: Record<string, string[]> = {
  'televisions': ['Sony Bravia', 'Samsung Neo', 'LG OLED', '4K UHD', 'Dolby Atmos'],
  'refrigerators': ['Double Door', 'Side-by-Side', 'Convertible 10-in-1', 'Haier', 'LG'],
  'washing-machines': ['Front Load', 'AI Wash', 'Inverter Motor', 'Bosch', 'IFB'],
  'air-conditioners': ['1.5 Ton Split', '100% Copper Coil', 'Dual Inverter', 'Voltas', 'Daikin'],
  'smartphones': ['5G Ready', '120Hz AMOLED', 'Samsung Galaxy', 'Vivo', 'Official Bill'],
  'home-appliances': ['Mixer Grinders', 'Digital OTG', 'Microwaves', 'Philips', 'Sujata'],
  'furniture': ['Solid Sheesham', 'Teak Wood Finish', '3+2 Luxury Sofas', 'Dining Sets'],
  'beds': ['King & Queen Size', 'Hydraulic Lift Storage', 'Teak Wood Craft'],
  'almirahs': ['Heavy CRCA Steel', 'Internal Locker', 'Mirror Finish', 'Powder Coated'],
  'home-mandir': ['Handcrafted Wood', 'Brass Dome Bells', 'Warm Inbuilt LED', 'Puja Ghar'],
  'water-purifiers': ['Kent RO', 'Aquaguard Copper', 'TDS Controller', 'UV+UF Mineral'],
  'fans-coolers': ['Atomberg BLDC', '28W Power Saver', 'Remote Control', 'Crompton'],
  'audio-speakers': ['Sony PartyBox', 'JBL Wireless', 'Karaoke Mic Support', 'Deep Bass'],
};

const FILTER_TABS = [
  { id: 'all', label: 'All Collections' },
  { id: 'electronics', label: 'TV & Sound' },
  { id: 'appliances', label: 'Home Appliances' },
  { id: 'cooling', label: 'AC & Cooling' },
  { id: 'furniture', label: 'Furniture & Living' },
  { id: 'mandir', label: 'Mandir & Devotional' },
];

export default function Categories() {
  const { categories, loading } = useCategories();
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter and search logic
  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const slug = cat.slug.toLowerCase();
      const name = cat.name.toLowerCase();
      const desc = (cat.description || '').toLowerCase();
      const q = searchQuery.trim().toLowerCase();

      // Search match
      if (q && !name.includes(q) && !desc.includes(q) && !slug.includes(q)) {
        return false;
      }

      // Tab match
      if (activeTab === 'all') return true;
      if (activeTab === 'electronics') {
        return slug.includes('tv') || slug.includes('televis') || slug.includes('audio') || slug.includes('speaker') || slug.includes('smart');
      }
      if (activeTab === 'appliances') {
        return slug.includes('refrig') || slug.includes('wash') || slug.includes('purif') || slug.includes('appliance');
      }
      if (activeTab === 'cooling') {
        return slug.includes('air-cond') || slug.includes('fan') || slug.includes('cooler');
      }
      if (activeTab === 'furniture') {
        return slug.includes('furn') || slug.includes('bed') || slug.includes('almirah');
      }
      if (activeTab === 'mandir') {
        return slug.includes('mandir');
      }
      return true;
    });
  }, [categories, activeTab, searchQuery]);

  if (loading) {
    return (
      <div className="bg-[#FAF9F6] min-h-screen flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-xs uppercase tracking-widest font-bold">
          {t('Loading Curated Showroom Collections...')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6] min-h-screen py-8 sm:py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        
        {/* ─── Architectural Editorial Showroom Header ─────────────────── */}
        <section className="mb-10 sm:mb-14">
          <div
            className="rounded-[2.4rem] lg:rounded-[3.2rem] p-7 sm:p-12 lg:p-14 relative overflow-hidden border shadow-soft"
            style={{
              background: 'var(--gradient-hero)',
              borderColor: 'var(--border-default)',
            }}
          >
            <img
              src={resolvePublicImageUrl('Images/image copy 51.png')}
              alt=""
              aria-hidden="true"
              className="hidden lg:block absolute right-0 inset-y-0 h-full w-1/2 object-cover opacity-20 pointer-events-none mix-blend-luminosity"
            />

            <div className="relative z-10 max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="glass-pill text-[11px] font-extrabold uppercase tracking-widest text-[var(--action-primary)] inline-flex items-center gap-1.5 px-3 py-1 rounded-full">
                  <CheckCircle2 size={13} className="text-emerald-600" />
                  {t('Jolva Flagship Showroom')}
                </span>
                <span className="glass-pill text-[11px] font-extrabold uppercase tracking-widest text-[var(--text-primary)] px-3 py-1 rounded-full">
                  {categories.length} {t('Curated Departments')}
                </span>
                <span className="glass-pill text-[11px] font-semibold text-[var(--text-muted)] hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full">
                  <MapPin size={11} className="text-[var(--action-primary)]" /> {t('Near Jolva Bridge')}
                </span>
              </div>

              <h1
                className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {t('Curated Collections &')} <span className="text-[var(--se-cream)]">{t('Living Suites')}</span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-white/90 max-w-2xl leading-relaxed font-normal">
                {t('Explore our purpose-built showroom zones in Jolva. Experience side-by-side 4K OLED home entertainment, inverter cooling, and handcrafted solid teakwood living furniture under one roof.')}
              </p>

              {/* Trust Badges Strip */}
              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-white/90">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[var(--se-cream)]" /> {t('100% Authorized Brand Partner')}
                </span>
                <span className="flex items-center gap-1.5">
                  <Truck size={14} className="text-emerald-300" /> {t('Immediate Jolva Delivery')}
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-300" /> {t('Zero-Cost EMI Available')}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Search & Category Filter Navigation Strip ───────────────── */}
        <div className="mb-8 sm:mb-12 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1 max-w-full">
            {FILTER_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-xs ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-md scale-102'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
                  }`}
                >
                  {t(tab.label)}
                </button>
              );
            })}
          </div>

          {/* Quick Search */}
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t('Search collection...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white rounded-full text-xs border border-slate-200/80 focus:outline-none focus:border-indigo-500 shadow-xs text-slate-800 placeholder-slate-400 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                >
                  ×
                </button>
              )}
            </div>

            <p className="text-xs font-bold text-slate-500 hidden sm:block whitespace-nowrap">
              {filteredCategories.length} {filteredCategories.length === 1 ? t('collection') : t('collections')}
            </p>
          </div>
        </div>

        {/* ─── Curated Architectural Showroom Cards Grid ───────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-16">
          {filteredCategories.map((category, idx) => {
            const categoryImage = resolvePublicImageUrl(
              category.imageUrl || category.bannerImageUrl || CATEGORY_IMAGE_MAP[category.slug] || 'Images/image copy 57.png'
            );
            const tags = CATEGORY_TAGS_MAP[category.slug] || [];
            const eyebrow = CATEGORY_EYEBROWS[category.slug] || '';

            return (
              <ScrollReveal key={category.id} delay={idx * 0.04}>
                <Link
                  to={`/category/${category.slug}`}
                  className="group relative bg-white rounded-[2rem] sm:rounded-[2.4rem] p-4 sm:p-5 border border-slate-200/80 hover:border-indigo-200 shadow-soft hover:shadow-strong transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between block h-full"
                >
                  <div>
                    {/* Architectural Image Viewport (Clean & 100% Uncluttered) */}
                    <div className="relative rounded-[1.4rem] sm:rounded-[1.7rem] overflow-hidden aspect-[16/11] bg-slate-100 mb-5">
                      {categoryImage ? (
                        <img
                          src={categoryImage}
                          alt={getLocalizedValue(category.name, category.translations, 'name', language)}
                          className="w-full h-full object-cover group-hover:scale-106 transition-transform duration-700 ease-out"
                          loading="lazy"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-sm text-[var(--text-muted)]">Missing category image</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                        <span className="glass-pill px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-slate-900 bg-white/95 backdrop-blur-md shadow-xs flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                          DEPT {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="glass-pill px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-slate-900/80 backdrop-blur-md">
                          {t('Live Jolva Display')}
                        </span>
                      </div>

                      {/* Bottom Image Micro-Badge */}
                      <div className="absolute bottom-3 left-3 pointer-events-none">
                        <span className="text-[10px] font-semibold text-white/95 bg-black/45 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                          {t('Official Brand Warranty')}
                        </span>
                      </div>
                    </div>

                    {/* Editorial Content Panel (High-Contrast White Foundation) */}
                    <div className="px-1.5">
                      <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em] text-indigo-600 mb-1.5 block">
                        {t(eyebrow)}
                      </span>

                      <h2
                        className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug group-hover:text-indigo-600 transition-colors"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        {getLocalizedValue(category.name, category.translations, 'name', language)}
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2 mt-2 mb-4 font-normal">
                        {getLocalizedValue(category.description, category.translations, 'description', language) ||
                          t('Verified manufacturer showroom displays with on-the-spot demonstration and immediate delivery.')}
                      </p>

                      {/* Brand & Spec Highlights */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-5">
                        {tags.map((tag, tIdx) => (
                          <span
                            key={tIdx}
                            className="text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200/70 px-2.5 py-0.5 rounded-md"
                          >
                            {t(tag)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="pt-4 px-1.5 border-t border-slate-100 flex items-center justify-between mt-auto">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-wider">
                      <span>{t('Explore Collection')}</span>
                      <span className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-all duration-300 group-hover:translate-x-1">
                        <ArrowRight size={13} />
                      </span>
                    </span>

                    <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {t('Zero-Cost EMI')}
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>

        {/* ─── Empty State ───────────────────────────────────────────── */}
        {filteredCategories.length === 0 && (
          <div className="p-16 rounded-[2.5rem] text-center max-w-lg mx-auto shadow-soft bg-white border border-slate-200/80 my-10">
            <SlidersHorizontal size={40} className="mx-auto text-slate-400 mb-3" />
            <h3 className="text-xl font-bold text-slate-800 mb-2">{t('No collections match your criteria')}</h3>
            <p className="text-xs text-slate-500 mb-6">{t('Try clearing your search query or switching to another filter tab.')}</p>
            <button
              onClick={() => {
                setActiveTab('all');
                setSearchQuery('');
              }}
              className="btn btn-primary py-2.5 px-6 text-xs font-bold"
            >
              {t('Reset Filters')}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
