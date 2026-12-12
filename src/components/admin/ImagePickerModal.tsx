import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderOpen,
  Image as ImageIcon,
  Link as LinkIcon,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  PUBLIC_IMAGE_ASSETS,
  resolvePublicImageUrl,
  type PublicImageAspect,
  type PublicImageAsset,
  type PublicImageCategory,
} from '../../lib/publicImages';
import { mediaApi } from '../../services/cmsApi';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

interface UploadedMediaAsset {
  id: string;
  url: string;
  name?: string;
  alt_text?: string;
  source_type?: string;
  created_at?: string;
}

interface ImagePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string, meta?: { title?: string; alt?: string }) => void;
  currentValue?: string;
  recommendedAspect?: PublicImageAspect | 'any';
  title?: string;
}

const ASPECT_FILTERS: Array<{ id: 'all' | PublicImageAspect; label: string }> = [
  { id: 'all', label: 'All Sizes' },
  { id: '16:9', label: '16:9 Wide' },
  { id: '1:1', label: '1:1 Square' },
  { id: '4:3', label: '4:3 Promo' },
  { id: '9:16', label: '9:16 Mobile' },
];

const CATEGORY_FILTERS: Array<{ id: 'all' | PublicImageCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hero', label: 'Hero Banners' },
  { id: 'category', label: 'Categories' },
  { id: 'appliances', label: 'Appliances' },
  { id: 'furniture', label: 'Furniture & Mandirs' },
  { id: 'promo', label: 'Offers & EMI' },
  { id: 'branding', label: 'Logos' },
];

