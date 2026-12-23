'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import icon from '@/app/icon.png';

const tabs = [
  { href: '/', label: 'Overview', searchable: true },
  { href: '/videos', label: 'Videos', searchable: true },
  { href: '/journey', label: 'Journey', searchable: false },
];

function Tabs({ person }: { person?: string | null }) {
  const pathname = usePathname();

  return (
    <nav className="mt-3 flex gap-2 text-sm">
      {tabs.map(({ href, label, searchable }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={person && searchable ? `${href}?${new URLSearchParams({ person })}` : href}
            aria-current={active ? 'page' : undefined}
            className={`border-b-2 pb-2 ${active ? 'font-semibold' : ''}`}
            style={{ borderColor: active ? 'var(--tab-active)' : 'transparent' }}
          >
            <span className="block rounded-md px-2 py-1 hover:bg-[var(--node)]">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Carries a person search between Overview and Videos. */
function TabsWithPerson() {
  return <Tabs person={useSearchParams().get('person')} />;
}

/** GitHub's profile header: logo and name on top, underlined tabs beneath. */
export function SiteNav() {
  return (
    <header
      className="border-b px-6 pt-4"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      <Link href="/" className="inline-flex items-center gap-3">
        <Image src={icon} alt="" width={32} height={32} priority />
        <span className="text-sm font-semibold">hithub</span>
      </Link>

      {/* Journey is prerendered, where there is no query string to read. */}
      <Suspense fallback={<Tabs />}>
        <TabsWithPerson />
      </Suspense>
    </header>
  );
}
