import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx) return null;
  if (!ctx.active) return <p className="alert">{t('shell.noMembership')}</p>;

  // Read through the user's JWT: RLS limits this to facilities this membership may see.
  const supabase = await createClient();
  const { data: facilities } = await supabase!
    .from('facilities')
    .select('id, code, name, kind')
    .eq('org_id', ctx.active.org_id)
    .order('code');

  return (
    <>
      <h1>{t('dashboard.title')}</h1>
      <p className="lead">{t('dashboard.welcome', { name: ctx.displayName })}</p>
      <p>
        {t('dashboard.yourRole', {
          org: ctx.active.organizations!.name,
          role: t(`roles.${ctx.active.role}`),
        })}
      </p>
      <section className="card" aria-labelledby="fac-h">
        <h2 id="fac-h">{t('dashboard.facilities')}</h2>
        {facilities && facilities.length > 0 ? (
          <ul>
            {facilities.map((f) => (
              <li key={f.id}>
                {f.name} <span className="muted">({f.code})</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('dashboard.noFacilities')}</p>
        )}
      </section>
      <p className="muted">{t('dashboard.foundation')}</p>
    </>
  );
}
