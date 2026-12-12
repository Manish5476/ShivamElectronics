import { useEffect, useState } from 'react';
import { bannersApi } from '../../services/electronicsApi';
import type { Banner } from '../../types/electronics';
import { Plus, Pencil, Trash2, Monitor, Smartphone, X, CheckCircle, AlertCircle } from 'lucide-react';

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
    const result = editingId
      ? await bannersApi.update(editingId, payload)
      : await bannersApi.create(payload);
    setSaving(false);
    if (!result.success) return notify('error', result.error || 'Could not save the slide.');
    notify('success', editingId ? 'Hero slide updated.' : 'Hero slide created.');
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
    <div className="min-h-screen p-4 sm:p-6">
      {toast && (
        <div className="fixed right-5 top-5 z-[300] flex items-center gap-2 rounded-xl border px-4 py-3 text-sm text-white shadow-xl bg-[var(--color-primary)]">
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.text}
        </div>
      )}
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hero Slides</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">Manage desktop/mobile creative, copy, links and schedule.</p>
        </div>
        <button onClick={() => { close(); setEditingId('new'); }} className="btn btn-primary">
          <Plus size={16} /> Add slide
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border p-12 text-center text-[var(--color-text-muted)]">Loading hero slides...</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {slides.map(slide => (
            <article key={slide.id} className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
              <div className="relative aspect-[16/9] bg-[var(--surface-card-muted)]">
                {slide.desktopImageUrl ? (
                  <img src={slide.desktopImageUrl} alt={slide.heading || slide.title} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">Missing desktop image</div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-[var(--surface-dark)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--text-on-dark)]">
                  {slide.active === false ? 'Paused' : slide.status}
                </span>
              </div>
              <div className="p-4">
                <h2 className="font-display text-xl">{slide.heading || slide.title}</h2>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">{slide.subheading || slide.subtitle}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs text-[var(--color-text-muted)]">Order {slide.sortOrder ?? slide.displayOrder}</span>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditingId(slide.id); setForm(slide); }} className="btn btn-outline py-2" aria-label={`Edit ${slide.title}`}><Pencil size={14} /> Edit</button>
                    <button onClick={() => remove(slide)} className="btn btn-outline py-2 text-[var(--color-danger)]" aria-label={`Delete ${slide.title}`}><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editingId && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editingId === 'new' ? 'Add hero slide' : 'Edit hero slide'}</h2>
              <button onClick={close} className="p-2" aria-label="Close"><X size={18} /></button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-xs font-bold">Title<input value={form.title || ''} onChange={e => set('title', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold">Order<input type="number" min="1" value={form.sortOrder ?? form.displayOrder ?? 1} onChange={e => set('sortOrder', Number(e.target.value))} className="input mt-2" /></label>
              <label className="text-xs font-bold md:col-span-2">Heading<input value={form.heading || ''} onChange={e => set('heading', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold md:col-span-2">Subheading<textarea rows={2} value={form.subheading || ''} onChange={e => set('subheading', e.target.value)} className="input mt-2 resize-y" /></label>
              <label className="text-xs font-bold"><span className="flex items-center gap-1"><Monitor size={14} /> Desktop image</span><input value={form.desktopImageUrl || ''} onChange={e => set('desktopImageUrl', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold"><span className="flex items-center gap-1"><Smartphone size={14} /> Mobile image</span><input value={form.mobileImageUrl || ''} onChange={e => set('mobileImageUrl', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold">Button text<input value={form.ctaText || ''} onChange={e => set('ctaText', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold">Button link<input value={form.ctaLink || ''} onChange={e => set('ctaLink', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold">Start date<input type="datetime-local" value={form.startDate?.slice(0, 16) || ''} onChange={e => set('startDate', e.target.value)} className="input mt-2" /></label>
              <label className="text-xs font-bold">End date<input type="datetime-local" value={form.endDate?.slice(0, 16) || ''} onChange={e => set('endDate', e.target.value)} className="input mt-2" /></label>
              <label className="flex items-center gap-2 text-sm font-bold md:col-span-2">
                <input type="checkbox" checked={form.active !== false} onChange={e => set('active', e.target.checked)} />
                Active
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={close} className="btn btn-outline">Cancel</button>
              <button onClick={save} disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Save slide'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
