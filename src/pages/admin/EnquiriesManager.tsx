import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, MessageCircle, AlertCircle, CheckCircle, Phone, Mail,
  Package, Clock, ChevronDown, Calendar, User, FileText, Activity,
  X, ShoppingBag, ExternalLink, Ticket, LayoutGrid, Table as TableIcon,
  Download, RefreshCw, ChevronLeft, ChevronRight, MessageSquare, Trash2
} from 'lucide-react';
import { enquiriesApi } from '../../services/electronicsApi';
import type { Enquiry } from '../../types/electronics';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

const STATUS_OPTIONS = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'CONVERTED', 'CLOSED'];

const statusStyles: Record<string, { bg: string, text: string, border: string }> = {
  NEW: { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' },
  CONTACTED: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' },
  FOLLOW_UP: { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300' },
  CONVERTED: { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300' },
  CLOSED: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-300' },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getEnquiryProductsInfo(e: Enquiry) {
  if (e.product) {
    return {
      isToken: false,
      tokenCode: null,
      title: e.product.name,
      items: [{ name: e.product.name, qty: 1 }],
    };
  }
  const msg = e.message || '';
  const tokenMatch = msg.match(/\[PURCHASE TOKEN:\s*([^\]]+)\]/);
  if (tokenMatch) {
    const tokenCode = tokenMatch[1].trim();
    const items: { name: string; qty: number }[] = [];
    const lines = msg.split('\n');
    let readingItems = false;
    for (const line of lines) {
      if (line.includes('Items:')) {
        readingItems = true;
        continue;
      }
      if (readingItems) {
        if (line.trim().startsWith('- ')) {
          items.push({ name: line.trim().substring(2), qty: 1 });
        } else if (line.includes('Total:')) {
          break;
        }
      }
    }
    return {
      isToken: true,
      tokenCode,
      title: items.length > 0 ? items[0].name : 'Showroom Order',
      items,
    };
  }
  return {
    isToken: false,
    tokenCode: null,
    title: 'General Showroom Enquiry',
    items: [],
  };
}

export default function EnquiriesManager() {
  const { theme, mode } = useAdminTheme();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  
  // Detail Drawer / Modal
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [notes, setNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const res = await enquiriesApi.getAll();
    if (res.success && res.data) setEnquiries(res.data);
    setLoading(false);
  };

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const openDetail = (e: Enquiry) => {
    setSelected(e);
    setNotes(e.notes || '');
  };

  const closeDetail = () => {
    setSelected(null);
  };

  const updateStatus = async (id: string, status: any) => {
    setSavingStatus(true);
    const res = await enquiriesApi.updateStatus(id, status);
    if (res.success) {
      setEnquiries(prev => prev.map(e => e.id === id ? { ...e, status } : e));
      if (selected?.id === id) {
        setSelected(prev => prev ? { ...prev, status } : null);
      }
      showToast('success', `Status updated to ${status}`);
    } else {
      showToast('error', res.error || 'Failed to update');
    }
    setSavingStatus(false);
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSavingStatus(true);
    const res = await enquiriesApi.update(selected.id, { notes });
    if (res.success) {
      setEnquiries(prev => prev.map(e => e.id === selected.id ? { ...e, notes } : e));
      setSelected(prev => prev ? { ...prev, notes } : null);
      showToast('success', 'Notes saved successfully');
    } else {
      showToast('error', res.error || 'Failed to save notes');
    }
    setSavingStatus(false);
  };

  const filtered = useMemo(() => {
    return enquiries.filter(e => {
      const matchSearch = !search ||
        e.customerName.toLowerCase().includes(search.toLowerCase()) ||
        (e.customerPhone || '').includes(search) ||
        (e.customerEmail || '').toLowerCase().includes(search.toLowerCase()) ||
        (e.message || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = !filterStatus || e.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [enquiries, search, filterStatus]);

  // Counts for top bar
  const counts = useMemo(() => {
    return STATUS_OPTIONS.reduce((acc, s) => {
      acc[s] = enquiries.filter(e => e.status === s).length;
      return acc;
    }, {} as Record<string, number>);
  }, [enquiries]);

  // Pagination calculation
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedEnquiries = filtered.slice(startIndex, startIndex + pageSize);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Customer Name', 'Phone', 'Email', 'Status', 'Message', 'Created At'];
    const rows = filtered.map(e => [
      `"${e.customerName.replace(/"/g, '""')}"`,
      e.customerPhone || '',
      e.customerEmail || '',
      e.status,
      `"${(e.message || '').replace(/"/g, '""')}"`,
      e.createdAt
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `shivam_enquiries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', 'Exported enquiries to CSV');
  };

  return (
    <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-4 sm:p-6 space-y-3.5">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-fadeIn flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold bg-slate-900 text-white border border-slate-700">
          {toast.type === 'success' ? <CheckCircle size={16} className="text-emerald-400" /> : <AlertCircle size={16} className="text-rose-400" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ================== FIXED TOP HEADER ================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-lg">💬</span>
            <h1 
              className="text-xl sm:text-2xl font-extrabold tracking-tight"
              style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
            >
              CRM Pipeline
            </h1>
            <span 
              className="px-2 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ 
                backgroundColor: theme.colors.brandLight, 
                color: theme.colors.brand,
                borderColor: theme.colors.border
              }}
            >
              {enquiries.length} Inquiries
            </span>
          </div>
          <p className="text-xs font-medium opacity-65 mt-0.5">
            Manage customer showroom enquiries, callback requests, and order reservations.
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
            onClick={load}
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

      {/* ================== MINI STATUS METRICS (Like Reference Image 2!) ================== */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 shrink-0">
        <button 
          onClick={() => { setFilterStatus(''); setCurrentPage(1); }}
          className={`border rounded-xl p-2.5 text-left transition-all cursor-pointer ${
            !filterStatus ? 'ring-2 shadow-xs' : 'opacity-85 hover:opacity-100'
          }`}
          style={{ 
            backgroundColor: theme.colors.surface, 
            borderColor: !filterStatus ? theme.colors.brand : theme.colors.border 
          }}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">Total</span>
          <span className="text-lg font-extrabold leading-tight block">{enquiries.length}</span>
        </button>

        {STATUS_OPTIONS.map(s => {
          const isSelected = filterStatus === s;
          const count = counts[s] || 0;
          return (
            <button
              key={s}
              onClick={() => { setFilterStatus(s); setCurrentPage(1); }}
              className={`border rounded-xl p-2.5 text-left transition-all cursor-pointer ${
                isSelected ? 'ring-2 shadow-xs' : 'opacity-85 hover:opacity-100'
              }`}
              style={{ 
                backgroundColor: theme.colors.surface, 
                borderColor: isSelected ? theme.colors.brand : theme.colors.border 
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 block">{s}</span>
                {s === 'NEW' && count > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                )}
              </div>
              <span className="text-lg font-extrabold leading-tight block">{count}</span>
            </button>
          );
        })}
      </div>

      {/* ================== FIXED FILTER TOOLBAR ================== */}
      <div 
        className="border rounded-2xl p-2.5 sm:p-3 shadow-2xs shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
      >
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            className="w-full pl-9 pr-8 py-2 rounded-full text-xs font-medium border outline-none"
            style={{
              backgroundColor: theme.colors.surfaceSoft,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            }}
            placeholder="Live search by customer name, phone, message or token..."
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
          />
          {search && (
            <button 
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* View mode toggle */}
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
            <p className="text-xs font-semibold opacity-60">Loading CRM enquiries...</p>
          </div>
        ) : paginatedEnquiries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageCircle size={36} className="opacity-20 mb-2" />
            <p className="text-sm font-bold mb-1">No enquiries matching filter</p>
            <p className="text-xs opacity-60 max-w-sm">Adjust your filter criteria or search keyword.</p>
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
                  <th className="py-3 px-4 min-w-[160px]">Customer</th>
                  <th className="py-3 px-4 min-w-[180px]">Contact</th>
                  <th className="py-3 px-4 min-w-[280px]">Product / Message</th>
                  <th className="py-3 px-4 text-center min-w-[100px]">Status</th>
                  <th className="py-3 px-4 min-w-[110px]">Received</th>
                  <th className="py-3 px-4 text-right min-w-[110px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: theme.colors.borderSoft }}>
                {paginatedEnquiries.map(e => {
                  const info = getEnquiryProductsInfo(e);
                  const style = statusStyles[e.status] || statusStyles.NEW;

                  return (
                    <tr 
                      key={e.id}
                      onClick={() => openDetail(e)}
                      className="transition-colors hover:bg-black/5 cursor-pointer"
                    >
                      {/* Customer */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div 
                            className="w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}
                          >
                            {e.customerName.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-xs truncate">{e.customerName}</span>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-2.5 px-4">
                        {e.customerPhone && (
                          <div className="text-xs flex items-center gap-1">
                            <Phone size={11} className="opacity-40" />
                            <span>{e.customerPhone}</span>
                          </div>
                        )}
                        {e.customerEmail && (
                          <div className="text-[10px] opacity-60 truncate mt-0.5 flex items-center gap-1">
                            <Mail size={10} className="opacity-40" />
                            <span>{e.customerEmail}</span>
                          </div>
                        )}
                      </td>

                      {/* Product / Message */}
                      <td className="py-2.5 px-4">
                        {info.isToken && info.tokenCode && (
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] bg-black text-amber-300">
                              {info.tokenCode}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Cart Order ({info.items.length} items)
                            </span>
                          </div>
                        )}
                        <p className="line-clamp-1 font-medium text-xs opacity-85">
                          {e.message || info.title}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${style.bg} ${style.text} ${style.border}`}>
                          {e.status}
                        </span>
                      </td>

                      {/* Received */}
                      <td className="py-2.5 px-4">
                        <div className="text-xs font-semibold">
                          {new Date(e.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        </div>
                        <div className="text-[10px] opacity-50">{timeAgo(e.createdAt)}</div>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-4 text-right" onClick={ev => ev.stopPropagation()}>
                        <button
                          onClick={() => openDetail(e)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5 cursor-pointer"
                          style={{ borderColor: theme.colors.border }}
                        >
                          <span>Quick View</span>
                          <span>&gt;</span>
                        </button>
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
              {paginatedEnquiries.map(e => {
                const info = getEnquiryProductsInfo(e);
                const style = statusStyles[e.status] || statusStyles.NEW;

                return (
                  <div 
                    key={e.id}
                    onClick={() => openDetail(e)}
                    className="border rounded-2xl p-4 transition-all duration-200 hover:shadow-md flex flex-col justify-between cursor-pointer group"
                    style={{
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div 
                            className="w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}
                          >
                            {e.customerName.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-xs truncate">{e.customerName}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${style.bg} ${style.text}`}>
                          {e.status}
                        </span>
                      </div>

                      {info.isToken && info.tokenCode && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] bg-black text-amber-300">
                            {info.tokenCode}
                          </span>
                          <span className="text-[10px] opacity-60">Cart Order</span>
                        </div>
                      )}

                      <p className="text-xs opacity-75 line-clamp-3 mb-3 leading-relaxed">
                        {e.message || 'Customer requested contact.'}
                      </p>
                    </div>

                    <div className="pt-2 border-t flex items-center justify-between text-[10px] opacity-60" style={{ borderColor: theme.colors.borderSoft }}>
                      <span>{timeAgo(e.createdAt)}</span>
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openDetail(e);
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

      {/* ================== ENQUIRY DETAILS MODAL ================== */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={closeDetail} />
          
          <div 
            className="relative rounded-2xl shadow-2xl border w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
          >
            {/* Modal Header */}
            <div 
              className="h-16 px-6 border-b flex items-center justify-between shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shadow-xs"
                  style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}
                >
                  {selected.customerName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-extrabold leading-tight">{selected.customerName}</h2>
                  <p className="text-xs opacity-60">Submitted {timeAgo(selected.createdAt)}</p>
                </div>
              </div>
              <button 
                onClick={closeDetail}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Contact info card */}
              <div 
                className="p-4 rounded-xl border flex items-center justify-between gap-4"
                style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">Contact Details</div>
                  <div className="text-xs font-bold">{selected.customerPhone || 'No phone'}</div>
                  <div className="text-xs opacity-70">{selected.customerEmail || 'No email'}</div>
                </div>

                {selected.customerPhone && (
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${selected.customerPhone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
                    >
                      <MessageSquare size={13} />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${selected.customerPhone}`}
                      className="p-2 rounded-lg border hover:bg-black/5"
                      style={{ borderColor: theme.colors.border }}
                      title="Call customer"
                    >
                      <Phone size={14} />
                    </a>
                  </div>
                )}
              </div>

              {/* Message */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">Customer Inquiry Message</div>
                <div 
                  className="p-4 rounded-xl border text-xs leading-relaxed whitespace-pre-wrap font-medium"
                  style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                >
                  {selected.message || 'No message provided.'}
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Change Pipeline Status</div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {STATUS_OPTIONS.map(s => {
                    const isCurrent = selected.status === s;
                    return (
                      <button
                        key={s}
                        onClick={() => updateStatus(selected.id, s)}
                        disabled={savingStatus}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          isCurrent ? 'shadow-xs font-extrabold' : 'opacity-60 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: isCurrent ? theme.colors.brand : theme.colors.surfaceSoft,
                          color: isCurrent ? theme.colors.brandText : theme.colors.text,
                          borderColor: isCurrent ? theme.colors.brand : theme.colors.border,
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">Internal Showroom Notes</div>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                  placeholder="Record customer preferences, budget, requested items, callback times..."
                />
                <button
                  onClick={saveNotes}
                  disabled={savingStatus || notes === selected.notes}
                  className="mt-2 px-4 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm disabled:opacity-40 cursor-pointer"
                  style={{ backgroundColor: theme.colors.brand }}
                >
                  {savingStatus ? 'Saving Notes...' : 'Save Private Notes'}
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
