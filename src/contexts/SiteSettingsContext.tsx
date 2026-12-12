import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { siteSettingsApi } from '../services/cmsApi';

interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  logoDarkUrl: string;
  faviconUrl: string;
  contactEmail: string;
  contactPhone: string;
  contactWhatsapp: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  pinterestUrl: string;
  [key: string]: string;
}

const defaultSettings: SiteSettings = {
  siteName: 'Shivam Electronics',
  siteTagline: 'Appliances & Furniture • Surat',
  logoUrl: 'Images/projectLogo.png',
  logoDarkUrl: 'Images/image copy.png',
  faviconUrl: 'Images/projectLogo.png',
  contactEmail: 'info@shivamelectronicsjolva.com',
  contactPhone: '',
  contactWhatsapp: '',
  instagramUrl: 'https://instagram.com/shivamelectronicsjolva',
  facebookUrl: '',
  youtubeUrl: '',
  pinterestUrl: '',
};

interface SiteSettingsContextType {
  settings: SiteSettings;
  updateSettings: (newSettings: Partial<SiteSettings>) => Promise<void>;
  loading: boolean;
}

const SiteSettingsContext = createContext<SiteSettingsContextType | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    // 1. Optional fast initial paint from cache (do NOT return early!)
    const saved = localStorage.getItem('shivam_site_settings');
    if (saved) {
      try {
        setSettings({ ...defaultSettings, ...JSON.parse(saved) });
      } catch {
        // Ignore invalid cache
      }
    }

    // 2. Always sync live from Supabase site_settings
    const res = await siteSettingsApi.getAll();
    if (res.success && res.data) {
      const cleanDb: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.data)) {
        // Filter out empty values and legacy Mimiko Studio seed placeholders
        if (!v || /mimiko/i.test(v) || v === 'Crafted to Adorn. Designed to Remember.') continue;
        cleanDb[k] = v;
      }
      const merged = { ...defaultSettings, ...cleanDb };
      setSettings(merged);
      localStorage.setItem('shivam_site_settings', JSON.stringify(merged));
    }
    setLoading(false);
  };

  const updateSettings = async (newSettings: Partial<SiteSettings>) => {
    const updated: SiteSettings = { ...settings, ...newSettings } as SiteSettings;
    setSettings(updated);
    localStorage.setItem('shivam_site_settings', JSON.stringify(updated));

    // Try to save to Supabase
    for (const [key, value] of Object.entries(newSettings)) {
      if (value !== undefined) {
        await siteSettingsApi.update(key, value);
      }
    }
  };

  return (
    <SiteSettingsContext.Provider value={{ settings, updateSettings, loading }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  }
  return context;
}
