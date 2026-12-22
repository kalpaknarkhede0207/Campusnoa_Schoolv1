'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface RouteTab {
  href: string;
  label: string;
  exact?: boolean;
}

export function SectionTabs({ tabs }: { tabs: RouteTab[] }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-1 border-b border-slate-200 mb-5">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              active
                ? 'border-[#0066CC] text-[#06285B] bg-white rounded-t'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 rounded-t'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
