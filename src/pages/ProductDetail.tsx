import { typedSupabase } from '../lib/supabase';
import type { Database } from '../types/database.generated';
import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ChevronRight, Star, Phone, MessageCircle, Share2, Heart,
  ShieldCheck, Truck, Sparkles, CreditCard, Wrench, ArrowLeft,
  ShoppingBag, Check, Zap, MapPin, Award, Clock, BadgePercent,
  CheckCircle2, ExternalLink, Ticket, Eye, ChevronLeft, Maximize2, X, ZoomIn
} from 'lucide-react';
import { useProducts } from '../hooks/useElectronicsData';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedValue } from '../lib/localization';
import ProductCard from '../components/ProductCard';
import EnquiryModal from '../components/EnquiryModal';
import { resolvePublicImageUrl } from '../lib/publicImages';

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { products, loading } = useProducts();
  const { addToCart, openCart } = useCart();
  const { language, t } = useLanguage();
  const [activeImage, setActiveImage] = useState(0);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const product = products.find(p => p.slug === slug);
  const [variants,setVariants] = useState<Database['public']['Tables']['product_variants']['Row'][]>([]);
  const [selectedVariant,setSelectedVariant] = useState('');
  useEffect(()=>{let active=true;setVariants([]);setSelectedVariant('');if(product?.id){typedSupabase.from('product_variants').select('*').eq('product_id',product.id).eq('active',true).order('sku').then(({data,error})=>{if(active&&!error)setVariants(data||[]);});}return()=>{active=false};},[product?.id]);
  const variant = variants.find(v=>v.id===selectedVariant);


  useEffect(() => {
    if (!product) return;
    const name = getLocalizedValue(product.name, product.translations, 'name', language);
    const description = getLocalizedValue(product.description, product.translations, 'description', language);
    document.title = `${name} | Shivam Electronics`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description || `${name} at Shivam Electronics, Surat.`);
  }, [product, language]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-xs uppercase tracking-widest font-extrabold">
          {t('Loading Showroom Spotlight...')}
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="bg-white p-10 sm:p-14 rounded-[3rem] text-center max-w-md shadow-soft border border-slate-200">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
            <Eye size={28} />
          </div>
          <h1 className="text-2xl font-black text-slate-900 mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
            {t('Product Spotlight Not Found')}
          </h1>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            {t('This item may have been reserved or moved in our Jolva showroom collection.')}
          </p>
          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors shadow-sm"
          >
            {t('Explore Active Showroom Collection')}
          </Link>
        </div>
      </div>
    );
  }

  const productName = getLocalizedValue(product.name, product.translations, 'name', language);
  const productDescription = getLocalizedValue(product.description, product.translations, 'description', language);
  const productShortDescription = getLocalizedValue(product.shortDescription, product.translations, 'shortDescription', language);
  const categoryName = product.category
    ? getLocalizedValue(product.category.name, product.category.translations, 'name', language)
    : '';
  const brandName = product.brand
    ? getLocalizedValue(product.brand.name, product.brand.translations, 'name', language)
    : '';

  const images = [...(product.images || [])].sort((a, b) => a.sortOrder - b.sortOrder);

  const handlePrevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!images.length) return;
    setActiveImage(prev => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!images.length) return;
    setActiveImage(prev => (prev + 1) % images.length);
  };

  const selectedPrice = variant?.price ?? product.sellingPrice;
  const selectedMrp = variant ? variant.price : product.mrp;
  const discount = selectedMrp && selectedPrice
    ? Math.round(((selectedMrp - selectedPrice) / selectedMrp) * 100)
    : 0;

  const savingsAmount = selectedMrp && selectedPrice && selectedMrp > selectedPrice
    ? selectedMrp - selectedPrice
    : 0;

  const emiAmount = selectedPrice && selectedPrice >= 5000
    ? Math.round(selectedPrice / 12)
    : null;

  const relatedProducts = products
    .filter(p => p.id !== product.id && (p.categoryId === product.categoryId || p.brandId === product.brandId))
    .slice(0, 4);

  const handleAddToCart = () => {
    if ((variant ? variant.stock_quantity : product.stockQuantity ?? 0) <= 0) {setIsEnquiryOpen(true);return;}
    addToCart(product,1,variant);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
    openCart();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: productName,
        text: `${t('Check out')} ${productName} ${t('at Shivam Electronics Flagship Showroom Jolva!')}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const waRaw = '9510082747';
  const waProductMessage = encodeURIComponent(
    `${t('Hello Shivam Electronics Jolva,')}\n\n${t('I am interested in:')}\n*${productName}*\n${t('Price')}: ₹${(selectedPrice ?? selectedMrp ?? 0).toLocaleString('en-IN')}\n\n${t('Please share stock status and best showroom festive deal.')}`
  );

  return (
    <div data-product-detail className="min-h-screen pb-20 overflow-x-hidden">

      {/* ── Cinematic Marquee Advertising Ribbon ───────────────────── */}
      <div className="bg-slate-950 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-[0.22em] py-2.5 px-4 overflow-hidden border-b border-white/10 flex items-center justify-center">
        <div className="flex items-center gap-6 animate-pulse text-center">
          <span className="flex items-center gap-1.5 text-amber-300">
            <Sparkles size={12} className="text-amber-400" />
            {t('SHIVAM ELECTRONICS SHOWROOM')}
          </span>
          <span className="hidden md:inline text-white/30">✦</span>
          <span className="hidden md:inline text-slate-300">
            {t('SHIVAM ELECTRONICS · SURAT SHOWROOM')}
          </span>
          <span className="hidden sm:inline text-white/30">✦</span>
          <span className="text-emerald-400">
            {t('CONTACT US FOR CURRENT EMI OPTIONS')}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">

        {/* ── Curved Navigation & Share Bar ────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
          <nav className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200/80 shadow-xs">
            <Link to="/" className="hover:text-indigo-600 transition-colors">{t('Home')}</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-indigo-600 transition-colors">{t('Catalog')}</Link>
            {product.category && (
              <>
                <span>/</span>
                <Link to={`/categories/${product.category.slug}`} className="hover:text-indigo-600 transition-colors">
                  {categoryName}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-slate-900 truncate max-w-[140px] sm:max-w-xs">{productName}</span>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-xs font-bold text-slate-700 hover:text-indigo-600 border border-slate-200 shadow-xs transition-colors"
              title={t('Share Product')}
            >
              <Share2 size={13} />
              <span>{copiedLink ? t('Link Copied!') : t('Share')}</span>
            </button>

            <button
              onClick={() => setWishlisted(!wishlisted)}
              className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-slate-600 hover:text-rose-500 border border-slate-200 shadow-xs transition-all hover:scale-105"
              aria-label={t('Add to Wishlist')}
            >
              <Heart size={15} className={wishlisted ? 'fill-rose-500 text-rose-500' : ''} />
            </button>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            ULTRA-CURVED BENTO GRID PRODUCT ADVERTISEMENT STAGE
           ════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-stretch mb-12">

          {/* ── BENTO TILE 1: The Visual Billboard Showcase (7 Cols) ────── */}
          <div className="lg:col-span-7 bg-white rounded-[2.8rem] sm:rounded-[3.6rem] border border-slate-200/90 shadow-soft p-5 sm:p-9 flex flex-col justify-between relative overflow-hidden group">

            {/* Ambient Spotlight Gradients */}
            <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/8 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-amber-400/8 blur-3xl pointer-events-none" />

            {/* Top Badges Row */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                {product.brand?.name && (
                  <span className="px-3.5 py-1 rounded-full text-[10px] font-extrabold tracking-widest uppercase bg-slate-950 text-white">
                    {brandName}
                  </span>
                )}
                {discount > 0 && (
                  <span className="px-3.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-rose-50 text-rose-700 border border-rose-200/80 shadow-xs">
                    {discount}% {t('OFF')}
                  </span>
                )}
                {product.newArrival && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
                    {t('NEW 2026 LAUNCH')}
                  </span>
                )}
              </div>

              {product.sku && (
                <span className="text-[10px] font-mono font-bold text-slate-400 px-3 py-1 rounded-full bg-slate-50 border border-slate-100">
                  {t('REF')}: {product.sku}
                </span>
              )}
            </div>

            {/* High-Impact Centered Photo Billboard Stage */}
            <div
              onClick={() => setIsLightboxOpen(true)}
              className="relative z-10 my-4 sm:my-8 aspect-[4/3] sm:aspect-[16/11] rounded-[2.2rem] sm:rounded-[3rem] bg-gradient-to-b from-slate-50/90 to-[#F4F6FB]/80 border border-slate-100/90 flex items-center justify-center p-6 sm:p-12 overflow-hidden shadow-inner cursor-zoom-in group/stage"
            >
              {images.length ? (
                <img
                  src={resolvePublicImageUrl(variant?.image_url || images[activeImage]?.imageUrl)}
                  alt={images[activeImage]?.altText || productName}
                  className="w-full h-full object-contain filter drop-shadow-xl transition-transform duration-700 ease-out group-hover/stage:scale-105"
                  loading="eager"

                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-center text-sm font-bold text-[var(--text-muted)]">
                  Product image not available
                </div>
              )}

              {/* Angle Navigation Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={handlePrevImage}
                    aria-label="Previous angle"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-slate-800 shadow-md flex items-center justify-center backdrop-blur-md transition-all hover:scale-110 active:scale-95"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={handleNextImage}
                    aria-label="Next angle"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/80 hover:bg-white text-slate-800 shadow-md flex items-center justify-center backdrop-blur-md transition-all hover:scale-110 active:scale-95"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}

              {/* Zoom & Fullscreen Indicator Pill */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLightboxOpen(true);
                }}
                className="absolute top-4 right-5 z-20 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-slate-700 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md shadow-sm border border-slate-200 flex items-center gap-1.5 transition-all"
              >
                <Maximize2 size={12} className="text-indigo-600" />
                <span>{t('Zoom View')}</span>
              </button>

              {/* Watermark & Angle Tag */}
              <div className="absolute bottom-4 left-6 pointer-events-none opacity-60 text-[10px] font-extrabold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>{t('Angle')} {activeImage + 1} {t('of')} {images.length} · {t('Official Showroom Asset')}</span>
              </div>
            </div>

            {/* Bottom Gallery Thumbnail Dock (Curved Pill Bar) */}
            {images.length > 1 && (
              <div className="relative z-10 pt-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-2 px-1">
                  <span className="truncate max-w-[280px]">
                    {images[activeImage]?.altText || `${t('Showroom Angle')} 0${activeImage + 1}`}
                  </span>
                  <span className="text-[10px] uppercase font-extrabold text-indigo-600 tracking-wider">
                    {activeImage + 1} / {images.length} {t('Photos')}
                  </span>
                </div>

                <div className="flex items-center gap-3 overflow-x-auto pb-1.5 hide-scrollbar">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImage(idx)}
                      className={`relative w-20 h-20 rounded-[1.6rem] overflow-hidden border-2 transition-all flex-shrink-0 bg-white p-1.5 shadow-xs ${
                        idx === activeImage
                          ? 'border-indigo-600 ring-4 ring-indigo-500/20 scale-105'
                          : 'border-slate-200/90 hover:border-slate-400 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolvePublicImageUrl(img.imageUrl)}
                        alt={img.altText || ''}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src = resolvePublicImageUrl('Images/image copy 49.png');
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── BENTO TILE 2: Command & Price Lock Hub (5 Cols) ─────────── */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5 sm:gap-6 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#0F172A] text-white rounded-[2.8rem] sm:rounded-[3.6rem] p-6 sm:p-9 shadow-strong border border-slate-800 relative overflow-hidden">

            {/* Subtle Metallic Backlight */}
            <div className="absolute -top-16 -right-16 w-60 h-60 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

            <div>
              {/* Monogram Brand Header */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-white/10 text-amber-300 border border-amber-300/30 flex items-center gap-1.5">
                  <Sparkles size={11} className="text-amber-400" />
                  {t('FLAGSHIP PRICE LOCK')}
                </span>

                {product.rating > 0 && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10">
                    <Star size={11} className="fill-amber-400 text-amber-400" />
                    <span className="text-[11px] font-bold text-white">{product.rating.toFixed(1)} / 5</span>
                  </div>
                )}
              </div>

              {/* Product Headline */}
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
                {productName}
              </h1>

              {/* Short Teaser Description */}
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3 mb-6">
                {productDescription || productShortDescription || t('Ask the showroom for complete product details, warranty coverage and current availability.')}
              </p>

              {/* ── The Pricing Bento Pod (Curved Pill Box) ────────────── */}
              <div className="p-5 sm:p-6 rounded-[2.2rem] bg-white/10 backdrop-blur-xl border border-white/15 space-y-3 mb-6 shadow-soft">
                <div className="flex items-baseline gap-3 flex-wrap">
                  {selectedPrice != null ? (
                    <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                      ₹{selectedPrice.toLocaleString('en-IN')}
                    </span>
                  ) : selectedMrp ? (
                    <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                      ₹{selectedMrp.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="text-xl font-bold text-amber-300">
                      {t('Showroom Quote on Request')}
                    </span>
                  )}

                  {selectedMrp && selectedPrice && selectedMrp > selectedPrice && (
                    <span className="text-sm line-through text-slate-400 font-semibold">
                      ₹{selectedMrp.toLocaleString('en-IN')}
                    </span>
                  )}

                  {savingsAmount > 0 && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Save ₹{savingsAmount.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>

                {/* 0% EMI Banner */}
                {emiAmount && (
                  <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CreditCard size={14} className="text-indigo-400" />
                      {t('Estimated EMI from')}
                    </span>
                    <span className="font-extrabold text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                      ₹{emiAmount.toLocaleString('en-IN')} / {t('cta.perMonth')}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* ── High-Converting CTA Actions ────────────────────────── */}
            <div className="space-y-3">

              {variants.length>0&&<div className="border border-[var(--color-border)] p-3 rounded-xl space-y-2">
                <label htmlFor="product-variant" className="font-bold text-sm">Available configurations</label>
                <select id="product-variant" className="w-full rounded-lg border p-2" value={selectedVariant} onChange={e=>setSelectedVariant(e.target.value)}><option value="">Standard product</option>{variants.map(v=><option key={v.id} value={v.id}>{v.sku} · {Object.entries(v.attributes as Record<string,string>).map(([k,val])=>k+': '+val).join(' / ')}</option>)}</select>
                {variant&&<div className="text-sm"><strong>₹{variant.price.toLocaleString('en-IN')}</strong><p>{variant.stock_quantity>0?'Available for showroom enquiry':'Currently unavailable — enquire for updates'}</p>{variant.image_url&&<img alt={variant.sku} className="max-h-28 object-contain" src={resolvePublicImageUrl(variant.image_url)}/>}</div>}
              </div>}
              {/* PRIMARY ACTION: Add to Cart & Generate Token */}
              <button
                onClick={handleAddToCart}
                className="w-full py-4 px-6 rounded-full text-xs font-black tracking-wide uppercase bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-500 text-white shadow-xl hover:shadow-indigo-500/30 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 border border-indigo-400/40"
              >
                {justAdded ? <Check size={16} className="text-emerald-300" /> : <ShoppingBag size={16} />}
                <span>{variant && variant.stock_quantity<=0 ? 'Enquire about this configuration' : justAdded ? t('Added to Cart') : t('Add to Showroom Cart')}</span>
              </button>

              {/* SECONDARY ROW: WhatsApp + Demo */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/91${waRaw}?text=${waProductMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 rounded-full text-[11px] font-bold bg-[#25D366] text-white hover:bg-[#20ba5a] transition-all flex items-center justify-center gap-1.5 text-center shadow-sm"
                >
                  <MessageCircle size={14} />
                  <span>{t('WhatsApp Quote')}</span>
                </a>

                <button
                  onClick={() => setIsEnquiryOpen(true)}
                  className="py-3 px-4 rounded-full text-[11px] font-bold bg-white/10 text-white hover:bg-white/20 border border-white/20 transition-all text-center"
                >
                  {t('Book In-Store Demo')}
                </button>
              </div>

              {/* Showroom Live Readiness Status */}
              <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-semibold text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{(variant ? variant.stock_quantity>0 : product.availability === 'IN_STOCK') ? t('Showroom stock status available') : t('Please confirm availability')}</span>
              </div>
            </div>

          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            MIDDLE 3-TIER BENTO VALUE STRIP (ALL ORGANIC SQUIRCLES)
           ════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 mb-12">

          {/* Tile 3: Delivery */}
          <div className="bg-white rounded-[2.5rem] p-7 border border-slate-200/90 shadow-soft flex flex-col justify-between hover:shadow-medium transition-shadow">
            <div className="w-13 h-13 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5">
              <Zap size={24} />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 block mb-1">
                {t('Same-Day Fulfillment')}
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                {t('Surat-area delivery')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t('Ask for delivery coverage, installation and the available delivery slot.')}
              </p>
            </div>
          </div>

          {/* Tile 4: Flexible Finance */}
          <div className="bg-white rounded-[2.5rem] p-7 border border-slate-200/90 shadow-soft flex flex-col justify-between hover:shadow-medium transition-shadow">
            <div className="w-13 h-13 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5">
              <BadgePercent size={24} />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 block mb-1">
                {t('Paperless Spot Financing')}
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                {t('Flexible EMI plans')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t('Ask the showroom for current finance partners, eligibility and monthly payment options.')}
              </p>
            </div>
          </div>

          {/* Tile 5: Brand Warranty */}
          <div className="bg-white rounded-[2.5rem] p-7 border border-slate-200/90 shadow-soft flex flex-col justify-between hover:shadow-medium transition-shadow">
            <div className="w-13 h-13 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-5">
              <Award size={24} />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                {t('Authenticity Seal')}
              </span>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                {t('Official Brand Warranty')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {product.warranty ? `${product.warranty} ${t('coverage')}` : t('Warranty details available at the showroom')}
              </p>
            </div>
          </div>

        </div>

        {/* ════════════════════════════════════════════════════════════════
            BENTO TILE 6: TECHNICAL ATTRIBUTES & ARCHITECTURE POD
           ════════════════════════════════════════════════════════════════ */}
        {product.specifications && product.specifications.length > 0 && (
          <div className="bg-white rounded-[2.8rem] sm:rounded-[3.6rem] border border-slate-200/90 shadow-soft p-7 sm:p-12 mb-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-slate-100">
              <div>
                <span className="px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-100 inline-block mb-2">
                  {t('Engineered Blueprint')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {t('Technical Specifications')}
                </h2>
              </div>
              <p className="text-xs text-slate-500 max-w-sm">
                {t('Certified manufacturer parameters verified by Shivam Electronics inspection desk.')}
              </p>
            </div>

            {/* Asymmetric Curved Specification Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {product.specifications.map((spec, idx) => (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-[1.8rem] bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-between hover:bg-white hover:shadow-xs transition-all"
                >
                  <span className="text-xs font-bold text-slate-500">
                    {spec.attribute?.name || t('Specification')}
                  </span>
                  <span className="text-xs font-black text-slate-900 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-2xs">
                    {spec.value} {spec.attribute?.unit || ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            BENTO TILE 7: THE JOLVA SHOWROOM ADVERTISEMENT BILLBOARD
           ════════════════════════════════════════════════════════════════ */}
        <div className="relative rounded-[2.8rem] sm:rounded-[3.6rem] bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-8 sm:p-14 shadow-strong overflow-hidden mb-16 border border-slate-800">

          {/* Decorative Glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl">
            <span className="px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-white/10 text-amber-300 border border-amber-300/30 inline-block mb-3">
              Live Showroom Invitation
            </span>

            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              See and compare it at the Surat showroom.
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-8">
              Visit Shivam Electronics to inspect the product, confirm specifications and ask about current stock, delivery and installation options.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow-md"
              >
                <MapPin size={15} className="text-indigo-600" />
                <span>Showroom Location &amp; Map</span>
              </Link>

              <a
                href="tel:9574219663"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 text-white text-xs font-bold hover:bg-white/20 border border-white/20 transition-colors"
              >
                <Phone size={14} />
                <span>Call Showroom (+91 95742 19663)</span>
              </a>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            RELATED SHOWROOM PICKS (CURVED PRODUCT TILES)
           ════════════════════════════════════════════════════════════════ */}
        {relatedProducts.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-100 inline-block mb-1.5">
                  Handpicked Alternatives
                </span>
                <h3 className="text-2xl font-extrabold text-slate-900" style={{ fontFamily: 'var(--font-heading)' }}>
                  You May Also Love
                </h3>
              </div>
              <Link
                to="/products"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>View Full Catalog</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map(rel => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </div>
        )}

      </div>

      {/* VIP In-Store Enquiry Modal */}
      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        prefillProduct={{ id: product.id, name: variant ? productName+' – '+variant.sku : productName, sku: variant?.sku || product.sku }}
      />

      {/* ── High-Resolution Fullscreen Gallery Lightbox Modal ──────── */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-8 animate-fadeIn"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between text-white z-20 max-w-7xl mx-auto w-full pb-4"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 block mb-0.5">
                SHOWROOM HIGH-RES INSPECTION
              </span>
              <h3 className="font-extrabold text-sm sm:text-lg text-white truncate max-w-sm sm:max-w-xl">
                {productName}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {images.length ? `Angle ${activeImage + 1} of ${images.length} · ${images[activeImage]?.altText || productName}` : 'No product images uploaded'}
              </p>
            </div>

            <button
              onClick={() => setIsLightboxOpen(false)}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all shadow-md active:scale-95"
              aria-label="Close high-res lightbox"
            >
              <X size={20} />
            </button>
          </div>

          {/* Main Stage with Side Arrows */}
          <div
            className="relative flex-1 flex items-center justify-center my-auto p-2 sm:p-6"
            onClick={e => e.stopPropagation()}
          >
            {images.length > 1 && (
              <>
                <button
                  onClick={handlePrevImage}
                  className="absolute left-2 sm:left-8 z-30 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all hover:scale-110 active:scale-95"
                  aria-label="Previous angle"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={handleNextImage}
                  className="absolute right-2 sm:right-8 z-30 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all hover:scale-110 active:scale-95"
                  aria-label="Next angle"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            {images.length ? (
              <img
                src={resolvePublicImageUrl(variant?.image_url || images[activeImage]?.imageUrl)}
                alt={images[activeImage]?.altText || productName}
                className="max-w-full max-h-[72vh] object-contain drop-shadow-2xl rounded-3xl transition-transform duration-300"
              />
            ) : (
              <div className="rounded-3xl border border-white/15 px-8 py-16 text-sm font-bold text-white/70">Product image not available</div>
            )}
          </div>

          {/* Bottom Thumbnails Strip */}
          {images.length > 1 && (
            <div
              className="flex items-center justify-center gap-2.5 overflow-x-auto py-3 z-20 max-w-7xl mx-auto w-full hide-scrollbar"
              onClick={e => e.stopPropagation()}
            >
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 transition-all p-1 bg-white/10 shrink-0 ${
                    idx === activeImage
                      ? 'border-indigo-400 ring-4 ring-indigo-400/30 scale-105'
                      : 'border-white/15 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={resolvePublicImageUrl(img.imageUrl)} alt="" className="w-full h-full object-cover rounded-xl" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
