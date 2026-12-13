import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type AdminThemeMode = 'editorial' | 'light' | 'dark' | 'ocean';

export interface AdminThemeConfig {
  id: AdminThemeMode;
  name: string;
  icon: string;
  isDark: boolean;
  colors: {
    bg: string;
    surface: string;
    surfaceSoft: string;
    surfaceHover: string;
    border: string;
    borderSoft: string;
    text: string;
    textMuted: string;
    brand: string;
    brandHover: string;
    brandLight: string;
    brandText: string;
  };
}

export const ADMIN_THEMES: Record<AdminThemeMode, AdminThemeConfig> = {
  editorial: {
    id: 'editorial',
    name: 'Terracotta',
    icon: '📖',
    isDark: true,
    colors: {
      bg: '#6C220F',
      surface: '#843019',
      surfaceSoft: '#722410',
      surfaceHover: '#96391E',
      border: '#AA6645',
      borderSoft: '#945034',
      text: '#FFF1D9',
      textMuted: '#F0CFB2',
      brand: '#F4C48C',
      brandHover: '#FFE0AE',
      brandLight: '#9C3B1C',
      brandText: '#54200F',
    },
  },
  light: {
    id: 'light',
    name: 'Light',
    icon: '☀️',
    isDark: false,
    colors: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceSoft: '#F1F5F9',
      surfaceHover: '#E2E8F0',
      border: '#E2E8F0',
      borderSoft: '#EDF2F7',
      text: '#0F172A',
      textMuted: '#64748B',
      brand: '#4F46E5',
      brandHover: '#4338CA',
      brandLight: '#EEF2FF',
      brandText: '#FFFFFF',
    },
  },
  dark: {
    id: 'dark',
    name: 'Dark',
    icon: '🌙',
    isDark: true,
    colors: {
      bg: '#0B0F19',
      surface: '#131B2E',
      surfaceSoft: '#1A243D',
      surfaceHover: '#233050',
      border: '#222E47',
      borderSoft: '#1B263B',
      text: '#F1F5F9',
      textMuted: '#94A3B8',
      brand: '#6366F1',
      brandHover: '#4F46E5',
      brandLight: '#1E1B4B',
      brandText: '#FFFFFF',
    },
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    icon: '🌊',
    isDark: true,
    colors: {
      bg: '#0A1128',
      surface: '#0F1D3F',
      surfaceSoft: '#152957',
      surfaceHover: '#1C356F',
      border: '#1B356D',
      borderSoft: '#13264F',
      text: '#F0F6FC',
      textMuted: '#8EA6C8',
      brand: '#0EA5E9',
      brandHover: '#0284C7',
      brandLight: '#082F49',
      brandText: '#FFFFFF',
    },
  },
};

interface AdminThemeContextType {
  mode: AdminThemeMode;
  theme: AdminThemeConfig;
  setMode: (mode: AdminThemeMode) => void;
}

const AdminThemeContext = createContext<AdminThemeContextType | undefined>(undefined);

export function AdminThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AdminThemeMode>(() => {
    const saved = localStorage.getItem('shivam_admin_theme') as AdminThemeMode;
    return saved && ADMIN_THEMES[saved] ? saved : 'editorial';
  });

  const setMode = (newMode: AdminThemeMode) => {
    setModeState(newMode);
    localStorage.setItem('shivam_admin_theme', newMode);
  };

  const theme = ADMIN_THEMES[mode];

  // Set CSS variables on admin container root
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--admin-bg', theme.colors.bg);
    root.style.setProperty('--admin-surface', theme.colors.surface);
    root.style.setProperty('--admin-surface-soft', theme.colors.surfaceSoft);
    root.style.setProperty('--admin-surface-hover', theme.colors.surfaceHover);
    root.style.setProperty('--admin-border', theme.colors.border);
    root.style.setProperty('--admin-border-soft', theme.colors.borderSoft);
    root.style.setProperty('--admin-text', theme.colors.text);
    root.style.setProperty('--admin-text-muted', theme.colors.textMuted);
    root.style.setProperty('--admin-brand', theme.colors.brand);
    root.style.setProperty('--admin-brand-hover', theme.colors.brandHover);
    root.style.setProperty('--admin-brand-light', theme.colors.brandLight);
    root.style.setProperty('--admin-brand-text', theme.colors.brandText);
  }, [theme]);

  return (
    <AdminThemeContext.Provider value={{ mode, theme, setMode }}>
      <div 
        className={`admin-theme-wrapper ${theme.isDark ? 'dark' : ''}`}
        data-admin-theme={mode}
        style={{
          backgroundColor: theme.colors.bg,
          color: theme.colors.text,
        }}
      >
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme() {
  const context = useContext(AdminThemeContext);
  if (!context) {
    throw new Error('useAdminTheme must be used within an AdminThemeProvider');
  }
  return context;
}
