import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions, type Supplier } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';

import { archiveSupplier, createSupplier } from '../master-actions';

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const db = (await createClient())!;
  const [{ data }, can] = await Promise.all([
    db.from('suppliers').select('id, name, country, contact_email, status').eq('org_id', ctx.active.org_id).is('archived_at', null).order('name'),
    permissions(ctx.active.org_id, ['supplier.manage']),
  ]);
  const suppliers = (data ?? []) as Supplier[];

  return (
    <>
      <h1>{t('suppliers.title')}</h1>
      <p className="muted">{t('suppliers.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {suppliers.length === 0 ? (
          <p className="muted">{t('common.empty')}</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t('common.name')}</th><th>{t('common.country')}</th><th>{t('common.contact')}</th><th>{t('common.status')}</th>
                {can['supplier.manage'] && <th>{t('common.actions')}</th>}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td><td>{s.country ?? '—'}</td><td>{s.contact_email ?? '—'}</td>
                  <td>{t(`supplier.status.${s.status}`)}</td>
                  {can['supplier.manage'] && (
                    <td>
                      <form action={archiveSupplier}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="btn btn-link" type="submit">{t('common.archive')}</button>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {can['supplier.manage'] && (
        <section className="card">
          <h2>{t('suppliers.add')}</h2>
          <form id="add-supplier" action={createSupplier} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-supplier" label={t('demo.fillForm')} values={{ name: 'Sample Supplier {n}', country: 'Malaysia', contact_email: 'qa@example.invalid' }} />
            <label className="field"><span>{t('common.name')}</span><input name="name" required maxLength={200} /></label>
            <label className="field"><span>{t('common.country')}</span><input name="country" maxLength={100} /></label>
            <label className="field"><span>{t('common.contact')}</span><input name="contact_email" type="email" maxLength={200} /></label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
