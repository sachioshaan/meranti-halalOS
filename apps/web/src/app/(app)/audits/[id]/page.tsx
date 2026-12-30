import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { addFinding, createCapa, reviewFinding } from '../../audit-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Finding = { id: string; seq: number; title: string; detail: string | null; severity: string; status: string; review_note: string | null };

export default async function AuditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('audit_reports').select('id, org_id, reference, audit_type, audited_on, auditor, notes').eq('id', id).maybeSingle();
  if (!data) notFound();
  const audit = data as { id: string; org_id: string; reference: string; audit_type: string; audited_on: string; auditor: string | null };
  const [fs, caps, can] = await Promise.all([
    db.from('findings').select('id, seq, title, detail, severity, status, review_note').eq('audit_id', id).order('seq'),
    db.from('capas').select('id, finding_id, status').eq('org_id', audit.org_id).neq('status', 'cancelled'),
    permissions(audit.org_id, ['audit.manage', 'finding.review', 'capa.update']),
  ]);
  const findings = (fs.data ?? []) as Finding[];
  const capaFor = new Map(((caps.data ?? []) as { id: string; finding_id: string | null }[]).filter((c) => c.finding_id).map((c) => [c.finding_id as string, c.id]));

  return (
    <>
      <p><Link href="/audits">← {t('common.back')}</Link></p>
      <h1>{audit.reference}</h1>
      <p>{t(`audit.type.${audit.audit_type}`)} · {audit.audited_on}{audit.auditor ? ` · ${audit.auditor}` : ''}</p>
      <ErrorBanner code={e} />
      <section className="card">
        <h2>{t('findings.title')}</h2>
        {findings.length === 0 ? <p className="muted">{t('common.empty')}</p> : findings.map((f) => (
          <article key={f.id} className="card" aria-label={f.title}>
            <h3>{String(f.seq).padStart(2, '0')} · {f.title}</h3>
            <p>{t(`severity.${f.severity}`)} · <strong>{t(`finding.status.${f.status}`)}</strong></p>
            {f.detail && <p>{f.detail}</p>}
            {f.review_note && <p className="muted">{f.review_note}</p>}
            {can['finding.review'] && ['extracted', 'pending_review', 'needs_clarification'].includes(f.status) && (
              <form action={reviewFinding} className="stack">
                <input type="hidden" name="audit_id" value={id} /><input type="hidden" name="finding_id" value={f.id} />
                <label className="field"><span>{t('common.note')}</span><input name="note" maxLength={1000} /></label>
                <div className="row">
                  <button className="btn btn-primary" type="submit" name="decision" value="confirm">{t('findings.confirm')}</button>
                  <button className="btn btn-secondary" type="submit" name="decision" value="clarify">{t('findings.clarify')}</button>
                  <button className="btn btn-secondary" type="submit" name="decision" value="reject">{t('findings.reject')}</button>
                </div>
              </form>
            )}
            {capaFor.get(f.id) ? <p><Link href={`/capas/${capaFor.get(f.id)}`}>{t('findings.openCapa')}</Link></p> : (
              f.status === 'confirmed' && can['capa.update'] && (
                <form action={createCapa}><input type="hidden" name="audit_id" value={id} /><input type="hidden" name="finding_id" value={f.id} />
                  <button className="btn btn-primary" type="submit">{t('findings.createCapa')}</button></form>
              )
            )}
          </article>
        ))}
      </section>
      {can['audit.manage'] && (
        <section className="card">
          <h2>{t('findings.add')}</h2>
          <form action={addFinding} className="stack">
            <input type="hidden" name="audit_id" value={id} />
            <label className="field"><span>{t('common.name')}</span><input name="title" required maxLength={200} /></label>
            <label className="field"><span>{t('findings.detail')}</span><input name="detail" maxLength={4000} /></label>
            <label className="field"><span>{t('findings.severity')}</span>
              <select name="severity" defaultValue="minor">{['critical', 'major', 'minor', 'observation'].map((s) => <option key={s} value={s}>{t(`severity.${s}`)}</option>)}</select>
            </label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
