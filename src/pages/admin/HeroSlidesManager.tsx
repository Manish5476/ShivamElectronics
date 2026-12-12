import { useEffect, useState } from 'react';
import { bannersApi } from '../../services/electronicsApi';
import type { Banner } from '../../types/electronics';
import { Plus, Pencil, Trash2, X, CheckCircle, AlertCircle } from 'lucide-react';
import ImagePickerField from '../../components/admin/ImagePickerField';
import { resolvePublicImageUrl } from '../../lib/publicImages';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

const EMPTY_BANNER: Partial<Banner> = {
  title: '',
  heading: '',
  subheading: '',
  description: '',
  desktopImageUrl: '',
  mobileImageUrl: '',
  ctaText: 'Explore',
  ctaLink: '/categories',
  status: 'ACTIVE',
  active: true,
  displayOrder: 1,
  sortOrder: 1,
  startDate: '',
  endDate: '',
};

export default function HeroSlidesManager() {
  const { theme, mode } = useAdminTheme();
  const [slides, setSlides] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Partial<Banner>>(EMPTY_BANNER);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    setLoading(true);
    const result = await bannersApi.getAll();
    if (result.success) setSlides(result.data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const close = () => {
    setEditingId(null);
    setForm(EMPTY_BANNER);
  };

  const save = async () => {
    if (!form.title?.trim()) return notify('error', 'Slide title is required.');
    setSaving(true);
    const payload = {
      ...form,
      title: form.title.trim(),
      heading: form.heading?.trim() || form.title.trim(),
      subheading: form.subheading?.trim() || '',
      status: (form.active ? 'ACTIVE' : 'PAUSED') as Banner['status'],
      displayOrder: Number(form.sortOrder || form.displayOrder || 1),
      sortOrder: Number(form.sortOrder || form.displayOrder || 1),
    };
    const result = editingId && editingId !== 'new'
      ? await bannersApi.update(editingId, payload)
      : await bannersApi.create(payload);
    setSaving(false);
    if (!result.success) return notify('error', result.error || 'Could not save the slide.');
    notify('success', editingId && editingId !== 'new' ? 'Hero slide updated.' : 'Hero slide created.');
    close();
    await load();
  };

  const remove = async (slide: Banner) => {
    if (!confirm(`Delete hero slide "${slide.title}"?`)) return;
    const result = await bannersApi.delete(slide.id);
    if (!result.success) return notify('error', result.error || 'Could not delete the slide.');
    notify('success', 'Hero slide deleted.');
    await load();
  };

  const set = (key: keyof Banner, value: unknown) => setForm(current => ({ ...current, [key]: value }));

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 hide-scrollbar">
      {toast && (
        <div
          className="fixed right-5 top-5 z-[300] flex items-center gap-2 rounded-xl border px-4 py-3 text-sm text-white shadow-xl"
          style={{ backgroundColor: theme.colors.brand, borderColor: theme.colors.border }}
        >
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.text}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ fontFamily: mode === 'editorial' ? 'var(--font-heading)' : 'inherit' }}
          >
            Hero Slides
          </h1>
          <p className="mt-1 text-xs sm:text-sm opacity-70">
            Manage desktop &amp; mobile campaign banners from <code className="font-mono">public/Images</code>, Media Library, or custom uploads.
          </p>
        </div>
        <button
          onClick={() => { close(); setEditingId('new'); }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
          style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
        >
          <Plus size={16} /> Add Slide
        </button>
      </div>

      {loading ? (
        <div
          className="rounded-2xl border p-12 text-center text-sm opacity-70"
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
        >
          Loading hero slides...
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {slides.map(slide => (
            <article
              key={slide.id}
              className="overflow-hidden rounded-2xl border shadow-xs flex flex-col"
              style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border }}
            >
              <div
                className="relative aspect-[16/9]"
                style={{ backgroundColor: theme.colors.surfaceSoft }}
              >
                {slide.desktopImageUrl ? (
                  <img
                    src={resolvePublicImageUrl(slide.desktopImageUrl)}
                    alt={slide.heading || slide.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm opacity-60">
                    Missing desktop image
                  </div>
                )}
                <span
                  className="absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow"
                  style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
                >
                  {slide.active === false ? 'Paused' : slide.status}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold">{slide.heading || slide.title}</h2>
                  <p className="mt-1 text-xs opacity-70">{slide.subheading || slide.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: theme.colors.borderSoft }}>
                  <span className="text-xs opacity-60 font-semibold">Order {slide.sortOrder ?? slide.displayOrder}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setEditingId(slide.id); setForm(slide); }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold hover:opacity-80"
                      style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }}
                      aria-label={`Edit ${slide.title}`}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      onClick={() => remove(slide)}
                      className="p-2 rounded-lg border text-rose-500 hover:bg-rose-50"
                      style={{ borderColor: theme.colors.border }}
                      aria-label={`Delete ${slide.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editingId && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-2xl space-y-5"
            style={{
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            }}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: theme.colors.border }}>
              <h2 className="text-lg font-extrabold">{editingId === 'new' ? 'Add Hero Slide' : 'Edit Hero Slide'}</h2>
              <button onClick={close} className="p-2 rounded-lg hover:bg-black/5" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-xs font-bold">
                Title *
                <input
                  value={form.title || ''}
                  onChange={e => set('title', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold">
                Display Order
                <input
                  type="number"
                  min="1"
                  value={form.sortOrder ?? form.displayOrder ?? 1}
                  onChange={e => set('sortOrder', Number(e.target.value))}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold md:col-span-2">
                Heading
                <input
                  value={form.heading || ''}
                  onChange={e => set('heading', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold md:col-span-2">
                Subheading
                <textarea
                  rows={2}
                  value={form.subheading || ''}
                  onChange={e => set('subheading', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none resize-y"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>

              <div className="md:col-span-2">
                <ImagePickerField
                  label="Desktop Hero Banner"
                  value={form.desktopImageUrl || ''}
                  onChange={url => set('desktopImageUrl', url)}
                  recommendedAspect="16:9"
                  previewShape="wide"
                  helperText="Recommended 16:9 wide banners (e.g. Images/image copy 49.png .. image copy 60.png)."
                />
              </div>

              <div className="md:col-span-2">
                <ImagePickerField
                  label="Mobile Hero Creative (Optional)"
                  value={form.mobileImageUrl || ''}
                  onChange={url => set('mobileImageUrl', url)}
                  recommendedAspect="9:16"
                  previewShape="square"
                  helperText="Optional vertical or square creative shown on phones."
                />
              </div>

              <label className="text-xs font-bold">
                Button Text
                <input
                  value={form.ctaText || ''}
                  onChange={e => set('ctaText', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold">
                Button Link
                <input
                  value={form.ctaLink || ''}
                  onChange={e => set('ctaLink', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold">
                Start Date
                <input
                  type="datetime-local"
                  value={form.startDate?.slice(0, 16) || ''}
                  onChange={e => set('startDate', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="text-xs font-bold">
                End Date
                <input
                  type="datetime-local"
                  value={form.endDate?.slice(0, 16) || ''}
                  onChange={e => set('endDate', e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none"
                  style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border, color: theme.colors.text }}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-bold md:col-span-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={e => set('active', e.target.checked)}
                />
                Active on Storefront
              </label>
            </div>

            <div className="pt-4 border-t flex justify-end gap-2" style={{ borderColor: theme.colors.border }}>
              <button
                onClick={close}
                className="px-4 py-2 rounded-xl border text-xs font-bold"
                style={{ borderColor: theme.colors.border }}
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
                style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
              >
                {saving ? 'Saving...' : 'Save Slide'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
