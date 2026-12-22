'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Download, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface ChildPhoto {
  id: string;
  eventTitle: string;
  eventDate: string;
  caption?: string;
  imageData: string;
  uploadedByName: string;
}

export default function ParentChildPhotosPage() {
  const { activeSchool, activeStudentId } = useAuth();
  const [photos, setPhotos] = useState<ChildPhoto[]>([]);
  const [eventFilter, setEventFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadPhotos = useCallback(async () => {
    if (!activeSchool?.id) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ photos: ChildPhoto[] }>('/parent-portal/photos', {
        schoolId: activeSchool.id,
        studentId: activeStudentId || undefined,
      });
      setPhotos(res.photos);
    } finally {
      setLoading(false);
    }
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const eventTitles = Array.from(new Set(photos.map((p) => p.eventTitle)));
  const visiblePhotos = eventFilter === 'ALL' ? photos : photos.filter((p) => p.eventTitle === eventFilter);

  const handleDownload = (photo: ChildPhoto) => {
    const a = document.createElement('a');
    a.href = photo.imageData;
    a.download = `${photo.eventTitle.replace(/\s+/g, '_')}_${photo.eventDate}.jpg`;
    a.click();
  };

  return (
    <div>
      <PageHeader
        title="My Child's Event & Function Photos"
        description="Private school event photographs uploaded by teachers specifically for your selected child."
        actions={
          eventTitles.length > 0 && (
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="px-3 py-1.5 rounded border border-slate-300 text-sm bg-white"
            >
              <option value="ALL">All Events ({photos.length})</option>
              {eventTitles.map((title) => (
                <option key={title} value={title}>{title}</option>
              ))}
            </select>
          )
        }
      />

      <Card className="p-4 mb-5 bg-emerald-50/70 border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900">
        <ShieldCheck className="w-4 h-4 text-[#009B72] shrink-0" />
        <span>
          <strong>Private Child-Only Gallery:</strong> Only photographs tagged specifically to your child are displayed here. Other students&apos; photos are never shared.
        </span>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading your child&apos;s photographs...</Card>
      ) : visiblePhotos.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          <Camera className="w-7 h-7 text-slate-300 mx-auto mb-2" />
          No event photographs have been tagged for this child yet.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePhotos.map((p) => (
            <Card key={p.id} className="overflow-hidden border-slate-200">
              <img src={p.imageData} alt={p.eventTitle} className="w-full h-56 object-cover bg-slate-100" />
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{p.eventTitle}</h3>
                    <p className="text-xs text-slate-500">{p.eventDate} • Shared by {p.uploadedByName}</p>
                  </div>
                  <Badge variant="success">Private</Badge>
                </div>
                {p.caption && <p className="text-sm text-slate-700">{p.caption}</p>}
                <Button size="sm" variant="outline" onClick={() => handleDownload(p)} className="w-full mt-2">
                  <Download className="w-3.5 h-3.5" /> Download Photograph
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
