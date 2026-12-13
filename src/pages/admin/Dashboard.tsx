import { typedSupabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Package, FolderOpen, Layers, MessageCircle, 
  ArrowUpRight, AlertCircle, TrendingUp, Clock, 
  ShoppingBag, Plus, Tag, CheckCircle, Ticket, 
  Sparkles, Warehouse, Calendar, ArrowRight
} from 'lucide-react';
import { dashboardApi, enquiriesApi, productsApi } from '../../services/electronicsApi';
import { purchaseTokenService } from '../../services/purchaseTokenService';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { DashboardStats, Enquiry, Product } from '../../types/electronics';
import { useAdminTheme } from '../../contexts/AdminThemeContext';
import { resolvePublicImageUrl } from '../../lib/publicImages';

export default function Dashboard() {
  const { hasPermission } = useAuth();
  const [operational,setOperational]=useState<{customers:number|null;out:number|null;low:number|null;requests:number|null}>({customers:null,out:null,low:null,requests:null});
  const [loadError,setLoadError]=useState('');
  const { theme, mode } = useAdminTheme();
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    activeProducts: 0,
    totalCategories: 0,
    totalBrands: 0,
    activeOffers: 0,
    activeBanners: 0,
    newEnquiries: 0,
    pendingEnquiries: 0,
    todayEnquiries: 0,
    featuredProducts: 0,
  });
  const [orderTokensCount, setOrderTokensCount] = useState(0);
  const [orderTokensGmv, setOrderTokensGmv] = useState(0);
  const [recentEnquiries, setRecentEnquiries] = useState<Enquiry[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Time-aware greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [customers,out,low,requests] = await Promise.all([
        hasPermission('bookings.view') ? typedSupabase.from('customers').select('id',{count:'exact',head:true}) : Promise.resolve({count:null,error:null}),
        typedSupabase.from('products').select('id',{count:'exact',head:true}).eq('stock_quantity',0),
        typedSupabase.from('products').select('id',{count:'exact',head:true}).gt('stock_quantity',0).lte('stock_quantity',3),
        hasPermission('bookings.view') ? typedSupabase.from('purchase_tokens').select('id',{count:'exact',head:true}).eq('status','ACTIVE') : Promise.resolve({count:null,error:null})
      ]);
      setOperational({customers:customers.error?null:customers.count,out:out.error?null:out.count,low:low.error?null:low.count,requests:requests.error?null:requests.count});
      if([customers,out,low,requests].some(r=>r.error))setLoadError('Some operational metrics could not be loaded.');
      const tokens = await purchaseTokenService.getAllTokens();
      setOrderTokensCount(tokens.length);
      const activeGmv = tokens
        .filter(t => t.status === 'ACTIVE')
        .reduce((sum, t) => sum + t.totalAmount, 0);
      setOrderTokensGmv(activeGmv);

      const statsRes = await dashboardApi.getStats();
      if (statsRes.success && statsRes.data) setStats(statsRes.data);

      const enqRes = await enquiriesApi.getAll();
      if (enqRes.success && enqRes.data) {
        setRecentEnquiries(enqRes.data.slice(0, 5));
      }

      const prodRes = await productsApi.getAll({ limit: 5 });
      if (prodRes.success && prodRes.data) {
        setRecentProducts(prodRes.data);
      }
    } catch {
      setLoadError('Some dashboard data could not be loaded. Refresh to retry.');
    } finally {
      setLoading(false);
    }
  };

  if (!isSupabaseConfigured()) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto p-8 flex items-center justify-center">
        <div 
          className="p-8 text-center rounded-2xl shadow-sm border max-w-md"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <AlertCircle size={40} className="text-amber-500 mx-auto mb-4" />
          <h2 className="text-base font-bold mb-2">Supabase Connection Required</h2>
          <p className="text-xs opacity-60 mb-6">
            Configure your Supabase credentials in your .env file to enable live dashboard metrics.
          </p>
          <Link
            to="/admin/setup"
            className="inline-flex items-center gap-2 px-4 py-2 text-white text-xs font-bold rounded-lg shadow-sm"
            style={{ backgroundColor: theme.colors.brand }}
          >
            Go to Setup Guide
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center items-center h-64 gap-3">
        <div 
          className="w-8 h-8 border-3 border-t-transparent rounded-full animate-spin"
          style={{ borderLeftColor: theme.colors.border, borderRightColor: theme.colors.border, borderBottomColor: theme.colors.border, borderTopColor: theme.colors.brand }}
        />
        <p className="text-xs font-semibold opacity-60">Loading dashboard metrics...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 hide-scrollbar">
      
      {/* 1. WELCOME HEADER */}
      <div 
        className="border rounded-2xl p-5 sm:p-6 shadow-2xs"
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                Storefront Active &amp; Live
              </span>
            </div>
            <h1 
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
            >
              {getGreeting()}, Admin.
            </h1>
            <p className="text-xs sm:text-sm opacity-65 mt-1 max-w-xl">
              Monitor catalogue performance, review incoming purchase tokens, and manage showroom appointments.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Link 
              to="/admin/products" 
              className="inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
              style={{ backgroundColor: theme.colors.brand }}
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>+ Add Product</span>
            </Link>
            
            <Link 
              to="/admin/orders" 
              className="inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-bold rounded-xl transition-colors"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <Ticket size={14} style={{ color: theme.colors.brand }} />
              <span>Orders &amp; Tokens</span>
            </Link>

            <Link 
              to="/admin/inventory" 
              className="inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-bold rounded-xl transition-colors"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <Warehouse size={14} className="opacity-60" />
              <span>Stock Ledger</span>
            </Link>

            <Link 
              to="/admin/bookings" 
              className="inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-bold rounded-xl transition-colors"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <Calendar size={14} className="opacity-60" />
              <span>Bookings</span>
            </Link>

            <Link 
              to="/admin/enquiries" 
              className="inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-bold rounded-xl transition-colors"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <MessageCircle size={14} className="opacity-60" />
              <span>Enquiries</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. CORE KPI METRICS GRID */}
      {loadError&&<p role="alert" className="erp-error">{loadError}</p>}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Operational metrics">
        {Object.entries({Customers:operational.customers,'Out of stock':operational.out,'Low stock (1–3)':operational.low,'Active purchase requests':operational.requests}).map(([label,value])=><div key={label} className="erp-panel"><p className="erp-eyebrow">{label}</p><strong className="text-2xl font-bold">{value??'—'}</strong></div>)}
      </section>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        
        {/* Orders & Tokens */}
        <Link 
          to="/admin/orders" 
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all group block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Tokens &amp; GMV</span>
            <Ticket size={14} style={{ color: theme.colors.brand }} />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {orderTokensCount}
          </div>
          <div className="text-xs font-bold mt-1 truncate" style={{ color: theme.colors.brand }}>
            ₹{orderTokensGmv.toLocaleString('en-IN')}
          </div>
        </Link>

        {/* Total Products */}
        <Link 
          to="/admin/products"
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Products</span>
            <Package size={14} className="opacity-50" />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {stats.totalProducts}
          </div>
          <div className="text-xs font-bold text-emerald-600 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{stats.activeProducts} Active</span>
          </div>
        </Link>

        {/* Pending CRM Enquiries */}
        <Link 
          to="/admin/enquiries"
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Pending CRM</span>
            <MessageCircle size={14} className="text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {stats.pendingEnquiries}
          </div>
          <div className="text-xs font-bold text-amber-600 mt-1">
            {stats.newEnquiries} New today
          </div>
        </Link>

        {/* Categories */}
        <Link 
          to="/admin/categories"
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Categories</span>
            <FolderOpen size={14} className="text-sky-500" />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {stats.totalCategories}
          </div>
          <div className="text-xs opacity-50 mt-1">In Catalogue</div>
        </Link>

        {/* Brands */}
        <Link 
          to="/admin/brands"
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Brands</span>
            <Layers size={14} className="text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {stats.totalBrands}
          </div>
          <div className="text-xs opacity-50 mt-1">Partners</div>
        </Link>

        {/* Active Offers */}
        <Link 
          to="/admin/appearance"
          className="border rounded-xl p-3.5 hover:shadow-xs transition-all block"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">Offers &amp; Deals</span>
            <Sparkles size={14} className="text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold leading-tight">
            {stats.activeOffers}
          </div>
          <div className="text-xs opacity-50 mt-1">Promotions</div>
        </Link>

      </div>

      {/* 3. MAIN SECTION: 2 COLUMNS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left (7 cols): Recent Catalogue Additions */}
        <div 
          className="lg:col-span-7 border rounded-2xl p-5 shadow-2xs flex flex-col"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between pb-3.5 border-b mb-3.5" style={{ borderColor: theme.colors.borderSoft }}>
            <div>
              <h2 className="text-sm font-bold">Recent Catalogue Additions</h2>
              <p className="text-xs opacity-50">Newly registered products</p>
            </div>
            <Link 
              to="/admin/products" 
              className="text-xs font-bold inline-flex items-center gap-1 hover:underline"
              style={{ color: theme.colors.brand }}
            >
              View all products <ArrowRight size={13} />
            </Link>
          </div>

          <div className="divide-y flex-1" style={{ borderColor: theme.colors.borderSoft }}>
            {recentProducts.length > 0 ? (
              recentProducts.map(product => {
                const primaryImg = product.images?.[0]?.imageUrl;
                const brandName = (product as any).brand?.name || 'Brand';
                const categoryName = (product as any).category?.name || 'Category';

                return (
                  <div key={product.id} className="py-2.5 flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div 
                        className="w-10 h-10 rounded-lg border p-1 shrink-0 overflow-hidden flex items-center justify-center bg-white"
                        style={{ borderColor: theme.colors.border }}
                      >
                        {primaryImg ? (
                          <img 
                            src={resolvePublicImageUrl(primaryImg)} 
                            alt={product.name} 
                            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform" 
                          />
                        ) : (
                          <Package size={16} className="opacity-30" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider block opacity-50 truncate">
                          {brandName} • {categoryName}
                        </span>
                        <h3 className="text-xs font-bold truncate group-hover:underline">
                          {product.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-[10px] px-1 rounded border opacity-70" style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}>
                            {product.sku || 'NO-SKU'}
                          </span>
                          {product.sellingPrice ? (
                            <span className="font-bold text-xs">
                              ₹{product.sellingPrice.toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="opacity-40 text-[11px]">Price unset</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        product.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {product.status || 'DRAFT'}
                      </span>
                      <Link
                        to="/admin/products"
                        className="p-1.5 rounded-lg border opacity-60 hover:opacity-100"
                        style={{ borderColor: theme.colors.border }}
                        title="Edit in Products Manager"
                      >
                        <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center opacity-60">
                <Package size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-xs font-bold">No products added yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right (5 cols): Recent Customer Enquiries */}
        <div 
          className="lg:col-span-5 border rounded-2xl p-5 shadow-2xs flex flex-col"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div className="flex items-center justify-between pb-3.5 border-b mb-3.5" style={{ borderColor: theme.colors.borderSoft }}>
            <div>
              <h2 className="text-sm font-bold">Customer Requests</h2>
              <p className="text-xs opacity-50">Enquiries &amp; tokens</p>
            </div>
            <Link 
              to="/admin/enquiries" 
              className="text-xs font-bold inline-flex items-center gap-1 hover:underline"
              style={{ color: theme.colors.brand }}
            >
              CRM Inbox <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {recentEnquiries.length > 0 ? (
              recentEnquiries.map(enquiry => {
                const message = enquiry.message || '';
                const isToken = message.includes('[PURCHASE TOKEN:');
                let tokenCode = '';
                if (isToken) {
                  const match = message.match(/\[PURCHASE TOKEN:\s*([^\]]+)\]/);
                  tokenCode = match ? match[1].trim() : '';
                }

                return (
                  <div 
                    key={enquiry.id} 
                    className="p-3 border rounded-xl"
                    style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <div 
                          className="w-6 h-6 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0"
                          style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}
                        >
                          {enquiry.customerName?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                        <span className="font-bold text-xs truncate">
                          {enquiry.customerName}
                        </span>
                      </div>
                      
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
                        {enquiry.status}
                      </span>
                    </div>

                    {isToken && tokenCode && (
                      <div 
                        className="flex items-center gap-1.5 my-1.5 px-2 py-1 rounded-md text-[11px] font-semibold border"
                        style={{ backgroundColor: theme.colors.brandLight, borderColor: theme.colors.border, color: theme.colors.brand }}
                      >
                        <Ticket size={12} className="shrink-0" />
                        <span className="font-mono font-bold">{tokenCode}</span>
                        <span className="opacity-70 truncate">· Token Reservation</span>
                      </div>
                    )}

                    <p className="text-xs opacity-75 line-clamp-2 my-1 leading-relaxed">
                      {enquiry.message || 'Customer requested contact.'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] opacity-60 pt-1 border-t mt-1.5" style={{ borderColor: theme.colors.border }}>
                      <span>
                        {new Date(enquiry.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <Link to="/admin/enquiries" className="font-bold hover:underline" style={{ color: theme.colors.brand }}>
                        Reply &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center opacity-60">
                <MessageCircle size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-xs font-bold">No customer requests yet.</p>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
