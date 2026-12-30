'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, PRIMARY_SUBJECTS, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { AttachmentList, HomeworkAttachmentPicker } from '@/components/ui/HomeworkAttachmentPicker';
import { ACADEMICS_TABS } from './_tabs';

interface Homework {
  id: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  description: string;
  assignDate: string;
  dueDate: string;
  attachmentUrls?: string[];
}

export default function HomeworkPage() {
  const { activeSchool } = useAuth();
  const [homework, setHomework] = useState<Homework[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    className: 'Nursery',
    section: 'A',
    subject: 'English',
    title: '',
    description: '',
    assignDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    attachmentUrls: [] as string[],
    pushNotification: true,
    smsNotification: false,
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ homework: Homework[] }>('/academics/homework', {
      schoolId: activeSchool.id,
    });
    setHomework(res.homework);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/academics/homework', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, title: '', description: '', attachmentUrls: [] });
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/academics/homework/${id}`, {
      method: 'DELETE',
      schoolId: activeSchool?.id,
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Academics & Homework"
        description="Assign class-wise homework for Nursery to 10th Standard."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Assign Homework
          </Button>
        }
      />

      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {homework.map((hw) => (
          <Card key={hw.id} className="p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="info">{hw.className}-{hw.section}</Badge>
                  <Badge variant="default">{hw.subject}</Badge>
                </div>
                <button
                  onClick={() => handleDelete(hw.id)}
                  className="text-slate-400 hover:text-rose-600 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 mt-2">{hw.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{hw.description}</p>
              <AttachmentList urls={hw.attachmentUrls} />
            </div>
            <div className="mt-4 pt-2.5 border-t border-slate-100 flex justify-between text-[11px] text-slate-500 tabular-nums">
              <span>Assigned: {hw.assignDate}</span>
              <span className="font-medium text-amber-700">Due: {hw.dueDate}</span>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Assign Homework">
        <form onSubmit={handleAssign} className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <select
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>Sec {s}</option>
              ))}
            </select>
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>
          <input
            required
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <textarea
            required
            rows={3}
            placeholder="Homework instructions..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <HomeworkAttachmentPicker
            schoolId={activeSchool?.id}
            value={form.attachmentUrls}
            onChange={(urls) => setForm({ ...form, attachmentUrls: urls })}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-500">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs mt-4">
              <input
                type="checkbox"
                checked={form.smsNotification}
                onChange={(e) => setForm({ ...form, smsNotification: e.target.checked })}
              />
              Notify Parents via SMS
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Homework</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
