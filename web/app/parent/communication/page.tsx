'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Calendar } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface CommBundle {
  circulars: { id: string; title: string; date: string; content: string; requiresAck?: boolean; isAcknowledged?: boolean }[];
  ptmSlots: { id: string; teacherName: string; date: string; startTime: string; endTime: string; isBooked: boolean; parentName?: string }[];
  foodMenu: { id: string; day: string; breakfast: string; lunch: string }[];
  lostFound: { id: string; itemName: string; foundWhere: string; foundDate: string }[];
}

export default function ParentCommunicationPage() {
  const { activeSchool, activeStudentId } = useAuth();
  const [data, setData] = useState<CommBundle | null>(null);
  const [ptmError, setPtmError] = useState('');
  const [fbText, setFbText] = useState('');
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<CommBundle>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAcknowledge = async (circularId: string) => {
    await apiFetch(`/parent-portal/circulars/${circularId}/acknowledge`, {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify({ status: 'CONSENT_GRANTED' }),
    });
    loadData();
  };

  const handleBookPtm = async (slotId: string) => {
    setPtmError('');
    try {
      await apiFetch(`/parent-portal/ptm-slots/${slotId}/book`, {
        method: 'POST',
        schoolId: activeSchool?.id,
        studentId: activeStudentId || undefined,
        body: JSON.stringify({}),
      });
      setMsg('PTM slot booked successfully.');
      loadData();
    } catch (err) {
      setPtmError(err instanceof Error ? err.message : 'Unable to book slot');
      loadData();
    }
  };

  const handleClaimLost = async (id: string) => {
    await apiFetch(`/parent-portal/lost-found/${id}/claim`, {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify({}),
    });
    setMsg('Item claimed. Collect at school reception.');
    loadData();
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbText.trim()) return;
    await apiFetch('/parent-portal/feedback', {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify({ feedbackType: 'Feedback', departmentType: 'Academic', message: fbText }),
    });
    setFbText('');
    setMsg('Feedback sent to Principal Office.');
  };

  return (
    <div>
      <PageHeader
        title="Circulars, PTM Booking, Food Menu & Lost-Found"
        description="1-tap circular consent, self-serve PTM slots, weekly food menu, and feedback."
      />

      {msg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-xs font-medium text-emerald-800">
          {msg}
        </Card>
      )}
      {ptmError && (
        <Card className="p-3 mb-4 bg-rose-50 border-rose-200 text-xs font-medium text-rose-800">
          {ptmError}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Circulars &amp; 1-Tap Consent</h2>
          <div className="divide-y divide-slate-100">
            {data?.circulars.map((c) => (
              <div key={c.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{c.title}</p>
                    <p className="text-slate-600 mt-0.5">{c.content}</p>
                    <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{c.date}</p>
                  </div>
                  {c.isAcknowledged ? (
                    <Badge variant="success"><Check className="w-3 h-3 inline mr-1" />Ack</Badge>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => handleAcknowledge(c.id)}>
                      Acknowledge
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-blue-700" /> Book PTM Slot
          </h2>
          <div className="space-y-2 tabular-nums">
            {data?.ptmSlots.map((s) => (
              <div key={s.id} className="p-2.5 rounded border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{s.teacherName}</p>
                  <p className="text-slate-500">{s.date} • {s.startTime}–{s.endTime}</p>
                </div>
                {s.isBooked ? (
                  <Badge variant="default">Booked</Badge>
                ) : (
                  <Button size="sm" onClick={() => handleBookPtm(s.id)}>Book Slot</Button>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Weekly Food &amp; Canteen Menu</h2>
          <div className="divide-y divide-slate-100">
            {data?.foodMenu.map((m) => (
              <div key={m.id} className="py-2">
                <p className="font-semibold text-slate-900">{m.day}</p>
                <p className="text-slate-600">Breakfast: {m.breakfast} | Lunch: {m.lunch}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 mb-2">Unclaimed Lost &amp; Found</h2>
            {data?.lostFound.length ? (
              <div className="space-y-2">
                {data.lostFound.map((it) => (
                  <div key={it.id} className="p-2.5 rounded border border-slate-200 flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{it.itemName}</p>
                      <p className="text-slate-500">Found: {it.foundWhere}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleClaimLost(it.id)}>Claim</Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No unclaimed items.</p>
            )}
          </div>

          <form onSubmit={handleFeedback} className="pt-3 border-t border-slate-200 space-y-2">
            <h3 className="text-xs font-semibold text-slate-800">Send Feedback to School Office</h3>
            <textarea
              rows={2}
              value={fbText}
              onChange={(e) => setFbText(e.target.value)}
              placeholder="Write suggestion or query..."
              className="w-full px-3 py-2 rounded border border-slate-300 text-xs"
            />
            <Button type="submit" size="sm">Submit Feedback</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
