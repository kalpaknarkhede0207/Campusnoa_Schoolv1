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
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';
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
      { href: '/dashboard', label: 'Principal Brief', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: 'Students & Staff',
    items: [
      { href: '/dashboard/admissions', label: 'Admissions CRM', icon: UserPlus, moduleKey: 'admissions' },
      { href: '/dashboard/students', label: 'Student Directory', icon: GraduationCap, moduleKey: 'students' },
      { href: '/dashboard/staff', label: 'Staff, Leaves & Payroll', icon: Users, moduleKey: 'staff' },
      { href: '/dashboard/attendance', label: 'Attendance & Hygiene', icon: CalendarCheck, moduleKey: 'attendance' },
    ],
  },
  {
    title: 'Academics & Fees',
    items: [
      { href: '/dashboard/academics', label: 'Homework, Diary & Proxy', icon: BookOpen, moduleKey: 'academics' },
      { href: '/dashboard/exams', label: 'Timetable, Exams & Cards', icon: ClipboardList, moduleKey: 'exams' },
      { href: '/dashboard/fees', label: 'Fees & Receipts', icon: CreditCard, moduleKey: 'fees' },
    ],
  },
  {
    title: 'Campus & Front Office',
    items: [
      { href: '/dashboard/communication', label: 'Circulars & Inbox', icon: Megaphone, moduleKey: 'communication' },
      { href: '/dashboard/campus-life', label: 'Events, Live & Food', icon: Calendar, moduleKey: 'campusLife' },
      { href: '/dashboard/operations', label: 'Gate Desk, Certs & Bus', icon: Bus, moduleKey: 'transport' },
      { href: '/dashboard/front-office', label: 'Visitors & Lost-Found', icon: Clipboard, moduleKey: 'frontOffice' },
      { href: '/dashboard/inventory', label: 'Store & Indents', icon: Package, moduleKey: 'inventory' },
      { href: '/dashboard/library', label: 'Library (Add-on)', icon: Library, moduleKey: 'library' },
      { href: '/dashboard/compliance', label: 'Compliance & Registers', icon: ShieldCheck, moduleKey: 'compliance' },
      { href: '/dashboard/settings/template', label: 'Template Studio', icon: Palette },
      { href: '/dashboard/settings', label: 'Settings, Masters & Import', icon: Sliders, exact: true },
    ],
  },
];

const ADMIN_ROLES = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, schools, activeSchool, loading, logout, selectSchool, isModuleEnabled } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');
      } else if (!ADMIN_ROLES.includes(user.role)) {
        router.replace(getHomePathForRole(user.role));
      }
    }
  }, [loading, user, router]);

  if (loading || !user || !ADMIN_ROLES.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8]">
        <p className="text-xs font-medium text-slate-500">Loading workspace...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f3f5f8]">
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
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300/80">
              <span>{activeSchool.board} • {activeSchool.city}</span>
              <span>{activeSchool.session}</span>
            </div>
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
                        <span className="truncate">{item.label}</span>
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
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-md border border-slate-300 text-slate-600"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {activeSchool?.name || 'Campusnoa Public School'}
              </h2>
              <p className="text-[13px] text-slate-500">
                Session {activeSchool?.session || '2026-2027'} • Classes: Nursery to 10th Standard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <JobStatusBar />
            <div className="hidden sm:flex items-center gap-2 text-[13px] text-slate-500">
              <span>Code:</span>
              <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {activeSchool?.code || '-'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
