'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Video } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, PRIMARY_SUBJECTS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface VideoItem {
  id: string;
  className: string;
  subject: string;
  chapter: string;
  topic: string;
  youtubeUrl: string;
}

export default function VideosPage() {
  const { activeSchool } = useAuth();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    className: 'Nursery',
    subject: 'Rhymes & Phonics',
    chapter: '',
    topic: '',
    youtubeUrl: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ videos: VideoItem[] }>('/academics/videos', {
      schoolId: activeSchool.id,
    });
    setVideos(res.videos);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/academics/videos', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({ ...form, chapter: '', topic: '', youtubeUrl: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Academic Learning Videos"
        description="Topic-wise rhymes, phonics, and primary concept videos."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Video Link
          </Button>
        }
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {videos.length === 0 ? (
          <Card className="p-6 text-xs text-slate-500 col-span-2 text-center">
            No academic videos added yet.
          </Card>
        ) : (
          videos.map((v) => (
            <Card key={v.id} className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Video className="w-4 h-4 text-slate-600" />
                <Badge variant="info">{v.className}</Badge>
                <Badge variant="default">{v.subject}</Badge>
              </div>
              <h4 className="text-sm font-semibold text-slate-900">{v.topic}</h4>
              <p className="text-xs text-slate-500 mt-0.5">Chapter: {v.chapter}</p>
              <a
                href={v.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs font-medium text-blue-700 hover:underline"
              >
                Watch Video
              </a>
            </Card>
          ))
        )}
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Learning Video">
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
            placeholder="Chapter"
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
          <input
            required
            placeholder="YouTube URL"
            value={form.youtubeUrl}
            onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Save Video</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
