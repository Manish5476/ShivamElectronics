import { useEffect, useState } from 'react';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import { Save, Info } from 'lucide-react';
import ImagePickerField from '../../components/admin/ImagePickerField';
import { useAdminTheme } from '../../contexts/AdminThemeContext';

export default function SiteSettingsManager() {
  const { theme } = useAdminTheme();
  const { settings, updateSettings } = useSiteSettings();
  const [formData, setFormData] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    await updateSettings(formData);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 hide-scrollbar">
      <div className="max-w-4xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-1" style={{ color: theme.colors.text }}>Site Settings</h1>
          <p className="text-sm opacity-70">Manage your website&apos;s branding, contact information, and social links.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold min-w-[130px] shadow-sm cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: theme.colors.brand, color: theme.colors.brandText }}
          >
            <Save size={15} />
            <span>{saved ? 'Saved!' : saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Branding Section */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-soft)]/50">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">Branding Identity</h2>
          </div>
          <div className="p-5 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Site Name</label>
                <input
                  type="text"
                  value={formData.siteName}
                  onChange={(e) => handleChange('siteName', e.target.value)}
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Site Tagline</label>
                <input
                  type="text"
                  value={formData.siteTagline}
                  onChange={(e) => handleChange('siteTagline', e.target.value)}
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>
            </div>

            <hr className="border-[var(--color-border-soft)]" />

            <div className="grid grid-cols-1 gap-6">
              <ImagePickerField
                label="Primary Logo (Light Background)"
                value={formData.logoUrl || ''}
                onChange={url => handleChange('logoUrl', url)}
                recommendedAspect="1:1"
                previewShape="logo"
                helperText="Recommended: Images/projectLogo.png or Images/image.png"
              />
              <ImagePickerField
                label="Alternative Logo (Dark Background)"
                value={formData.logoDarkUrl || ''}
                onChange={url => handleChange('logoDarkUrl', url)}
                recommendedAspect="16:9"
                previewShape="logo"
                helperText="Used in dark footer/banners if provided."
              />
              <ImagePickerField
                label="Browser Favicon"
                value={formData.faviconUrl || ''}
                onChange={url => handleChange('faviconUrl', url)}
                recommendedAspect="1:1"
                previewShape="square"
              />
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-soft)]/50">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">Contact Information</h2>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Email Address</label>
                <input
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => handleChange('contactEmail', e.target.value)}
                  placeholder="contact@shivamelectronics.com"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={formData.contactPhone}
                  onChange={(e) => handleChange('contactPhone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">WhatsApp Number</label>
                <input
                  type="tel"
                  value={formData.contactWhatsapp}
                  onChange={(e) => handleChange('contactWhatsapp', e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Social Media */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[var(--color-border-soft)] bg-[var(--color-bg-soft)]/50">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">Social Media Links</h2>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Instagram Profile</label>
                <input
                  type="url"
                  value={formData.instagramUrl}
                  onChange={(e) => handleChange('instagramUrl', e.target.value)}
                  placeholder="https://instagram.com/shivamelectronics"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Facebook Page</label>
                <input
                  type="url"
                  value={formData.facebookUrl}
                  onChange={(e) => handleChange('facebookUrl', e.target.value)}
                  placeholder="https://facebook.com/shivamelectronics"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">YouTube Channel</label>
                <input
                  type="url"
                  value={formData.youtubeUrl}
                  onChange={(e) => handleChange('youtubeUrl', e.target.value)}
                  placeholder="https://youtube.com/c/shivamelectronics"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Pinterest Profile</label>
                <input
                  type="url"
                  value={formData.pinterestUrl}
                  onChange={(e) => handleChange('pinterestUrl', e.target.value)}
                  placeholder="https://pinterest.com/shivamelectronics"
                  className="w-full bg-white border border-[var(--color-border)] px-3 py-2 text-sm rounded-lg focus:outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-shadow"
                />
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-[var(--color-bg-soft)] rounded-lg flex items-start gap-3 border border-[var(--color-border-soft)]">
              <Info size={16} className="text-[var(--color-text-muted)] mt-0.5" />
              <p className="text-sm text-[var(--color-text-soft)] leading-relaxed">
                Links provided here will be automatically displayed in your website's header and footer menus. Leave a field blank to hide that social icon from your storefront.
              </p>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
