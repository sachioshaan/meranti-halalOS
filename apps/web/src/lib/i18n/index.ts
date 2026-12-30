import en from './messages/en.json';
import ms from './messages/ms.json';
import ja from './messages/ja.json';

export const LOCALES = ['en', 'ms', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'meranti_locale';
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', ms: 'Bahasa Malaysia', ja: '日本語' };

export type MessageKey = keyof typeof en;
export const catalogues: Record<Locale, Record<string, string>> = { en, ms, ja };

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
}

/** Translate a key. Falls back to English, then to the key itself, so a missing string never crashes a page. */
export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const raw = catalogues[locale]?.[key] ?? catalogues.en[key] ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : raw;
}
