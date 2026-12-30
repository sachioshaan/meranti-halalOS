import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions, type Ingredient, type IngredientVersion } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { addIngredientVersion, reviewIngredient } from '../../master-actions';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SOURCES = ['plant', 'animal', 'synthetic', 'microbial', 'mineral', 'unknown'];

export default async function IngredientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const [{ id }, { e }] = await Promise.all([params, searchParams]);
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active || !UUID.test(id)) notFound();
  const db = (await createClient())!;
  const { data } = await db.from('ingredients').select('id, org_id, name, category, supplier_id, status, verified_version, review_note').eq('id', id).maybeSingle();
  if (!data) notFound(); // another tenant's id and a missing id look the same
  const ing = data as Ingredient & { org_id: string };
  const [{ data: vs }, can] = await Promise.all([
    db.from('ingredient_versions').select('id, version, origin_country, source_type, halal_cert_ref, halal_cert_expiry, notes, created_at').eq('ingredient_id', id).order('version', { ascending: false }),
    permissions(ing.org_id, ['ingredient.manage', 'ingredient.verify']),
  ]);
  const versions = (vs ?? []) as IngredientVersion[];
  const latest = versions[0]?.version;

  return (
    <>
      <p><Link href="/ingredients">← {t('common.back')}</Link></p>
      <h1>{ing.name}</h1>
      <p>{t(`ingredient.status.${ing.status}`)}{ing.verified_version ? ` (${t('common.version')} ${ing.verified_version})` : ''}</p>
      <p className="muted">{t('ingredients.declared')}</p>
      <ErrorBanner code={e} />

      <section className="card">
        <h2>{t('ingredients.versions')}</h2>
        {versions.length === 0 ? (
          <p className="muted">{t('ingredients.noVersion')}</p>
        ) : (
          <table className="table">
            <thead><tr><th>{t('common.version')}</th><th>{t('ingredients.origin')}</th><th>{t('ingredients.sourceType')}</th><th>{t('ingredients.certRef')}</th><th>{t('ingredients.certExpiry')}</th></tr></thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.id}>
                  <td>{v.version}</td><td>{v.origin_country ?? '—'}</td><td>{t(`source.${v.source_type}`)}</td>
                  <td>{v.halal_cert_ref ?? '—'}</td><td>{v.halal_cert_expiry ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {can['ingredient.verify'] && ing.status === 'needs_review' && latest && (
        <section className="card">
          <h2>{t('ingredients.review')} ({t('common.version')} {latest})</h2>
          <form action={reviewIngredient} className="stack">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={latest} />
            <label className="field"><span>{t('ingredients.reviewNote')}</span><input name="note" maxLength={1000} /></label>
            <div className="row">
              <button className="btn btn-primary" type="submit" name="decision" value="verified">{t('ingredients.verify')}</button>
              <button className="btn btn-secondary" type="submit" name="decision" value="rejected">{t('ingredients.reject')}</button>
            </div>
          </form>
        </section>
      )}

      {can['ingredient.manage'] && (
        <section className="card">
          <h2>{t('ingredients.addVersion')}</h2>
          <form action={addIngredientVersion} className="stack">
            <input type="hidden" name="id" value={id} />
            <label className="field"><span>{t('ingredients.origin')}</span><input name="origin_country" maxLength={100} /></label>
            <label className="field">
              <span>{t('ingredients.sourceType')}</span>
              <select name="source_type" defaultValue="unknown">{SOURCES.map((s) => <option key={s} value={s}>{t(`source.${s}`)}</option>)}</select>
            </label>
            <label className="field"><span>{t('ingredients.certRef')}</span><input name="halal_cert_ref" maxLength={200} /></label>
            <label className="field"><span>{t('ingredients.certExpiry')}</span><input name="halal_cert_expiry" type="date" /></label>
            <label className="field"><span>{t('common.note')}</span><input name="notes" maxLength={2000} /></label>
            <button className="btn btn-primary" type="submit">{t('common.add')}</button>
          </form>
        </section>
      )}
    </>
  );
}
