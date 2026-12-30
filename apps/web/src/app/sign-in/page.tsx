import { getT } from '@/lib/i18n/server';
import { isDemoMode } from '@/lib/demo';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { SignInForm } from './SignInForm';

export default async function SignInPage() {
  const { t } = await getT();
  return (
    <main id="main" className="auth-wrap">
      <div className="auth-card">
        <p className="brand">{t('app.name')}</p>
        <p className="muted">{t('app.tagline')}</p>
        <h1>{t('signIn.title')}</h1>
        <SignInForm
          demo={isDemoMode()}
          configured={getSupabaseEnv() !== null}
          labels={{
            email: t('signIn.email'), password: t('signIn.password'), submit: t('signIn.submit'),
            error: t('signIn.error'), notConfigured: t('signIn.notConfigured'),
            fillLabel: t('demo.fillSignIn'), fillHint: t('demo.fillHint'),
          }}
        />
      </div>
    </main>
  );
}
