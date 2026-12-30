import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';
import { createAudit } from '../audit-actions';

type Audit = { id: string; reference: string; audit_type: string; audited_on: string; facility_id: string | null };

export default async function AuditsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [a, fac, f, can] = await Promise.all([
    db.from('audit_reports').select('id, reference, audit_type, audited_on, facility_id').eq('org_id', org).is('archived_at', null).order('audited_on', { ascending: false }),
    db.from('facilities').select('id, name').eq('org_id', org).order('name'),
    db.from('findings').select('audit_id, status').eq('org_id', org),
    permissions(org, ['audit.manage']),
  ]);
  const audits = (a.data ?? []) as Audit[];
  const facName = new Map((fac.data ?? []).map((x) => [x.id as string, x.name as string]));
  const counts = new Map<string, number>();
  for (const r of (f.data ?? []) as { audit_id: string }[]) counts.set(r.audit_id, (counts.get(r.audit_id) ?? 0) + 1);

  return (
    <>
      <h1>{t('audits.title')}</h1>
      <p className="muted">{t('audits.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {audits.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('audits.reference')}</th><th>{t('audits.type')}</th><th>{t('audits.date')}</th><th>{t('applications.facility')}</th><th>{t('findings.title')}</th></tr></thead>
            <tbody>{audits.map((x) => (
              <tr key={x.id}>
                <td><Link href={`/audits/${x.id}`}>{x.reference}</Link></td><td>{t(`audit.type.${x.audit_type}`)}</td><td>{x.audited_on}</td>
                <td>{(x.facility_id && facName.get(x.facility_id)) || '—'}</td><td>{counts.get(x.id) ?? 0}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      {can['audit.manage'] && (
        <section className="card">
          <h2>{t('audits.add')}</h2>
          <form id="add-audit" action={createAudit} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-audit" label={t('demo.fillForm')} values={{ reference: 'AUD-DEMO-{n}', auditor: 'Fictional auditor' }} />
            <label className="field"><span>{t('audits.reference')}</span><input name="reference" required maxLength={80} /></label>
            <label className="field"><span>{t('audits.type')}</span>
              <select name="audit_type" defaultValue="internal">{['internal', 'certification_body', 'authority', 'supplier'].map((x) => <option key={x} value={x}>{t(`audit.type.${x}`)}</option>)}</select>
            </label>
            <label className="field"><span>{t('audits.date')}</span><input name="audited_on" type="date" required /></label>
            <label className="field"><span>{t('applications.facility')}</span>
              <select name="facility_id" defaultValue=""><option value="">{t('common.none')}</option>{[...facName].map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            </label>
            <label className="field"><span>{t('audits.auditor')}</span><input name="auditor" maxLength={200} /></label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
