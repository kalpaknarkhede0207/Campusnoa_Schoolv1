'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  UserPlus,
  GraduationCap,
  Users,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  CreditCard,
  Megaphone,
  Calendar,
  Bus,
  Clipboard,
  Package,
  ShieldCheck,
  Sliders,
  Palette,
  Library,
  Award,
  LogOut,
  MoreHorizontal,
  X,
  ChevronDown,
} from 'lucide-react';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';
import { OfflineBanner } from '@/components/ui/ScreenState';
import { JobStatusBar } from './JobStatusBar';

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  moduleKey?: string;
};

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Overview',
    items: [
      { href: '/dashboard', label: 'Home', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: 'Students & Staff',
    items: [
      { href: '/dashboard/admissions', label: 'Admissions & Enquiries', icon: UserPlus, moduleKey: 'admissions' },
      { href: '/dashboard/students', label: 'Student Directory', icon: GraduationCap, moduleKey: 'students' },
      { href: '/dashboard/staff', label: 'Staff, Leaves & Payroll', icon: Users, moduleKey: 'staff' },
      { href: '/dashboard/attendance', label: 'Attendance', icon: CalendarCheck, moduleKey: 'attendance' },
    ],
  },
  {
    title: 'Academics & Fees',
    items: [
      { href: '/dashboard/academics', label: 'Homework & Diary', icon: BookOpen, moduleKey: 'academics' },
      { href: '/dashboard/exams', label: 'Timetable, Exams & Cards', icon: ClipboardList, moduleKey: 'exams' },
      { href: '/dashboard/fees', label: 'Fees & Receipts', icon: CreditCard, moduleKey: 'fees' },
    ],
  },
  {
    title: 'Campus & Front Office',
    items: [
      { href: '/dashboard/communication', label: 'Notices & Messages', icon: Megaphone, moduleKey: 'communication' },
      { href: '/dashboard/campus-life', label: 'Events, Live Classes & Menu', icon: Calendar, moduleKey: 'campusLife' },
      { href: '/dashboard/operations', label: 'Gate Pass, Certificates & Bus', icon: Bus, moduleKey: 'transport' },
      { href: '/dashboard/front-office', label: 'Visitors & Lost-Found', icon: Clipboard, moduleKey: 'frontOffice' },
      { href: '/dashboard/discipline', label: 'Behavior & House Points', icon: Award, moduleKey: 'discipline' },
      { href: '/dashboard/inventory', label: 'Store & Supplies', icon: Package, moduleKey: 'inventory' },
      { href: '/dashboard/library', label: 'Library', icon: Library, moduleKey: 'library' },
      { href: '/dashboard/compliance', label: 'Govt. Reports & Registers', icon: ShieldCheck, moduleKey: 'compliance' },
      { href: '/dashboard/settings/template', label: 'Template Studio', icon: Palette },
      { href: '/dashboard/settings', label: 'Users, Import & Setup', icon: Sliders, exact: true },
    ],
  },
];

const ADMIN_ROLES = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'];

const DELEGATED_ROUTE_MAP: Array<{ prefix: string; key: string }> = [
  { prefix: '/dashboard/admissions', key: 'admissions' },
  { prefix: '/dashboard/communication', key: 'circulars' },
  { prefix: '/dashboard/operations/gate-passes', key: 'gatePasses' },
  { prefix: '/dashboard/operations/certificates', key: 'certificates' },
  { prefix: '/dashboard/discipline', key: 'discipline' },
  { prefix: '/dashboard/exams/schedules', key: 'examSchedules' },
  { prefix: '/dashboard/campus-life/gallery', key: 'eventGallery' },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, activeSchool, loading, logout, isModuleEnabled, isTeacherDelegated, getMenuLabel } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const delegatedMatch = DELEGATED_ROUTE_MAP.find((r) => pathname.startsWith(r.prefix));
  const isAllowedDelegatedTeacher = Boolean(
    user?.role === 'TEACHER' && delegatedMatch && isTeacherDelegated(delegatedMatch.key)
  );

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!ADMIN_ROLES.includes(user.role) && !isAllowedDelegatedTeacher) {
        router.replace(getHomePathForRole(user.role));
      }
    }
  }, [loading, user, router, isAllowedDelegatedTeacher]);

  if (loading || !user || (!ADMIN_ROLES.includes(user.role) && !isAllowedDelegatedTeacher)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8]">
        <p className="text-xs font-medium text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  const allVisibleNavItems = NAV_GROUPS.flatMap((g) =>
    g.items.filter((item) => isModuleEnabled(item.moduleKey))
  );
  const primaryMobileTabs: Array<NavItem & { shortLabel: string }> = [
    { href: '/dashboard', label: 'Home', shortLabel: 'Home', icon: LayoutDashboard, exact: true },
    { href: '/dashboard/students', label: 'Student Directory', shortLabel: 'Students', icon: GraduationCap, moduleKey: 'students' },
    { href: '/dashboard/attendance', label: 'Attendance', shortLabel: 'Attendance', icon: CalendarCheck, moduleKey: 'attendance' },
    { href: '/dashboard/fees', label: 'Fees & Receipts', shortLabel: 'Fees', icon: CreditCard, moduleKey: 'fees' },
  ].filter((t) => isModuleEnabled(t.moduleKey));
  const primaryHrefs = new Set(primaryMobileTabs.map((t) => t.href));
  const moreNavItems = allVisibleNavItems.filter((item) => !primaryHrefs.has(item.href));

  return (
    <div className="min-h-screen flex bg-[#F2F2F7] lg:bg-[#f3f5f8]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        style={{ backgroundColor: 'var(--brand-sidebar)' }}
        className={`fixed inset-y-0 left-0 z-50 w-64 text-slate-200 flex flex-col border-r border-white/10 transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-3 py-3 border-b border-white/10 flex items-center justify-between gap-2">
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

        {activeSchool && (
          <div className="px-3.5 py-3 border-b border-white/10">
            <p className="text-[13px] font-semibold text-white truncate">{activeSchool.name}</p>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => isModuleEnabled(item.moduleKey));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="px-2.5 mb-1 text-xs font-semibold uppercase tracking-wider text-slate-300/70">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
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
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 bg-black/15">
          <div className="mb-2.5 px-1">
            <p className="text-sm font-medium text-white truncate">{user.fullName}</p>
            <p className="text-xs text-slate-400">{user.role.replace('_', ' ')}</p>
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

      <div className="flex-1 flex flex-col min-w-0">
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
              <h2 className="text-[15px] sm:text-base font-bold sm:font-semibold text-slate-900 truncate leading-tight">
                {activeSchool?.name || 'Campusnoa Public School'}
              </h2>
              <p className="text-[11px] sm:text-[13px] text-slate-500 truncate">
                Classes: Nursery to 10th Standard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <JobStatusBar />
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 pb-24 lg:pb-6 max-w-[1400px] w-full mx-auto">
          <OfflineBanner />
          {children}
        </main>
      </div>

      {/* Frosted iOS 5-Tab Bottom Bar (Mobile Only) */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/92 backdrop-blur-xl border-t border-slate-200/80 px-1.5 pt-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.05)]"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        {primaryMobileTabs.map((item) => {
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
              <span className="truncate max-w-[72px]">
                {getMenuLabel(item.href, item.shortLabel)}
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
          <MoreHorizontal className="w-5 h-5 mb-0.5 shrink-0" />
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
                  <p className="text-base font-bold text-slate-900">More Modules</p>
                  <p className="text-xs text-slate-500 truncate">{activeSchool?.name}</p>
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
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                {moreNavItems.map((item) => {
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
