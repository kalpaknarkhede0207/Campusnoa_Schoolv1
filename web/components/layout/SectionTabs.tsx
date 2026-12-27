'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export interface RouteTab {
  href: string;
  label: string;
  exact?: boolean;
}

const TAB_TO_FEATURE_MAP: Record<string, { moduleKey: string; featureKey: string }> = {
  // Fees & Receipts (7)
  '/dashboard/fees': { moduleKey: 'fees', featureKey: 'tab_fees_pending' },
  '/dashboard/fees/structures': { moduleKey: 'fees', featureKey: 'tab_fees_structures' },
  '/dashboard/fees/receipts': { moduleKey: 'fees', featureKey: 'tab_fees_receipts' },
  '/dashboard/fees/demand-bills': { moduleKey: 'fees', featureKey: 'tab_fees_demand_bills' },
  '/dashboard/fees/accounting': { moduleKey: 'fees', featureKey: 'tab_fees_accounting' },
  '/dashboard/fees/statements': { moduleKey: 'fees', featureKey: 'tab_fees_statements' },
  '/dashboard/fees/reports': { moduleKey: 'fees', featureKey: 'tab_fees_reports' },
  // Attendance (3)
  '/dashboard/attendance': { moduleKey: 'attendance', featureKey: 'tab_att_register' },
  '/dashboard/attendance/rfid': { moduleKey: 'attendance', featureKey: 'tab_att_rfid' },
  '/dashboard/attendance/daily-activity': { moduleKey: 'attendance', featureKey: 'tab_att_daily_activity' },
  // Academics (8)
  '/dashboard/academics': { moduleKey: 'academics', featureKey: 'tab_acad_homework' },
  '/dashboard/academics/classwork': { moduleKey: 'academics', featureKey: 'tab_acad_classwork' },
  '/dashboard/academics/notes': { moduleKey: 'academics', featureKey: 'tab_acad_notes' },
  '/dashboard/academics/videos': { moduleKey: 'academics', featureKey: 'tab_acad_videos' },
  '/dashboard/academics/syllabus': { moduleKey: 'academics', featureKey: 'tab_acad_syllabus' },
  '/dashboard/academics/lesson-plans': { moduleKey: 'academics', featureKey: 'tab_acad_lesson_plans' },
  '/dashboard/academics/diary': { moduleKey: 'academics', featureKey: 'tab_acad_diary' },
  '/dashboard/academics/substitutions': { moduleKey: 'academics', featureKey: 'tab_acad_substitutions' },
  // Exams (8)
  '/dashboard/exams': { moduleKey: 'exams', featureKey: 'tab_exams_timetable' },
  '/dashboard/exams/schedules': { moduleKey: 'exams', featureKey: 'tab_exams_schedules' },
  '/dashboard/exams/admit-cards': { moduleKey: 'exams', featureKey: 'tab_exams_admit_cards' },
  '/dashboard/exams/rooms': { moduleKey: 'exams', featureKey: 'tab_exams_rooms' },
  '/dashboard/exams/broadsheet': { moduleKey: 'exams', featureKey: 'tab_exams_broadsheet' },
  '/dashboard/exams/hpc': { moduleKey: 'exams', featureKey: 'tab_exams_hpc' },
  '/dashboard/exams/online': { moduleKey: 'exams', featureKey: 'tab_exams_online' },
  '/dashboard/exams/progress-cards': { moduleKey: 'exams', featureKey: 'tab_exams_progress_cards' },
  // Staff (6)
  '/dashboard/staff': { moduleKey: 'staff', featureKey: 'tab_staff_directory' },
  '/dashboard/staff/attendance': { moduleKey: 'staff', featureKey: 'tab_staff_attendance' },
  '/dashboard/staff/audits': { moduleKey: 'staff', featureKey: 'tab_staff_audits' },
  '/dashboard/staff/leaves': { moduleKey: 'staff', featureKey: 'tab_staff_leaves' },
  '/dashboard/staff/id-cards': { moduleKey: 'staff', featureKey: 'tab_staff_id_cards' },
  '/dashboard/staff/payroll': { moduleKey: 'staff', featureKey: 'tab_staff_payroll' },
  // Operations / Transport (7)
  '/dashboard/operations': { moduleKey: 'transport', featureKey: 'tab_ops_leaves' },
  '/dashboard/operations/gate-passes': { moduleKey: 'transport', featureKey: 'tab_ops_gate_passes' },
  '/dashboard/operations/gate-desk': { moduleKey: 'transport', featureKey: 'tab_ops_gate_desk' },
  '/dashboard/operations/certificates': { moduleKey: 'transport', featureKey: 'tab_ops_certificates' },
  '/dashboard/operations/tc-register': { moduleKey: 'transport', featureKey: 'tab_ops_tc_register' },
  '/dashboard/operations/transport': { moduleKey: 'transport', featureKey: 'tab_ops_transport' },
  '/dashboard/operations/downloads': { moduleKey: 'transport', featureKey: 'tab_ops_downloads' },
  // Campus Life (5)
  '/dashboard/campus-life': { moduleKey: 'campusLife', featureKey: 'tab_cl_events' },
  '/dashboard/campus-life/live-classes': { moduleKey: 'campusLife', featureKey: 'tab_cl_live_classes' },
  '/dashboard/campus-life/food-menu': { moduleKey: 'campusLife', featureKey: 'tab_cl_food_menu' },
  '/dashboard/campus-life/gallery': { moduleKey: 'campusLife', featureKey: 'tab_cl_gallery' },
  '/dashboard/campus-life/calendar': { moduleKey: 'campusLife', featureKey: 'tab_cl_calendar' },
  // Communication (4)
  '/dashboard/communication': { moduleKey: 'communication', featureKey: 'tab_comm_circulars' },
  '/dashboard/communication/newsletters': { moduleKey: 'communication', featureKey: 'tab_comm_newsletters' },
  '/dashboard/communication/feedback': { moduleKey: 'communication', featureKey: 'tab_comm_feedback' },
  '/dashboard/communication/inbox': { moduleKey: 'communication', featureKey: 'tab_comm_inbox' },
};

export function SectionTabs({ tabs }: { tabs: RouteTab[] }) {
  const pathname = usePathname();
  const { isFeatureEnabled } = useAuth();

  const visibleTabs = tabs.filter((tab) => {
    const mapping = TAB_TO_FEATURE_MAP[tab.href];
    if (!mapping) return true;
    return isFeatureEnabled(mapping.moduleKey, mapping.featureKey, true);
  });

  if (visibleTabs.length === 0) return null;

  return (
    <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-1 border-b border-slate-200 mb-4 sm:mb-5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
      {visibleTabs.map((tab) => {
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
