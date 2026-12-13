import { supabase as usageClient } from '../../lib/supabase';
import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  Link as LinkIcon,
  Trash2,
  Copy,
  ExternalLink,
  Search,
  FileImage,
  Cloud,
  Check,
  X,
  Pencil,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';
import { mediaApi } from '../../services/cmsApi';
import { cloudinaryService, type CloudinaryConfig } from '../../services/cloudinaryService';
import {
  PUBLIC_IMAGE_ASSETS,
  resolvePublicImageUrl,
  type PublicImageAspect,
} from '../../lib/publicImages';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

export default function MediaLibrary() {
  const { theme, mode } = useAdminTheme();
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [syncingPublic, setSyncingPublic] = useState(false);
  const [activeTab, setActiveTab] = useState<'public' | 'uploaded'>('public');
  const [aspectFilter, setAspectFilter] = useState<'all' | PublicImageAspect>('all');
  const [urlInput, setUrlInput] = useState('');
  const [altInput, setAltInput] = useState('');
  const [search, setSearch] = useState('');
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [showCloudinaryModal, setShowCloudinaryModal] = useState(false);
  const [cConfig, setCConfig] = useState<CloudinaryConfig>(cloudinaryService.getConfig());
  const [cSaved, setCSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingAsset, setEditingAsset] = useState<any | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editName, setEditName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    loadAssets();
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  const loadAssets = async () => {
    const res = await mediaApi.getAll();
    if (res.success) setAssets(res.data || []);
    setLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setUploading(true);

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} is not an image.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert(`${file.name} exceeds the 10 MB upload limit.`);
        continue;
      }
      const result = await mediaApi.uploadFile(file);
      if (result.success && result.url) {
        await mediaApi.create({
          source_type: 'UPLOAD',
          url: result.url,
          storage_key: result.storageKey || null,
          alt_text: file.name,
          name: file.name,
          mime_type: file.type,
          file_size: file.size,
        });
      }
    }
    await loadAssets();
    setUploading(false);
    setActiveTab('uploaded');
    notify('Upload completed');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUrlAdd = async () => {
    if (!urlInput) return;
    try {
      new URL(urlInput);
    } catch {
      alert('Please enter a valid URL');
      return;
    }
    if (!urlInput.startsWith('https://')) {
      alert('Only HTTPS URLs are supported');
      return;
    }
    await mediaApi.create({
      source_type: 'URL',
      url: urlInput,
      alt_text: altInput || urlInput,
      name: altInput || urlInput.split('/').pop() || 'Image',
    });
    setUrlInput('');
    setAltInput('');
    setShowUrlForm(false);
    setActiveTab('uploaded');
    await loadAssets();
    notify('Image URL added');
  };

  const handleSyncPublicToMedia = async () => {
    setSyncingPublic(true);
    const existingUrls = new Set(assets.map(a => a.url));
    let createdCount = 0;

    for (const item of PUBLIC_IMAGE_ASSETS) {
      if (existingUrls.has(item.path)) continue;
      const res = await mediaApi.create({
        source_type: 'URL',
        type: item.category,
        url: item.path,
        alt_text: item.description,
        name: item.title,
        mime_type: 'image/png',
        width: item.width,
        height: item.height,
      });
      if (res.success) createdCount += 1;
    }

    await loadAssets();
    setSyncingPublic(false);
    notify(
      createdCount > 0
        ? `Synced ${createdCount} new public/Images assets to Media Library`
        : 'All public/Images assets are already synced!'
    );
  };

  const inspectUsage = async (id:string) => {
    const {data,error}=await usageClient.rpc('media_usage',{p_asset:id});
    if(error){alert(error.message);return;}
    alert(data?.length ? 'Referenced by: '+data.join(', ') : 'No exact URL references found. Physical file retained for safety.');
  };
  const handleDelete = async (id: string) => {
    const asset = assets.find(item => item.id === id);
    if (!asset) return;
    if (
      !confirm(
        `Delete "${asset.name || asset.alt_text || 'this image'}"? Referenced assets cannot be removed. The original stored file will be retained.`
      )
    )
      return;
    const res = await mediaApi.delete(id);
    if (!res.success) {
      alert(res.error || 'Could not delete this image.');
      return;
    }
    await loadAssets();
    notify('Asset removed');
  };

  const openEdit = (asset: any) => {
    setEditingAsset(asset);
    setEditName(asset.name || '');
    setEditAlt(asset.alt_text || '');
  };

  const saveEdit = async () => {
    if (!editingAsset) return;
    const res = await mediaApi.update(editingAsset.id, {
      name: editName.trim(),
      alt_text: editAlt.trim(),
    });
    if (!res.success) {
      alert(res.error || 'Could not update image details.');
      return;
    }
    setEditingAsset(null);
    await loadAssets();
    notify('Media details saved');
  };

  const copyUrl = (url: string, key: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
    notify(`Copied: ${url}`);
  };

  const filteredPublic = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PUBLIC_IMAGE_ASSETS.filter(item => {
      if (aspectFilter !== 'all' && item.aspect !== aspectFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q))
      );
    });
  }, [search, aspectFilter]);

  const filteredUploaded = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(
      a =>
        !q ||
        a.name?.toLowerCase().includes(q) ||
        a.alt_text?.toLowerCase().includes(q) ||
        a.url?.toLowerCase().includes(q)
    );
  }, [assets, search]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 hide-scrollbar">
      <div className="max-w-7xl mx-auto pb-12 space-y-6">
        {toastMsg && (
          <div
            className="fixed top-6 right-6 z-[250] px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 border"
            style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText, borderColor: theme.colors.border }}
          >
            <Check size={14} />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1
                className="text-2xl font-extrabold tracking-tight"
                style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit', color: theme.colors.text }}
              >
                Media Library
              </h1>
              {cloudinaryService.isConfigured() ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Cloudinary CDN Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  Supabase + Public Assets
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm opacity-70">
              {PUBLIC_IMAGE_ASSETS.length} built-in images in <code className="font-mono">public/Images</code> · {assets.length} saved in database
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSyncPublicToMedia}
              disabled={syncingPublic}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
              title="Register all public/Images assets into Supabase media_assets table"
            >
              <RefreshCw size={14} className={syncingPublic ? 'animate-spin' : ''} />
              <span>{syncingPublic ? 'Syncing...' : 'Sync Public Images to DB'}</span>
            </button>

            <button
              onClick={() => setShowCloudinaryModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
            >
              <Cloud size={14} />
              <span>Cloudinary</span>
            </button>

            <button
              onClick={() => setShowUrlForm(!showUrlForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
              style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
            >
              <LinkIcon size={14} />
              <span>Add URL</span>
            </button>

            <label
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shadow-sm"
              style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
            >
              <Upload size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Add URL Form */}
        {showUrlForm && (
          <div
            className="border rounded-2xl p-5 shadow-xs space-y-4"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
          >
            <h3 className="text-sm font-bold">Add External Image</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5">
                  Image URL (HTTPS only)
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={e => setUrlInput(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="w-full px-3 py-2 text-xs rounded-xl border outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5">
                  Alt Text / Name
                </label>
                <input
                  type="text"
                  value={altInput}
                  onChange={e => setAltInput(e.target.value)}
                  placeholder="Descriptive name"
                  className="w-full px-3 py-2 text-xs rounded-xl border outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleUrlAdd}
                className="px-4 py-2 rounded-xl text-xs font-bold"
                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
              >
                Add to Library
              </button>
              <button
                onClick={() => setShowUrlForm(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border"
                style={{ borderColor: theme.colors.border }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Main Gallery Panel */}
        <div
          className="border rounded-2xl overflow-hidden shadow-xs"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          {/* Toolbar */}
          <div
            className="p-4 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            style={{ backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab('public')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer"
                style={{
                  backgroundColor: activeTab === 'public' ? theme.colors.brand : theme.colors.surface,
                  color: activeTab === 'public' ? theme.colors.brandText : theme.colors.text,
                  borderColor: activeTab === 'public' ? theme.colors.brand : theme.colors.border,
                }}
              >
                <FolderOpen size={14} />
                <span>Public Folder ({PUBLIC_IMAGE_ASSETS.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('uploaded')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer"
                style={{
                  backgroundColor: activeTab === 'uploaded' ? theme.colors.brand : theme.colors.surface,
                  color: activeTab === 'uploaded' ? theme.colors.brandText : theme.colors.text,
                  borderColor: activeTab === 'uploaded' ? theme.colors.brand : theme.colors.border,
                }}
              >
                <FileImage size={14} />
                <span>Database / Uploaded ({assets.length})</span>
              </button>

              {activeTab === 'public' && (
                <div className="flex items-center gap-1 ml-1">
                  {(['all', '16:9', '1:1', '4:3', '9:16'] as const).map(asp => (
                    <button
                      key={asp}
                      onClick={() => setAspectFilter(asp)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border"
                      style={{
                        backgroundColor: aspectFilter === asp ? theme.colors.brandLight : 'transparent',
                        color: aspectFilter === asp ? theme.colors.brand : theme.colors.textMuted,
                        borderColor: aspectFilter === asp ? theme.colors.brand : theme.colors.border,
                      }}
                    >
                      {asp === 'all' ? 'All Ratios' : asp}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative w-full lg:w-72">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search images, TV, mandir, logo..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs font-medium outline-none"
                style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
              />
            </div>
          </div>

          <div className="p-5">
            {activeTab === 'public' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {filteredPublic.map(asset => (
                  <div
                    key={asset.fileName}
                    className="group border rounded-2xl overflow-hidden flex flex-col transition-all hover:shadow-md"
                    style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border }}
                  >
                    <div
                      className="aspect-[4/3] relative overflow-hidden flex items-center justify-center"
                      style={{ backgroundColor: theme.colors.surfaceSoft }}
                    >
                      <img
                        src={resolvePublicImageUrl(asset.path)}
                        alt={asset.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-extrabold bg-black/75 text-white">
                        {asset.aspect}
                      </span>
                      <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          onClick={() => copyUrl(asset.path, asset.fileName)}
                          className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-[11px] font-bold flex items-center gap-1 shadow"
                        >
                          {copiedId === asset.fileName ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedId === asset.fileName ? 'Copied' : 'Copy Path'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
                      <p className="text-xs font-bold line-clamp-1">{asset.title}</p>
                      <div className="flex items-center justify-between text-[10px] opacity-60 font-mono">
                        <span className="truncate">{asset.fileName}</span>
                        <span>{asset.width}×{asset.height}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : loading ? (
              <div className="py-16 text-center text-xs font-bold opacity-60">Loading database media...</div>
            ) : filteredUploaded.length === 0 ? (
              <div className="py-14 text-center">
                <FileImage size={40} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm font-bold">
                  {search ? 'No images match your search.' : 'No database media entries yet.'}
                </p>
                <p className="text-xs opacity-70 mt-1">
                  Click &ldquo;Sync Public Images to DB&rdquo; or upload a new image.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {filteredUploaded.map(asset => (
                  <div
                    key={asset.id}
                    className="group border rounded-2xl overflow-hidden hover:shadow-md transition-all flex flex-col"
                    style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border }}
                  >
                    <div
                      className="aspect-square relative overflow-hidden flex items-center justify-center"
                      style={{ backgroundColor: theme.colors.surfaceSoft }}
                    >
                      <img
                        src={resolvePublicImageUrl(asset.url)}
                        alt={asset.alt_text || ''}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />

                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEdit(asset)}
                          className="p-2 bg-white rounded-lg text-slate-900 hover:bg-slate-100 shadow-sm"
                          title="Edit name and alt text"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => copyUrl(asset.url, asset.id)}
                          className="p-2 bg-white rounded-lg text-slate-900 hover:bg-slate-100 shadow-sm"
                          title="Copy URL"
                        >
                          <Copy size={14} />
                        </button>
                        <a
                          href={resolvePublicImageUrl(asset.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 bg-white rounded-lg text-slate-900 hover:bg-slate-100 shadow-sm"
                          title="Open in new tab"
                        >
                          <ExternalLink size={14} />
                        </a>
                        <button title="Check references" className="p-2 bg-white rounded-lg text-slate-700 shadow-sm" onClick={()=>inspectUsage(asset.id)}>Usage</button>
                          <button
                          onClick={() => handleDelete(asset.id)}
                          className="p-2 bg-white rounded-lg text-rose-600 hover:bg-rose-50 shadow-sm"
                          title="Remove asset metadata"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <span
                        className={`absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                          asset.source_type === 'UPLOAD' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {asset.source_type}
                      </span>
                    </div>
                    <div className="p-2.5 border-t" style={{ borderColor: theme.colors.borderSoft }}>
                      <p className="text-[11px] font-bold truncate">{asset.name || asset.alt_text || 'Untitled'}</p>
                      <p className="text-[10px] opacity-60 truncate">
                        {asset.created_at ? new Date(asset.created_at).toLocaleDateString() : 'Local'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Asset Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-2xl border p-5 shadow-2xl"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base">Edit Media Details</h2>
              <button onClick={() => setEditingAsset(null)} className="p-1.5 rounded-lg hover:bg-black/5" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <label className="block text-xs font-bold opacity-80">
                File name
                <input
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="block text-xs font-bold opacity-80">
                Alt text
                <textarea
                  value={editAlt}
                  onChange={e => setEditAlt(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full resize-y rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setEditingAsset(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
                style={{ borderColor: theme.colors.border }}
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="px-4 py-2 rounded-xl text-xs font-bold"
                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
              >
                Save Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cloudinary Configuration Modal */}
      {showCloudinaryModal && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="relative w-full max-w-lg rounded-3xl shadow-2xl border p-6 sm:p-8"
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text }}
          >
            <button
              onClick={() => setShowCloudinaryModal(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center border"
              style={{ borderColor: theme.colors.border }}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor: theme.colors.brandLight, color: theme.colors.brand }}
              >
                <Cloud size={22} />
              </div>
              <div>
                <h3 className="font-bold text-lg">Cloudinary Integration</h3>
                <p className="text-xs opacity-65">Works 100% on GitHub Pages without exposing API secrets</p>
              </div>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                cloudinaryService.saveConfig(cConfig);
                setCSaved(true);
                setTimeout(() => setCSaved(false), 2000);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 opacity-80">
                  Cloud Name *
                </label>
                <input
                  type="text"
                  required
                  value={cConfig.cloudName}
                  onChange={e => setCConfig(c => ({ ...c, cloudName: e.target.value.trim() }))}
                  placeholder="e.g. dxyz1234"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 opacity-80">
                  Upload Preset (Unsigned) *
                </label>
                <input
                  type="text"
                  required
                  value={cConfig.uploadPreset}
                  onChange={e => setCConfig(c => ({ ...c, uploadPreset: e.target.value.trim() }))}
                  placeholder="e.g. shivam_products_upload"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 opacity-80">
                  Folder (Optional)
                </label>
                <input
                  type="text"
                  value={cConfig.folder || ''}
                  onChange={e => setCConfig(c => ({ ...c, folder: e.target.value.trim() }))}
                  placeholder="e.g. shivam_electronics"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: theme.colors.border }}>
                <button
                  type="button"
                  onClick={() => {
                    cloudinaryService.clearConfig();
                    setCConfig({ cloudName: '', uploadPreset: '', folder: '' });
                    setCSaved(true);
                    setTimeout(() => setCSaved(false), 2000);
                  }}
                  className="text-xs font-bold text-rose-500 hover:underline"
                >
                  Reset to Supabase Storage
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCloudinaryModal(false)}
                    className="px-4 py-2 text-xs font-bold rounded-xl border"
                    style={{ borderColor: theme.colors.border }}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
                    style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                  >
                    {cSaved ? <Check size={14} /> : null}
                    <span>{cSaved ? 'Saved Active!' : 'Save & Activate'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
