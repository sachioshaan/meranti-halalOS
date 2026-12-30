'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Nav({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label}>
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="nav-item" aria-current={path === i.href || path.startsWith(i.href + '/') ? 'page' : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
