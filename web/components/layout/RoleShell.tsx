'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';

export interface RoleNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  moduleKey?: string;
}

export function RoleShell({
  portalTitle,
  allowedRoles,
  navItems,
  children,
}: {
  portalTitle: string;
  allowedRoles: string[];
  navItems: RoleNavItem[];
  children: React.ReactNode;
}) {
  const { user, activeSchool, loading, logout, isModuleEnabled } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!allowedRoles.includes(user.role)) {
        router.replace(getHomePathForRole(user.role));
      }
    }
  }, [loading, user, allowedRoles, router]);

  if (loading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8]">
        <p className="text-xs font-medium text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  const visibleNav = navItems.filter((item) => isModuleEnabled(item.moduleKey, user.role));
  const bottomNav = visibleNav.slice(0, 5);
  const matchedNavItem = navItems.find((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  const isCurrentRouteDisabled = Boolean(
    matchedNavItem?.moduleKey && !isModuleEnabled(matchedNavItem.moduleKey, user.role)
  );

  return (
    <div className="min-h-screen flex bg-[#f3f5f8]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Desktop + Drawer Sidebar */}
      <aside
        style={{ backgroundColor: 'var(--brand-sidebar)' }}
        className={`fixed inset-y-0 left-0 z-50 w-60 text-slate-200 flex flex-col border-r border-white/10 transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-3 py-3 border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            <CampusNoaLogo
              variant="dark"
              compact
              customLogoUrl={activeSchool?.logoUrl}
              schoolName={activeSchool?.name}
            />
            <button
              className="lg:hidden text-slate-200 hover:text-white shrink-0"
              onClick={() => setMobileOpen(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-[11px] text-emerald-300 font-semibold uppercase tracking-wider mt-2 px-1">
            {portalTitle}
          </div>
        </div>

        {activeSchool && (
          <div className="px-4 py-2.5 border-b border-slate-800 text-xs text-slate-300">
            <p className="font-medium text-white truncate text-[13px]">{activeSchool.name}</p>
            <p className="text-slate-400">
              {activeSchool.code} • {activeSchool.session}
            </p>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                style={active ? { backgroundColor: 'var(--brand-accent)' } : undefined}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[14.5px] font-medium transition-colors ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 bg-black/15">
          <div className="mb-2.5 px-1">
            <p className="text-sm font-medium text-white truncate">{user.fullName}</p>
            <p className="text-xs text-slate-400">{user.role}</p>
          </div>
          <button
            onClick={() => {
              logout();
              router.replace('/login');
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-md border border-slate-300 text-slate-600"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {activeSchool?.name || 'Campusnoa School'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {portalTitle} • Nursery to 10th Standard
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-600 hidden sm:inline">
            {user.fullName}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto">
          {isCurrentRouteDisabled ? (
            <div className="max-w-lg mx-auto my-12 bg-white border border-slate-200 rounded-xl p-7 text-center shadow-sm space-y-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-50 text-amber-600 text-lg font-bold">
                !
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Module Turned Off
              </h3>
              <p className="text-xs text-slate-500">
                &ldquo;{matchedNavItem?.label}&rdquo; is currently disabled for the{' '}
                {user.role.toLowerCase()} portal by your school administrator.
              </p>
              <Link
                href={navItems[0]?.href || '/'}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Back to {navItems[0]?.label || 'Home'}
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Clean Non-Overlapping Mobile Bottom Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 lg:hidden">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 text-[10px] font-medium ${
                active ? 'text-blue-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[60px]">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
