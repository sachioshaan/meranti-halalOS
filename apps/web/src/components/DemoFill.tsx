'use client';

import { useRegisterDemoFill } from '@/components/DemoPanel';

/**
 * Registers a "fill this form with sample data" action in the floating demo panel (not inside the page).
 * Renders nothing. `values` may contain "{n}", replaced by a random 3-digit number so repeated fills do not collide.
 * Only active when the panel is shown (demo mode).
 */
export function DemoFill({ formId, label, values, enabled }: { formId: string; label: string; values: Record<string, string>; enabled: boolean }) {
  useRegisterDemoFill(
    enabled
      ? {
          label,
          run: () => {
            const form = document.getElementById(formId) as HTMLFormElement | null;
            if (!form) return;
            const n = String(Math.floor(100 + Math.random() * 900));
            for (const [name, raw] of Object.entries(values)) {
              const el = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
              if (el) el.value = raw.replaceAll('{n}', n);
            }
          },
        }
      : null,
  );
  return null;
}
