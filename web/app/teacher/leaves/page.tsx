'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface StudentLeave {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  student: { firstName: string; lastName: string; className: string; section: string; scholarNo: string };
}

interface StaffLeave {
  id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
}

interface PtmSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  parentName?: string;
  parentPhone?: string;
  postMeetingRemarks?: string;
  completedAt?: string;
}

interface MyAudit {
  id: string;
  className?: string;
  subjectOrTaskName: string;
  inspectionDate: string;
  auditorName: string;
  ratingPercentage: number;
  observationFeedback: string;
}

interface MyBalance {
  id: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
}

export default function TeacherLeavesAndPtmPage() {
  const { activeSchool, isRoleFeatureEnabled } = useAuth();
  const showPtmWa = isRoleFeatureEnabled('TEACHER', 'staff', 'ptmWhatsapp', {
    schoolModuleKey: 'campusLife',
    schoolFeatureKey: 'ptmWhatsappReminder',
  });
  const showPtmRemarks = isRoleFeatureEnabled('TEACHER', 'staff', 'ptmSlots', {
    schoolModuleKey: 'campusLife',
    schoolFeatureKey: 'ptmPostMeetingRemarks',
  });
  const [studentLeaves, setStudentLeaves] = useState<StudentLeave[]>([]);
  const [myLeaves, setMyLeaves] = useState<StaffLeave[]>([]);
  const [slots, setSlots] = useState<PtmSlot[]>([]);
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const [myAudits, setMyAudits] = useState<MyAudit[]>([]);
  const [myBalances, setMyBalances] = useState<MyBalance[]>([]);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'CASUAL' as 'CASUAL' | 'MEDICAL' | 'EARNED',
    startDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    reason: '',
  });
  const [slotForm, setSlotForm] = useState({
    date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    startTime: '11:00 AM',
    endTime: '11:15 AM',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [lRes, pRes, aRes, bRes] = await Promise.all([
      apiFetch<{ studentLeaves: StudentLeave[]; myStaffLeaves: StaffLeave[] }>('/teacher/leaves', {
        schoolId: activeSchool.id,
      }),
      apiFetch<{ slots: PtmSlot[] }>('/teacher/ptm-slots', { schoolId: activeSchool.id }),
      apiFetch<{ audits: MyAudit[] }>('/teacher/my-audits', { schoolId: activeSchool.id }),
      apiFetch<{ balances: MyBalance[] }>('/teacher/my-leave-balances', { schoolId: activeSchool.id }),
    ]);
    setStudentLeaves(lRes.studentLeaves);
    setMyLeaves(lRes.myStaffLeaves);
    setSlots(pRes.slots);
    setMyAudits(aRes.audits);
    setMyBalances(bRes.balances);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReviewStudentLeave = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/operations/leaves/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleApplyStaffLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/staff-leave', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(leaveForm),
    });
    setLeaveForm({ ...leaveForm, reason: '' });
    loadData();
  };

  const handleAddPtmSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/ptm-slots', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(slotForm),
    });
    loadData();
  };

  const handleSaveRemarks = async (slotId: string) => {
    const text = remarkDrafts[slotId]?.trim();
    if (!text) return;
    await apiFetch(`/teacher/ptm-slots/${slotId}/remarks`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ postMeetingRemarks: text }),
    });
    setRemarkDrafts((prev) => ({ ...prev, [slotId]: '' }));
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Leaves & Parent-Teacher Meetings"
        description="Approve class student leaves, apply for your own leave, and publish PTM booking slots."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Student Leave Requests</h2>
          <div className="space-y-2.5 text-xs">
            {studentLeaves.length === 0 ? (
              <p className="text-slate-500">No student leave requests for your classes.</p>
            ) : (
              studentLeaves.map((l) => (
                <div key={l.id} className="p-3 rounded border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {l.student.firstName} {l.student.lastName} ({l.student.className}-{l.student.section})
                    </p>
                    <p className="text-slate-600">{l.reason}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{l.startDate} to {l.endDate}</p>
                  </div>
                  {l.status === 'PENDING' ? (
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => handleReviewStudentLeave(l.id, 'APPROVED')}>Approve</Button>
                      <Button size="sm" variant="danger" onClick={() => handleReviewStudentLeave(l.id, 'REJECTED')}>Reject</Button>
                    </div>
                  ) : (
                    <Badge variant={l.status === 'APPROVED' ? 'success' : 'danger'}>{l.status}</Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Apply for Staff Leave</h2>
          <form onSubmit={handleApplyStaffLeave} className="space-y-3 mb-4">
            <div className="grid grid-cols-3 gap-2">
              <select
                value={leaveForm.leaveType}
                onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value as 'CASUAL' | 'MEDICAL' | 'EARNED' })}
                className="px-2.5 py-2 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="CASUAL">Casual</option>
                <option value="MEDICAL">Medical</option>
                <option value="EARNED">Earned</option>
              </select>
              <input
                type="date"
                value={leaveForm.startDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                className="px-2.5 py-2 rounded border border-slate-300 text-xs"
              />
              <input
                type="date"
                value={leaveForm.endDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                className="px-2.5 py-2 rounded border border-slate-300 text-xs"
              />
            </div>
            <input
              required
              placeholder="Reason for leave *"
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
            />
            <Button type="submit" size="sm">Submit to Principal</Button>
          </form>
          <div className="divide-y divide-slate-100 text-xs">
            {myLeaves.map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between">
                <span>{m.leaveType} ({m.startDate}–{m.endDate})</span>
                <Badge variant={m.status === 'APPROVED' ? 'success' : m.status === 'REJECTED' ? 'danger' : 'warning'}>
                  {m.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Publish Self-Serve PTM Slots</h2>
          <form onSubmit={handleAddPtmSlot} className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={slotForm.date}
              onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <input
              value={slotForm.startTime}
              onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
              className="w-24 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <input
              value={slotForm.endTime}
              onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
              className="w-24 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
            <Button type="submit" size="sm"><Plus className="w-3.5 h-3.5" /> Add Slot</Button>
          </form>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
          {slots.map((s) => {
            const reminderText = `Namaste ${s.parentName || 'Parent'}, reminder for your Parent-Teacher Meeting at ${activeSchool?.name || 'school'} on ${s.date} (${s.startTime} – ${s.endTime}). Please arrive 5 minutes early.`;
            const waUrl = buildWhatsAppUrl(s.parentPhone || activeSchool?.contactNumber, reminderText);
            return (
              <div key={s.id} className="p-3 rounded border border-slate-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{s.date}</p>
                    <p className="text-slate-500">{s.startTime} – {s.endTime}</p>
                    {s.parentName && <p className="text-[11px] text-blue-700 mt-0.5">Booked: {s.parentName}</p>}
                  </div>
                  <Badge variant={s.completedAt ? 'success' : s.isBooked ? 'info' : 'default'}>
                    {s.completedAt ? 'DONE' : s.isBooked ? 'BOOKED' : 'OPEN'}
                  </Badge>
                </div>

                {s.isBooked && (showPtmWa || showPtmRemarks) && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {showPtmWa && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold hover:bg-emerald-100"
                      >
                        <MessageCircle className="w-3 h-3" /> Send WhatsApp Reminder
                      </a>
                    )}
                    {showPtmRemarks && (
                      s.postMeetingRemarks ? (
                        <p className="text-[11px] text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                          <strong>Remarks:</strong> {s.postMeetingRemarks}
                        </p>
                      ) : (
                        <div className="flex gap-1.5">
                          <input
                            value={remarkDrafts[s.id] || ''}
                            onChange={(e) => setRemarkDrafts({ ...remarkDrafts, [s.id]: e.target.value })}
                            placeholder="Post-meeting remark..."
                            className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 text-[11px]"
                          />
                          <Button size="sm" onClick={() => handleSaveRemarks(s.id)}>Save</Button>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">My Annual Leave Quotas</h2>
          {myBalances.length === 0 ? (
            <p className="text-xs text-slate-500">Default annual quota active (CL/EL/SL).</p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
              {myBalances.map((b) => (
                <div key={b.id} className="p-3 rounded border border-slate-200 bg-slate-50">
                  <p className="font-semibold text-slate-900">{b.leaveType}</p>
                  <p className="text-slate-600 mt-1">Remaining: <strong>{Math.max(0, b.allocatedDays - b.usedDays)}</strong> / {b.allocatedDays}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">My Classroom Reviews</h2>
          {myAudits.length === 0 ? (
            <p className="text-xs text-slate-500">No classroom inspection audits recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs tabular-nums">
              {myAudits.map((a) => (
                <div key={a.id} className="py-2.5 flex justify-between items-start gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{a.subjectOrTaskName} {a.className ? `(${a.className})` : ''}</p>
                    <p className="text-slate-500">{a.inspectionDate} • By {a.auditorName}</p>
                    <p className="text-slate-700 mt-0.5">{a.observationFeedback}</p>
                  </div>
                  <Badge variant={a.ratingPercentage >= 80 ? 'success' : 'warning'}>{a.ratingPercentage}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
