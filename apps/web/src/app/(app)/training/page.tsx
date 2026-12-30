import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';
import { createTraining, verifyTraining } from '../audit-actions';

type Rec = { id: string; title: string; kind: string; provider: string | null; trainee_label: string; trained_on: string | null; expires_on: string | null; evidence_ref: string | null };

export default async function TrainingPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [r, s, can] = await Promise.all([
    db.from('training_records').select('id, title, kind, provider, trainee_label, trained_on, expires_on, evidence_ref').eq('org_id', org).is('archived_at', null).order('expires_on', { ascending: true, nullsFirst: true }),
    db.from('training_status').select('training_id, status, expiring_soon').eq('org_id', org),
    permissions(org, ['training.manage', 'training.verify']),
  ]);
  const st = new Map(((s.data ?? []) as { training_id: string; status: string; expiring_soon: boolean }[]).map((x) => [x.training_id, x]));
  const list = (r.data ?? []) as Rec[];

  return (
    <>
      <h1>{t('training.title')}</h1>
      <p className="muted">{t('training.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {list.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('common.name')}</th><th>{t('training.trainee')}</th><th>{t('training.kind')}</th><th>{t('training.provider')}</th><th>{t('training.expires')}</th><th>{t('common.status')}</th>{can['training.verify'] && <th>{t('common.actions')}</th>}</tr></thead>
            <tbody>{list.map((x) => {
              const status = st.get(x.id);
              return (
                <tr key={x.id}>
                  <td>{x.title}</td><td>{x.trainee_label}</td><td>{t(`training.kind.${x.kind}`)}</td><td>{x.provider ?? '—'}</td>
                  <td>{x.expires_on ?? '—'}{status?.expiring_soon ? ` · ${t('certificates.expiringSoon')}` : ''}</td>
                  <td>{t(`tr.status.${status?.status ?? 'expiry_unknown'}`)}</td>
                  {can['training.verify'] && (
                    <td>{status && ['pending_verification'].includes(status.status) && (
                      <form action={verifyTraining}><input type="hidden" name="id" value={x.id} /><button className="btn btn-link" type="submit">{t('training.verify')}</button></form>
                    )}</td>
                  )}
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
      {can['training.manage'] && (
        <section className="card">
          <h2>{t('training.add')}</h2>
          <form id="add-training" action={createTraining} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-training" label={t('demo.fillForm')} values={{ title: 'Halal awareness refresher {n}', trainee_label: 'Demo team', provider: 'Internal', evidence_ref: 'DEMO-TR-{n}' }} />
            <label className="field"><span>{t('common.name')}</span><input name="title" required maxLength={200} /></label>
            <label className="field"><span>{t('training.trainee')}</span><input name="trainee_label" required maxLength={200} /></label>
            <label className="field"><span>{t('training.kind')}</span>
              <select name="kind" defaultValue="internal"><option value="internal">{t('training.kind.internal')}</option><option value="external">{t('training.kind.external')}</option></select>
            </label>
            <label className="field"><span>{t('training.provider')}</span><input name="provider" maxLength={200} /></label>
            <label className="field"><span>{t('training.trainedOn')}</span><input name="trained_on" type="date" /></label>
            <label className="field"><span>{t('training.expires')}</span><input name="expires_on" type="date" /></label>
            <label className="field"><span>{t('training.evidenceRef')}</span><input name="evidence_ref" maxLength={500} /></label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
