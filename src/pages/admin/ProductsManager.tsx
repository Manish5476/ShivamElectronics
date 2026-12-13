import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, Pencil, Trash2, Search, X, AlertCircle, CheckCircle, 
  Star, Zap, TrendingUp, Package, LayoutGrid, Table as TableIcon, 
  Tag, ChevronLeft, ChevronRight, Upload, Download, Eye, ExternalLink, FolderOpen
} from 'lucide-react';
import { productsApi, brandsApi, categoriesApi } from '../../services/electronicsApi';
import { mediaApi } from '../../services/cmsApi';
import type { Product, Brand, Category } from '../../types/electronics';
import LocalizedFieldsEditor from '../../components/admin/LocalizedFieldsEditor';
import ImagePickerModal from '../../components/admin/ImagePickerModal';
import { resolvePublicImageUrl } from '../../lib/publicImages';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const EMPTY_FORM: Partial<Product> = {
  name: '', slug: '', sku: '', brandId: '', categoryId: '',
  description: '', shortDescription: '', mrp: undefined, sellingPrice: undefined,
  offerPrice: undefined, priceDisplayMode: 'SHOW_PRICE', availability: 'IN_STOCK',
  stockQuantity: 0, featured: false, newArrival: false, popular: false,
  warranty: '', status: 'ACTIVE', tags: [],
};

type SortField = 'createdAt' | 'name' | 'price' | 'stock';
type SortOrder = 'asc' | 'desc';

