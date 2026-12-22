'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';

const ATT_TABS = [
  { href: '/dashboard/attendance', label: 'Daily Class Register', exact: true },
  { href: '/dashboard/attendance/rfid', label: 'RFID Gate Logs' },
  { href: '/dashboard/attendance/daily-activity', label: 'Daily Activity & Hygiene' },
];

interface RfidLog {
  id: string;
  rfidCardNo: string;
  date: string;
  inTime?: string;
  outTime?: string;
  status: string;
  student: { firstName: string; lastName: string; scholarNo: string; className: string; section: string };
}

export default function RfidLogsPage() {
  const { activeSchool } = useAuth();
  const [logs, setLogs] = useState<RfidLog[]>([]);

  const loadLogs = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ logs: RfidLog[] }>('/attendance/rfid', {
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
        title="RFID Gate Entry & Exit Logs"
        description="Automated student smart-card check-ins at school entry gates."
      />

      <SectionTabs tabs={ATT_TABS} />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">RFID Card</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">In Time</th>
                <th className="px-4 py-3">Out Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {log.student.firstName} {log.student.lastName} (#{log.student.scholarNo})
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{log.student.className}-{log.student.section}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono">{log.rfidCardNo}</td>
                  <td className="px-4 py-3">{log.date}</td>
                  <td className="px-4 py-3 font-medium text-emerald-700">{log.inTime || 'Pending'}</td>
                  <td className="px-4 py-3 text-slate-500">{log.outTime || 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
