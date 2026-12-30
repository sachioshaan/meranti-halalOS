import Link from 'next/link';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { directory } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';

type Capa = { id: string; title: string; severity: string; status: string; owner_id: string | null; due_on: string | null; source_label: string | null };

export default async function CapasPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx?.active) return <p className="alert">{t('shell.noMembership')}</p>;
  const org = ctx.active.org_id;
  const db = (await createClient())!;
  const [{ data }, people] = await Promise.all([
    db.from('capas').select('id, title, severity, status, owner_id, due_on, source_label').eq('org_id', org).order('due_on', { ascending: true, nullsFirst: false }),
    directory(org),
  ]);
  const name = new Map(people.map((p) => [p.user_id, p.display_name]));
  const today = new Date().toISOString().slice(0, 10);
  const list = (data ?? []) as Capa[];

  return (
    <>
      <h1>{t('capa.title')}</h1>
      <p className="muted">{t('capa.intro')}</p>
      <ErrorBanner code={e} />
      <section className="card">
        {list.length === 0 ? <p className="muted">{t('common.empty')}</p> : (
          <table className="table">
            <thead><tr><th>{t('common.name')}</th><th>{t('capa.source')}</th><th>{t('findings.severity')}</th><th>{t('common.status')}</th><th>{t('capa.owner')}</th><th>{t('capa.due')}</th></tr></thead>
            <tbody>{list.map((c) => {
              const overdue = c.due_on && c.due_on < today && !['closed', 'cancelled'].includes(c.status);
              return (
                <tr key={c.id}>
                  <td><Link href={`/capas/${c.id}`}>{c.title}</Link></td><td>{c.source_label ?? '—'}</td><td>{t(`severity.${c.severity}`)}</td>
                  <td>{t(`capa.status.${c.status}`)}</td><td>{(c.owner_id && name.get(c.owner_id)) || t('capa.unassigned')}</td>
                  <td>{c.due_on ?? '—'}{overdue ? ` · ${t('capa.overdue')}` : ''}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
