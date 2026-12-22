'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { AttendanceCalendarGrid, Badge, Card, PageHeader } from '@/components/ui/Primitives';

interface ParentAttData {
  attendances: { id: string; date: string; status: string }[];
  rfidLogs: { id: string; date: string; inTime: string; outTime?: string; rfidCardNo: string; status: string }[];
  dailyActivities: { id: string; date: string; activityType: string; activityPoint: string; remark?: string }[];
}

export default function ParentAttendancePage() {
  const { activeSchool, activeStudentId } = useAuth();
  const [data, setData] = useState<ParentAttData | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ParentAttData>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Attendance, RFID Gate Swipes & Hygiene"
        description="Monthly attendance calendar, RFID gate timings, nails/uniform checks, and tiffin completion."
      />

      {data && <AttendanceCalendarGrid attendances={data.attendances} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Attendance Register</h2>
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {data?.attendances.map((a) => (
              <div key={a.id} className="py-2 flex justify-between">
                <span>{a.date}</span>
                <Badge variant={a.status === 'PRESENT' ? 'success' : a.status === 'ABSENT' ? 'danger' : 'warning'}>
                  {a.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">RFID Campus Logs</h2>
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {data?.rfidLogs.map((r) => (
              <div key={r.id} className="py-2 flex justify-between">
                <div>
                  <p className="font-medium text-slate-900 font-mono">{r.rfidCardNo}</p>
                  <p className="text-[11px] text-slate-500">
                    {r.date} • In {r.inTime}{r.outTime ? ` / Out ${r.outTime}` : ''}
                  </p>
                </div>
                <Badge variant="info">{r.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Daily Care &amp; Hygiene</h2>
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {data?.dailyActivities.map((d) => (
              <div key={d.id} className="py-2">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-900">{d.activityType}</span>
                  <Badge variant="success">{d.activityPoint}</Badge>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{d.date}{d.remark ? ` • ${d.remark}` : ''}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
