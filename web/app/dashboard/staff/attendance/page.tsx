'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from '../_tabs';

interface StaffAttendanceLog {
  id: string;
  date: string;
  inTime: string;
  checkInDistanceMeters?: number;
  isWithinGeofence: boolean;
  verificationStatus: string;
  lateMinutes: number;
  staff: { name: string; employeeCode: string; department: string; designation: string };
}

export default function StaffAttendancePage() {
  const { activeSchool } = useAuth();
  const [logs, setLogs] = useState<StaffAttendanceLog[]>([]);

  const loadLogs = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ logs: StaffAttendanceLog[] }>('/staff/attendance/logs', {
      schoolId: activeSchool.id,
    });
    setLogs(res.logs);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div>
      <PageHeader
        title="Staff Geofence Check-ins"
        description="Selfie and GPS campus radius verification register."
      />

      <SectionTabs tabs={STAFF_TABS} />

      <Card className="overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span className="flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            Allowed Campus Radius: {activeSchool?.geoFenceRadiusMeters || 150}m
          </span>
          <span>
            Lat {activeSchool?.geoFenceLat ?? '23.2599'}, Lng {activeSchool?.geoFenceLng ?? '77.4126'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">In Time</th>
                <th className="px-4 py-3">Distance</th>
                <th className="px-4 py-3">Geofence</th>
                <th className="px-4 py-3">Punctuality</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{l.staff.name}</p>
                    <p className="text-[11px] text-slate-500">{l.staff.employeeCode} • {l.staff.department}</p>
                  </td>
                  <td className="px-4 py-3">{l.date}</td>
                  <td className="px-4 py-3 font-medium">{l.inTime}</td>
                  <td className="px-4 py-3 font-mono">{l.checkInDistanceMeters ?? 0}m</td>
                  <td className="px-4 py-3">
                    <Badge variant={l.isWithinGeofence ? 'success' : 'danger'}>
                      {l.verificationStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={l.lateMinutes > 0 ? 'warning' : 'success'}>
                      {l.lateMinutes > 0 ? `${l.lateMinutes} min late` : 'On Time'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
