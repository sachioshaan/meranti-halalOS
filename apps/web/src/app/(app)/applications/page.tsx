import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { directory, permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';
import { createApplication } from '../app-actions';

const SCHEMES = ['SC01', 'SC02', 'SC03', 'SC04', 'SC05', 'SC06', 'SC07', 'SC08', 'SC09'];
type App = { id: string; name: string; app_type: string; scheme: string | null; internal_stage: string; external_status: string; facility_id: string | null; version: number };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [apps, fac, people, can] = await Promise.all([
    db.from('applications').select('id, name, app_type, scheme, internal_stage, external_status, facility_id, version').eq('org_id', org).is('archived_at', null).order('created_at', { ascending: false }),
    db.from('facilities').select('id, name').eq('org_id', org).eq('status', 'active').order('name'),
    directory(org),
    permissions(org, ['application.edit']),
  ]);
  const facName = new Map((fac.data ?? []).map((f) => [f.id as string, f.name as string]));
  const list = (apps.data ?? []) as App[];
  const unique = [...new Map(people.map((p) => [p.user_id, p])).values()];

  return (
    <>
      <h1>{t('applications.title')}</h1>
      <p className="muted">{t('applications.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {list.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('common.name')}</th><th>{t('applications.type')}</th><th>{t('certificates.scheme')}</th><th>{t('applications.facility')}</th><th>{t('applications.stage')}</th><th>{t('applications.official')}</th></tr></thead>
            <tbody>{list.map((a) => (
              <tr key={a.id}>
                <td><Link href={`/applications/${a.id}`}>{a.name}</Link></td>
                <td>{t(`app.type.${a.app_type}`)}</td><td>{a.scheme ?? '—'}</td>
                <td>{(a.facility_id && facName.get(a.facility_id)) || '—'}</td>
                <td>{t(`app.stage.${a.internal_stage}`)}</td><td>{t(`app.external.${a.external_status}`)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      {can['application.edit'] && (
        <section className="card">
          <h2>{t('applications.add')}</h2>
          <form id="add-application" action={createApplication} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-application" label={t('demo.fillForm')} values={{ name: 'Demo application {n}', app_type: 'new', scheme: 'SC01' }} />
            <label className="field"><span>{t('common.name')}</span><input name="name" required maxLength={200} /></label>
            <label className="field"><span>{t('applications.type')}</span>
              <select name="app_type" defaultValue="new">{['new', 'renewal', 'amendment'].map((x) => <option key={x} value={x}>{t(`app.type.${x}`)}</option>)}</select>
            </label>
            <label className="field"><span>{t('certificates.scheme')}</span>
              <select name="scheme" defaultValue=""><option value="">{t('common.none')}</option>{SCHEMES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </label>
            <label className="field"><span>{t('applications.facility')}</span>
              <select name="facility_id" defaultValue=""><option value="">{t('common.none')}</option>{[...facName].map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            </label>
            <label className="field"><span>{t('applications.responsible')}</span>
              <select name="responsible_id" defaultValue=""><option value="">{t('common.none')}</option>{unique.map((p) => <option key={p.user_id} value={p.user_id}>{p.display_name}</option>)}</select>
            </label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
