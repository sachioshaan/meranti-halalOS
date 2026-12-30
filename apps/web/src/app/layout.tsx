import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { getT } from '@/lib/i18n/server';
import { buildLabel, isDemoMode } from '@/lib/demo';
import { DemoPanel, DemoProvider } from '@/components/DemoPanel';

export const metadata: Metadata = {
  title: 'MERANTI',
  description: 'MERANTI Halal Operating System (rebuild preview, synthetic data only)',
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { t, locale } = await getT();
  return (
    <html lang={locale}>
      <body>
        <a className="skip-link" href="#main">
          {t('common.skipToContent')}
        </a>
        <DemoProvider>
          {children}
          {isDemoMode() && (
            <DemoPanel
              build={buildLabel()}
              labels={{
                pill: t('demo.pill'), title: t('demo.title'), body: t('demo.body'), build: t('demo.build'),
                hide: t('demo.hide'), show: t('demo.show'), close: t('demo.close'),
              }}
            />
          )}
        </DemoProvider>
      </body>
    </html>
  );
}
