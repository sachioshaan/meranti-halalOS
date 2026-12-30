import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { createClient } from '@/lib/supabase/server';
import { permissions } from '@/lib/master';
import { ErrorBanner } from '@/components/ErrorBanner';
import { closeTask, refreshMyWork } from '../app-actions';

type Task = { id: string; rule_id: string; title_key: string; params: Record<string, string | number>; priority: string; owner_role: string | null; owner_user: string | null; due_on: string | null };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const ctx = await getSessionContext();
  const { t } = await getT();
  if (!ctx) return null;
  if (!ctx.active) return <p className="alert">{t('shell.noMembership')}</p>;

  // Read through the user's JWT: RLS limits this to facilities this membership may see.
  const supabase = await createClient();
  const { data: facilities } = await supabase!
    .from('facilities')
    .select('id, code, name, kind')
    .eq('org_id', ctx.active.org_id)
    .order('code');

  const [{ data: taskRows }, can] = await Promise.all([
    supabase!.from('tasks').select('id, rule_id, title_key, params, priority, owner_role, owner_user, due_on').eq('org_id', ctx.active.org_id).eq('status', 'open').order('created_at', { ascending: false }),
    permissions(ctx.active.org_id, ['task.manage']),
  ]);
  const myRoles = ctx.memberships.filter((m) => m.org_id === ctx.active!.org_id).map((m) => m.role);
  const rank = (x: Task) => (x.owner_user === ctx.userId ? 0 : x.owner_role && myRoles.includes(x.owner_role) ? 1 : 2) * 10 + (x.priority === 'high' ? 0 : x.priority === 'normal' ? 1 : 2);
  const tasks = ((taskRows ?? []) as Task[]).sort((a, b) => rank(a) - rank(b));

  return (
    <>
      <h1>{t('dashboard.title')}</h1>
      <ErrorBanner code={e} />
      <p className="lead">{t('dashboard.welcome', { name: ctx.displayName })}</p>
      <p>
        {t('dashboard.yourRole', {
          org: ctx.active.organizations!.name,
          role: t(`roles.${ctx.active.role}`),
        })}
      </p>
      <section className="card" aria-labelledby="work-h">
        <h2 id="work-h">{t('tasks.title')}</h2>
        <p className="muted">{t('tasks.refreshNote')}</p>
        {can['task.manage'] && (
          <form action={refreshMyWork}><button className="btn btn-secondary" type="submit">{t('tasks.refresh')}</button></form>
        )}
        {tasks.length === 0 ? <p className="muted">{t('tasks.none')}</p> : (
          <ul className="tasks">{tasks.map((k) => (
            <li key={k.id}>
              <strong>{t(`tasks.priority.${k.priority}`)}</strong> · {t(k.title_key, k.params)}
              <span className="muted"> · {t('tasks.rule')} {k.rule_id}{k.due_on ? ` · ${k.due_on}` : ''}</span>
              <form action={closeTask} className="row">
                <input type="hidden" name="id" value={k.id} />
                <button className="btn btn-link" type="submit" name="outcome" value="completed">{t('tasks.complete')}</button>
                <button className="btn btn-link" type="submit" name="outcome" value="dismissed">{t('tasks.dismiss')}</button>
              </form>
            </li>
          ))}</ul>
        )}
      </section>
      <section className="card" aria-labelledby="fac-h">
        <h2 id="fac-h">{t('dashboard.facilities')}</h2>
        {facilities && facilities.length > 0 ? (
          <ul>
            {facilities.map((f) => (
              <li key={f.id}>
                {f.name} <span className="muted">({f.code})</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('dashboard.noFacilities')}</p>
        )}
      </section>
      <p className="muted">{t('dashboard.foundation')}</p>
    </>
  );
}
