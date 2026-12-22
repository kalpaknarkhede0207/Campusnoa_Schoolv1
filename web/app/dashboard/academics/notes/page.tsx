'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, PRIMARY_SUBJECTS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface NoteItem {
  id: string;
  className: string;
  subject: string;
  chapter: string;
  topic: string;
  description?: string;
}

export default function NotesPage() {
  const { activeSchool } = useAuth();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    className: '2nd',
    subject: 'English',
    chapter: '',
    topic: '',
    description: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ notes: NoteItem[] }>('/academics/notes', {
      schoolId: activeSchool.id,
    });
    setNotes(res.notes);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/academics/notes', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, chapter: '', topic: '', description: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Chapter Notes & Worksheets"
        description="Share chapter notes and reading sheets for classes Nursery to 10th."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Note
          </Button>
        }
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notes.length === 0 ? (
          <Card className="p-6 text-xs text-slate-500 col-span-2 text-center">
            No chapter notes uploaded yet.
          </Card>
        ) : (
          notes.map((n) => (
            <Card key={n.id} className="p-4">
              <div className="flex gap-2 mb-2">
                <Badge variant="info">{n.className}</Badge>
                <Badge variant="default">{n.subject}</Badge>
              </div>
              <h4 className="text-sm font-semibold text-slate-900">{n.topic}</h4>
              <p className="text-xs text-slate-500 mt-0.5">Chapter: {n.chapter}</p>
              {n.description && <p className="text-xs text-slate-600 mt-2">{n.description}</p>}
            </Card>
          ))
        )}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Chapter Note">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              {PRIMARY_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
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
            placeholder="Chapter Name"
            value={form.chapter}
            onChange={(e) => setForm({ ...form, chapter: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Topic"
            value={form.topic}
            onChange={(e) => setForm({ ...form, topic: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <textarea
            rows={3}
            placeholder="Summary or attachment URL..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Publish Note</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