export default function ProductsManager() {
  const { theme, mode } = useAdminTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // View & Filters
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedStock, setSelectedStock] = useState<string>('ALL');
  
  // Sorting
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Modal create/edit
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState<'general' | 'pricing' | 'media' | 'merchandising' | 'localization'>('general');
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<Partial<Product>>(EMPTY_FORM);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [tagsInput, setTagsInput] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const [pRes, bRes, cRes] = await Promise.all([
      productsApi.getAll({ includeDrafts: true }),
      brandsApi.getAll(),
      categoriesApi.getAll(),
    ]);
    if (pRes.success && pRes.data) setProducts(pRes.data);
    if (bRes.success && bRes.data) setBrands(bRes.data);
    if (cRes.success && cRes.data) setCategories(cRes.data);
    setLoading(false);
  };

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setGalleryImages([]);
    setImageUrlInput('');
    setTagsInput('');
    setModalTab('general');
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ ...p });
    setGalleryImages((p.images || []).map(img => img.imageUrl).filter(Boolean));
    setImageUrlInput('');
    setTagsInput(p.tags ? p.tags.join(', ') : '');
    setModalTab('general');
    setShowModal(true);
  };

  const closeModal = () => { 
    setShowModal(false); 
    setEditing(null); 
    setForm(EMPTY_FORM); 
    setGalleryImages([]);
    setImageUrlInput('');
    setTagsInput('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    const result = await mediaApi.uploadFile(file);
    if (result.success && result.url) {
      setGalleryImages(prev => (prev.includes(result.url!) ? prev : [...prev, result.url!]));
      showToast('success', 'Image uploaded successfully!');
    } else {
      showToast('error', result.error || 'Failed to upload image');
    }
    setSaving(false);
    e.target.value = '';
  };

  const handleSave = async () => {
    if (!form.name?.trim()) return showToast('error', 'Product name is required');
    setSaving(true);
    
    const parsedTags = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const payload = {
      ...form,
      tags: parsedTags,
      slug: form.slug || slugify(form.name || ''),
      images: galleryImages.map((url, idx) => ({ 
        imageUrl: url, 
        altText: form.name || '', 
        isPrimary: idx === 0,
        id: '', 
        productId: '', 
        sourceType: 'URL' as const, 
        sortOrder: idx, 
        createdAt: new Date().toISOString()
      }))
    };
    
    const res = editing
      ? await productsApi.update(editing.id, payload)
      : await productsApi.create(payload);
      
    if (res.success) {
      showToast('success', editing ? 'Product updated successfully!' : 'Product created successfully!');
      closeModal();
      load();
    } else {
      showToast('error', res.error || 'Failed to save product');
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    setDeleting(id);
    const res = await productsApi.delete(id);
    if (res.success) { 
      showToast('success', 'Product deleted');
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      load(); 
    } else {
      showToast('error', res.error || 'Delete failed');
    }
    setDeleting(null);
  };

  const handleToggleStatus = async (p: Product) => {
    const newStatus = p.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    const res = await productsApi.update(p.id, { status: newStatus });
    if (res.success) {
      setProducts(prev => prev.map(item => item.id === p.id ? { ...item, status: newStatus } : item));
      showToast('success', `Status updated to ${newStatus}`);
    } else {
      showToast('error', 'Failed to toggle status');
    }
  };

  // Bulk actions
  const toggleSelectAllCurrent = () => {
    const currentIds = paginatedProducts.map(p => p.id);
    const allSelected = currentIds.every(id => selectedIds.has(id));
    
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelected) {
        currentIds.forEach(id => next.delete(id));
      } else {
        currentIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkStatus = async (status: 'ACTIVE' | 'DRAFT') => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setSaving(true);
    let successCount = 0;
    for (const id of ids) {
      const res = await productsApi.update(id, { status });
      if (res.success) successCount++;
    }
    showToast('success', `Updated ${successCount} product(s) to ${status}`);
    setSelectedIds(new Set());
    load();
    setSaving(false);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.size} product(s)?`)) return;
    const ids = Array.from(selectedIds);
    setSaving(true);
    let deletedCount = 0;
    for (const id of ids) {
      const res = await productsApi.delete(id);
      if (res.success) deletedCount++;
    }
    showToast('success', `Deleted ${deletedCount} product(s)`);
    setSelectedIds(new Set());
    load();
    setSaving(false);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Name', 'SKU', 'Brand', 'Category', 'Selling Price', 'MRP', 'Stock', 'Status'];
    const rows = filteredProducts.map(p => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku || '',
      `"${((p as any).brand?.name || '').replace(/"/g, '""')}"`,
      `"${((p as any).category?.name || '').replace(/"/g, '""')}"`,
      p.sellingPrice || 0,
      p.mrp || 0,
      p.stockQuantity || 0,
      p.status || 'DRAFT'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `shivam_products_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', 'Exported products to CSV');
  };

  // Filtering & Sorting
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const q = search.toLowerCase().trim();
      const matchSearch = !q || 
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.tags || []).some(t => t.toLowerCase().includes(q));

      const matchCategory = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
      const matchBrand = selectedBrand === 'ALL' || p.brandId === selectedBrand;
      const matchStatus = selectedStatus === 'ALL' || p.status === selectedStatus;

      let matchStock = true;
      if (selectedStock === 'IN_STOCK') matchStock = (p.stockQuantity ?? 0) > 0;
      else if (selectedStock === 'LOW_STOCK') matchStock = (p.stockQuantity ?? 0) > 0 && (p.stockQuantity ?? 0) <= 5;
      else if (selectedStock === 'OUT_OF_STOCK') matchStock = (p.stockQuantity ?? 0) <= 0;

      return matchSearch && matchCategory && matchBrand && matchStatus && matchStock;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'price') {
        comparison = (a.sellingPrice || 0) - (b.sellingPrice || 0);
      } else if (sortField === 'stock') {
        comparison = (a.stockQuantity || 0) - (b.stockQuantity || 0);
      } else {
        comparison = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [products, search, selectedCategory, selectedBrand, selectedStatus, selectedStock, sortField, sortOrder]);

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);

  // Quick stats
  const activeCount = useMemo(() => products.filter(p => p.status === 'ACTIVE').length, [products]);
  const lowStockCount = useMemo(() => products.filter(p => (p.stockQuantity ?? 0) <= 5).length, [products]);
  const featuredCount = useMemo(() => products.filter(p => p.featured).length, [products]);

  const set = (key: keyof Product, val: unknown) => setForm(f => ({ ...f, [key]: val }));

  return (
    <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-4 sm:p-6 space-y-3.5">
      {/* Toast */}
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
            <span className="text-lg">📦</span>
            <h1 
              className="text-xl sm:text-2xl font-extrabold tracking-tight"
              style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
            >
              Product Catalog
            </h1>
            <span 
              className="px-2 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ 
                backgroundColor: theme.colors.brandLight, 
                color: theme.colors.brand,
                borderColor: theme.colors.border
              }}
            >
              {products.length} Items
            </span>
          </div>
          <p className="text-xs font-medium opacity-65 mt-0.5">
            Manage catalogue records, pricing, inventory stock, and storefront status.
          </p>
        </div>

        {/* Action Buttons (Styled like Reference Image 2!) */}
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
            <span>Excel / CSV Export</span>
          </button>

          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            style={{ 
              backgroundColor: theme.colors.brand, 
              color: theme.colors.brandText 
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>+ Add Product</span>
          </button>
        </div>
      </div>

      {/* ================== MINI KPI METRICS (Compact) ================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
        <div 
          className="border rounded-xl p-2.5 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">All Products</div>
            <div className="text-lg font-extrabold leading-tight">{products.length}</div>
          </div>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center opacity-80" style={{ backgroundColor: theme.colors.surfaceSoft }}>
            <Package size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-2.5 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Active Live</div>
            <div className="text-lg font-extrabold text-emerald-600 leading-tight">{activeCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-2.5 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Low / Out Stock (≤5)</div>
            <div className="text-lg font-extrabold text-amber-600 leading-tight">{lowStockCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Zap size={16} />
          </div>
        </div>

        <div 
          className="border rounded-xl p-2.5 flex items-center justify-between shadow-2xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">Featured Showcase</div>
            <div className="text-lg font-extrabold leading-tight" style={{ color: theme.colors.brand }}>{featuredCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}>
            <Star size={16} />
          </div>
        </div>
      </div>

      {/* ================== FIXED FILTER TOOLBAR (Pill Design like Image 2) ================== */}
      <div 
        className="border rounded-2xl p-2.5 sm:p-3 shadow-2xs shrink-0 space-y-2.5"
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
      >
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          
          {/* Pill Search input (like in Image 2) */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              className="w-full pl-9 pr-8 py-2 rounded-full text-xs font-medium border outline-none transition-all"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
              placeholder="Live search by product name, SKU or tags..."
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

          {/* Filter dropdowns & View switchers */}
          <div className="flex flex-wrap items-center gap-1.5">
            
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={e => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            {/* Brand Filter */}
            <select
              value={selectedBrand}
              onChange={e => { setSelectedBrand(e.target.value); setCurrentPage(1); }}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <option value="ALL">All Brands ({brands.length})</option>
              {brands.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={e => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>

            {/* Stock Filter */}
            <select
              value={selectedStock}
              onChange={e => { setSelectedStock(e.target.value); setCurrentPage(1); }}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <option value="ALL">All Stock</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock (≤5)</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>

            {/* Sort Field */}
            <select
              value={`${sortField}-${sortOrder}`}
              onChange={e => {
                const [f, o] = e.target.value.split('-') as [SortField, SortOrder];
                setSortField(f);
                setSortOrder(o);
              }}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold border outline-none cursor-pointer"
              style={{
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <option value="createdAt-desc">Newest Added</option>
              <option value="createdAt-asc">Oldest Added</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="stock-asc">Stock: Low to High</option>
              <option value="name-asc">Name: A to Z</option>
            </select>

            {/* View toggle */}
            <div 
              className="flex items-center p-0.5 rounded-full border"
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

        {/* Bulk Actions Banner */}
        {selectedIds.size > 0 && (
          <div 
            className="flex flex-wrap items-center justify-between gap-2.5 p-2 rounded-xl text-xs font-bold border"
            style={{ backgroundColor: theme.colors.brandLight, borderColor: theme.colors.border }}
          >
            <div className="flex items-center gap-2">
              <span style={{ color: theme.colors.brand }}>
                {selectedIds.size} of {totalItems} items selected
              </span>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="underline opacity-70 hover:opacity-100 cursor-pointer text-[11px]"
              >
                Clear
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleBulkStatus('ACTIVE')}
                disabled={saving}
                className="px-2.5 py-1 text-[11px] rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Mark Active
              </button>
              <button
                onClick={() => handleBulkStatus('DRAFT')}
                disabled={saving}
                className="px-2.5 py-1 text-[11px] rounded-lg bg-amber-600 text-white hover:bg-amber-700"
              >
                Mark Draft
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={saving}
                className="px-2.5 py-1 text-[11px] rounded-lg bg-rose-600 text-white hover:bg-rose-700"
              >
                Delete Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================== FIXED-HEIGHT SCROLLABLE CONTAINER ================== */}
      {/* THIS CONTAINER HAS FIXED HEIGHT AND ONLY ITS INTERNAL ROWS SCROLL! */}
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
            <p className="text-xs font-semibold opacity-60">Loading products...</p>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Package size={36} className="opacity-20 mb-2" />
            <p className="text-sm font-bold mb-1">No products found</p>
            <p className="text-xs opacity-60 max-w-sm mb-4">Try adjusting your search criteria or add a new product.</p>
            <button
              onClick={openCreate}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
              style={{ backgroundColor: theme.colors.brand }}
            >
              + Add Product
            </button>
          </div>
        ) : viewMode === 'table' ? (
          /* ================== INTERNAL SCROLLING TABLE ================== */
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto relative hide-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              {/* Sticky thead - stays pinned at top during row scroll */}
              <thead 
                className="sticky top-0 z-10 border-b text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-xs shadow-2xs"
                style={{ 
                  backgroundColor: theme.colors.surfaceSoft,
                  borderColor: theme.colors.border,
                  color: theme.colors.textMuted
                }}
              >
                <tr>
                  <th className="py-3 px-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.has(p.id))}
                      onChange={toggleSelectAllCurrent}
                      className="rounded cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 min-w-[240px]">Product</th>
                  <th className="py-3 px-4 min-w-[120px]">Product Code</th>
                  <th className="py-3 px-4 min-w-[150px]">Department / Brand</th>
                  <th className="py-3 px-4 min-w-[120px]">Pricing</th>
                  <th className="py-3 px-4 min-w-[110px]">Stock</th>
                  <th className="py-3 px-4 text-center min-w-[90px]">Status</th>
                  <th className="py-3 px-4 text-right min-w-[140px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: theme.colors.borderSoft }}>
                {paginatedProducts.map(p => {
                  const isSelected = selectedIds.has(p.id);
                  const brandName = (p as any).brand?.name || brands.find(b => b.id === p.brandId)?.name || '—';
                  const categoryName = (p as any).category?.name || categories.find(c => c.id === p.categoryId)?.name || '—';
                  const stock = p.stockQuantity ?? 0;
                  const primaryImg = p.images?.[0]?.imageUrl;

                  return (
                    <tr 
                      key={p.id}
                      className="transition-colors hover:bg-black/5"
                      style={{
                        backgroundColor: isSelected ? theme.colors.brandLight : 'transparent',
                      }}
                    >
                      {/* Checkbox */}
                      <td className="py-2.5 px-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(p.id)}
                          className="rounded cursor-pointer"
                        />
                      </td>

                      {/* Product Name & Image */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-xl border shrink-0 overflow-hidden flex items-center justify-center p-1 bg-white"
                            style={{ borderColor: theme.colors.border }}
                          >
                            {primaryImg ? (
                              <img 
                                src={resolvePublicImageUrl(primaryImg)} 
                                alt={p.name} 
                                className="w-full h-full object-contain mix-blend-multiply" 
                              />
                            ) : (
                              <Package size={16} className="opacity-30" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span 
                              onClick={() => openEdit(p)}
                              className="font-bold hover:underline cursor-pointer line-clamp-1 text-xs block leading-snug"
                              title={p.name}
                            >
                              {p.name}
                            </span>
                            <span className="text-[10px] opacity-60 truncate block mt-0.5">
                              {p.shortDescription || categoryName}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Product Code / SKU */}
                      <td className="py-2.5 px-4">
                        <span 
                          className="font-mono text-[10px] font-bold px-2 py-0.5 rounded border"
                          style={{
                            backgroundColor: theme.colors.surfaceSoft,
                            borderColor: theme.colors.border,
                            color: theme.colors.textMuted,
                          }}
                        >
                          {p.sku || 'EMP-101'}
                        </span>
                      </td>

                      {/* Category & Brand */}
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-xs truncate">{categoryName}</div>
                        <div className="text-[10px] opacity-60 truncate mt-0.5">{brandName}</div>
                      </td>

                      {/* Pricing */}
                      <td className="py-2.5 px-4">
                        {p.sellingPrice ? (
                          <div>
                            <span className="font-bold text-xs block">
                              ₹{p.sellingPrice.toLocaleString('en-IN')}
                            </span>
                            {p.mrp && p.mrp > p.sellingPrice && (
                              <span className="text-[10px] opacity-50 line-through">
                                ₹{p.mrp.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="opacity-40">—</span>
                        )}
                      </td>

                      {/* Stock Level */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                          <span className={`w-2 h-2 rounded-full ${
                            stock > 5 ? 'bg-emerald-500' : stock > 0 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}></span>
                          <span>{stock} units</span>
                        </div>
                      </td>

                      {/* Status (Styled like Reference Image 2 pill!) */}
                      <td className="py-2.5 px-4 text-center">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                            p.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {p.status || 'ACTIVE'}
                        </button>
                      </td>

                      {/* Actions (Styled like Reference Image 2!) */}
                      <td className="py-2.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick View Button (Exactly like Image 2!) */}
                          <button
                            onClick={() => openEdit(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5 transition-colors cursor-pointer"
                            style={{ 
                              borderColor: theme.colors.border,
                              color: theme.colors.text 
                            }}
                          >
                            <span>Quick View</span>
                            <span>&gt;</span>
                          </button>

                          {/* External link / view */}
                          <Link
                            to={`/products/${p.slug}`}
                            target="_blank"
                            className="p-1.5 rounded-lg border opacity-60 hover:opacity-100 hover:bg-black/5 transition-opacity"
                            style={{ borderColor: theme.colors.border }}
                            title="View on Storefront"
                          >
                            <ExternalLink size={13} />
                          </Link>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(p.id)}
                            disabled={deleting === p.id}
                            className="p-1.5 rounded-lg border text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-colors"
                            style={{ borderColor: theme.colors.border }}
                            title="Delete"
                          >
                            <Trash2 size={13} />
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
              {paginatedProducts.map(p => {
                const isSelected = selectedIds.has(p.id);
                const brandName = (p as any).brand?.name || brands.find(b => b.id === p.brandId)?.name || '—';
                const categoryName = (p as any).category?.name || categories.find(c => c.id === p.categoryId)?.name || '—';
                const stock = p.stockQuantity ?? 0;
                const primaryImg = p.images?.[0]?.imageUrl;

                return (
                  <div 
                    key={p.id}
                    className="border rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-md flex flex-col group"
                    style={{
                      backgroundColor: theme.colors.surface,
                      borderColor: isSelected ? theme.colors.brand : theme.colors.border,
                      boxShadow: isSelected ? `0 0 0 2px ${theme.colors.brand}` : undefined,
                    }}
                  >
                    {/* Square Image container with badges */}
                    <div 
                      className="relative aspect-square flex items-center justify-center p-4 border-b overflow-hidden"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                    >
                      {primaryImg ? (
                        <img 
                          src={resolvePublicImageUrl(primaryImg)} 
                          alt={p.name} 
                          className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200" 
                        />
                      ) : (
                        <Package size={36} className="opacity-30" />
                      )}

                      <div className="absolute top-2 left-2 z-10">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(p.id)}
                          className="rounded cursor-pointer w-4 h-4"
                        />
                      </div>

                      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1 items-end">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            p.status === 'ACTIVE'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-600 text-white'
                          }`}
                        >
                          {p.status || 'DRAFT'}
                        </button>
                      </div>

                      <div className="absolute bottom-2 left-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/75 text-white">
                          {stock} in stock
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-3.5 flex flex-col flex-1">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                        <span className="truncate">{brandName}</span>
                        <span className="font-mono">{p.sku || 'N/A'}</span>
                      </div>

                      <h3 
                        onClick={() => openEdit(p)}
                        className="font-bold text-xs leading-snug line-clamp-2 hover:underline cursor-pointer mb-2"
                      >
                        {p.name}
                      </h3>

                      <div className="text-[10px] opacity-60 flex items-center gap-1 mb-3">
                        <Tag size={10} />
                        <span className="truncate">{categoryName}</span>
                      </div>

                      <div className="mt-auto pt-2.5 border-t flex items-center justify-between" style={{ borderColor: theme.colors.borderSoft }}>
                        <div>
                          {p.sellingPrice ? (
                            <span className="font-bold text-xs block">
                              ₹{p.sellingPrice.toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-[10px] opacity-40">Price unset</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(p)}
                            className="px-2 py-1 text-[11px] font-bold rounded-lg border hover:bg-black/5"
                            style={{ borderColor: theme.colors.border }}
                          >
                            Quick View &gt;
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            disabled={deleting === p.id}
                            className="p-1 rounded-lg border text-rose-500 hover:bg-rose-50"
                            style={{ borderColor: theme.colors.border }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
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

      {/* ================== PRODUCT MODAL ================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={closeModal} />
          
          <div 
            className="relative rounded-2xl shadow-2xl border w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
          >
            {/* Modal Header */}
            <div 
              className="h-16 px-6 border-b flex items-center justify-between shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs"
                  style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                >
                  <Package size={16} />
                </div>
                <div>
                  <h2 className="text-base font-extrabold leading-tight">
                    {editing ? 'Edit Product Record' : 'Create New Product'}
                  </h2>
                  <p className="text-xs opacity-60">
                    {editing ? `Record ID: ${editing.id}` : 'Fill in product specs, pricing, and media'}
                  </p>
                </div>
              </div>
              <button 
                onClick={closeModal}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div 
              className="flex items-center px-6 border-b gap-2 shrink-0 overflow-x-auto hide-scrollbar"
              style={{ borderColor: theme.colors.border }}
            >
              {(['general', 'pricing', 'media', 'merchandising', 'localization'] as const).map((tab, idx) => {
                const labels = ['1. General Info', '2. Pricing & Stock', '3. Images & Media', '4. Showcase & Tags', '5. Localization'];
                const isActive = modalTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setModalTab(tab)}
                    className="py-3 px-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap"
                    style={{
                      borderColor: isActive ? theme.colors.brand : 'transparent',
                      color: isActive ? theme.colors.brand : theme.colors.textMuted,
                    }}
                  >
                    {labels[idx]}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {modalTab === 'general' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">Product Name *</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        placeholder="e.g. 55-inch 4K Ultra HD Smart LED TV"
                        value={form.name || ''}
                        onChange={e => {
                          set('name', e.target.value);
                          if (!editing) set('slug', slugify(e.target.value));
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">URL Slug</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.slug || ''}
                        onChange={e => set('slug', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">SKU Code</label>
                      <input
                        type="text"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-mono font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        placeholder="e.g. TV-SAM-55-4K"
                        value={form.sku || ''}
                        onChange={e => set('sku', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">Category</label>
                      <select
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none cursor-pointer"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.categoryId || ''}
                        onChange={e => set('categoryId', e.target.value)}
                      >
                        <option value="">Select Category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">Brand</label>
                      <select
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none cursor-pointer"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.brandId || ''}
                        onChange={e => set('brandId', e.target.value)}
                      >
                        <option value="">Select Brand</option>
                        {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Short Subtitle</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                      placeholder="e.g. 5 Years Wood Warranty"
                      value={form.shortDescription || ''}
                      onChange={e => set('shortDescription', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Full Description</label>
                    <textarea
                      rows={4}
                      className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                      value={form.description || ''}
                      onChange={e => set('description', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {modalTab === 'pricing' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">Selling Price (₹) *</label>
                      <input
                        type="number"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.sellingPrice ?? ''}
                        onChange={e => set('sellingPrice', e.target.value ? Number(e.target.value) : undefined)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">MRP (₹)</label>
                      <input
                        type="number"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.mrp ?? ''}
                        onChange={e => set('mrp', e.target.value ? Number(e.target.value) : undefined)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1 opacity-80">Stock Quantity</label>
                      <input
                        type="number"
                        className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                        style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                        value={form.stockQuantity ?? 0}
                        onChange={e => set('stockQuantity', Number(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'media' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-bold opacity-85">Product Images ({galleryImages.length})</label>
                      <p className="text-[11px] opacity-60">Pick from your <code className="font-mono">public/Images</code> library, Media Library, upload files, or paste URLs.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImagePicker(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-xs"
                        style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                      >
                        <FolderOpen size={14} />
                        <span>Browse Public / Library</span>
                      </button>
                      <label className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1.5" style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}>
                        <Upload size={14} />
                        <span>Upload</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="flex-1 px-3 py-2 border rounded-xl text-xs font-medium outline-none"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                      placeholder="Paste image URL or Images/image copy 49.png..."
                      value={imageUrlInput}
                      onChange={e => setImageUrlInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = imageUrlInput.trim();
                        if (!val) return;
                        setGalleryImages(prev => (prev.includes(val) ? prev : [...prev, val]));
                        setImageUrlInput('');
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold border"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                    >
                      Add URL
                    </button>
                  </div>

                  {galleryImages.length === 0 ? (
                    <div
                      className="py-10 rounded-2xl border-2 border-dashed text-center opacity-70"
                      style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.bg }}
                    >
                      <Package size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-xs font-bold">No images added yet</p>
                      <p className="text-[11px] opacity-70 mt-1">Click &ldquo;Browse Public / Library&rdquo; to pick from showroom images.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {galleryImages.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="rounded-xl border overflow-hidden flex flex-col"
                          style={{
                            borderColor: idx === 0 ? theme.colors.brand : theme.colors.border,
                            backgroundColor: theme.colors.bg,
                          }}
                        >
                          <div className="relative aspect-square bg-white flex items-center justify-center p-2">
                            <img src={resolvePublicImageUrl(url)} alt={`Product ${idx + 1}`} className="w-full h-full object-contain" />
                            {idx === 0 && (
                              <span
                                className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase"
                                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                              >
                                Primary
                              </span>
                            )}
                          </div>
                          <div className="p-2 flex items-center justify-between gap-1 border-t" style={{ borderColor: theme.colors.borderSoft }}>
                            {idx !== 0 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setGalleryImages(prev => [url, ...prev.filter((_, i) => i !== idx)]);
                                }}
                                className="text-[10px] font-bold hover:underline"
                                style={{ color: theme.colors.brand }}
                              >
                                Set Primary
                              </button>
                            ) : (
                              <span className="text-[10px] opacity-60 font-semibold">Cover</span>
                            )}
                            <button
                              type="button"
                              onClick={() => setGalleryImages(prev => prev.filter((_, i) => i !== idx))}
                              className="p-1 rounded text-rose-500 hover:bg-rose-50"
                              title="Remove image"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <ImagePickerModal
                    isOpen={showImagePicker}
                    onClose={() => setShowImagePicker(false)}
                    onSelect={url => {
                      setGalleryImages(prev => (prev.includes(url) ? prev : [...prev, url]));
                    }}
                    currentValue={galleryImages[0] || ''}
                    title="Add Product Image"
                  />
                </div>
              )}

              {modalTab === 'merchandising' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer p-3 rounded-xl border" style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }}>
                      <input type="checkbox" checked={form.featured || false} onChange={e => set('featured', e.target.checked)} />
                      <span>Featured Showcase</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer p-3 rounded-xl border" style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }}>
                      <input type="checkbox" checked={form.newArrival || false} onChange={e => set('newArrival', e.target.checked)} />
                      <span>New Arrival Badge</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer p-3 rounded-xl border" style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }}>
                      <input type="checkbox" checked={form.popular || false} onChange={e => set('popular', e.target.checked)} />
                      <span>Popular / Bestseller</span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Warranty Info</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                      placeholder="e.g. 1 Year Comprehensive + 10 Years Compressor"
                      value={form.warranty || ''}
                      onChange={e => set('warranty', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 opacity-80">Tags (comma separated)</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-lg text-xs font-medium outline-none"
                      style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
                      placeholder="4K TV, Smart TV, Dolby Atmos"
                      value={tagsInput}
                      onChange={e => setTagsInput(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {modalTab === 'localization' && (
                <LocalizedFieldsEditor
                  translations={form.translations || {}}
                  onChange={t => set('translations', t)}
                />
              )}
            </div>

            {/* Modal Footer */}
            <div 
              className="h-16 px-6 border-t flex items-center justify-between shrink-0"
              style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
            >
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 text-xs font-bold opacity-70 hover:opacity-100"
              >
                Cancel
              </button>
              
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-sm disabled:opacity-50"
                style={{ backgroundColor: theme.colors.brand }}
              >
                {saving ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
