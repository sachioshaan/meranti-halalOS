'use client';

import { useActionState, useRef } from 'react';
import { signIn, type SignInState } from '@/app/actions';
import { useRegisterDemoFill } from '@/components/DemoPanel';

type Labels = {
  email: string; password: string; submit: string; error: string; notConfigured: string;
  fillLabel: string; fillHint: string;
};

export function SignInForm({ labels, demo, configured }: { labels: Labels; demo: boolean; configured: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, null);
  const email = useRef<HTMLInputElement>(null);

  // "Fill with demo data" lives in the floating demo panel, not in the form.
  useRegisterDemoFill(
    demo ? { label: labels.fillLabel, hint: labels.fillHint, run: () => { if (email.current) email.current.value = 'aina@demo.meranti.test'; } } : null,
  );

  const message = !configured ? labels.notConfigured : state?.error === 'invalid' ? labels.error : state?.error === 'notConfigured' ? labels.notConfigured : null;

  return (
    <form action={action} className="stack" noValidate>
      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      <label className="field">
        <span>{labels.email}</span>
        <input ref={email} name="email" type="email" autoComplete="username" required />
      </label>
      <label className="field">
        <span>{labels.password}</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit" className="btn btn-primary" disabled={pending || !configured}>
        {labels.submit}
      </button>
    </form>
  );
}
