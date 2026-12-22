'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';

const ATT_TABS = [
  { href: '/dashboard/attendance', label: 'Daily Class Register', exact: true },
  { href: '/dashboard/attendance/rfid', label: 'RFID Gate Logs' },
  { href: '/dashboard/attendance/daily-activity', label: 'Daily Activity & Hygiene' },
];

interface ActivityRow {
  id: string;
  date: string;
  activityType: string;
  activityPoint: string;
  remark?: string;
  recordedBy?: string;
  student: { firstName: string; lastName: string; scholarNo: string; className: string; section: string };
}

export default function DailyActivityPage() {
  const { activeSchool } = useAuth();
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    studentId: '',
    date: new Date().toISOString().slice(0, 10),
    activityType: 'Nails & Uniform Check',
    activityPoint: 'Clean & Neat',
    remark: '',
  });

  const loadAll = useCallback(async () => {
    if (!activeSchool?.id) return;
    const aRes = await apiFetch<{ activities: ActivityRow[] }>('/attendance/daily-activity', {
      schoolId: activeSchool.id,
    });
    setActivities(aRes.activities);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/attendance/daily-activity', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, remark: '' });
    loadAll();
  };

  return (
    <div>
      <PageHeader
        title="Daily Activity & Hygiene Check"
        description="Log nails, uniform neatness, tiffin completion, and classroom participation for Nursery to 10th Std."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Activity Log
          </Button>
        }
      />

      <SectionTabs tabs={ATT_TABS} />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Check / Activity</th>
                <th className="px-4 py-3">Status / Point</th>
                <th className="px-4 py-3">Remark</th>
                <th className="px-4 py-3">Teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.map((act) => (
                <tr key={act.id}>
                  <td className="px-4 py-3 tabular-nums text-slate-600">{act.date}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-slate-900">
                      {act.student.firstName} {act.student.lastName}
                    </span>
                    <span className="ml-2 text-slate-500">
                      ({act.student.className}-{act.student.section})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{act.activityType}</td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{act.activityPoint}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{act.remark || '-'}</td>
                  <td className="px-4 py-3 text-slate-500">{act.recordedBy || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Record Daily Activity">
        <form onSubmit={handleCreate} className="space-y-3">
          <StudentPicker
            label="Select Student"
            value={form.studentId}
            onSelect={(id) => setForm({ ...form, studentId: id })}
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.activityType}
              onChange={(e) => setForm({ ...form, activityType: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="Nails & Uniform Check">Nails &amp; Uniform Check</option>
              <option value="Tiffin & Meal Check">Tiffin &amp; Meal Check</option>
              <option value="Classroom Participation">Classroom Participation</option>
              <option value="Homework Notebook Check">Homework Notebook Check</option>
            </select>
            <input
              required
              placeholder="Result (e.g. Clean, Finished)"
              value={form.activityPoint}
              onChange={(e) => setForm({ ...form, activityPoint: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Teacher remark..."
            value={form.remark}
            onChange={(e) => setForm({ ...form, remark: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Activity</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
