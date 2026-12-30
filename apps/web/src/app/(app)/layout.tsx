import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getT } from '@/lib/i18n/server';
import { getSessionContext } from '@/lib/session';
import { signOut } from '@/app/actions';
import { LocaleSwitcher, OrgSwitcher } from '@/components/Switchers';
import { Nav } from '@/components/Nav';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ctx = await getSessionContext();
  if (!ctx) redirect('/sign-in');
  const { t, locale } = await getT();

  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="brand">{t('app.name')}</p>
        <Nav
          label={t('shell.mainNav')}
          items={[
            { href: '/dashboard', label: t('shell.navDashboard') },
            { href: '/applications', label: t('nav.applications') },
            { href: '/certificates', label: t('nav.certificates') },
            { href: '/audits', label: t('nav.audits') },
            { href: '/capas', label: t('nav.capas') },
            { href: '/training', label: t('nav.training') },
            { href: '/suppliers', label: t('nav.suppliers') },
            { href: '/ingredients', label: t('nav.ingredients') },
            { href: '/products', label: t('nav.products') },
          ]}
        />
      </aside>
      <div className="content">
        <header className="topbar">
          <OrgSwitcher
            label={t('shell.organization')}
            current={ctx.active?.org_id ?? ''}
            orgs={ctx.memberships.map((m) => ({ id: m.org_id, name: m.organizations!.name }))}
          />
          <LocaleSwitcher current={locale} label={t('common.language')} />
          <form action={signOut}>
            <button type="submit" className="btn btn-secondary">
              {t('shell.signOut')}
            </button>
          </form>
        </header>
        <main id="main" tabIndex={-1} className="main">
          {children}
        </main>
      </div>
    </div>
  );
}
