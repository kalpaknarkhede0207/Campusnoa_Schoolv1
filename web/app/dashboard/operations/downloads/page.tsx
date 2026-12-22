'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from '../_tabs';

interface DownloadResource {
  id: string;
  title: string;
  downloadType: string;
  className?: string;
  date: string;
}

export default function DownloadsPage() {
  const { activeSchool } = useAuth();
  const [downloads, setDownloads] = useState<DownloadResource[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ downloads: DownloadResource[] }>('/operations/downloads', {
      schoolId: activeSchool.id,
    });
    setDownloads(res.downloads);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Parent Downloads & Forms"
        description="School handbooks, holiday worksheets, and parent forms."
      />
      <SectionTabs tabs={OPS_TABS} />

      {downloads.length === 0 ? (
        <Card className="p-6 text-xs text-slate-500 text-center">
          No downloadable resources uploaded yet.
        </Card>
      ) : (
        <div className="space-y-2">
          {downloads.map((d) => (
            <Card key={d.id} className="p-4 flex items-center justify-between text-xs">
              <div>
                <h4 className="font-semibold text-slate-900">{d.title}</h4>
                <p className="text-slate-500 tabular-nums">{d.date} • {d.className || 'All Classes'}</p>
              </div>
              <Badge variant="default">{d.downloadType}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
