'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, MoreHorizontal, X } from 'lucide-react';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';

export interface RoleNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  moduleKey?: string;
  delegationKey?: string;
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
  const { user, activeSchool, loading, logout, isModuleEnabled, isTeacherDelegated, getMenuLabel } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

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

  const visibleNav = navItems.filter((item) => {
    if (item.delegationKey && !isTeacherDelegated(item.delegationKey)) {
      return false;
    }
    return isModuleEnabled(item.moduleKey, user.role);
  });
  const bottomNav = visibleNav.slice(0, 4);
  const moreNav = visibleNav.slice(4);
  const matchedNavItem = navItems.find((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  const isCurrentRouteDisabled = Boolean(
    matchedNavItem?.moduleKey && !isModuleEnabled(matchedNavItem.moduleKey, user.role)
  );

  return (
    <div className="min-h-screen flex bg-[#F2F2F7] lg:bg-[#f3f5f8]">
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
                <span className="truncate">{getMenuLabel(item.href, item.label)}</span>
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
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm overflow-hidden"
              style={{ backgroundColor: 'var(--brand-primary, #06285B)' }}
            >
              {activeSchool?.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeSchool.logoUrl}
                  alt={activeSchool.name}
                  className="w-full h-full object-cover bg-white"
                />
              ) : (
                (activeSchool?.name || 'CN').slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-sm font-bold sm:font-semibold text-slate-900 truncate leading-tight">
                {activeSchool?.name || 'Campusnoa School'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {portalTitle} • Nursery to 10th Standard
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-600 hidden sm:inline shrink-0">
            {user.fullName}
          </span>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 max-w-[1280px] w-full mx-auto">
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

      {/* Frosted iOS 5-Tab Bottom Bar (Mobile Only) */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-slate-200/80 px-1.5 pt-1.5 flex items-center justify-around lg:hidden shadow-[0_-4px_20px_rgba(15,23,42,0.05)]"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 min-h-[52px] py-1 px-1 rounded-2xl text-[10px] font-semibold transition-colors whitespace-nowrap ${
                active ? 'text-[#0066CC] bg-blue-50/80' : 'text-slate-500 active:bg-slate-100'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5 shrink-0" />
              <span className="truncate max-w-[68px]">
                {getMenuLabel(item.href, item.label).split(' ')[0]}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreSheetOpen(true)}
          className={`flex flex-col items-center justify-center flex-1 min-h-[52px] py-1 px-1 rounded-2xl text-[10px] font-semibold transition-colors whitespace-nowrap ${
            moreSheetOpen ? 'text-[#0066CC] bg-blue-50/80' : 'text-slate-500 active:bg-slate-100'
          }`}
        >
          <MoreHorizontal className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>

      {/* iOS Slide-Up "More" Sheet (Mobile Only) */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-[2px] flex items-end"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] bg-[#F2F2F7] rounded-t-[26px] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-2 px-5 bg-white border-b border-slate-200/80">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2.5" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-base font-bold text-slate-900">{portalTitle}</p>
                  <p className="text-xs text-slate-500 truncate">{user.fullName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-4 space-y-2">
              {moreNav.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                  {moreNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreSheetOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-800 active:bg-slate-50"
                      >
                        <Icon className="w-4 h-4 text-[#0066CC] shrink-0" />
                        <span className="truncate">{getMenuLabel(item.href, item.label)}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  logout();
                  router.replace('/login');
                }}
                className="w-full py-3 rounded-2xl bg-white border border-rose-200 text-rose-600 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