export default function ImagePickerModal({
  isOpen,
  onClose,
  onSelect,
  currentValue = '',
  recommendedAspect = 'any',
  title = 'Choose Image from Showroom Library',
}: ImagePickerModalProps) {
  const { theme } = useAdminTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [activeTab, setActiveTab] = useState<'public' | 'media' | 'upload'>('public');
  const [search, setSearch] = useState('');
  const [aspectFilter, setAspectFilter] = useState<'all' | PublicImageAspect>(
    recommendedAspect === 'any' ? 'all' : recommendedAspect
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | PublicImageCategory>('all');
  const [uploadedAssets, setUploadedAssets] = useState<UploadedMediaAsset[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  // Reset aspect filter when modal opens with a recommended ratio
  useEffect(() => {
    if (isOpen) {
      setAspectFilter(recommendedAspect === 'any' ? 'all' : recommendedAspect);
      setSearch('');
      setUploadError('');
      setCustomUrl(currentValue || '');
    }
  }, [isOpen, recommendedAspect, currentValue]);

  // Native <dialog> open/close + Safari closedby="any" light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Progressive fallback when closedBy is unsupported (e.g. Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    const needsFallback = !('closedBy' in HTMLDialogElement.prototype);
    if (needsFallback) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (needsFallback) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'media') return;
    let active = true;
    setLoadingMedia(true);
    mediaApi.getAll().then(res => {
      if (!active) return;
      if (res.success && res.data) {
        setUploadedAssets(res.data);
      }
      setLoadingMedia(false);
    });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab]);

  const filteredPublic = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PUBLIC_IMAGE_ASSETS.filter(asset => {
      if (aspectFilter !== 'all' && asset.aspect !== aspectFilter) return false;
      if (categoryFilter !== 'all' && asset.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        asset.title.toLowerCase().includes(q) ||
        asset.fileName.toLowerCase().includes(q) ||
        asset.description.toLowerCase().includes(q) ||
        asset.tags.some(t => t.toLowerCase().includes(q))
      );
    });
  }, [search, aspectFilter, categoryFilter]);

  const filteredMedia = useMemo(() => {
    const q = search.trim().toLowerCase();
    return uploadedAssets.filter(asset => {
      if (!q) return true;
      return (
        (asset.name || '').toLowerCase().includes(q) ||
        (asset.alt_text || '').toLowerCase().includes(q) ||
        asset.url.toLowerCase().includes(q)
      );
    });
  }, [uploadedAssets, search]);

  const handleSelectPublic = (asset: PublicImageAsset) => {
    onSelect(asset.path, { title: asset.title, alt: asset.description });
    onClose();
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds 10 MB limit.');
      return;
    }
    setUploadError('');
    setUploading(true);
    const res = await mediaApi.uploadFile(file);
    if (res.success && res.url) {
      await mediaApi.create({
        source_type: 'UPLOAD',
        url: res.url,
        storage_key: res.storageKey || null,
        alt_text: file.name,
        name: file.name,
        mime_type: file.type,
        file_size: file.size,
      });
      setUploading(false);
      onSelect(res.url, { title: file.name, alt: file.name });
      onClose();
    } else {
      setUploading(false);
      setUploadError(res.error || 'Upload failed.');
    }
  };

  const handleApplyCustomUrl = () => {
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    onSelect(trimmed);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="w-[min(1040px,calc(100vw-1.5rem))] rounded-3xl overflow-hidden shadow-2xl"
    >
      {isOpen && (
        <div
          className="flex flex-col max-h-[88dvh] border rounded-3xl overflow-hidden"
          style={{
            backgroundColor: theme.colors.surface,
            color: theme.colors.text,
            borderColor: theme.colors.border,
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b shrink-0"
            style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
              >
                <ImageIcon size={18} />
              </div>
              <div className="min-w-0">
                <h1 id={titleId} className="text-base sm:text-lg font-extrabold truncate">
                  {title}
                </h1>
                <p className="text-xs opacity-70 truncate">
                  Pick from {PUBLIC_IMAGE_ASSETS.length} built-in images in <code className="font-mono">public/Images</code>, uploaded media, or upload new.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close image picker"
              className="p-2 rounded-xl border hover:opacity-80 shrink-0"
              style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surface }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Tabs & Search */}
          <div
            className="px-5 sm:px-6 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
            style={{ borderColor: theme.colors.border }}
          >
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
              {[
                { id: 'public' as const, label: `Public Folder (${PUBLIC_IMAGE_ASSETS.length})`, icon: FolderOpen },
                { id: 'media' as const, label: 'Media Library', icon: Sparkles },
                { id: 'upload' as const, label: 'Upload / URL', icon: Upload },
              ].map(tab => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border"
                    style={{
                      backgroundColor: active ? theme.colors.brand : theme.colors.surfaceSoft,
                      color: active ? theme.colors.brandText : theme.colors.text,
                      borderColor: active ? theme.colors.brand : theme.colors.border,
                    }}
                  >
                    <tab.icon size={14} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab !== 'upload' && (
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="search"
                  autoFocus
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by keyword, TV, mandir..."
                  className="w-full pl-9 pr-3 py-2 text-xs font-medium rounded-xl border outline-none"
                  style={{
                    backgroundColor: theme.colors.bg,
                    borderColor: theme.colors.border,
                    color: theme.colors.text,
                  }}
                />
              </div>
            )}
          </div>

          {/* Sub-filters for Public Folder */}
          {activeTab === 'public' && (
            <div
              className="px-5 sm:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0"
              style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.borderSoft }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORY_FILTERS.map(cat => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all"
                      style={{
                        backgroundColor: active ? theme.colors.brandLight : theme.colors.surface,
                        color: active ? theme.colors.brand : theme.colors.textMuted,
                        borderColor: active ? theme.colors.brand : theme.colors.border,
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto">
                {ASPECT_FILTERS.map(asp => {
                  const active = aspectFilter === asp.id;
                  return (
                    <button
                      key={asp.id}
                      type="button"
                      onClick={() => setAspectFilter(asp.id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap"
                      style={{
                        backgroundColor: active ? theme.colors.brand : 'transparent',
                        color: active ? theme.colors.brandText : theme.colors.textMuted,
                        borderColor: active ? theme.colors.brand : theme.colors.border,
                      }}
                    >
                      {asp.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 min-h-[320px]">
            {activeTab === 'public' && (
              <>
                {filteredPublic.length === 0 ? (
                  <div className="py-16 text-center opacity-70">
                    <ImageIcon size={40} className="mx-auto mb-3 opacity-40" />
                    <p className="text-sm font-bold">No matching public images</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setAspectFilter('all');
                        setCategoryFilter('all');
                      }}
                      className="mt-3 px-4 py-1.5 rounded-lg text-xs font-bold border"
                      style={{ borderColor: theme.colors.border }}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {filteredPublic.map(asset => {
                      const isSelected = currentValue === asset.path || currentValue?.endsWith(asset.fileName);
                      return (
                        <button
                          key={asset.fileName}
                          type="button"
                          onClick={() => handleSelectPublic(asset)}
                          className="group text-left rounded-2xl border overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col"
                          style={{
                            backgroundColor: theme.colors.surface,
                            borderColor: isSelected ? theme.colors.brand : theme.colors.border,
                            boxShadow: isSelected ? `0 0 0 2px ${theme.colors.brand}` : undefined,
                          }}
                        >
                          <div
                            className="relative aspect-[4/3] w-full overflow-hidden flex items-center justify-center"
                            style={{ backgroundColor: theme.colors.surfaceSoft }}
                          >
                            <img
                              src={resolvePublicImageUrl(asset.path)}
                              alt={asset.title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-black/75 text-white">
                              {asset.aspect}
                            </span>
                            {asset.featured && (
                              <span
                                className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold"
                                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                              >
                                Studio HD
                              </span>
                            )}
                            {isSelected && (
                              <span className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                                <Check size={14} />
                              </span>
                            )}
                          </div>
                          <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                            <p className="text-xs font-bold line-clamp-1">{asset.title}</p>
                            <div className="flex items-center justify-between text-[10px] opacity-60 font-mono">
                              <span className="truncate">{asset.fileName}</span>
                              <span>{asset.width}×{asset.height}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'media' && (
              <>
                {loadingMedia ? (
                  <div className="py-16 text-center text-xs font-bold opacity-60">Loading Media Library...</div>
                ) : filteredMedia.length === 0 ? (
                  <div className="py-16 text-center opacity-70">
                    <Sparkles size={36} className="mx-auto mb-3 opacity-40" />
                    <p className="text-sm font-bold">No uploaded media assets found</p>
                    <p className="text-xs opacity-70 mt-1">
                      Switch to Public Folder to use built-in showroom assets, or Upload / URL to add new images.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {filteredMedia.map(asset => {
                      const isSelected = currentValue === asset.url;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => {
                            onSelect(asset.url, { title: asset.name, alt: asset.alt_text });
                            onClose();
                          }}
                          className="group text-left rounded-2xl border overflow-hidden transition-all hover:shadow-md flex flex-col"
                          style={{
                            backgroundColor: theme.colors.surface,
                            borderColor: isSelected ? theme.colors.brand : theme.colors.border,
                          }}
                        >
                          <div
                            className="relative aspect-[4/3] w-full overflow-hidden"
                            style={{ backgroundColor: theme.colors.surfaceSoft }}
                          >
                            <img
                              src={resolvePublicImageUrl(asset.url)}
                              alt={asset.alt_text || asset.name || ''}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            {isSelected && (
                              <span className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                                <Check size={14} />
                              </span>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="text-xs font-bold truncate">{asset.name || asset.alt_text || 'Asset'}</p>
                            <p className="text-[10px] opacity-60 uppercase">{asset.source_type || 'ASSET'}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'upload' && (
              <div className="max-w-xl mx-auto space-y-6 py-4">
                <label
                  className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors hover:opacity-90"
                  style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }}
                >
                  <Upload size={28} className="mb-2 opacity-70" />
                  <span className="text-sm font-bold">
                    {uploading ? 'Uploading image...' : 'Click to Upload Image (PNG, JPG, WebP)'}
                  </span>
                  <span className="text-xs opacity-60 mt-1">Saves to Cloudinary or Supabase Media Library</span>
                  <input type="file" accept="image/*" onChange={handleUploadFile} className="hidden" disabled={uploading} />
                </label>

                {uploadError && (
                  <p className="text-xs font-bold text-rose-600 text-center">{uploadError}</p>
                )}

                <div className="pt-4 border-t space-y-3" style={{ borderColor: theme.colors.border }}>
                  <label className="block text-xs font-bold uppercase tracking-wider opacity-75">
                    Or Enter Image URL / Public Path
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        type="text"
                        value={customUrl}
                        onChange={e => setCustomUrl(e.target.value)}
                        placeholder="Images/image copy 49.png or https://..."
                        className="w-full pl-9 pr-3 py-2.5 text-xs font-medium rounded-xl border outline-none"
                        style={{
                          backgroundColor: theme.colors.bg,
                          borderColor: theme.colors.border,
                          color: theme.colors.text,
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCustomUrl}
                      className="px-4 py-2 rounded-xl text-xs font-bold"
                      style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                    >
                      Use Image
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
