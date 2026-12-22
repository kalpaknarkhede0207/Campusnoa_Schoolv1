'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { LIFE_TABS } from './_tabs';

interface SchoolEvent {
  id: string;
  title: string;
  eventType: string;
  date: string;
  location?: string;
  description: string;
}

export default function EventsPtmPage() {
  const { activeSchool } = useAuth();
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    title: '',
    eventType: 'PTM',
    date: new Date().toISOString().slice(0, 10),
    location: 'Primary Wing Hall',
    description: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ events: SchoolEvent[] }>('/campus-life/events', {
      schoolId: activeSchool.id,
    });
    setEvents(res.events);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/campus-life/events', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, title: '', description: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="School Events & PTM"
        description="Manage Parent-Teacher Meetings and primary school events."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Event / PTM
          </Button>
        }
      />
      <SectionTabs tabs={LIFE_TABS} />

      <div className="space-y-3">
        {events.length === 0 ? (
          <Card className="p-6 text-xs text-slate-500 text-center">No events scheduled yet.</Card>
        ) : (
          events.map((ev) => (
            <Card key={ev.id} className="p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">{ev.title}</h4>
                  <Badge variant="info">{ev.eventType}</Badge>
                </div>
                <p className="text-xs text-slate-600 mt-1">{ev.description}</p>
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  {ev.date} • {ev.location || 'School Campus'}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Create Event / PTM">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Event Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.eventType}
              onChange={(e) => setForm({ ...form, eventType: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="PTM">PTM</option>
              <option value="FUNCTION">Function</option>
              <option value="SPORTS">Sports</option>
              <option value="EXHIBITION">Exhibition</option>
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
