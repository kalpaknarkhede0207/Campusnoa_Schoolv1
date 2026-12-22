'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, PRIMARY_SUBJECTS, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface ClassWork {
  id: string;
  className: string;
  section: string;
  subject: string;
  date: string;
  topicTaught: string;
  activity: string;
  teacherName?: string;
}

export default function ClassWorkPage() {
  const { activeSchool } = useAuth();
  const [items, setItems] = useState<ClassWork[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    className: '1st',
    section: 'A',
    subject: 'English',
    date: new Date().toISOString().slice(0, 10),
    topicTaught: '',
    activity: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ classwork: ClassWork[] }>('/academics/classwork', {
      schoolId: activeSchool.id,
    });
    setItems(res.classwork);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/academics/classwork', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, topicTaught: '', activity: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Daily Class Work Register"
        description="Log topics taught and classroom activities by subject."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Log Class Work
          </Button>
        }
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Topic Taught</th>
              <th className="px-4 py-3">Classroom Activity</th>
              <th className="px-4 py-3">Teacher</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((cw) => (
              <tr key={cw.id}>
                <td className="px-4 py-3 tabular-nums">{cw.date}</td>
                <td className="px-4 py-3"><Badge variant="info">{cw.className}-{cw.section}</Badge></td>
                <td className="px-4 py-3 font-medium">{cw.subject}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{cw.topicTaught}</td>
                <td className="px-4 py-3 text-slate-600">{cw.activity}</td>
                <td className="px-4 py-3 text-slate-500">{cw.teacherName || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Log Daily Class Work">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <select
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SECTIONS.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </select>
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <input
            required
            placeholder="Topic Taught"
            value={form.topicTaught}
            onChange={(e) => setForm({ ...form, topicTaught: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <textarea
            required
            rows={2}
            placeholder="Activity summary..."
            value={form.activity}
            onChange={(e) => setForm({ ...form, activity: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Class Work</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
