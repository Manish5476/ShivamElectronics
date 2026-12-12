import { useState } from 'react';
import { FolderOpen, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { resolvePublicImageUrl, type PublicImageAspect } from '../../lib/publicImages';
import { mediaApi } from '../../services/cmsApi';
import { useAdminTheme } from '../../contexts/AdminThemeContext';
import ImagePickerModal from './ImagePickerModal';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  helperText?: string;
  recommendedAspect?: PublicImageAspect | 'any';
  previewShape?: 'square' | 'wide' | 'logo';
}

export default function ImagePickerField({
  label,
  value,
  onChange,
  placeholder = 'Images/image copy 49.png or https://...',
  helperText,
  recommendedAspect = 'any',
  previewShape = 'wide',
}: ImagePickerFieldProps) {
  const { theme } = useAdminTheme();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const resolvedSrc = resolvePublicImageUrl(value);

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
      onChange(res.url);
    }
    setUploading(false);
    e.target.value = '';
  };

  const previewClass =
    previewShape === 'logo'
      ? 'h-20 w-24'
      : previewShape === 'square'
      ? 'h-20 w-20'
      : 'h-20 w-32';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
          {label}
        </label>
        {recommendedAspect !== 'any' && (
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
            style={{
              backgroundColor: theme.colors.surfaceSoft,
              borderColor: theme.colors.border,
              color: theme.colors.textMuted,
            }}
          >
            Best: {recommendedAspect}
          </span>
        )}
      </div>

      <div
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-2xl border"
        style={{ backgroundColor: theme.colors.bg, borderColor: theme.colors.border }}
      >
        {/* Thumbnail Preview */}
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          title="Browse public/Images & Media Library"
          className={`${previewClass} shrink-0 rounded-xl border overflow-hidden flex items-center justify-center group relative cursor-pointer`}
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          }}
        >
          {resolvedSrc ? (
            <img
              src={resolvedSrc}
              alt={label}
              className={`w-full h-full ${previewShape === 'logo' ? 'object-contain p-1.5' : 'object-cover'}`}
            />
          ) : (
            <div className="flex flex-col items-center gap-1 opacity-45">
              <ImageIcon size={20} />
              <span className="text-[9px] font-bold uppercase">Pick</span>
            </div>
          )}
        </button>

        {/* Input & Controls */}
        <div className="flex-1 min-w-0 space-y-2">
          <input
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 text-xs font-medium rounded-xl border outline-none"
            style={{
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            }}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
            >
              <FolderOpen size={13} />
              <span>Choose from Public / Library</span>
            </button>

            <label
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer hover:opacity-80"
              style={{
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              }}
            >
              <Upload size={13} />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleQuickUpload} />
            </label>

            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 border border-rose-200 hover:bg-rose-50"
                title="Clear image"
              >
                <Trash2 size={12} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {helperText && (
        <p className="text-[11px] opacity-65">{helperText}</p>
      )}

      <ImagePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={url => onChange(url)}
        currentValue={value}
        recommendedAspect={recommendedAspect}
        title={`Select ${label}`}
      />
    </div>
  );
}
