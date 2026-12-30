import { describe, expect, it } from 'vitest';
import { LOCALES, catalogues, translate } from '@/lib/i18n';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('EN/BM/JA parity (work plan T5.2, missing-string check)', () => {
  const keys = Object.keys(catalogues.en).sort();

  it.each(LOCALES)('%s has exactly the English keys', (locale) => {
    expect(Object.keys(catalogues[locale]).sort()).toEqual(keys);
  });

  it.each(LOCALES)('%s has no empty strings', (locale) => {
    for (const k of keys) expect(catalogues[locale][k]?.trim(), `${locale}:${k}`).toBeTruthy();
  });

  it.each(LOCALES)('%s uses the same {placeholders} as English', (locale) => {
    for (const k of keys) expect(placeholders(catalogues[locale][k]), `${locale}:${k}`).toEqual(placeholders(catalogues.en[k]));
  });

  it('every role code in the permission matrix has a label in each language', async () => {
    const fs = await import('node:fs');
    const sql = fs.readFileSync(new URL('../../../supabase/migrations/20261230000002_permission_matrix.sql', import.meta.url), 'utf8');
    const roles = [...sql.matchAll(/^\s*\('([a-z_]+)',\s*'[^']+',\s*'\{/gm)].map((m) => m[1]);
    expect(roles.length).toBeGreaterThan(10);
    for (const l of LOCALES) for (const r of roles) expect(catalogues[l][`roles.${r}`], `${l}:roles.${r}`).toBeTruthy();
  });

  it('translate substitutes variables and falls back to the key', () => {
    expect(translate('en', 'dashboard.welcome', { name: 'Aina' })).toBe('Welcome back, Aina');
    expect(translate('ja', 'dashboard.welcome', { name: 'Aina' })).toContain('Aina');
    expect(translate('ms', 'no.such.key')).toBe('no.such.key');
  });
});
