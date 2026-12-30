'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, MessageCircle, Plus, Search } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, getWingForClass } from '@/lib/constants';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

interface AdmissionInquiry {
  id: string;
  childName: string;
  targetClass: string;
  parentName: string;
  parentPhone: string;
  source: string;
  followUpDate?: string;
  status: 'NEW' | 'VISITED' | 'REGISTERED' | 'ADMITTED' | 'CLOSED';
  notes?: string;
}

const STATUS_BADGE: Record<AdmissionInquiry['status'], 'info' | 'warning' | 'purple' | 'success' | 'default'> = {
  NEW: 'info',
  VISITED: 'warning',
  REGISTERED: 'purple',
  ADMITTED: 'success',
  CLOSED: 'default',
};

type FilterStage = 'ALL' | 'DUE' | AdmissionInquiry['status'];

export default function AdmissionsPage() {
  const { activeSchool } = useAuth();
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [editing, setEditing] = useState<AdmissionInquiry | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [stageFilter, setStageFilter] = useState<FilterStage>('ALL');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    childName: '',
    targetClass: 'Nursery',
    parentName: '',
    parentPhone: '',
    source: 'Walk-in',
    followUpDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    notes: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ inquiries: AdmissionInquiry[] }>('/principal/inquiries', {
      schoolId: activeSchool.id,
    });
    setInquiries(res.inquiries);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const today = new Date().toISOString().slice(0, 10);

  const isFollowUpDue = (inq: AdmissionInquiry) =>
    Boolean(
      inq.followUpDate &&
        inq.followUpDate <= today &&
        inq.status !== 'ADMITTED' &&
        inq.status !== 'CLOSED'
    );

  const counts = useMemo(() => {
    const c = { ALL: inquiries.length, DUE: 0, NEW: 0, VISITED: 0, REGISTERED: 0, ADMITTED: 0, CLOSED: 0 };
    for (const inq of inquiries) {
      c[inq.status] += 1;
      if (isFollowUpDue(inq)) c.DUE += 1;
    }
    return c;
  }, [inquiries, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (stageFilter === 'DUE' && !isFollowUpDue(inq)) return false;
      if (stageFilter !== 'ALL' && stageFilter !== 'DUE' && inq.status !== stageFilter) return false;
      if (!q) return true;
      return (
        inq.childName.toLowerCase().includes(q) ||
        inq.parentName.toLowerCase().includes(q) ||
        inq.parentPhone.toLowerCase().includes(q) ||
        inq.targetClass.toLowerCase().includes(q)
      );
    });
  }, [inquiries, stageFilter, search, today]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/inquiries', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, childName: '', parentName: '', parentPhone: '', notes: '' });
    loadData();
  };

  const handleStatusChange = async (id: string, status: AdmissionInquiry['status']) => {
    await apiFetch(`/principal/inquiries/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/principal/inquiries/${editing.id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ followUpDate: editDate, notes: editNotes }),
    });
    setEditing(null);
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Admissions & Enquiries"
        description="Track admission enquiries, school visits, and parent follow-ups."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/dashboard/students/promote"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-slate-200 bg-white text-xs font-semibold text-[#52627A] hover:text-[#0B2545] hover:bg-slate-50 min-h-[40px]"
            >
              Session Promotion <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Button onClick={() => setOpenAdd(true)}>
              <Plus className="w-3.5 h-3.5" /> New Enquiry
            </Button>
          </div>
        }
      />

      <Card className="p-4 mb-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'ALL', label: `All (${counts.ALL})` },
              { key: 'DUE', label: `Follow-up Due (${counts.DUE})` },
              { key: 'NEW', label: `New (${counts.NEW})` },
              { key: 'VISITED', label: `Visited (${counts.VISITED})` },
              { key: 'REGISTERED', label: `Registered (${counts.REGISTERED})` },
              { key: 'ADMITTED', label: `Admitted (${counts.ADMITTED})` },
              { key: 'CLOSED', label: `Closed (${counts.CLOSED})` },
            ] as const
          ).map((chip) => {
            const active = stageFilter === chip.key;
            const isDue = chip.key === 'DUE' && counts.DUE > 0;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStageFilter(chip.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : isDue
                      ? 'bg-amber-50 text-[#9A4B00] border-amber-200 hover:bg-amber-100'
                      : 'bg-white text-[#52627A] border-slate-200 hover:bg-slate-50'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#52627A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search child, parent, phone, or class…"
            className="w-full pl-8 pr-3 py-2 rounded-[10px] border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0A66C2]/20"
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-[#52627A]">
                <th className="px-4 py-3">Child &amp; Notes</th>
                <th className="px-4 py-3">Target Class</th>
                <th className="px-4 py-3">Parent &amp; Phone</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Follow-Up</th>
                <th className="px-4 py-3">Stage &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#52627A]">
                    No admission enquiries match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inq) => {
                  const due = isFollowUpDue(inq);
                  const waText = `Hello ${inq.parentName}, thank you for your admission enquiry for ${inq.childName} (Class ${inq.targetClass}) at ${activeSchool?.name || 'our school'}. Let us know a good time to visit or speak with our admissions desk.`;
                  const waUrl = buildWhatsAppUrl(inq.parentPhone, waText);
                  return (
                    <tr key={inq.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B2545]">{inq.childName}</p>
                        {inq.notes && <p className="text-[11px] text-[#52627A] mt-0.5">{inq.notes}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0B2545]">{inq.targetClass}</span>
                        <span className="ml-1.5 text-[10px] text-[#52627A]">
                          ({getWingForClass(inq.targetClass).replace('_', ' ')})
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#0B2545] font-medium">{inq.parentName}</p>
                        <p className="text-[11px] text-[#52627A]">{inq.parentPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-[#52627A]">{inq.source}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={due ? 'font-semibold text-[#9A4B00]' : 'text-[#52627A]'}>
                            {inq.followUpDate || '—'}
                          </span>
                          {due && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-[#9A4B00]">
                              {inq.followUpDate === today ? 'Today' : 'Overdue'}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(inq);
                            setEditDate(inq.followUpDate || today);
                            setEditNotes(inq.notes || '');
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0A66C2] hover:underline mt-0.5"
                        >
                          <CalendarClock className="w-3 h-3" /> Edit follow-up
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={STATUS_BADGE[inq.status]}>{inq.status}</Badge>
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              handleStatusChange(inq.id, e.target.value as AdmissionInquiry['status'])
                            }
                            className="px-2 py-1 rounded-[8px] border border-slate-300 text-[11px] bg-white"
                          >
                            <option value="NEW">NEW</option>
                            <option value="VISITED">VISITED</option>
                            <option value="REGISTERED">REGISTERED</option>
                            <option value="ADMITTED">ADMITTED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#00735F] text-white text-[11px] font-semibold hover:opacity-95"
                            >
                              <MessageCircle className="w-3 h-3" /> Follow up
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Record Admission Enquiry">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Child Full Name *"
            value={form.childName}
            onChange={(e) => setForm({ ...form, childName: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.targetClass}
              onChange={(e) => setForm({ ...form, targetClass: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs bg-white"
            >
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
            <input
              value={form.source}
              placeholder="Source (Walk-in / Referral)"
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Parent Name *"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
            />
            <input
              required
              placeholder="Parent Phone *"
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
            />
          </div>
          <input
            type="date"
            value={form.followUpDate}
            onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
          />
          <textarea
            rows={2}
            placeholder="Counselor notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Enquiry</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Update Follow-up${editing ? ` — ${editing.childName}` : ''}`}
      >
        <form onSubmit={handleSaveFollowUp} className="space-y-3">
          <label className="block text-xs font-medium text-[#0B2545]">
            Next Follow-up Date
            <input
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
            />
          </label>
          <label className="block text-xs font-medium text-[#0B2545]">
            Call / Visit Notes
            <textarea
              rows={3}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Parent asked for fee structure and school tour…"
              className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit">Save Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
