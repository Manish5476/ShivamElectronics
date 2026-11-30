import type { Language } from '../contexts/LanguageContext';

export type LocalizedContent = Record<string, Partial<Record<Exclude<Language, 'en'>, string>>>;

export function getLocalizedValue(
  source: string | null | undefined,
  translations: LocalizedContent | null | undefined,
  field: string,
  language: Language,
): string {
  if (language !== 'en') {
    const translated = translations?.[field]?.[language]?.trim();
    if (translated) return translated;
  }

  return source || '';
}
