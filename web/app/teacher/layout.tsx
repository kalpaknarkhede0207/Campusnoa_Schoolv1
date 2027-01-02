'use client';

import React from 'react';
import {
  Home,
  Users,
  CalendarCheck,
  CalendarDays,
  BookOpen,
  Award,
  Clock,
  MessageSquare,
  Camera,
  UserCircle,
  UserPlus,
  Megaphone,
  ShieldCheck,
  FileCheck,
  ClipboardList,
  Image as ImageIcon,
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '@/components/layout/RoleShell';

const TEACHER_NAV: RoleNavItem[] = [
  { href: '/teacher', label: 'My Classes', icon: Home, exact: true },
  { href: '/teacher/students', label: 'Students', icon: Users },
  { href: '/teacher/attendance', label: 'Attendance & Care', icon: CalendarCheck, moduleKey: 'attendance' },
  { href: '/teacher/academics', label: 'Homework & Quiz', icon: BookOpen, moduleKey: 'academics' },
  { href: '/teacher/timetable', label: 'Class Timetable', icon: CalendarDays, moduleKey: 'exams' },
  { href: '/teacher/marks', label: 'Marks & NEP', icon: Award, moduleKey: 'exams' },
  { href: '/teacher/leaves', label: 'Leaves & PTM', icon: Clock, moduleKey: 'staff' },
  { href: '/teacher/photos', label: 'Event Photos', icon: Camera, moduleKey: 'eventPhotos' },
  { href: '/teacher/communication', label: 'Circulars & Chat', icon: MessageSquare, moduleKey: 'communication' },
  { href: '/teacher/profile', label: 'My Profile', icon: UserCircle },
  // Principal-delegated tasks (hidden unless Principal enables them in Template Studio)
  { href: '/dashboard/admissions', label: 'Admissions (Delegated)', icon: UserPlus, delegationKey: 'admissions' },
  { href: '/dashboard/communication', label: 'School Circulars (Delegated)', icon: Megaphone, delegationKey: 'circulars' },
  { href: '/dashboard/operations/gate-passes', label: 'Gate Passes (Delegated)', icon: ShieldCheck, delegationKey: 'gatePasses' },
  { href: '/dashboard/operations/certificates', label: 'Certificates (Delegated)', icon: FileCheck, delegationKey: 'certificates' },
  { href: '/dashboard/discipline', label: 'Behavior & House (Delegated)', icon: Award, delegationKey: 'discipline' },
  { href: '/dashboard/exams/schedules', label: 'Exam Date Sheet (Delegated)', icon: ClipboardList, delegationKey: 'examSchedules' },
  { href: '/dashboard/campus-life/gallery', label: 'Event Gallery (Delegated)', icon: ImageIcon, delegationKey: 'eventGallery' },
];

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell portalTitle="Teacher Portal" allowedRoles={['TEACHER']} navItems={TEACHER_NAV}>
      {children}
    </RoleShell>
  );
}
