import { useState } from 'react';
import type { Language } from '../../contexts/LanguageContext';
import type { LocalizedContent } from '../../lib/localization';

interface LocalizedField {
  key: string;
  label: string;
  multiline?: boolean;
}

interface Props {
  fields?: LocalizedField[];
  value?: LocalizedContent;
  translations?: LocalizedContent;
  onChange: (value: LocalizedContent) => void;
}

const languages: Array<{ code: Exclude<Language, 'en'>; label: string }> = [
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
];

export default function LocalizedFieldsEditor({ fields, value, translations, onChange }: Props) {
  const resolvedValue = translations || value || {};
  const resolvedFields = fields || [
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description', multiline: true },
  ];
  const [language, setLanguage] = useState<Exclude<Language, 'en'>>('gu');

  const updateField = (field: string, text: string) => {
    onChange({
      ...resolvedValue,
      [field]: {
        ...resolvedValue[field],
        [language]: text,
      },
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Storefront translations</h3>
        <p className="mt-1 text-xs text-slate-500">
          Add Gujarati, Hindi, and Marathi copy. Leave a field blank to show its English text.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Translation language">
        {languages.map(item => (
          <button
            key={item.code}
            type="button"
            role="tab"
            aria-selected={language === item.code}
            onClick={() => setLanguage(item.code)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              language === item.code
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-600 hover:bg-indigo-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {resolvedFields.map(field => {
        const fieldValue = resolvedValue[field.key]?.[language] || '';
        const commonProps = {
          value: fieldValue,
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            updateField(field.key, event.target.value),
          className: 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100',
        };

        return (
          <label key={field.key} className="block text-xs font-semibold text-slate-600">
            {field.label}
            {field.multiline ? (
              <textarea rows={3} {...commonProps} />
            ) : (
              <input type="text" {...commonProps} />
            )}
          </label>
        );
      })}
    </section>
  );
}
