import { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, Clock, Check, X, Phone, Mail, 
  User, Eye, Search, Filter, RefreshCw, MessageSquare,
  Table as TableIcon, LayoutGrid, Download
} from 'lucide-react';
import { bookingsApi } from '../../services/bookingsApi';
import type { Booking, BookingStatus, BookingType } from '../../types/business';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

const STATUS_TABS: { label: string; value: BookingStatus | 'ALL' }[] = [
  { label: 'All Requests', value: 'ALL' },
  { label: 'Requested', value: 'REQUESTED' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

export default function BookingsManager() {
  const { theme, mode } = useAdminTheme();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<BookingStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  
  // Detail Modal
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [internalNote, setInternalNote] = useState('');
  const [assignedStaff, setAssignedStaff] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setLoading(true);
    const res = await bookingsApi.getBookings();
    if (res.data) setBookings(res.data);
    setLoading(false);
  };

  const handleUpdateStatus = async (id: string, newStatus: BookingStatus) => {
    await bookingsApi.updateBookingStatus(id, newStatus, internalNote || undefined, assignedStaff || undefined);
    await loadBookings();
    if (selectedBooking && selectedBooking.id === id) {
      setSelectedBooking(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const handleOpenDetail = (booking: Booking) => {
    setSelectedBooking(booking);
    setInternalNote(booking.internalNotes || '');
    setAssignedStaff(booking.assignedTo || '');
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchStatus = selectedStatus === 'ALL' || b.status === selectedStatus;
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        b.customerName.toLowerCase().includes(s) ||
        b.customerPhone.includes(s) ||
        (b.productName || '').toLowerCase().includes(s);
      return matchStatus && matchSearch;
    });
  }, [bookings, selectedStatus, searchTerm]);

  // Pagination calculation
  const totalItems = filteredBookings.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedBookings = filteredBookings.slice(startIndex, startIndex + pageSize);

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'REQUESTED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">Pending</span>;
      case 'CONFIRMED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-300">Confirmed</span>;
      case 'COMPLETED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">Completed</span>;
      case 'CANCELLED':
      case 'REJECTED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300">Cancelled</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-4 sm:p-6 space-y-3.5">
      
      {/* ================== FIXED TOP HEADER ================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-lg">📅</span>
            <h1 
              className="text-xl sm:text-2xl font-extrabold tracking-tight"
              style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
            >
              Showroom Visits &amp; Demos
            </h1>
            <span 
              className="px-2 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ 
                backgroundColor: theme.colors.brandLight, 
                color: theme.colors.brand,
                borderColor: theme.colors.border
              }}
            >
              {bookings.length} Bookings
            </span>
          </div>
          <p className="text-xs font-medium opacity-65 mt-0.5">
            Customer appointment schedules for VIP showroom tours, TV side-by-side tests, and consultations.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadBookings}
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

      {/* ================== FIXED FILTER TOOLBAR ================== */}
      <div 
        className="border rounded-2xl p-2.5 sm:p-3 shadow-2xs shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
      >
        {/* Status Tabs */}
        <div 
          className="flex items-center p-1 rounded-full border gap-1 overflow-x-auto min-w-0"
          style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
        >
          {STATUS_TABS.map(tab => {
            const isSelected = selectedStatus === tab.value;
            const count = tab.value === 'ALL' ? bookings.length : bookings.filter(b => b.status === tab.value).length;
            return (
              <button
                key={tab.value}
                onClick={() => { setSelectedStatus(tab.value); setCurrentPage(1); }}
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
                  {count}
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
              placeholder="Search customer, phone, product..."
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
            <p className="text-xs font-semibold opacity-60">Loading appointments...</p>
          </div>
        ) : paginatedBookings.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Calendar size={36} className="opacity-20 mb-2" />
            <p className="text-sm font-bold mb-1">No bookings found</p>
            <p className="text-xs opacity-60 max-w-sm">No appointment requests match your current filters.</p>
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
                  <th className="py-3 px-4 min-w-[140px]">Appointment Type</th>
                  <th className="py-3 px-4 min-w-[160px]">Date &amp; Slot</th>
                  <th className="py-3 px-4 min-w-[200px]">Product / Interest</th>
                  <th className="py-3 px-4 text-center min-w-[100px]">Status</th>
                  <th className="py-3 px-4 text-right min-w-[110px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: theme.colors.borderSoft }}>
                {paginatedBookings.map(b => (
                  <tr 
                    key={b.id}
                    onClick={() => handleOpenDetail(b)}
                    className="transition-colors hover:bg-black/5 cursor-pointer"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-xs truncate">{b.customerName}</div>
                      <div className="text-[10px] opacity-60 truncate mt-0.5">{b.customerPhone}</div>
                    </td>

                    <td className="py-2.5 px-4 font-semibold text-xs">
                      {b.bookingType.replace('_', ' ')}
                    </td>

                    <td className="py-2.5 px-4">
                      <div className="font-bold text-xs flex items-center gap-1">
                        <Calendar size={11} className="opacity-50" />
                        <span>{b.requestedDate}</span>
                      </div>
                      <div className="text-[10px] opacity-60 flex items-center gap-1 mt-0.5">
                        <Clock size={10} className="opacity-50" />
                        <span>{b.requestedTime}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-4 truncate max-w-xs font-medium">
                      {b.productName || 'General Consultation'}
                    </td>

                    <td className="py-2.5 px-4 text-center">
                      {getStatusBadge(b.status)}
                    </td>

                    <td className="py-2.5 px-4 text-right" onClick={ev => ev.stopPropagation()}>
                      <button
                        onClick={() => handleOpenDetail(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5 cursor-pointer"
                        style={{ borderColor: theme.colors.border }}
                      >
                        <span>Quick View</span>
                        <span>&gt;</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* ================== INTERNAL SCROLLING GRID ================== */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 hide-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {paginatedBookings.map(b => (
                <div 
                  key={b.id}
                  onClick={() => handleOpenDetail(b)}
                  className="border rounded-2xl p-4 transition-all duration-200 hover:shadow-md flex flex-col justify-between cursor-pointer group"
                  style={{
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-60">
                        {b.bookingType.replace('_', ' ')}
                      </span>
                      {getStatusBadge(b.status)}
                    </div>

                    <h3 className="font-bold text-xs truncate mb-0.5">{b.customerName}</h3>
                    <p className="text-[10px] opacity-60 truncate mb-3">{b.customerPhone}</p>

                    <div 
                      className="p-2 rounded-xl text-xs space-y-1 mb-3"
                      style={{ backgroundColor: theme.colors.surfaceSoft }}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        <Calendar size={11} className="opacity-50" />
                        <span>{b.requestedDate} @ {b.requestedTime}</span>
                      </div>
                      <div className="text-[11px] opacity-75 truncate">
                        {b.productName || 'Showroom Visit'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-end" style={{ borderColor: theme.colors.borderSoft }}>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleOpenDetail(b);
                      }}
                      className="px-2 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5"
                      style={{ borderColor: theme.colors.border }}
                    >
                      Quick View &gt;
                    </button>
                  </div>
                </div>
              ))}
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

      {/* ================== BOOKING DETAIL MODAL ================== */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSelectedBooking(null)} />
          
          <div 
            className="relative rounded-2xl shadow-2xl border w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
          >
            <div 
              className="h-16 px-6 border-b flex items-center justify-between shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest opacity-60">
                  Appointment Details
                </span>
                <h3 className="text-base font-bold leading-tight">
                  {selectedBooking.customerName}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div 
                className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border"
                style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
              >
                <div>
                  <span className="text-[10px] font-bold opacity-60 uppercase block">Phone</span>
                  <a href={`tel:${selectedBooking.customerPhone}`} className="font-bold hover:underline" style={{ color: theme.colors.brand }}>
                    {selectedBooking.customerPhone}
                  </a>
                </div>
                <div>
                  <span className="text-[10px] font-bold opacity-60 uppercase block">Email</span>
                  <span>{selectedBooking.customerEmail || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold opacity-60 uppercase block">Date &amp; Time</span>
                  <span className="font-bold">{selectedBooking.requestedDate} @ {selectedBooking.requestedTime}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold opacity-60 uppercase block">Type</span>
                  <span className="font-bold">{selectedBooking.bookingType.replace('_', ' ')}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold opacity-60 uppercase block mb-1">Requested Product</span>
                <p className="font-bold">{selectedBooking.productName || 'General Consultation'}</p>
                {(selectedBooking.notes || selectedBooking.internalNotes) && (
                  <p className="opacity-75 mt-1">{selectedBooking.notes || selectedBooking.internalNotes}</p>
                )}
              </div>

              <div>
                <span className="text-[10px] font-bold opacity-60 uppercase block mb-1">Status</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as BookingStatus[]).map(status => (
                    <button
                      key={status}
                      onClick={() => handleUpdateStatus(selectedBooking.id, status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                        selectedBooking.status === status
                          ? 'shadow-xs'
                          : 'opacity-60 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: selectedBooking.status === status ? theme.colors.brand : theme.colors.surfaceSoft,
                        color: selectedBooking.status === status ? theme.colors.brandText : theme.colors.text,
                        borderColor: selectedBooking.status === status ? theme.colors.brand : theme.colors.border,
                      }}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
