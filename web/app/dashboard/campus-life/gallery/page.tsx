'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { LIFE_TABS } from '../_tabs';

interface GalleryItem {
  id: string;
  title: string;
  category: string;
  className?: string;
  date: string;
}

export default function GalleryPage() {
  const { activeSchool } = useAuth();
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ gallery: GalleryItem[] }>('/campus-life/gallery', {
      schoolId: activeSchool.id,
    });
    setGallery(res.gallery);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="School Photo & Media Gallery"
        description="Event albums organized by class and category."
      />
      <SectionTabs tabs={LIFE_TABS} />

      {gallery.length === 0 ? (
        <Card className="p-6 text-xs text-slate-500 text-center">
          No gallery albums uploaded yet.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {gallery.map((g) => (
            <Card key={g.id} className="p-4">
              <Badge variant="default">{g.category}</Badge>
              <h4 className="text-sm font-semibold text-slate-900 mt-2">{g.title}</h4>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">{g.date}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
