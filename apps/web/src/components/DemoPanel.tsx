'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

type Fill = { label: string; hint?: string; run: () => void };
type Ctx = { fill: Fill | null; register: (f: Fill | null) => void };
const DemoCtx = createContext<Ctx>({ fill: null, register: () => {} });

export type DemoLabels = {
  pill: string; title: string; body: string; build: string; hide: string; show: string; close: string;
};

/**
 * Screens that offer sample data call useRegisterDemoFill(). The action then appears in the floating
 * demo panel instead of as a button inside the page, so the page itself looks like the real product.
 */
export function useRegisterDemoFill(fill: Fill | null) {
  const { register } = useContext(DemoCtx);
  const ref = useRef(fill);
  useEffect(() => {
    ref.current = fill; // keep the latest callback without re-registering on every render
  });
  const label = fill?.label;
  const hint = fill?.hint;
  useEffect(() => {
    if (!label) return;
    register({ label, hint, run: () => ref.current?.run() });
    return () => register(null);
  }, [label, hint, register]);
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [fill, setFill] = useState<Fill | null>(null);
  const register = useCallback((f: Fill | null) => setFill(f), []);
  const value = useMemo(() => ({ fill, register }), [fill, register]);
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>;
}

const HIDE_KEY = 'meranti.demo.panel.hidden'; // UI preference only; no business data
const HIDE_EVENT = 'meranti:demo-panel-hidden';
const subscribeHidden = (cb: () => void) => {
  window.addEventListener(HIDE_EVENT, cb);
  return () => window.removeEventListener(HIDE_EVENT, cb);
};
const readHidden = () => sessionStorage.getItem(HIDE_KEY) === '1';

export function DemoPanel({ labels, build }: { labels: DemoLabels; build: string }) {
  const { fill } = useContext(DemoCtx);
  const [open, setOpen] = useState(false);
  const hidden = useSyncExternalStore(subscribeHidden, readHidden, () => false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const setHide = (v: boolean) => {
    setOpen(false);
    if (v) sessionStorage.setItem(HIDE_KEY, '1');
    else sessionStorage.removeItem(HIDE_KEY);
    window.dispatchEvent(new Event(HIDE_EVENT));
  };

  if (hidden) {
    return (
      <button type="button" className="demo-dot" aria-label={labels.show} title={labels.show} onClick={() => setHide(false)} />
    );
  }
  return (
    <div className="demo-root">
      {open && (
        <section className="demo-panel" role="dialog" aria-label={labels.title}>
          <h2>{labels.title}</h2>
          <p>{labels.body}</p>
          {fill && (
            <div className="demo-fill">
              <button type="button" className="btn btn-secondary" onClick={fill.run}>
                {fill.label}
              </button>
              {fill.hint && <p className="demo-hint">{fill.hint}</p>}
            </div>
          )}
          <p className="demo-build">
            {labels.build}: {build}
          </p>
          <div className="demo-actions">
            <button type="button" className="btn btn-link" onClick={() => setHide(true)}>
              {labels.hide}
            </button>
            <button type="button" className="btn btn-link" onClick={() => setOpen(false)}>
              {labels.close}
            </button>
          </div>
        </section>
      )}
      <button type="button" className="demo-pill" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {labels.pill}
      </button>
    </div>
  );
}
