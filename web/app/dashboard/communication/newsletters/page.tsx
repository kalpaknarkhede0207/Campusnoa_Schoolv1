'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { COMM_TABS } from '../_tabs';

interface Newsletter {
  id: string;
  title: string;
  month: string;
  date: string;
  className?: string;
}

export default function NewslettersPage() {
  const { activeSchool } = useAuth();
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    title: '',
    month: 'December 2026',
    date: new Date().toISOString().slice(0, 10),
    className: 'All',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ newsletters: Newsletter[] }>('/communication/newsletters', {
      schoolId: activeSchool.id,
    });
    setNewsletters(res.newsletters);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/communication/newsletters', {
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
        title="Monthly Newsletters"
        description="Publish monthly primary school bulletins."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Publish Newsletter
          </Button>
        }
      />
      <SectionTabs tabs={COMM_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {newsletters.length === 0 ? (
          <Card className="p-6 text-xs text-slate-500 col-span-2 text-center">
            No newsletters published yet.
          </Card>
        ) : (
          newsletters.map((n) => (
            <Card key={n.id} className="p-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{n.month} • {n.date}</p>
              </div>
              <Badge variant="info">{n.className || 'All'}</Badge>
            </Card>
          ))
        )}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="New Monthly Newsletter">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Newsletter Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Month (e.g. December 2026)"
            value={form.month}
            onChange={(e) => setForm({ ...form, month: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Publish</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
