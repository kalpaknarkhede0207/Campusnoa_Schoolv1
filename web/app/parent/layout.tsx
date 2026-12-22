'use client';

import React from 'react';
import {
  Home,
  User,
  CalendarCheck,
  BookOpen,
  CreditCard,
  FileCheck,
  Bus,
  MessageSquare,
  Camera,
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '@/components/layout/RoleShell';

const PARENT_NAV: RoleNavItem[] = [
  { href: '/parent', label: 'Child Desk', icon: Home, exact: true },
  { href: '/parent/attendance', label: 'Attendance & Care', icon: CalendarCheck, moduleKey: 'attendance' },
  { href: '/parent/academics', label: 'Homework & Marks', icon: BookOpen, moduleKey: 'academics' },
  { href: '/parent/fees', label: 'Fees & Receipts', icon: CreditCard, moduleKey: 'fees' },
  { href: '/parent/requests', label: 'Leaves & Gate PIN', icon: FileCheck, moduleKey: 'requests' },
  { href: '/parent/profile', label: 'Profile & Pickups', icon: User, moduleKey: 'profile' },
  { href: '/parent/transport', label: 'Bus & GPS', icon: Bus, moduleKey: 'transport' },
  { href: '/parent/photos', label: 'Child Photos', icon: Camera, moduleKey: 'eventPhotos' },
  { href: '/parent/communication', label: 'PTM, Menu & Alerts', icon: MessageSquare, moduleKey: 'communication' },
];

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShell portalTitle="Parent Portal" allowedRoles={['PARENT']} navItems={PARENT_NAV}>
      {children}
    </RoleShell>
  );
}
