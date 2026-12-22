'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { COMM_TABS } from './_tabs';

interface Circular {
  id: string;
  title: string;
  date: string;
  targetClass?: string;
  content: string;
  smsNotification: boolean;
  requiresAck?: boolean;
}

export default function CircularsPage() {
  const { activeSchool } = useAuth();
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [drafting, setDrafting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    targetClass: 'All',
    content: '',
    smsNotification: true,
    requiresAck: false,
  });

  const handleDraftBilingual = async () => {
    if (!draftPrompt.trim() || !activeSchool?.id) return;
    setDrafting(true);
    try {
      const res = await apiFetch<{
        preview: { title: string; englishContent: string; hindiContent: string };
      }>('/ai/draft-circular', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({
          bullets: draftPrompt,
          targetClass: form.targetClass,
        }),
      });
      const combined = `${res.preview.englishContent}\n\n---\n\n${res.preview.hindiContent}`;
      setForm((prev) => ({
        ...prev,
        title: res.preview.title || prev.title,
        content: combined,
      }));
    } finally {
      setDrafting(false);
    }
  };

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ circulars: Circular[] }>('/communication/circulars', {
      schoolId: activeSchool.id,
    });
    setCirculars(res.circulars);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/communication/circulars', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, title: '', content: '' });
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/communication/circulars/${id}`, {
      method: 'DELETE',
      schoolId: activeSchool?.id,
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="School Circulars"
        description="Issue official notices for classes Nursery to 10th Standard."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Issue Circular
          </Button>
        }
      />
      <SectionTabs tabs={COMM_TABS} />

      <div className="space-y-3">
        {circulars.map((c) => (
          <Card key={c.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{c.title}</h3>
                <Badge variant="info">{c.targetClass || 'All Classes'}</Badge>
                {c.smsNotification && <Badge variant="success">SMS Sent</Badge>}
                {c.requiresAck && <Badge variant="warning">Consent Required</Badge>}
              </div>
              <p className="text-xs text-slate-600 mt-1.5">{c.content}</p>
              <p className="text-[11px] text-slate-400 mt-1.5 tabular-nums">Date: {c.date}</p>
            </div>
            <button onClick={() => handleDelete(c.id)} className="p-1.5 text-slate-400 hover:text-rose-600">
              <Trash2 className="w-4 h-4" />
            </button>
          </Card>
        ))}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Issue School Circular">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-blue-700" /> Draft Bilingual Notice (EN + HI)
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleDraftBilingual}
                disabled={drafting || !draftPrompt.trim()}
              >
                {drafting ? 'Drafting...' : 'Draft Notice'}
              </Button>
            </div>
            <input
              placeholder="e.g. Winter uniform change from Monday for all classes..."
              value={draftPrompt}
              onChange={(e) => setDraftPrompt(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
            />
          </div>
          <input
            required
            placeholder="Circular Subject"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <select
              value={form.targetClass}
              onChange={(e) => setForm({ ...form, targetClass: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Classes</option>
              {PRIMARY_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <textarea
            required
            rows={4}
            placeholder="Notice details..."
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.smsNotification}
              onChange={(e) => setForm({ ...form, smsNotification: e.target.checked })}
            />
            Send SMS notification to parents
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.requiresAck}
              onChange={(e) => setForm({ ...form, requiresAck: e.target.checked })}
            />
            Require parent consent / acknowledgement
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Publish Circular</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
