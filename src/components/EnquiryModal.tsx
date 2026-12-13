import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, Mail, Package, Phone, Send, User, X } from 'lucide-react';
import { enquiriesApi } from '../services/electronicsApi';
import { useLanguage } from '../contexts/LanguageContext';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefillProduct?: { id: string; name: string; sku?: string };
}

export default function EnquiryModal({ isOpen, onClose, prefillProduct }: EnquiryModalProps) {
  const { t } = useLanguage();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    message: '',
    quantity: '1',
  });

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const updateField = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(current => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formData.customerName.trim() || !/^[0-9+\s-]{8,15}$/.test(formData.customerPhone.trim())) {
      setError(t('Please provide your name and a valid mobile number.'));
      return;
    }
    setLoading(true);
    const result = await enquiriesApi.create({
      customerName: formData.customerName.trim(),
      customerEmail: formData.customerEmail.trim(),
      customerPhone: formData.customerPhone.trim(),
      productId: prefillProduct?.id,
      enquiryType: prefillProduct ? 'PRODUCT' : 'GENERAL',
      message: [prefillProduct?.sku ? "Requested model/SKU: "+prefillProduct.sku : "", formData.message.trim()].filter(Boolean).join("\n"),
      quantity: Number.parseInt(formData.quantity, 10) || 1,
    });
    setLoading(false);
    if (!result.success) {
      setError(t('Could not submit your enquiry. Please try again or call the showroom.'));
      return;
    }
    setSubmitted(true);
  };

  const closeAndReset = () => {
    onClose();
    setSubmitted(false);
    setFormData({ customerName: '', customerEmail: '', customerPhone: '', message: '', quantity: '1' });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAndReset}
            className="fixed inset-0 z-[500] bg-[var(--surface-dark,#3B1004)]/65 backdrop-blur-md"
            aria-hidden="true"
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="enquiry-title"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-x-3 bottom-3 z-[501] max-h-[92vh] overflow-y-auto rounded-[24px] border border-[var(--border-default)] bg-[var(--surface-card,#FFFDF8)] shadow-2xl sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:w-[min(580px,calc(100%-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2"
          >
            {submitted ? (
              <div className="grid min-h-[430px] place-items-center px-6 py-12 text-center">
                <div className="max-w-sm">
                  <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-[color-mix(in_srgb,var(--color-success)12%,var(--surface-card))] text-[var(--color-success)]">
                    <CheckCircle size={30} />
                  </div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--action-primary)]">Enquiry received</p>
                  <h2 id="enquiry-title" className="font-display text-3xl text-[var(--text-primary)]">Thank you, {formData.customerName}</h2>
                  <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">Our showroom team will use the details you provided to contact you about your request.</p>
                  <button type="button" onClick={closeAndReset} className="btn btn-primary mt-7 w-full">Done</button>
                </div>
              </div>
            ) : (
              <div>
                <header className="flex items-start justify-between border-b border-[var(--border-default)] px-5 py-5 sm:px-7">
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--action-primary)]">Shivam showroom desk</p>
                    <h2 id="enquiry-title" className="font-display text-2xl sm:text-3xl">{prefillProduct ? 'Product price enquiry' : 'Showroom enquiry'}</h2>
                  </div>
                  <button type="button" onClick={closeAndReset} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border-default)] text-[var(--text-muted)] hover:bg-[var(--surface-card-muted)]" aria-label="Close enquiry">
                    <X size={17} />
                  </button>
                </header>

                <div className="px-5 py-5 sm:px-7">
                  {prefillProduct && (
                    <div className="mb-5 flex items-center gap-3 rounded-[14px] border border-[var(--border-default)] bg-[var(--surface-card-muted)] p-3">
                      <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-[var(--surface-card)] text-[var(--action-primary)]">
                        <Package size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{prefillProduct.name}</p>
                        {prefillProduct.sku && <p className="mt-0.5 text-xs text-[var(--text-muted)]">Model: {prefillProduct.sku}</p>}
                      </div>
                    </div>
                  )}

                  {error && (
                    <div role="alert" className="mb-4 rounded-[12px] border border-[color-mix(in_srgb,var(--color-danger)35%,var(--border-default))] bg-[color-mix(in_srgb,var(--color-danger)8%,var(--surface-card))] px-4 py-3 text-sm text-[var(--color-danger)]">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-xs font-bold text-[var(--text-muted)]">
                        Full name *
                        <span className="relative mt-2 block">
                          <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                          <input name="customerName" value={formData.customerName} onChange={updateField} required autoComplete="name" className="input pl-10" placeholder="Your name" />
                        </span>
                      </label>
                      <label className="text-xs font-bold text-[var(--text-muted)]">
                        Mobile number *
                        <span className="relative mt-2 block">
                          <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                          <input name="customerPhone" value={formData.customerPhone} onChange={updateField} required inputMode="tel" autoComplete="tel" className="input pl-10" placeholder="+91 98765 43210" />
                        </span>
                      </label>
                    </div>
                    <label className="block text-xs font-bold text-[var(--text-muted)]">
                      Email address
                      <span className="relative mt-2 block">
                        <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input name="customerEmail" type="email" value={formData.customerEmail} onChange={updateField} autoComplete="email" className="input pl-10" placeholder="name@example.com" />
                      </span>
                    </label>
                    <label className="block text-xs font-bold text-[var(--text-muted)]">
                      What would you like to know?
                      <textarea name="message" rows={4} value={formData.message} onChange={updateField} className="input mt-2 resize-y leading-6" placeholder="Delivery, stock, EMI, installation or showroom demo..." />
                    </label>
                    <button type="submit" disabled={loading} className="btn btn-primary w-full">
                      {loading ? 'Sending...' : <><Send size={16} /> Send enquiry</>}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}
