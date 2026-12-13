import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Outlet, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, Package, FolderOpen, Layers, 
  MessageCircle, Palette, FileImage, 
  Users, Activity, Globe, Settings, Menu, X, 
  ExternalLink, LogOut, Bell, Search, ChevronDown, User,
  Building2, Warehouse, Calendar, FileText, ShoppingBag,
  Sparkles, PanelLeft, Download, Monitor
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { PERMISSIONS } from '../../lib/permissions';
import { AdminThemeProvider, useAdminTheme, ADMIN_THEMES, AdminThemeMode } from '../../contexts/AdminThemeContext';
import { resolvePublicImageUrl } from '../../lib/publicImages';

function AdminLayoutInner() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, signOut, loading, isConfigured, hasPermission, profile } = useAuth();
  const { mode, theme, setMode } = useAdminTheme();

  useEffect(() => {
    if (!loading && !user && isConfigured) {
      navigate('/admin/login');
    }
  }, [navigate, user, loading, isConfigured]);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login');
  };

  const navGroups = [
    {
      title: 'Overview',
      items: [
        { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', permission: PERMISSIONS.DASHBOARD_VIEW },
        { to: '/admin/analytics', icon: Activity, label: 'Analytics', permission: PERMISSIONS.DASHBOARD_VIEW },
      ]
    },
    {
      title: 'Business & Inventory',
      items: [
        { to: '/admin/products', icon: Package, label: 'Products', permission: PERMISSIONS.DESIGNS_VIEW },
        { to: '/admin/variants', icon: Package, label: 'Product Variants', permission: PERMISSIONS.VARIANTS_VIEW },
        { to: '/admin/inventory', icon: Warehouse, label: 'Inventory & Stock', permission: PERMISSIONS.INVENTORY_VIEW },
        { to: '/admin/categories', icon: FolderOpen, label: 'Categories', permission: PERMISSIONS.COLLECTIONS_VIEW },
        { to: '/admin/brands', icon: Layers, label: 'Brands', permission: PERMISSIONS.COLLECTIONS_VIEW },
      ]
    },
    {
      title: 'Customer & Sales',
      items: [
        { to: '/admin/customers', icon: Users, label: 'Customers', permission: PERMISSIONS.CUSTOMERS_VIEW },
        { to: '/admin/orders', icon: ShoppingBag, label: 'Orders & Tokens', permission: PERMISSIONS.BOOKINGS_VIEW },
        { to: '/admin/enquiries', icon: MessageCircle, label: 'Enquiries', permission: PERMISSIONS.BOOKINGS_VIEW },
        { to: '/admin/bookings', icon: Calendar, label: 'Showroom Bookings', permission: PERMISSIONS.BOOKINGS_VIEW },
      ]
    },
    {
      title: 'Content & Media',
      items: [
        { to: '/admin/appearance', icon: Palette, label: 'Appearance Studio', permission: PERMISSIONS.SETTINGS_VIEW },
        { to: '/admin/homepage', icon: Palette, label: 'Homepage Builder', permission: PERMISSIONS.HOMEPAGE_VIEW },
        { to: '/admin/slides', icon: Monitor, label: 'Hero Slides', permission: PERMISSIONS.HOMEPAGE_EDIT },
        { to: '/admin/media', icon: FileImage, label: 'Media Library', permission: PERMISSIONS.MEDIA_VIEW },
        { to: '/admin/documents', icon: FileText, label: 'Documents & Catalogues', permission: PERMISSIONS.SETTINGS_VIEW },
      ]
    },
    {
      title: 'Company & System',
      items: [
        { to: '/admin/company', icon: Building2, label: 'Company Profile', permission: PERMISSIONS.SETTINGS_VIEW },
        { to: '/admin/users', icon: Users, label: 'Users', permission: PERMISSIONS.USERS_VIEW },
        { to: '/admin/roles', icon: Users, label: 'Roles & Permissions', permission: PERMISSIONS.USERS_VIEW },
        { to: '/admin/activity', icon: Activity, label: 'Activity Log', permission: PERMISSIONS.AUDIT_VIEW },
        { to: '/admin/settings', icon: Globe, label: 'Site Settings', permission: PERMISSIONS.SETTINGS_VIEW },
        { to: '/admin/setup', icon: Settings, label: 'Setup Guide', permission: PERMISSIONS.DASHBOARD_VIEW },
      ]
    }
  ];

  interface AdminNavItem {
    to: string;
    icon: any;
    label: string;
    permission: any;
  }

  const allNavItems: AdminNavItem[] = navGroups.flatMap(g => g.items as AdminNavItem[]);
  const currentItem = allNavItems.find(i => i.to === location.pathname.replace(/\/+$/, '').toLowerCase());

  const themeList: { id: AdminThemeMode; name: string; icon: string }[] = [
    { id: 'editorial', name: 'Terracotta', icon: '📖' },
    { id: 'light', name: 'Light', icon: '☀️' },
    { id: 'dark', name: 'Dark', icon: '🌙' },
    { id: 'ocean', name: 'Ocean', icon: '🌊' },
  ];

  const required = currentItem?.permission || PERMISSIONS.DASHBOARD_VIEW;
  if (loading) return <div role="status" className="min-h-dvh grid place-items-center">Verifying session…</div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isConfigured || profile?.id !== user.id || profile.status !== 'ACTIVE' || !hasPermission(required)) {
    return <main className="min-h-dvh grid place-items-center p-5"><section className="max-w-md rounded-2xl border p-6 space-y-4"><h1 className="text-2xl font-bold">Access denied</h1><p>Your account does not have the required administrative permission.</p><Link className="underline" to="/">Return to store</Link><button className="block underline" onClick={handleLogout}>Sign out</button></section></main>;
  }

  return (
    <div 
      className="h-dvh w-full overflow-hidden flex font-sans antialiased"
      style={{ backgroundColor: theme.colors.bg, color: theme.colors.text }}
    >
      {/* ================== SIDEBAR (Desktop) ================== */}
      <aside 
        className={`hidden lg:flex lg:flex-col shrink-0 h-screen transition-all duration-200 z-30 border-r ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
        style={{
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        }}
      >
        {/* Brand Header */}
        <div 
          className="h-16 flex items-center justify-between px-5 border-b shrink-0"
          style={{ borderColor: theme.colors.border }}
        >
          {!sidebarCollapsed ? (
            <Link to="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
              <div 
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm bg-white p-0.5 border overflow-hidden"
                style={{ borderColor: theme.colors.border }}
              >
                <img
                  src={resolvePublicImageUrl('Images/projectLogo.png')}
                  alt="Shivam Electronics"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold text-sm tracking-tight block leading-tight truncate">
                  Shivam Electronics
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase block opacity-60">
                  Commerce Admin
                </span>
              </div>
            </Link>
          ) : (
            <div 
              className="w-9 h-9 rounded-xl flex items-center justify-center mx-auto shadow-sm bg-white p-0.5 border overflow-hidden"
              style={{ borderColor: theme.colors.border }}
            >
              <img
                src={resolvePublicImageUrl('Images/projectLogo.png')}
                alt="Shivam Electronics"
                className="w-full h-full object-contain"
              />
            </div>
          )}

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 transition-opacity"
            title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            <PanelLeft size={16} />
          </button>
        </div>

        {/* Scrollable Nav Items */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5 hide-scrollbar min-h-0">
          {navGroups.map((group, idx) => {
            const items = group.items.filter(item => hasPermission(item.permission));

            if (items.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                {!sidebarCollapsed && (
                  <h3 className="text-[10px] font-bold uppercase tracking-widest px-3 mb-1.5 opacity-40">
                    {group.title}
                  </h3>
                )}
                <nav className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = location.pathname.startsWith(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-xl transition-all duration-150 ${
                          sidebarCollapsed ? 'justify-center px-0' : ''
                        }`}
                        style={{
                          backgroundColor: isActive ? theme.colors.brandLight : 'transparent',
                          color: isActive ? theme.colors.brand : theme.colors.textMuted,
                          border: isActive ? `1px solid ${theme.colors.border}` : '1px solid transparent',
                        }}
                      >
                        <item.icon 
                          size={17} 
                          strokeWidth={isActive ? 2.5 : 1.8} 
                          style={{ color: isActive ? theme.colors.brand : undefined }}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer: App status & Theme Selector */}
        {!sidebarCollapsed && (
          <div 
            className="p-3.5 border-t shrink-0 space-y-3"
            style={{ 
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surfaceSoft 
            }}
          >
            {/* Theme Picker Grid */}
            <div>
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Theme</span>
                <span 
                  className="text-[10px] font-extrabold px-1.5 py-0.2 rounded"
                  style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                >
                  {theme.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {themeList.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setMode(t.id)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                      mode === t.id 
                        ? 'shadow-xs border' 
                        : 'opacity-70 hover:opacity-100 hover:bg-black/5'
                    }`}
                    style={{
                      backgroundColor: mode === t.id ? theme.colors.surface : 'transparent',
                      color: mode === t.id ? theme.colors.brand : theme.colors.text,
                      borderColor: mode === t.id ? theme.colors.border : 'transparent',
                    }}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* PWA / Status badge */}
            <div className="flex items-center justify-between pt-1 border-t border-black/5 text-[11px] opacity-70">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Live Database</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-black/5">
                PWA
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* ================== MOBILE SIDEBAR ================== */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside 
            className="relative w-72 max-w-[90vw] h-full flex flex-col shadow-2xl animate-slide-right"
            style={{ backgroundColor: theme.colors.surface, color: theme.colors.text }}
          >
            <div className="h-16 flex items-center justify-between px-6 border-b shrink-0" style={{ borderColor: theme.colors.border }}>
              <span className="font-extrabold text-sm tracking-tight">SHIVAM ELECTRONICS</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg">
                <X size={18} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-4">
              {navGroups.map((group, idx) => (
                <div key={idx} className="space-y-1">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest px-3 mb-1 opacity-40">
                    {group.title}
                  </h3>
                  <nav className="space-y-0.5">
                    {group.items.filter(item => hasPermission(item.permission)).map(item => {
                      const isActive = location.pathname.startsWith(item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-xl"
                          style={{
                            backgroundColor: isActive ? theme.colors.brandLight : 'transparent',
                            color: isActive ? theme.colors.brand : theme.colors.textMuted,
                          }}
                        >
                          <item.icon size={17} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              ))}
            </div>

            {/* Mobile theme switcher */}
            <div className="p-4 border-t" style={{ borderColor: theme.colors.border }}>
              <div className="grid grid-cols-2 gap-1.5">
                {themeList.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setMode(t.id)}
                    className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: mode === t.id ? theme.colors.brand : theme.colors.surfaceSoft,
                      color: mode === t.id ? theme.colors.brandText : theme.colors.text,
                    }}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ================== MAIN CONTENT COLUMN ================== */}
      <div className="flex-1 flex flex-col h-dvh overflow-hidden min-w-0">
        
        {/* Top Header - Fixed & Styled Like Reference Image 2 */}
        <header 
          className="h-16 border-b flex items-center justify-between gap-2 px-3 sm:px-6 shrink-0 z-20"
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          }}
        >
          {/* Left Title & Mobile Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button 
              onClick={() => setSidebarOpen(true)} 
              className="lg:hidden p-1.5 rounded-lg border"
              style={{ borderColor: theme.colors.border }}
              aria-label="Open sidebar"
            >
              <Menu size={18} />
            </button>
            
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block p-1.5 rounded-lg border" style={{ borderColor: theme.colors.border }}>
                <PanelLeft size={15} className="opacity-60" />
              </span>
              <h1 
                className="text-sm sm:text-lg font-bold tracking-tight truncate"
                style={{ 
                  fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit',
                  color: theme.colors.text 
                }}
              >
                {currentItem ? currentItem.label : 'Management Console'}
              </h1>
            </div>
          </div>

          {/* Center/Right: Theme Changer Pills (Matching Reference Image 2!) */}
          <div className="flex items-center gap-3 sm:gap-4">
            
            <div 
              className="hidden md:flex items-center p-1 rounded-full border shadow-2xs"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
              }}
            >
              {themeList.map(t => {
                const isSelected = mode === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setMode(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      isSelected ? 'shadow-xs' : 'opacity-65 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: isSelected ? theme.colors.brand : 'transparent',
                      color: isSelected ? theme.colors.brandText : theme.colors.text,
                    }}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>

            {/* View Storefront */}
            <Link
              to="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border hover:opacity-90 transition-opacity"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <ExternalLink size={13} />
              <span>Storefront</span>
            </Link>

            {/* User Info & Sign Out (Matching Image 2) */}
            <div className="flex items-center gap-2 pl-2 border-l" style={{ borderColor: theme.colors.border }}>
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold truncate max-w-[140px] leading-tight">
                  {profile?.email || 'admin@shivamelectronics.com'}
                </span>
                <span 
                  className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.2 rounded-full self-end mt-0.5"
                  style={{
                    backgroundColor: theme.colors.brandLight,
                    color: theme.colors.brand,
                  }}
                >
                  {profile?.role?.replace('_', ' ') || 'Admin'}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                style={{
                  borderColor: theme.colors.border,
                  color: theme.colors.textMuted,
                }}
                title="Sign Out"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>

          </div>
        </header>

        {/* Main Workspace: Locked full height with internal scrolling */}
        <main className="erp-shell-content flex-1 min-h-0 min-w-0 overflow-hidden flex flex-col">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <AdminThemeProvider>
      <AdminLayoutInner />
    </AdminThemeProvider>
  );
}
