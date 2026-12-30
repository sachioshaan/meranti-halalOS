import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions, type Product } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';

import { createProduct } from '../master-actions';

const SCHEMES = ['SC01', 'SC02', 'SC03', 'SC04', 'SC05', 'SC06', 'SC07', 'SC08', 'SC09'];

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [{ data }, can] = await Promise.all([
    db.from('products').select('id, sku, name, scheme, facility_id, status').eq('org_id', org).is('archived_at', null).order('sku'),
    permissions(org, ['product.manage']),
  ]);
  const products = (data ?? []) as Product[];

  return (
    <>
      <h1>{t('products.title')}</h1>
      <p className="muted">{t('products.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {products.length === 0 ? (
          <p className="muted">{t('common.empty')}</p>
        ) : (
          <table className="table">
            <thead><tr><th>{t('products.sku')}</th><th>{t('common.name')}</th><th>{t('products.scheme')}</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/products/${p.id}`}>{p.sku}</Link></td><td>{p.name}</td><td>{p.scheme ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {can['product.manage'] && (
        <section className="card">
          <h2>{t('products.add')}</h2>
          <form id="add-product" action={createProduct} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-product" label={t('demo.fillForm')} values={{ sku: 'SKU-DEMO-{n}', name: 'Demo Product {n}', scheme: 'SC01' }} />
            <label className="field"><span>{t('products.sku')}</span><input name="sku" required maxLength={80} /></label>
            <label className="field"><span>{t('common.name')}</span><input name="name" required maxLength={200} /></label>
            <label className="field">
              <span>{t('products.scheme')}</span>
              <select name="scheme" defaultValue=""><option value="">{t('common.none')}</option>{SCHEMES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
