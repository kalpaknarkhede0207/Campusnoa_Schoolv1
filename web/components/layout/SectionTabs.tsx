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
    <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-1 border-b border-slate-200 mb-4 sm:mb-5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'border-[#0066CC] text-[#06285B] bg-white rounded-t-lg sm:rounded-t'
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
