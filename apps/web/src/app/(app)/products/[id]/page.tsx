import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions, type BomLine, type BomVersion, type Ingredient, type Product } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { addBomLine, approveBom, createBomVersion, removeBomLine, returnBom, submitBom } from '../../master-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('products').select('id, org_id, sku, name, scheme, facility_id, status').eq('id', id).maybeSingle();
  if (!data) notFound();
  const product = data as Product & { org_id: string };
  const org = product.org_id;

  const [can, vs, ls, ing] = await Promise.all([
    permissions(org, ['bom.private', 'bom.edit', 'bom.approve']),
    db.from('product_bom_versions').select('id, version, status, return_note, submitted_by').eq('product_id', id).order('version', { ascending: false }),
    db.from('bom_lines').select('id, bom_version_id, ingredient_id, share_pct, note').eq('org_id', org),
    db.from('ingredients').select('id, name, status').eq('org_id', org).is('archived_at', null).order('name'),
  ]);
  const versions = (vs.data ?? []) as BomVersion[];
  const lines = (ls.data ?? []) as BomLine[];
  const ingredients = (ing.data ?? []) as Pick<Ingredient, 'id' | 'name' | 'status'>[];
  const ingName = new Map(ingredients.map((i) => [i.id, i.name]));
  const hasOpen = versions.some((v) => v.status === 'draft' || v.status === 'submitted');

  return (
    <>
      <p><Link href="/products">← {t('common.back')}</Link></p>
      <h1>{product.name} <span className="muted">({product.sku})</span></h1>
      <ErrorBanner code={e} />

      {!can['bom.private'] ? (
        <p className="alert">{t('bom.private')}</p>
      ) : (
        <>
          <h2>{t('bom.title')}</h2>
          <p className="muted">{t('bom.separation')}</p>
          {can['bom.edit'] && !hasOpen && (
            <form action={createBomVersion}>
              <input type="hidden" name="product" value={id} />
              <button className="btn btn-primary" type="submit">{t('bom.new')}</button>
            </form>
          )}
          {versions.length === 0 && <p className="muted">{t('bom.noVersions')}</p>}
          {versions.map((v) => {
            const vl = lines.filter((l) => l.bom_version_id === v.id);
            const draft = v.status === 'draft';
            return (
              <section className="card" key={v.id} aria-label={`${t('common.version')} ${v.version}`}>
                <h3>{t('common.version')} {v.version} · {t(`bom.status.${v.status}`)}</h3>
                {v.return_note && <p className="muted">{v.return_note}</p>}
                {vl.length === 0 ? (
                  <p className="muted">{t('common.empty')}</p>
                ) : (
                  <table className="table">
                    <thead><tr><th>{t('bom.ingredient')}</th><th>{t('bom.share')}</th><th>{t('common.note')}</th>{draft && can['bom.edit'] && <th>{t('common.actions')}</th>}</tr></thead>
                    <tbody>
                      {vl.map((l) => (
                        <tr key={l.id}>
                          <td>{ingName.get(l.ingredient_id) ?? '—'}</td><td>{l.share_pct ?? '—'}</td><td>{l.note ?? '—'}</td>
                          {draft && can['bom.edit'] && (
                            <td>
                              <form action={removeBomLine}>
                                <input type="hidden" name="product" value={id} /><input type="hidden" name="line" value={l.id} />
                                <button className="btn btn-link" type="submit">{t('bom.remove')}</button>
                              </form>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {!draft && v.status !== 'submitted' && <p className="muted">{t('bom.lockedNote')}</p>}

                {draft && can['bom.edit'] && (
                  <>
                    <form action={addBomLine} className="row">
                      <input type="hidden" name="product" value={id} /><input type="hidden" name="id" value={v.id} />
                      <label className="field-inline"><span>{t('bom.ingredient')}</span>
                        <select name="ingredient_id" required>{ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
                      </label>
                      <label className="field-inline"><span>{t('bom.share')}</span><input name="share_pct" type="number" step="0.0001" min="0.0001" max="100" required /></label>
                      <button className="btn btn-secondary" type="submit">{t('bom.addLine')}</button>
                    </form>
                    <form action={submitBom}>
                      <input type="hidden" name="product" value={id} /><input type="hidden" name="id" value={v.id} />
                      <button className="btn btn-primary" type="submit">{t('bom.submit')}</button>
                    </form>
                  </>
                )}
                {v.status === 'submitted' && (can['bom.approve'] || can['bom.edit']) && (
                  <div className="row">
                    {can['bom.approve'] && (
                      <form action={approveBom}>
                        <input type="hidden" name="product" value={id} /><input type="hidden" name="id" value={v.id} />
                        <button className="btn btn-primary" type="submit">{t('bom.approve')}</button>
                      </form>
                    )}
                    <form action={returnBom} className="row">
                      <input type="hidden" name="product" value={id} /><input type="hidden" name="id" value={v.id} />
                      <input name="note" aria-label={t('bom.returnNote')} placeholder={t('bom.returnNote')} maxLength={1000} />
                      <button className="btn btn-secondary" type="submit">{t('bom.return')}</button>
                    </form>
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
