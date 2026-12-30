import { getT } from '@/lib/i18n/server';

const KNOWN = ['notFound', 'denied', 'duplicate', 'invalid', 'state', 'sameApprover', 'unverified', 'noLines', 'openVersion', 'notLatest', 'generic'];

/** Shows a translated error for ?e=<code>. Unknown codes fall back to the generic message. */
export async function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  const { t } = await getT();
  return (
    <p role="alert" className="alert">
      {t(`errors.${KNOWN.includes(code) ? code : 'generic'}`)}
    </p>
  );
}
