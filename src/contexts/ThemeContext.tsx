import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { siteSettingsApi } from '../services/cmsApi';
import { getThemePreset, ThemePresetDefinition, ALLOWED_FONTS } from '../lib/themePresets';

export interface ThemeSettings {
  theme_preset: string;
  font_family: string;
}

const defaultTheme: ThemeSettings = {
  theme_preset: 'shivam-showroom',
  font_family: 'Oswald',
};

interface ThemeContextType {
  theme: ThemeSettings;
  setTheme: (t: Partial<ThemeSettings>) => void;
  activePreset: ThemePresetDefinition;
  loading: boolean;
  isConfigured: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: defaultTheme,
  setTheme: () => {},
  activePreset: getThemePreset('shivam-showroom'),
  loading: true,
  isConfigured: false,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeSettings>(defaultTheme);
  const [loading, setLoading] = useState(true);

  // Compute the active preset from the ID
  const activePreset = getThemePreset(theme.theme_preset);

  useEffect(() => {
    const loadTheme = async () => {
      // Optional fast paint from cache (never skip Supabase sync)
      const saved = localStorage.getItem('shivam_theme_v2');
      if (saved) {
        try {
          setThemeState({ ...defaultTheme, ...JSON.parse(saved) });
        } catch {
          // Ignore
        }
      }

      // Always fetch live theme settings from Supabase
      try {
        const res = await siteSettingsApi.getAll();
        if (res.success && res.data) {
          const preset = res.data.theme_preset;
          const font = res.data.font_family;
          if (preset && preset !== 'pearl-commerce' && preset !== 'arctic-silver' && preset !== 'champagne-editorial') {
            const newTheme = {
              theme_preset: preset,
              font_family: font || defaultTheme.font_family,
            };
            setThemeState(newTheme);
            localStorage.setItem('shivam_theme_v2', JSON.stringify(newTheme));
          }
        }
      } catch {
        // Keep current theme
      }
      setLoading(false);
    };
    loadTheme();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const preset = getThemePreset(theme.theme_preset);
    const isShowroom = preset.id === 'shivam-showroom';
    root.dataset.storefrontTheme = preset.id;
    
    // Validate font
    const validFont = ALLOWED_FONTS.find(f => f.id === theme.font_family)?.id || 'Oswald';

    // Apply Colors
    root.style.setProperty('--color-primary', isShowroom ? '#FFDBAC' : preset.colors.primary);
    root.style.setProperty('--color-secondary', preset.colors.secondary);
    root.style.setProperty('--color-accent', preset.colors.accent);
    root.style.setProperty('--color-accent-soft', preset.colors.accentSoft);
    root.style.setProperty('--color-bg', preset.colors.background);
    root.style.setProperty('--color-surface', preset.colors.surface);
    root.style.setProperty('--color-surface-soft', preset.colors.surfaceSoft);
    root.style.setProperty('--color-text', preset.colors.text);
    root.style.setProperty('--color-text-muted', preset.colors.muted);
    root.style.setProperty('--color-border', preset.colors.border);
    root.style.setProperty('--color-success', preset.colors.success);
    root.style.setProperty('--color-warning', preset.colors.warning);
    root.style.setProperty('--color-danger', preset.colors.danger);

    // Apply Gradients
    root.style.setProperty('--gradient-hero', preset.gradients.hero);
    root.style.setProperty('--gradient-accent', preset.gradients.accent);
    root.style.setProperty('--gradient-soft', preset.gradients.hero);

    root.style.setProperty('--se-terracotta-deep', preset.colors.primary);
    root.style.setProperty('--se-terracotta-warm', preset.colors.accent);
    root.style.setProperty('--se-terracotta-gradient', preset.gradients.accent);
    root.style.setProperty('--se-cream', preset.colors.accentSoft);
    root.style.setProperty('--se-cream-soft', preset.colors.background);
    root.style.setProperty('--se-espresso-dark', preset.colors.text);
    root.style.setProperty('--se-espresso-muted', preset.colors.secondary);

    root.style.setProperty('--card-bg', preset.gradients.hero);
    root.style.setProperty('--card-surface-alt', preset.colors.accentSoft);
    root.style.setProperty('--card-text', isShowroom ? preset.colors.text : preset.colors.surface);
    root.style.setProperty('--card-text-on-cream', isShowroom ? '#68200E' : preset.colors.primary);
    root.style.setProperty('--card-border', preset.colors.border);
    root.style.setProperty('--icon-well-bg', preset.colors.accentSoft);
    root.style.setProperty('--cta-bg', isShowroom ? '#F8E3C4' : preset.colors.accentSoft);
    root.style.setProperty('--cta-text', preset.colors.primary);
    root.style.setProperty('--surface-page', preset.colors.background);
    root.style.setProperty('--surface-card', preset.colors.surface);
    root.style.setProperty('--surface-card-muted', preset.colors.surfaceSoft);
    root.style.setProperty('--surface-nav', isShowroom ? '#74270F' : preset.colors.surface);
    root.style.setProperty('--surface-dark', isShowroom ? '#54200F' : preset.colors.text);
    root.style.setProperty('--text-primary', preset.colors.text);
    root.style.setProperty('--text-muted', preset.colors.muted);
    root.style.setProperty('--text-on-dark', isShowroom ? preset.colors.text : preset.colors.surface);
    root.style.setProperty('--action-label', isShowroom ? '#FFDBAC' : preset.colors.primary);
    root.style.setProperty('--action-primary', preset.colors.primary);
    root.style.setProperty('--action-primary-hover', preset.colors.secondary);
    root.style.setProperty('--action-accent', preset.colors.accent);
    root.style.setProperty('--border-default', preset.colors.border);

    // Apply Typography
    root.style.setProperty('--font-heading', `"${validFont}", sans-serif`);
    root.style.setProperty('--font-body', isShowroom ? 'Inter, system-ui, sans-serif' : `"${validFont}", sans-serif`);
    
    // Apply Geometry
    root.style.setProperty('--radius-sm', preset.radius.sm);
    root.style.setProperty('--radius-md', preset.radius.md);
    root.style.setProperty('--radius-btn', preset.radius.button);

    // Apply Shadows
    const shadow = preset.shadows.intensity === 'none' ? 'none' :
                   preset.shadows.intensity === 'subtle' ? '0 2px 10px rgba(0, 0, 0, 0.03)' :
                   preset.shadows.intensity === 'medium' ? '0 4px 20px rgba(0, 0, 0, 0.06)' :
                   '0 8px 30px rgba(0, 0, 0, 0.1)';
    root.style.setProperty('--shadow', shadow);

  }, [theme]);

  const setTheme = (updates: Partial<ThemeSettings>) => {
    setThemeState(prev => {
      const newTheme = { ...prev, ...updates };
      localStorage.setItem('shivam_theme_v2', JSON.stringify(newTheme));
      return newTheme;
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, activePreset, loading, isConfigured: !loading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
