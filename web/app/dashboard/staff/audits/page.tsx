'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from '../_tabs';

interface StaffMember {
  id: string;
  name: string;
  employeeCode: string;
}

interface StaffAudit {
  id: string;
  department: string;
  className?: string;
  subjectOrTaskName: string;
  inspectionDate: string;
  auditorName: string;
  ratingPercentage: number;
  observationFeedback: string;
  staff: { name: string; employeeCode: string; department: string };
}

export default function StaffAuditsPage() {
  const { activeSchool, user } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [audits, setAudits] = useState<StaffAudit[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    staffId: '',
    department: 'ACADEMIC',
    className: 'Nursery',
    subjectOrTaskName: '',
    inspectionDate: new Date().toISOString().slice(0, 10),
    auditorName: user?.fullName || 'Principal',
    ratingPercentage: 90,
    observationFeedback: '',
  });

  const loadAll = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [sRes, aRes] = await Promise.all([
      apiFetch<{ staff: StaffMember[] }>('/staff', { schoolId: activeSchool.id }),
      apiFetch<{ audits: StaffAudit[] }>('/staff/audits', { schoolId: activeSchool.id }),
    ]);
    setStaff(sRes.staff);
    setAudits(aRes.audits);
    if (sRes.staff[0] && !form.staffId) {
      setForm((prev) => ({ ...prev, staffId: sRes.staff[0].id }));
    }
  }, [activeSchool?.id, form.staffId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/staff/audits', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...form, ratingPercentage: Number(form.ratingPercentage) }),
    });
    setOpenAdd(false);
    loadAll();
  };

  return (
    <div>
      <PageHeader
        title="Classroom & Care Inspection Audits"
        description="Record surprise inspection scores and classroom observation remarks."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Record Inspection
          </Button>
        }
      />

      <SectionTabs tabs={STAFF_TABS} />

      <div className="space-y-3">
        {audits.map((a) => (
          <Card key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900">{a.staff.name}</h4>
                <Badge variant="default">{a.department}</Badge>
                {a.className && <Badge variant="info">Class {a.className}</Badge>}
              </div>
              <p className="text-xs font-medium text-slate-700 mt-1">{a.subjectOrTaskName}</p>
              <p className="text-xs text-slate-500 mt-0.5">{a.observationFeedback}</p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                Auditor: {a.auditorName} • {a.inspectionDate}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className="text-lg font-semibold text-slate-900 tabular-nums">
                {a.ratingPercentage}%
              </span>
              <span className="block text-[10px] uppercase tracking-wide text-slate-500">
                Score
              </span>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="New Staff Inspection">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select
              required
              value={form.staffId}
              onChange={(e) => setForm({ ...form, staffId: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.employeeCode})</option>
              ))}
            </select>
            <select
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Subject / Activity Inspected"
              value={form.subjectOrTaskName}
              onChange={(e) => setForm({ ...form, subjectOrTaskName: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <input
              type="number"
              min={0}
              max={100}
              required
              value={form.ratingPercentage}
              onChange={(e) => setForm({ ...form, ratingPercentage: Number(e.target.value) })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Observation notes..."
            value={form.observationFeedback}
            onChange={(e) => setForm({ ...form, observationFeedback: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
