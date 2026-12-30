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
];

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell portalTitle="Teacher Portal" allowedRoles={['TEACHER']} navItems={TEACHER_NAV}>
      {children}
    </RoleShell>
  );
}
