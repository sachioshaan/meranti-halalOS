import { getT } from '@/lib/i18n/server';
import { catalogues } from '@/lib/i18n';

/** Shows a translated error for ?e=<code>. Unknown codes fall back to the generic message. */
export async function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  const { t } = await getT();
  return (
    <p role="alert" className="alert">
      {t(`errors.${`errors.${code}` in catalogues.en ? code : 'generic'}`)}
    </p>
  );
}
