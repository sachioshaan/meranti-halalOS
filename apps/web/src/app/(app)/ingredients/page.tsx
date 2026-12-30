import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions, type Ingredient, type Supplier } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { DemoFill } from '@/components/DemoFill';
import { isDemoMode } from '@/lib/demo';

import { createIngredient } from '../master-actions';

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  // Separate queries joined in code: simple, and each one is checked by RLS on its own.
  const [ing, sup, ver, can] = await Promise.all([
    db.from('ingredients').select('id, name, category, supplier_id, status, verified_version, review_note').eq('org_id', org).is('archived_at', null).order('name'),
    db.from('suppliers').select('id, name').eq('org_id', org).is('archived_at', null).order('name'),
    db.from('ingredient_versions').select('ingredient_id, version').eq('org_id', org),
    permissions(org, ['ingredient.manage']),
  ]);
  const ingredients = (ing.data ?? []) as Ingredient[];
  const suppliers = (sup.data ?? []) as Pick<Supplier, 'id' | 'name'>[];
  const supplierName = new Map(suppliers.map((s) => [s.id, s.name]));
  const latest = new Map<string, number>();
  for (const v of (ver.data ?? []) as { ingredient_id: string; version: number }[]) latest.set(v.ingredient_id, Math.max(latest.get(v.ingredient_id) ?? 0, v.version));

  return (
    <>
      <h1>{t('ingredients.title')}</h1>
      <p className="muted">{t('ingredients.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {ingredients.length === 0 ? (
          <p className="muted">{t('common.empty')}</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>{t('common.name')}</th><th>{t('ingredients.category')}</th><th>{t('ingredients.supplier')}</th><th>{t('ingredients.latestVersion')}</th><th>{t('common.status')}</th></tr>
            </thead>
            <tbody>
              {ingredients.map((i) => (
                <tr key={i.id}>
                  <td><Link href={`/ingredients/${i.id}`}>{i.name}</Link></td>
                  <td>{i.category ?? '—'}</td>
                  <td>{(i.supplier_id && supplierName.get(i.supplier_id)) || '—'}</td>
                  <td>{latest.get(i.id) ?? '—'}</td>
                  <td>{t(`ingredient.status.${i.status}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {can['ingredient.manage'] && (
        <section className="card">
          <h2>{t('ingredients.add')}</h2>
          <form id="add-ingredient" action={createIngredient} className="stack">
            <DemoFill enabled={isDemoMode()} formId="add-ingredient" label={t('demo.fillForm')} values={{ name: 'Sample Ingredient {n}', category: 'Flavouring' }} />
            <label className="field"><span>{t('common.name')}</span><input name="name" required maxLength={200} /></label>
            <label className="field"><span>{t('ingredients.category')}</span><input name="category" maxLength={100} /></label>
            <label className="field">
              <span>{t('ingredients.supplier')}</span>
              <select name="supplier_id" defaultValue="">
                <option value="">{t('common.none')}</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
