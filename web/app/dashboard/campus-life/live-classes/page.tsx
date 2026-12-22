'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, PRIMARY_SUBJECTS, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { LIFE_TABS } from '../_tabs';

interface LiveClassItem {
  id: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  startDate: string;
  startTime: string;
  endTime: string;
  meetingLink: string;
  status: string;
}

export default function LiveClassesPage() {
  const { activeSchool } = useAuth();
  const [liveClasses, setLiveClasses] = useState<LiveClassItem[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    className: '4th',
    section: 'A',
    subject: 'Mathematics',
    title: '',
    startDate: new Date().toISOString().slice(0, 10),
    startTime: '04:00 PM',
    endDate: new Date().toISOString().slice(0, 10),
    endTime: '04:45 PM',
    meetingLink: 'https://meet.google.com/campusnoa-primary',
    platform: 'GOOGLE_MEET',
    status: 'UPCOMING',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ liveClasses: LiveClassItem[] }>('/campus-life/live-classes', {
      schoolId: activeSchool.id,
    });
    setLiveClasses(res.liveClasses);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/campus-life/live-classes', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, title: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Live Online Classes"
        description="Schedule online sessions for Nursery to 10th Standard."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Schedule Session
          </Button>
        }
      />
      <SectionTabs tabs={LIFE_TABS} />

      <div className="space-y-3">
        {liveClasses.map((lc) => (
          <Card key={lc.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={lc.status === 'LIVE' ? 'danger' : 'info'}>{lc.status}</Badge>
                <Badge variant="default">{lc.className}-{lc.section} • {lc.subject}</Badge>
              </div>
              <h4 className="text-sm font-semibold text-slate-900 mt-1.5">{lc.title}</h4>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {lc.startDate} • {lc.startTime} - {lc.endTime}
              </p>
            </div>
            <a
              href={lc.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800"
            >
              Join Link
            </a>
          </Card>
        ))}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Schedule Live Class">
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
            placeholder="Session Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Meeting Link"
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
