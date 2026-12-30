import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { directory, permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import {
  decideApplication, linkEvidence, linkProduct, recordFiling, submitApplication, unlinkEvidence, unlinkProduct, updateApplication,
} from '../../app-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCHEMES = ['SC01', 'SC02', 'SC03', 'SC04', 'SC05', 'SC06', 'SC07', 'SC08', 'SC09'];
type Step = { position: number; name: string; roles: string[]; quorum: number };
type App = {
  id: string; org_id: string; name: string; app_type: string; scheme: string | null; facility_id: string | null; responsible_id: string | null;
  base_expiry: string | null; internal_stage: string; version: number; external_status: string; external_ref: string | null;
  external_ref_verified: boolean; template_snapshot: Step[] | null;
};

export default async function ApplicationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('applications').select('id, org_id, name, app_type, scheme, facility_id, responsible_id, base_expiry, internal_stage, version, external_status, external_ref, external_ref_verified, template_snapshot').eq('id', id).maybeSingle();
  if (!data) notFound(); // another tenant's or an invisible application looks the same as a missing one
  const app = data as App;
  const org = app.org_id;
  const closed = app.internal_stage === 'filed';

  const [fac, people, products, linked, certs, certStatus, ev, readiness, approvals, events, steps, can] = await Promise.all([
    db.from('facilities').select('id, name').eq('org_id', org).eq('status', 'active').order('name'),
    directory(org),
    db.from('products').select('id, sku, name').eq('org_id', org).is('archived_at', null).order('sku'),
    db.from('application_products').select('product_id').eq('application_id', id),
    db.from('certificates').select('id, cert_number').eq('org_id', org).is('archived_at', null).order('cert_number'),
    db.from('certificate_status').select('certificate_id, status, version_id').eq('org_id', org),
    db.from('application_evidence').select('certificate_id, linked_version_id').eq('application_id', id),
    db.rpc('application_readiness', { p_app: id }),
    db.from('application_approvals').select('step_position, decider_id, role, decision, comment, application_version').eq('application_id', id).eq('application_version', app.version),
    db.from('application_events').select('id, event, detail, version, created_at').eq('application_id', id).order('id', { ascending: false }),
    db.from('approval_steps').select('position, name, roles, quorum').eq('org_id', org).order('position'),
    permissions(org, ['application.edit', 'application.file']),
  ]);
  const unique = [...new Map(people.map((p) => [p.user_id, p])).values()];
  const linkedProducts = new Set((linked.data ?? []).map((r) => r.product_id as string));
  const status = new Map((certStatus.data ?? []).map((r) => [r.certificate_id as string, r as { status: string; version_id: string }]));
  const linkedEv = new Map((ev.data ?? []).map((r) => [r.certificate_id as string, r.linked_version_id as string]));
  const certNumber = new Map((certs.data ?? []).map((c) => [c.id as string, (c.cert_number as string) ?? '—']));
  const rows = (readiness.data ?? []) as { item: string; state: string; detail: string | null }[];
  const blockers = rows.filter((r) => r.state !== 'ready' && r.state !== 'not_applicable').length;

  // Current approval step, computed the same way the database does (the database decides; this only drives the form).
  const snapshot = app.template_snapshot ?? [];
  const decided = (approvals.data ?? []) as { step_position: number; decider_id: string; role: string; decision: string; comment: string | null }[];
  let current: Step | null = null;
  for (const s of [...snapshot].sort((a, b) => a.position - b.position)) {
    const ok = decided.filter((d) => d.step_position === s.position && d.decision === 'approved');
    if (Math.min(new Set(ok.map((d) => d.decider_id)).size, new Set(ok.map((d) => d.role)).size) < s.quorum) { current = s; break; }
  }
  const myRoles = ctx.memberships.filter((m) => m.org_id === org).map((m) => m.role);
  const canDecide = app.internal_stage === 'in_review' && current !== null && current.roles.some((r) => myRoles.includes(r));

  return (
    <>
      <p><Link href="/applications">← {t('common.back')}</Link></p>
      <h1>{app.name}</h1>
      <p>
        {t(`app.type.${app.app_type}`)} · {app.scheme ?? '—'} · {t('applications.stage')}: <strong>{t(`app.stage.${app.internal_stage}`)}</strong> ·{' '}
        {t('applications.official')}: {t(`app.external.${app.external_status}`)} · {t('applications.version')} {app.version}
      </p>
      {closed && <p className="muted">{t('applications.closedNote')}</p>}
      <ErrorBanner code={e} />

      <section className="card" aria-labelledby="rd">
        <h2 id="rd">{t('readiness.title')}</h2>
        <p className="muted">{t('readiness.intro')}</p>
        <table className="table">
          <tbody>{rows.map((r) => (
            <tr key={r.item}>
              <td>{t(`readiness.item.${r.item}`)}</td>
              <td><strong>{t(`readiness.state.${r.state}`)}</strong>{r.detail && !/^\d+$/.test(r.detail) ? ` · ${t(`readiness.detail.${r.detail}`)}` : ''}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="muted">{t('readiness.validation')}</p>
      </section>

      {can['application.edit'] && !closed && (
        <section className="card" aria-labelledby="ov">
          <h2 id="ov">{t('applications.overview')}</h2>
          <form action={updateApplication} className="stack">
            <input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('common.name')}</span><input name="name" defaultValue={app.name} required maxLength={200} /></label>
            <label className="field"><span>{t('certificates.scheme')}</span>
              <select name="scheme" defaultValue={app.scheme ?? ''}><option value="">{t('common.none')}</option>{SCHEMES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </label>
            <label className="field"><span>{t('applications.facility')}</span>
              <select name="facility_id" defaultValue={app.facility_id ?? ''}><option value="">{t('common.none')}</option>{(fac.data ?? []).map((f) => <option key={f.id as string} value={f.id as string}>{f.name as string}</option>)}</select>
            </label>
            <label className="field"><span>{t('applications.responsible')}</span>
              <select name="responsible_id" defaultValue={app.responsible_id ?? ''}><option value="">{t('common.none')}</option>{unique.map((p) => <option key={p.user_id} value={p.user_id}>{p.display_name}</option>)}</select>
            </label>
            <button className="btn btn-primary" type="submit">{t('applications.save')}</button>
          </form>
        </section>
      )}

      <section className="card" aria-labelledby="pr">
        <h2 id="pr">{t('applications.products')}</h2>
        <ul>{(products.data ?? []).filter((p) => linkedProducts.has(p.id as string)).map((p) => (
          <li key={p.id as string}>{p.sku as string} · {p.name as string}
            {can['application.edit'] && !closed && (
              <form action={unlinkProduct} style={{ display: 'inline' }}><input type="hidden" name="id" value={id} /><input type="hidden" name="product_id" value={p.id as string} /><button className="btn btn-link" type="submit">{t('applications.unlink')}</button></form>
            )}
          </li>
        ))}</ul>
        {can['application.edit'] && !closed && (
          <form action={linkProduct} className="row"><input type="hidden" name="id" value={id} />
            <label className="field-inline"><span>{t('applications.linkProduct')}</span>
              <select name="product_id" required>{(products.data ?? []).filter((p) => !linkedProducts.has(p.id as string)).map((p) => <option key={p.id as string} value={p.id as string}>{p.sku as string} · {p.name as string}</option>)}</select>
            </label>
            <button className="btn btn-secondary" type="submit">{t('common.add')}</button>
          </form>
        )}
      </section>

      <section className="card" aria-labelledby="evd">
        <h2 id="evd">{t('applications.evidence')}</h2>
        <ul>{[...linkedEv].map(([cid, vid]) => {
          const s = status.get(cid);
          return (
            <li key={cid}>
              <Link href={`/certificates/${cid}`}>{certNumber.get(cid)}</Link> · {t(`cert.status.${s?.status ?? 'no_version'}`)}
              {s && s.version_id !== vid ? ` · ${t('applications.staleLink')}` : ''}
              {can['application.edit'] && !closed && (
                <>
                  <form action={linkEvidence} style={{ display: 'inline' }}><input type="hidden" name="id" value={id} /><input type="hidden" name="certificate_id" value={cid} /><button className="btn btn-link" type="submit">{t('applications.relink')}</button></form>
                  <form action={unlinkEvidence} style={{ display: 'inline' }}><input type="hidden" name="id" value={id} /><input type="hidden" name="certificate_id" value={cid} /><button className="btn btn-link" type="submit">{t('applications.unlink')}</button></form>
                </>
              )}
            </li>
          );
        })}</ul>
        {can['application.edit'] && !closed && (
          <form action={linkEvidence} className="row"><input type="hidden" name="id" value={id} />
            <label className="field-inline"><span>{t('applications.linkEvidence')}</span>
              <select name="certificate_id" required>{(certs.data ?? []).filter((c) => !linkedEv.has(c.id as string)).map((c) => <option key={c.id as string} value={c.id as string}>{(c.cert_number as string) ?? '—'}</option>)}</select>
            </label>
            <button className="btn btn-secondary" type="submit">{t('common.add')}</button>
          </form>
        )}
      </section>

      <section className="card" aria-labelledby="rv">
        <h2 id="rv">{t('applications.review')}</h2>
        <h3>{t('applications.steps')}</h3>
        {((app.template_snapshot ?? (steps.data as Step[] | null)) ?? []).length === 0 ? <p className="muted">{t('applications.noSteps')}</p> : (
          <ol>{((app.template_snapshot ?? (steps.data as Step[])) ?? []).map((s) => (
            <li key={s.position}>{s.name} · {s.roles.map((r) => t(`roles.${r}`)).join(' + ')} · {s.quorum}{current?.position === s.position ? ` ← ${t('applications.currentStep')}` : ''}</li>
          ))}</ol>
        )}
        {decided.length > 0 && <ul>{decided.map((d, i) => <li key={i}>{t(`roles.${d.role}`)}: {d.decision}{d.comment ? ` — ${d.comment}` : ''}</li>)}</ul>}

        {can['application.edit'] && ['draft', 'preparing'].includes(app.internal_stage) && (
          <form action={submitApplication}><input type="hidden" name="id" value={id} />
            <button className="btn btn-primary" type="submit" disabled={blockers > 0}>{t('applications.submit')}</button>
            {blockers > 0 && <span className="muted"> {t('errors.notReady')}</span>}
          </form>
        )}
        {canDecide && (
          <form action={decideApplication} className="stack">
            <input type="hidden" name="id" value={id} /><input type="hidden" name="version" value={app.version} />
            <label className="field"><span>{t('applications.comment')}</span><input name="comment" maxLength={1000} /></label>
            <div className="row">
              <button className="btn btn-primary" type="submit" name="decision" value="approved">{t('applications.approve')}</button>
              <button className="btn btn-secondary" type="submit" name="decision" value="changes_requested">{t('applications.requestChanges')}</button>
              <button className="btn btn-secondary" type="submit" name="decision" value="rejected">{t('applications.reject')}</button>
            </div>
          </form>
        )}
      </section>

      {(app.internal_stage === 'approved' || closed) && (
        <section className="card" aria-labelledby="fl">
          <h2 id="fl">{t('applications.filing')}</h2>
          <p className="muted">{t('applications.filingNote')}</p>
          {closed ? <p>{t('applications.referenceUnverified')}: {app.external_ref}</p> : can['application.file'] && (
            <form action={recordFiling} className="stack"><input type="hidden" name="id" value={id} />
              <label className="field"><span>{t('applications.reference')}</span><input name="reference" required maxLength={200} /></label>
              <button className="btn btn-primary" type="submit">{t('applications.recordFiling')}</button>
            </form>
          )}
        </section>
      )}

      <section className="card" aria-labelledby="hs">
        <h2 id="hs">{t('applications.history')}</h2>
        <ul>{(events.data ?? []).map((ev2) => (
          <li key={ev2.id as number}>{new Date(ev2.created_at as string).toISOString().slice(0, 16).replace('T', ' ')} · {t(`event.${ev2.event as string}`)} (v{ev2.version as number})</li>
        ))}</ul>
      </section>
    </>
  );
}
