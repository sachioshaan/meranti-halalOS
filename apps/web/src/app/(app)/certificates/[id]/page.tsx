import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { addCertificateVersion, reviewCertificate } from '../../app-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Version = { id: string; version: number; issued_on: string | null; expires_on: string | null; no_expiry_confirmed: boolean; scope_text: string | null };
type Review = { id: string; certificate_version_id: string; outcome: string; note: string | null; created_at: string };

export default async function CertificatePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('certificates').select('id, org_id, cert_number, issuer, scheme').eq('id', id).maybeSingle();
  if (!data) notFound();
  const cert = data as { id: string; org_id: string; cert_number: string | null; issuer: string | null; scheme: string | null };
  const [vs, rs, st, can] = await Promise.all([
    db.from('certificate_versions').select('id, version, issued_on, expires_on, no_expiry_confirmed, scope_text').eq('certificate_id', id).order('version', { ascending: false }),
    db.from('certificate_reviews').select('id, certificate_version_id, outcome, note, created_at').eq('org_id', cert.org_id).order('created_at', { ascending: false }),
    db.from('certificate_status').select('status, version_id').eq('certificate_id', id).maybeSingle(),
    permissions(cert.org_id, ['cert.manage', 'cert.review']),
  ]);
  const versions = (vs.data ?? []) as Version[];
  const reviews = (rs.data ?? []) as Review[];
  const latest = versions[0];

  return (
    <>
      <p><Link href="/certificates">← {t('common.back')}</Link></p>
      <h1>{cert.cert_number ?? '—'}</h1>
      <p>{t(`cert.status.${(st.data as { status?: string } | null)?.status ?? 'no_version'}`)} · {cert.issuer ?? '—'}</p>
      <p className="muted">{t('certificates.intro')}</p>
      <ErrorBanner code={e} />

      <section className="card">
        <h2>{t('certificates.versions')}</h2>
        {versions.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('common.version')}</th><th>{t('certificates.issued')}</th><th>{t('certificates.expires')}</th><th>{t('certificates.scope')}</th></tr></thead>
            <tbody>{versions.map((v) => (
              <tr key={v.id}><td>{v.version}</td><td>{v.issued_on ?? '—'}</td><td>{v.expires_on ?? (v.no_expiry_confirmed ? t('certificates.noExpiry') : '—')}</td><td>{v.scope_text ?? '—'}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="card">
          <h2>{t('certificates.reviewHistory')}</h2>
          <ul>{reviews.filter((r) => versions.some((v) => v.id === r.certificate_version_id)).map((r) => {
            const v = versions.find((x) => x.id === r.certificate_version_id);
            return <li key={r.id}>{t('common.version')} {v?.version}: {t(`cert.outcome.${r.outcome}`)}{r.note ? ` — ${r.note}` : ''}</li>;
          })}</ul>
        </section>
      )}

      {can['cert.review'] && latest && (
        <section className="card">
          <h2>{t('certificates.review')} ({t('common.version')} {latest.version})</h2>
          <form action={reviewCertificate} className="stack">
            <input type="hidden" name="id" value={id} /><input type="hidden" name="version_id" value={latest.id} />
            <label className="field"><span>{t('common.note')}</span><input name="note" maxLength={1000} /></label>
            <div className="row">
              <button className="btn btn-primary" type="submit" name="outcome" value="verified_internal">{t('cert.outcome.verified_internal')}</button>
              <button className="btn btn-secondary" type="submit" name="outcome" value="insufficient">{t('cert.outcome.insufficient')}</button>
              <button className="btn btn-secondary" type="submit" name="outcome" value="rejected">{t('cert.outcome.rejected')}</button>
            </div>
          </form>
        </section>
      )}

      {can['cert.manage'] && (
        <section className="card">
          <h2>{t('certificates.addVersion')}</h2>
          <form action={addCertificateVersion} className="stack">
            <input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('certificates.issued')}</span><input name="issued_on" type="date" /></label>
            <label className="field"><span>{t('certificates.expires')}</span><input name="expires_on" type="date" /></label>
            <label className="field-inline"><input name="no_expiry" type="checkbox" /><span>{t('certificates.noExpiry')}</span></label>
            <label className="field"><span>{t('certificates.scope')}</span><input name="scope_text" maxLength={2000} /></label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
