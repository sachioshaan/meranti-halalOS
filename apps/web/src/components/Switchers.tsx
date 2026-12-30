'use client';

import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';
import { setLocale, setOrg } from '@/app/actions';

export function LocaleSwitcher({ current, label }: { current: Locale; label: string }) {
  return (
    <form action={setLocale}>
      <label className="field-inline">
        <span>{label}</span>
        <select name="locale" defaultValue={current} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {LOCALE_NAMES[l]}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}

export function OrgSwitcher({ current, orgs, label }: { current: string; orgs: { id: string; name: string }[]; label: string }) {
  if (orgs.length < 2) return null;
  return (
    <form action={setOrg}>
      <label className="field-inline">
        <span>{label}</span>
        <select name="org" defaultValue={current} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
