'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, ArrowRightCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, getWingForClass } from '@/lib/constants';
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

export default function AdmissionsPage() {
  const { activeSchool } = useAuth();
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [promoteFrom, setPromoteFrom] = useState<string>('Nursery');
  const [promoteMsg, setPromoteMsg] = useState('');
  const [promoting, setPromoting] = useState(false);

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

  const handlePromoteClass = async () => {
    if (!activeSchool?.id) return;
    setPromoting(true);
    setPromoteMsg('');
    try {
      const res = await apiFetch<{ promotedTo: string; count: number }>('/principal/promote-class', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ fromClass: promoteFrom }),
      });
      setPromoteMsg(`Promoted ${res.count} active students from ${promoteFrom} to ${res.promotedTo}.`);
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Admissions CRM & Class Promotion"
        description="Track admission inquiries and promote batches across Nursery to 10th Standard."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> New Inquiry
          </Button>
        }
      />

      <Card className="p-4 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <ArrowRightCircle className="w-4 h-4 text-blue-700" />
              Session End Bulk Class Promotion
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Promote active students sequentially from Nursery → LKG → UKG → 1st ... → 10th → Graduated.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={promoteFrom}
              onChange={(e) => setPromoteFrom(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <Button onClick={handlePromoteClass} disabled={promoting} variant="outline">
              {promoting ? 'Promoting...' : 'Promote Batch'}
            </Button>
          </div>
        </div>
        {promoteMsg && (
          <p className="mt-2.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-1.5">
            {promoteMsg}
          </p>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Child Name</th>
                <th className="px-4 py-3">Target Class &amp; Wing</th>
                <th className="px-4 py-3">Parent &amp; Phone</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Follow-Up</th>
                <th className="px-4 py-3">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No admission inquiries recorded yet.
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{inq.childName}</p>
                      {inq.notes && <p className="text-[11px] text-slate-500">{inq.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-800">{inq.targetClass}</span>
                      <span className="ml-1.5 text-[10px] text-slate-500">
                        ({getWingForClass(inq.targetClass).replace('_', ' ')})
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{inq.parentName}</p>
                      <p className="text-[11px] text-slate-500">{inq.parentPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{inq.source}</td>
                    <td className="px-4 py-3 text-slate-600">{inq.followUpDate || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={STATUS_BADGE[inq.status]}>{inq.status}</Badge>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleStatusChange(inq.id, e.target.value as AdmissionInquiry['status'])
                          }
                          className="px-2 py-1 rounded border border-slate-300 text-[11px] bg-white"
                        >
                          <option value="NEW">NEW</option>
                          <option value="VISITED">VISITED</option>
                          <option value="REGISTERED">REGISTERED</option>
                          <option value="ADMITTED">ADMITTED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Record Admission Inquiry">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Child Full Name *"
            value={form.childName}
            onChange={(e) => setForm({ ...form, childName: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.targetClass}
              onChange={(e) => setForm({ ...form, targetClass: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
            <input
              value={form.source}
              placeholder="Source (Walk-in / Referral)"
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Parent Name *"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <input
              required
              placeholder="Parent Phone *"
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <input
            type="date"
            value={form.followUpDate}
            onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <textarea
            rows={2}
            placeholder="Counselor notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Inquiry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
