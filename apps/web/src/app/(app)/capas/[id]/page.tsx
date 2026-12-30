import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { directory, permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import {
  cancelCapa, closeCapa, decideCapa, editCapaContent, proposePlan, reopenCapa, startCapa, submitCapaEvidence, updateCapaFields, verifyCapa,
} from '../../audit-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Capa = {
  id: string; org_id: string; title: string; severity: string; status: string; owner_id: string | null; due_on: string | null; due_exception: string | null;
  root_cause: string | null; action_plan: string | null; evidence_note: string | null; effectiveness_note: string | null; return_note: string | null;
  source_label: string | null; evidence_accepted_by: string | null; evidence_accepted_at: string | null;
  effectiveness_verified_by: string | null; effectiveness_verified_at: string | null; closed_at: string | null;
};

export default async function CapaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('capas').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const c = data as Capa;
  const [people, events, can] = await Promise.all([
    directory(c.org_id),
    db.from('capa_events').select('id, event, created_at').eq('capa_id', id).order('id', { ascending: false }),
    permissions(c.org_id, ['capa.update', 'capa.review', 'capa.approve_plan', 'capa.close']),
  ]);
  const unique = [...new Map(people.map((p) => [p.user_id, p])).values()];
  const name = new Map(people.map((p) => [p.user_id, p.display_name]));
  const isOwner = c.owner_id === ctx.userId;
  const today = new Date().toISOString().slice(0, 10);
  const finished = ['closed', 'cancelled'].includes(c.status);
  const overdue = c.due_on && c.due_on < today && !finished;
  const who = (u: string | null) => (u ? name.get(u) ?? '—' : t('capa.notYet'));
  const canDecide =
    (c.status === 'root_cause_review' && can['capa.review']) || (c.status === 'plan_pending_approval' && can['capa.approve_plan']) || (c.status === 'evidence_review' && can['capa.review']);

  return (
    <>
      <p><Link href="/capas">← {t('common.back')}</Link></p>
      <h1>{c.title}</h1>
      <p>{c.source_label ?? '—'} · {t(`severity.${c.severity}`)} · <strong>{t(`capa.status.${c.status}`)}</strong></p>
      <p>{t('capa.owner')}: {who(c.owner_id) === t('capa.notYet') ? t('capa.unassigned') : who(c.owner_id)} · {t('capa.due')}: {c.due_on ?? c.due_exception ?? '—'}{overdue ? ` · ${t('capa.overdue')}` : ''}</p>
      {c.return_note && <p className="muted">{c.return_note}</p>}
      <ErrorBanner code={e} />

      <section className="card" aria-labelledby="cf">
        <h2 id="cf">{t('capa.facts')}</h2>
        <ul>
          <li>{t('capa.factDone')}: {c.evidence_note ? '✓' : t('capa.notYet')}</li>
          <li>{t('capa.factEvidence')}: {who(c.evidence_accepted_by)}</li>
          <li>{t('capa.factEffective')}: {who(c.effectiveness_verified_by)}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('capa.rootCause')}</h2><p>{c.root_cause ?? '—'}</p>
        <h2>{t('capa.actionPlan')}</h2><p>{c.action_plan ?? '—'}</p>
        <h2>{t('capa.evidence')}</h2><p>{c.evidence_note ?? '—'}</p>
        {c.effectiveness_note && (<><h2>{t('capa.verify')}</h2><p>{c.effectiveness_note}</p></>)}
      </section>

      {['confirmed', 'returned_for_correction'].includes(c.status) && can['capa.update'] && (
        <section className="card">
          <h2>{t('capa.propose')}</h2>
          <form action={proposePlan} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('capa.rootCause')}</span><input name="root_cause" required maxLength={4000} defaultValue={c.root_cause ?? ''} /></label>
            <label className="field"><span>{t('capa.actionPlan')}</span><input name="action_plan" required maxLength={4000} defaultValue={c.action_plan ?? ''} /></label>
            <label className="field"><span>{t('capa.owner')}</span>
              <select name="owner_id" required defaultValue={c.owner_id ?? ''}>{unique.map((p) => <option key={p.user_id} value={p.user_id}>{p.display_name}</option>)}</select>
            </label>
            <label className="field"><span>{t('capa.due')}</span><input name="due_on" type="date" defaultValue={c.due_on ?? ''} /></label>
            <label className="field"><span>{t('capa.exception')}</span><input name="exception" maxLength={500} /></label>
            <button className="btn btn-primary" type="submit">{t('capa.propose')}</button>
          </form>
        </section>
      )}

      {canDecide && (
        <section className="card">
          <h2>{t('capa.decision')} · {t(`capa.status.${c.status}`)}</h2>
          <form action={decideCapa} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('common.note')}</span><input name="note" maxLength={1000} /></label>
            <div className="row">
              <button className="btn btn-primary" type="submit" name="decision" value="approved">{t('capa.approve')}</button>
              <button className="btn btn-secondary" type="submit" name="decision" value="returned">{t('capa.return')}</button>
            </div>
          </form>
        </section>
      )}

      {c.status === 'open' && (isOwner || can['capa.update']) && (
        <form action={startCapa}><input type="hidden" name="id" value={id} /><button className="btn btn-primary" type="submit">{t('capa.start')}</button></form>
      )}
      {c.status === 'in_progress' && (isOwner || can['capa.update']) && (
        <section className="card">
          <h2>{t('capa.submitEvidence')}</h2>
          <form action={submitCapaEvidence} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('capa.evidence')}</span><input name="evidence_note" required maxLength={4000} defaultValue={c.evidence_note ?? ''} /></label>
            <button className="btn btn-primary" type="submit">{t('capa.submitEvidence')}</button>
          </form>
        </section>
      )}
      {c.status === 'effectiveness_verification' && !c.effectiveness_verified_by && can['capa.review'] && (
        <section className="card">
          <h2>{t('capa.verify')}</h2>
          <form action={verifyCapa} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('common.note')}</span><input name="note" required maxLength={2000} /></label>
            <div className="row">
              <button className="btn btn-primary" type="submit" name="result" value="passed">{t('capa.passed')}</button>
              <button className="btn btn-secondary" type="submit" name="result" value="failed">{t('capa.failed')}</button>
            </div>
          </form>
        </section>
      )}
      {c.status === 'effectiveness_verification' && c.effectiveness_verified_by && can['capa.close'] && (
        <form action={closeCapa}><input type="hidden" name="id" value={id} /><button className="btn btn-primary" type="submit">{t('capa.close')}</button></form>
      )}
      {c.status === 'closed' && can['capa.close'] && (
        <section className="card">
          <form action={reopenCapa} className="row"><input type="hidden" name="id" value={id} />
            <label className="field-inline"><span>{t('common.note')}</span><input name="note" required maxLength={1000} /></label>
            <button className="btn btn-secondary" type="submit">{t('capa.reopen')}</button>
          </form>
        </section>
      )}

      {!finished && can['capa.update'] && (
        <section className="card">
          <h2>{t('applications.overview')}</h2>
          <form action={updateCapaFields} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('findings.severity')}</span>
              <select name="severity" defaultValue={c.severity}>{['critical', 'major', 'minor'].map((s) => <option key={s} value={s}>{t(`severity.${s}`)}</option>)}</select>
            </label>
            <label className="field"><span>{t('capa.owner')}</span>
              <select name="owner_id" defaultValue={c.owner_id ?? ''}><option value="">{t('capa.unassigned')}</option>{unique.map((p) => <option key={p.user_id} value={p.user_id}>{p.display_name}</option>)}</select>
            </label>
            <label className="field"><span>{t('capa.due')}</span><input name="due_on" type="date" defaultValue={c.due_on ?? ''} /></label>
            <button className="btn btn-secondary" type="submit">{t('applications.save')}</button>
          </form>
        </section>
      )}
      {!finished && (isOwner || can['capa.update']) && !['confirmed', 'returned_for_correction'].includes(c.status) && (
        <section className="card">
          <h2>{t('capa.edit')}</h2>
          <p className="muted">{t('capa.editWarning')}</p>
          <form action={editCapaContent} className="stack"><input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('capa.rootCause')}</span><input name="root_cause" maxLength={4000} defaultValue={c.root_cause ?? ''} /></label>
            <label className="field"><span>{t('capa.actionPlan')}</span><input name="action_plan" maxLength={4000} defaultValue={c.action_plan ?? ''} /></label>
            <label className="field"><span>{t('capa.evidence')}</span><input name="evidence_note" maxLength={4000} defaultValue={c.evidence_note ?? ''} /></label>
            <button className="btn btn-secondary" type="submit">{t('capa.edit')}</button>
          </form>
        </section>
      )}
      {!finished && can['capa.close'] && (
        <form action={cancelCapa} className="row"><input type="hidden" name="id" value={id} />
          <label className="field-inline"><span>{t('common.note')}</span><input name="note" required maxLength={1000} /></label>
          <button className="btn btn-link" type="submit">{t('capa.cancel')}</button>
        </form>
      )}

      <section className="card">
        <h2>{t('capa.history')}</h2>
        <ul>{(events.data ?? []).map((ev) => (
          <li key={ev.id as number}>{new Date(ev.created_at as string).toISOString().slice(0, 16).replace('T', ' ')} · {t(`capaevent.${ev.event as string}`)}</li>
        ))}</ul>
      </section>
    </>
  );
}
