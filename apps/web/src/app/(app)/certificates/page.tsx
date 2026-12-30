import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';
import { createCertificate } from '../app-actions';

const SCHEMES = ['SC01', 'SC02', 'SC03', 'SC04', 'SC05', 'SC06', 'SC07', 'SC08', 'SC09'];
type Row = { certificate_id: string; status: string; expires_on: string | null; expiring_soon: boolean; version: number | null };
type Cert = { id: string; subject_type: string; supplier_id: string | null; facility_id: string | null; scheme: string | null; issuer: string | null; cert_number: string | null };

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [certs, status, sup, fac, can] = await Promise.all([
    db.from('certificates').select('id, subject_type, supplier_id, facility_id, scheme, issuer, cert_number').eq('org_id', org).is('archived_at', null).order('created_at', { ascending: false }),
    db.from('certificate_status').select('certificate_id, status, expires_on, expiring_soon, version').eq('org_id', org),
    db.from('suppliers').select('id, name').eq('org_id', org).is('archived_at', null).order('name'),
    db.from('facilities').select('id, name').eq('org_id', org).order('name'),
    permissions(org, ['cert.manage']),
  ]);
  const st = new Map(((status.data ?? []) as Row[]).map((r) => [r.certificate_id, r]));
  const supName = new Map((sup.data ?? []).map((s) => [s.id as string, s.name as string]));
  const facName = new Map((fac.data ?? []).map((s) => [s.id as string, s.name as string]));
  const list = (certs.data ?? []) as Cert[];

  return (
    <>
      <h1>{t('certificates.title')}</h1>
      <p className="muted">{t('certificates.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {list.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('certificates.number')}</th><th>{t('certificates.subject')}</th><th>{t('certificates.issuer')}</th><th>{t('certificates.expires')}</th><th>{t('common.status')}</th></tr></thead>
            <tbody>
              {list.map((c) => {
                const s = st.get(c.id);
                return (
                  <tr key={c.id}>
                    <td><Link href={`/certificates/${c.id}`}>{c.cert_number ?? '—'}</Link></td>
                    <td>{c.subject_type === 'supplier' ? supName.get(c.supplier_id ?? '') : facName.get(c.facility_id ?? '')}</td>
                    <td>{c.issuer ?? '—'}</td>
                    <td>{s?.expires_on ?? '—'}{s?.expiring_soon ? ` · ${t('certificates.expiringSoon')}` : ''}</td>
                    <td>{t(`cert.status.${s?.status ?? 'no_version'}`)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      {can['cert.manage'] && (
        <section className="card">
          <h2>{t('certificates.add')}</h2>
          <form id="add-certificate" action={createCertificate} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-certificate" label={t('demo.fillForm')} values={{ cert_number: 'HC-DEMO-{n}', issuer: 'Fictional Certification Body (synthetic)', scheme: 'SC01' }} />
            <label className="field"><span>{t('certificates.subject')}</span>
              <select name="subject_type" defaultValue="supplier"><option value="supplier">{t('certificates.supplier')}</option><option value="own_facility">{t('certificates.ownFacility')}</option></select>
            </label>
            <label className="field"><span>{t('certificates.supplier')}</span>
              <select name="supplier_id" defaultValue="">{[<option key="" value="">{t('common.none')}</option>, ...[...supName].map(([id, n]) => <option key={id} value={id}>{n}</option>)]}</select>
            </label>
            <label className="field"><span>{t('certificates.ownFacility')}</span>
              <select name="facility_id" defaultValue="">{[<option key="" value="">{t('common.none')}</option>, ...[...facName].map(([id, n]) => <option key={id} value={id}>{n}</option>)]}</select>
            </label>
            <label className="field"><span>{t('certificates.number')}</span><input name="cert_number" maxLength={200} /></label>
            <label className="field"><span>{t('certificates.issuer')}</span><input name="issuer" maxLength={200} /></label>
            <label className="field"><span>{t('certificates.scheme')}</span>
              <select name="scheme" defaultValue=""><option value="">{t('common.none')}</option>{SCHEMES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
