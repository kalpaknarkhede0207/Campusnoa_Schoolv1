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
  const { activeSchool, activeStudentId, isRoleFeatureEnabled } = useAuth();
  const showRfid = isRoleFeatureEnabled('PARENT', 'attendance', 'rfidLogs', {
    schoolModuleKey: 'attendance',
    schoolFeatureKey: 'tab_att_rfid',
  });
  const showDailyActivity = isRoleFeatureEnabled('PARENT', 'attendance', 'dailyActivity', {
    schoolModuleKey: 'attendance',
    schoolFeatureKey: 'tab_att_daily_activity',
  });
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

  const cardCols = 1 + (showRfid ? 1 : 0) + (showDailyActivity ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Attendance & Daily Updates"
        description={
          showRfid || showDailyActivity
            ? 'Monthly attendance calendar, campus updates, and daily care notes.'
            : 'Monthly attendance calendar and daily attendance register.'
        }
      />

      {data && <AttendanceCalendarGrid attendances={data.attendances} />}

      <div className={`grid grid-cols-1 gap-5 ${cardCols === 3 ? 'lg:grid-cols-3' : cardCols === 2 ? 'lg:grid-cols-2' : ''}`}>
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

        {showRfid && (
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
              {!data?.rfidLogs.length && (
                <p className="py-2 text-slate-500">No RFID logs recorded yet.</p>
              )}
            </div>
          </Card>
        )}

        {showDailyActivity && (
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Daily Care Notes</h2>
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
              {!data?.dailyActivities.length && (
                <p className="py-2 text-slate-500">No daily care notes yet.</p>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
