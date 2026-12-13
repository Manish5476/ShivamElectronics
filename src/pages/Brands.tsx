import ShowroomPageHero from '../components/ShowroomPageHero';
import {PUBLIC_IMAGE_ASSETS} from '../lib/publicImages';
import { Link } from 'react-router-dom';
import { useBrands } from '../hooks/useElectronicsData';
import { Award, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import ScrollReveal from '../components/ScrollReveal';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedValue } from '../lib/localization';
import { resolvePublicImageUrl } from '../lib/publicImages';

export default function Brands() {
  const { brands, loading } = useBrands();
  const { language, t } = useLanguage();

  if (loading) {
    return (
      <div className="bg-[var(--color-bg)] min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-3 border-[var(--color-border)] border-t-[var(--color-primary)] rounded-full animate-spin mb-4" />
        <p className="text-[var(--color-text-muted)] text-xs uppercase tracking-widest font-bold">{t('Loading Brand Partners...')}</p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-bg)] min-h-screen py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <ShowroomPageHero title="Trusted brands" eyebrow="Brand partners" description="Explore genuine electronics and home appliance brands. Browse each collection for available models." image={PUBLIC_IMAGE_ASSETS.find(a=>a.title==='Trusted Since Day One - Genuine Brands')?.path}><Link to="/products" className="showroom-hero-cta">Explore collection <ArrowRight size={15}/></Link><Link to="/contact" className="showroom-hero-secondary">Visit showroom</Link></ShowroomPageHero>

        {/* Curved Glassmorphic Brand Pedestals Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-16">
          {brands.map((brand, idx) => (
            <ScrollReveal key={brand.id} delay={idx * 0.08}>
              <Link 
                to={`/products?brand=${brand.id}`} 
                className="group relative flex flex-col justify-between p-8 sm:p-10 rounded-[2.5rem] glass-card hover:-translate-y-2 hover:shadow-medium transition-all duration-500 border border-white/70"
              >
                <div>
                  {/* Brand Monogram / Logo Frame */}
                  <div className="w-20 h-20 rounded-2xl glass-pill flex items-center justify-center mx-auto mb-6 shadow-sm group-hover:scale-108 transition-transform duration-300">
                    {brand.logoUrl ? (
                      <img 
                        src={resolvePublicImageUrl(brand.logoUrl)} 
                        alt={getLocalizedValue(brand.name, brand.translations, 'name', language)} 
                        className="max-w-[70%] max-h-[70%] object-contain"
                      />
                    ) : (
                      <span className="text-2xl font-black text-[var(--color-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>
                        {getLocalizedValue(brand.name, brand.translations, 'name', language)[0]}
                      </span>
                    )}
                  </div>

                  {/* Brand Info */}
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 mb-3 border border-emerald-200">
                      <ShieldCheck size={11} /> {t('Authorized Partner')}
                    </div>
                    <h3 className="text-2xl font-bold text-[var(--color-text)] mb-3 group-hover:text-[var(--color-primary)] transition-colors" style={{ fontFamily: 'var(--font-heading)' }}>
                      {getLocalizedValue(brand.name, brand.translations, 'name', language)}
                    </h3>
                    {brand.description && (
                      <p className="text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed line-clamp-3 mb-6">
                        {getLocalizedValue(brand.description, brand.translations, 'description', language)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bottom Action Pill */}
                <div className="pt-4 border-t border-[var(--color-border)]/60 flex items-center justify-center">
                  <span className="glass-pill px-4 py-2 rounded-full text-xs font-bold text-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-white transition-all inline-flex items-center gap-1.5 shadow-sm">
                    {t('Explore Brand Collection')} <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>

      </div>
    </div>
  );
}
