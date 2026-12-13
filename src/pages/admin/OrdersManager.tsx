import { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag, Search, Ticket, CheckCircle2, Clock,
  Calendar, Phone, Mail, MapPin, ExternalLink, Printer,
  User, Check, Copy, MessageSquare, AlertCircle, RefreshCw,
  Package, ChevronRight, X, ArrowUpRight, ShieldCheck, Tag,
  Table as TableIcon, LayoutGrid, Download, ChevronLeft
} from 'lucide-react';
import { purchaseTokenService, type PurchaseToken } from '../../services/purchaseTokenService';
import PurchaseTokenModal from '../../components/PurchaseTokenModal';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

type FilterStatus = 'ALL' | 'ACTIVE' | 'REDEEMED' | 'EXPIRED';

const formatINR = (val?: number | null) => (val ?? 0).toLocaleString('en-IN');

export default function OrdersManager() {
  const { theme, mode } = useAdminTheme();
  const [tokens, setTokens] = useState<PurchaseToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  
  // Drawer / Modal details
  const [selectedToken, setSelectedToken] = useState<PurchaseToken | null>(null);
  const [previewToken, setPreviewToken] = useState<PurchaseToken | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    loadTokens();
  }, []);

  const loadTokens = async () => {
    setLoading(true);
    const list = await purchaseTokenService.getAllTokens();
    setTokens(list);
    setLoading(false);
  };

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    showToast('success', `Copied token ${code} to clipboard`);
  };

  const handleStatusChange = async (idOrCode: string, newStatus: 'ACTIVE' | 'REDEEMED' | 'EXPIRED') => {
    const updated = await purchaseTokenService.updateTokenStatus(idOrCode, newStatus);
    if (updated) {
      await loadTokens();
      if (selectedToken && selectedToken.id === updated.id) {
        setSelectedToken(updated);
      }
      showToast('success', `Token ${updated.tokenCode} marked as ${newStatus}`);
    } else {
      showToast('error', 'Failed to update token status in Supabase');
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Token Code', 'Customer Name', 'Phone', 'Email', 'Items Count', 'Total Amount', 'Status', 'Created At'];
    const rows = filteredTokens.map(t => [
      t.tokenCode,
      `"${t.customer.name.replace(/"/g, '""')}"`,
      t.customer.phone || '',
      t.customer.email || '',
      t.items.reduce((sum, i) => sum + i.quantity, 0),
      t.totalAmount,
      t.status,
      t.createdAt
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `shivam_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', 'Exported orders to CSV');
  };

  const filteredTokens = useMemo(() => {
    return tokens.filter(t => {
      const matchStatus = filterStatus === 'ALL' || t.status === filterStatus;
      const s = searchTerm.toLowerCase().trim();
      const matchSearch =
        !s ||
        t.tokenCode.toLowerCase().includes(s) ||
        t.customer.name.toLowerCase().includes(s) ||
        (t.customer.phone || '').includes(s) ||
        t.customer.email.toLowerCase().includes(s) ||
        t.items.some(i => i.name.toLowerCase().includes(s));
      return matchStatus && matchSearch;
    });
  }, [tokens, filterStatus, searchTerm]);

  // High-level KPIs
  const totalOrders = tokens.length;
  const activeOrders = tokens.filter(t => t.status === 'ACTIVE').length;
  const redeemedOrders = tokens.filter(t => t.status === 'REDEEMED').length;
  const totalReservedGmv = tokens.reduce((sum, t) => sum + (t.status === 'ACTIVE' ? t.totalAmount : 0), 0);
  const totalItemsCount = tokens.reduce((sum, t) => sum + t.items.reduce((s, i) => s + i.quantity, 0), 0);

  // Pagination calculation
  const totalItems = filteredTokens.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedTokens = filteredTokens.slice(startIndex, startIndex + pageSize);

  const getStatusBadge = (status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED') => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
            Active
          </span>
        );
      case 'REDEEMED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-300">
            Redeemed
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-300">
            Expired
          </span>
        );
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-4 sm:p-6 space-y-3.5">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-fadeIn flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold bg-slate-900 text-white border border-slate-700">
          {toast.type === 'success' ? <CheckCircle2 size={16} className="text-emerald-400" /> : <AlertCircle size={16} className="text-rose-400" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ================== FIXED TOP HEADER ================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-lg">🎟️</span>
            <h1 
              className="text-xl sm:text-2xl font-extrabold tracking-tight"
              style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
            >
              Orders &amp; Showroom Tokens
            </h1>
            <span 
              className="px-2 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ 
                backgroundColor: theme.colors.brandLight, 
                color: theme.colors.brand,
                borderColor: theme.colors.border
              }}
            >
              {tokens.length} Passes
            </span>
          </div>
          <p className="text-xs font-medium opacity-65 mt-0.5">
            Customer reserved cart tokens and locked showroom pricing passes.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border hover:opacity-80 transition-all cursor-pointer shadow-2xs"
            style={{ 
              backgroundColor: theme.colors.surface, 
              borderColor: theme.colors.border,
              color: theme.colors.text 
            }}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>

          <button
            onClick={loadTokens}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border hover:opacity-80 transition-all cursor-pointer shadow-2xs"
            style={{ 
              backgroundColor: theme.colors.surface, 
              borderColor: theme.colors.border,
              color: theme.colors.text 
            }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ================== MINI KPI METRICS ================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 shrink-0">
        <div 
          className="border rounded-xl p-3 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Reserved GMV</div>
            <div className="text-lg font-extrabold leading-tight">₹{formatINR(totalReservedGmv)}</div>
          </div>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center opacity-80" style={{ backgroundColor: theme.colors.surfaceSoft }}>
            <ShoppingBag size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-3 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Active Passes</div>
            <div className="text-lg font-extrabold text-indigo-600 leading-tight">{activeOrders}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Ticket size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-3 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Redeemed Sold</div>
            <div className="text-lg font-extrabold text-emerald-600 leading-tight">{redeemedOrders}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-3 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Total Orders</div>
            <div className="text-lg font-extrabold leading-tight">{totalOrders}</div>
          </div>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}>
            <Package size={16} />
          </div>
        </div>
      </div>

      {/* ================== FIXED FILTER TOOLBAR ================== */}
      <div 
        className="border rounded-2xl p-2.5 sm:p-3 shadow-2xs shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
      >
        {/* Status Pills */}
        <div 
          className="flex items-center p-1 rounded-full border gap-1 overflow-x-auto min-w-0"
          style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
        >
          {[
            { label: 'All Orders', value: 'ALL' as FilterStatus, count: tokens.length },
            { label: 'Active', value: 'ACTIVE' as FilterStatus, count: activeOrders },
            { label: 'Redeemed', value: 'REDEEMED' as FilterStatus, count: redeemedOrders },
            { label: 'Expired', value: 'EXPIRED' as FilterStatus, count: tokens.filter(t => t.status === 'EXPIRED').length },
          ].map(tab => {
            const isSelected = filterStatus === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => { setFilterStatus(tab.value); setCurrentPage(1); }}
                className={`px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isSelected ? 'shadow-xs' : 'opacity-60 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: isSelected ? theme.colors.brand : 'transparent',
                  color: isSelected ? theme.colors.brandText : theme.colors.text,
                }}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/10">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search input & View switchers */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0 sm:min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search token, customer, phone..."
              className="w-full pl-8 pr-3 py-1.5 text-xs font-medium rounded-full border outline-none"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* View toggle */}
          <div 
            className="flex items-center p-0.5 rounded-full border shrink-0"
            style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
          >
            <button
              onClick={() => setViewMode('table')}
              title="Table View"
              className={`p-1.5 rounded-full transition-all ${
                viewMode === 'table' ? 'shadow-2xs font-bold' : 'opacity-50 hover:opacity-100'
              }`}
              style={{
                backgroundColor: viewMode === 'table' ? theme.colors.brand : 'transparent',
                color: viewMode === 'table' ? theme.colors.brandText : theme.colors.text,
              }}
            >
              <TableIcon size={14} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              title="Grid View"
              className={`p-1.5 rounded-full transition-all ${
                viewMode === 'grid' ? 'shadow-2xs font-bold' : 'opacity-50 hover:opacity-100'
              }`}
              style={{
                backgroundColor: viewMode === 'grid' ? theme.colors.brand : 'transparent',
                color: viewMode === 'grid' ? theme.colors.brandText : theme.colors.text,
              }}
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ================== FIXED-HEIGHT SCROLLABLE CONTAINER ================== */}
      <div 
        className="flex-1 min-h-0 border rounded-2xl overflow-hidden flex flex-col shadow-xs"
        style={{
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        }}
      >
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-16 gap-3">
            <div 
              className="w-8 h-8 border-3 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: theme.colors.border, borderTopColor: theme.colors.brand }}
            />
            <p className="text-xs font-semibold opacity-60">Loading orders &amp; tokens...</p>
          </div>
        ) : paginatedTokens.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Ticket size={36} className="opacity-20 mb-2" />
            <p className="text-sm font-bold mb-1">No orders matching filter</p>
            <p className="text-xs opacity-60 max-w-sm">Try adjusting your search query or status filter.</p>
          </div>
        ) : viewMode === 'table' ? (
          /* ================== INTERNAL SCROLLING TABLE ================== */
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto relative hide-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead 
                className="sticky top-0 z-10 border-b text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-xs shadow-2xs"
                style={{ 
                  backgroundColor: theme.colors.surfaceSoft,
                  borderColor: theme.colors.border,
                  color: theme.colors.textMuted
                }}
              >
                <tr>
                  <th className="py-3 px-4 min-w-[140px]">Token Code</th>
                  <th className="py-3 px-4 min-w-[180px]">Customer</th>
                  <th className="py-3 px-4 min-w-[220px]">Ordered Products</th>
                  <th className="py-3 px-4 min-w-[110px]">Total GMV</th>
                  <th className="py-3 px-4 min-w-[130px]">Created Date</th>
                  <th className="py-3 px-4 text-center min-w-[90px]">Status</th>
                  <th className="py-3 px-4 text-right min-w-[130px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: theme.colors.borderSoft }}>
                {paginatedTokens.map(token => {
                  const isCopied = copiedCode === token.tokenCode;
                  const firstItem = token.items[0];
                  const extraItemsCount = token.items.length - 1;

                  return (
                    <tr 
                      key={token.id}
                      onClick={() => setSelectedToken(token)}
                      className="transition-colors hover:bg-black/5 cursor-pointer"
                    >
                      {/* Token Code */}
                      <td className="py-2.5 px-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black text-amber-300 font-mono font-bold text-[11px] shadow-2xs">
                          <span>{token.tokenCode}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyCode(token.tokenCode);
                            }}
                            className="hover:text-white transition-colors"
                            title="Copy code"
                          >
                            {isCopied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                          </button>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-xs truncate">{token.customer.name}</div>
                        <div className="text-[10px] opacity-60 truncate mt-0.5">{token.customer.phone || token.customer.email}</div>
                      </td>

                      {/* Ordered Products summary */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-8 h-8 rounded-lg border shrink-0 overflow-hidden flex items-center justify-center p-0.5 bg-white"
                            style={{ borderColor: theme.colors.border }}
                          >
                            {firstItem?.imageUrl ? (
                              <img src={firstItem.imageUrl} alt="" className="w-full h-full object-contain" />
                            ) : (
                              <Package size={14} className="opacity-30" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-xs truncate block">
                              {firstItem?.name || 'Showroom Products'}
                            </span>
                            <span className="text-[10px] opacity-60">
                              {token.items.length} item{token.items.length > 1 ? 's' : ''} {extraItemsCount > 0 && `(+${extraItemsCount} more)`}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Total Amount */}
                      <td className="py-2.5 px-4">
                        <div className="font-extrabold text-xs block">
                          ₹{formatINR(token.totalAmount)}
                        </div>
                        {token.totalSavings > 0 && (
                          <div className="text-[10px] text-emerald-600 font-bold">
                            Saved ₹{formatINR(token.totalSavings)}
                          </div>
                        )}
                      </td>

                      {/* Created Date */}
                      <td className="py-2.5 px-4">
                        <div className="text-xs">
                          {new Date(token.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </div>
                        <div className="text-[10px] opacity-50">
                          {new Date(token.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4 text-center">
                        {getStatusBadge(token.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedToken(token)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5 transition-colors cursor-pointer"
                            style={{ borderColor: theme.colors.border }}
                          >
                            <span>Quick View</span>
                            <span>&gt;</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* ================== INTERNAL SCROLLING GRID ================== */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 hide-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {paginatedTokens.map(token => {
                const isCopied = copiedCode === token.tokenCode;
                const firstItem = token.items[0];

                return (
                  <div 
                    key={token.id}
                    onClick={() => setSelectedToken(token)}
                    className="border rounded-2xl p-4 transition-all duration-200 hover:shadow-md flex flex-col justify-between cursor-pointer group"
                    style={{
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    }}
                  >
                    <div>
                      {/* Top Strip */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black text-amber-300 font-mono font-bold text-[10px]">
                          <span>{token.tokenCode}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyCode(token.tokenCode);
                            }}
                            className="hover:text-white"
                          >
                            {isCopied ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                          </button>
                        </div>
                        {getStatusBadge(token.status)}
                      </div>

                      {/* Customer info */}
                      <h3 className="font-bold text-xs truncate mb-0.5">{token.customer.name}</h3>
                      <p className="text-[10px] opacity-60 truncate mb-3">{token.customer.phone || token.customer.email}</p>

                      {/* Products preview */}
                      <div 
                        className="p-2 rounded-xl flex items-center gap-2 mb-3"
                        style={{ backgroundColor: theme.colors.surfaceSoft }}
                      >
                        <div className="w-8 h-8 rounded-lg border bg-white p-0.5 shrink-0 overflow-hidden flex items-center justify-center">
                          {firstItem?.imageUrl ? (
                            <img src={firstItem.imageUrl} alt="" className="w-full h-full object-contain" />
                          ) : (
                            <Package size={14} className="opacity-30" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[11px] font-semibold truncate block">{firstItem?.name}</span>
                          <span className="text-[9px] opacity-60">{token.items.length} items reserved</span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Row */}
                    <div className="pt-2 border-t flex items-center justify-between" style={{ borderColor: theme.colors.borderSoft }}>
                      <div>
                        <span className="text-[10px] opacity-50 block">Locked GMV</span>
                        <span className="font-extrabold text-xs block">₹{formatINR(token.totalAmount)}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedToken(token);
                        }}
                        className="px-2 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5"
                        style={{ borderColor: theme.colors.border }}
                      >
                        Quick View &gt;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================== PINNED PAGINATION FOOTER ================== */}
        <div 
          className="h-12 px-4 border-t flex items-center justify-between shrink-0 text-xs"
          style={{
            backgroundColor: theme.colors.surfaceSoft,
            borderColor: theme.colors.border,
          }}
        >
          <div className="flex items-center gap-2 opacity-70">
            <span>
              Showing <strong style={{ color: theme.colors.text }}>{totalItems > 0 ? startIndex + 1 : 0}</strong> of <strong style={{ color: theme.colors.text }}>{totalItems}</strong> records | Page <strong style={{ color: theme.colors.text }}>{currentPage}</strong> of <strong style={{ color: theme.colors.text }}>{totalPages}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded-lg border font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/5 transition-all"
              style={{ borderColor: theme.colors.border }}
            >
              Prev
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded-lg border font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/5 transition-all"
              style={{ borderColor: theme.colors.border }}
            >
              Next
            </button>
          </div>
        </div>

      </div>

      {/* ================== ORDER DETAILS DRAWER / MODAL ================== */}
      {selectedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSelectedToken(null)} />
          
          <div 
            className="relative rounded-2xl shadow-2xl border w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
          >
            {/* Modal Header */}
            <div 
              className="h-16 px-6 border-b flex items-center justify-between shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <div className="flex items-center gap-2.5">
                <div className="px-2.5 py-1 rounded-lg bg-black text-amber-300 font-mono font-bold text-xs">
                  {selectedToken.tokenCode}
                </div>
                {getStatusBadge(selectedToken.status)}
              </div>
              <button 
                onClick={() => setSelectedToken(null)}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              
              {/* Customer Profile Card */}
              <div 
                className="p-4 rounded-xl border space-y-2"
                style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Customer Profile</div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm">{selectedToken.customer.name}</h3>
                    <p className="text-xs opacity-75">{selectedToken.customer.phone} · {selectedToken.customer.email}</p>
                    {selectedToken.customer.address && (
                      <p className="text-xs opacity-60 mt-1 flex items-center gap-1">
                        <MapPin size={12} /> {selectedToken.customer.address}
                      </p>
                    )}
                  </div>
                  
                  {selectedToken.customer.phone && (
                    <a
                      href={purchaseTokenService.getWhatsAppShareUrl(selectedToken)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center gap-1.5"
                    >
                      <MessageSquare size={13} />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                  Reserved Items ({selectedToken.items.length})
                </div>
                <div className="border rounded-xl divide-y overflow-hidden" style={{ borderColor: theme.colors.border }}>
                  {selectedToken.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg border bg-white p-0.5 shrink-0 overflow-hidden flex items-center justify-center">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt="" className="w-full h-full object-contain" />
                          ) : (
                            <Package size={16} className="opacity-30" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs truncate">{item.name}</h4>
                          <span className="text-[10px] opacity-60">
                            Qty: {item.quantity || 1} · Unit: ₹{formatINR(item.price || item.sellingPrice)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-extrabold text-xs">
                        ₹{formatINR((item.price || item.sellingPrice) * (item.quantity || 1))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Breakdown */}
              <div 
                className="p-3.5 rounded-xl border space-y-1.5 text-xs"
                style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
              >
                <div className="flex justify-between opacity-70">
                  <span>Locked GMV Total</span>
                  <span className="font-bold">₹{formatINR(selectedToken.totalAmount)}</span>
                </div>
                {selectedToken.totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Showroom Special Savings</span>
                    <span>-₹{formatINR(selectedToken.totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t font-black text-sm" style={{ borderColor: theme.colors.border }}>
                  <span>Grand Total to Collect</span>
                  <span style={{ color: theme.colors.brand }}>₹{formatINR(selectedToken.totalAmount)}</span>
                </div>
              </div>

              {/* Fulfillment & Payment mode */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border" style={{ borderColor: theme.colors.border }}>
                  <span className="text-[10px] font-bold opacity-60 block uppercase">Fulfillment</span>
                  <span className="font-bold">{selectedToken.fulfillment || (selectedToken.fulfillmentType === 'DOORSTEP_DELIVERY' ? 'Doorstep Delivery' : 'Showroom Pickup (Jolva)')}</span>
                </div>
                <div className="p-3 rounded-xl border" style={{ borderColor: theme.colors.border }}>
                  <span className="text-[10px] font-bold opacity-60 block uppercase">Payment Mode</span>
                  <span className="font-bold">{selectedToken.paymentMode || (selectedToken.paymentPreference === 'ZERO_COST_EMI' ? 'Zero-Cost EMI' : selectedToken.paymentPreference === 'UPI_ONLINE' ? 'UPI / Online' : 'Pay at Showroom')}</span>
                </div>
              </div>

            </div>

            {/* Modal Footer / Status changers */}
            <div 
              className="p-4 border-t flex flex-wrap items-center justify-between gap-2 shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <button
                onClick={() => setPreviewToken(selectedToken)}
                className="px-3 py-1.5 text-xs font-bold rounded-lg border hover:bg-black/5 flex items-center gap-1.5"
                style={{ borderColor: theme.colors.border }}
              >
                <Printer size={13} />
                <span>View VIP Pass</span>
              </button>

              <div className="flex items-center gap-2">
                {selectedToken.status === 'ACTIVE' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(selectedToken.id, 'EXPIRED')}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg border text-rose-600 hover:bg-rose-50"
                      style={{ borderColor: theme.colors.border }}
                    >
                      Mark Expired
                    </button>
                    <button
                      onClick={() => handleStatusChange(selectedToken.id, 'REDEEMED')}
                      className="px-4 py-1.5 text-xs font-bold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                    >
                      ✓ Mark as Collected / Sold
                    </button>
                  </>
                )}

                {selectedToken.status !== 'ACTIVE' && (
                  <button
                    onClick={() => handleStatusChange(selectedToken.id, 'ACTIVE')}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                  >
                    Re-activate Token
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer VIP Pass Modal preview */}
      {previewToken && (
        <PurchaseTokenModal
          token={previewToken}
          isOpen={true}
          onClose={() => setPreviewToken(null)}
        />
      )}

    </div>
  );
}
