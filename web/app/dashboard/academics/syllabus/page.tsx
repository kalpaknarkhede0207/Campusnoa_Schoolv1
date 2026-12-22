'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface SyllabusItem {
  id: string;
  className: string;
  subject: string;
  type: string;
  title: string;
  totalLessons: number;
  publishedDate: string;
}

interface PaperItem {
  id: string;
  className: string;
  subject: string;
  year: string;
  examType: string;
  fileUrl: string;
}

export default function SyllabusAndPapersPage() {
  const { activeSchool } = useAuth();
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([]);
  const [papers, setPapers] = useState<PaperItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [sRes, pRes] = await Promise.all([
      apiFetch<{ syllabus: SyllabusItem[] }>('/academics/syllabus', { schoolId: activeSchool.id }),
      apiFetch<{ papers: PaperItem[] }>('/academics/papers', { schoolId: activeSchool.id }),
    ]);
    setSyllabus(sRes.syllabus);
    setPapers(pRes.papers);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Syllabus & Previous Question Papers"
        description="Annual syllabus, sample papers, and practice worksheets from Nursery to 10th Standard."
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Curriculum Syllabus</h3>
          {syllabus.length === 0 ? (
            <p className="text-xs text-slate-500">No syllabus records added yet.</p>
          ) : (
            <div className="space-y-2">
              {syllabus.map((s) => (
                <div key={s.id} className="p-3 rounded border border-slate-200 text-xs flex justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{s.title}</p>
                    <p className="text-slate-500">{s.className} • {s.subject} ({s.totalLessons} Lessons)</p>
                  </div>
                  <Badge variant="default">{s.type}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Previous Year Question Papers</h3>
          {papers.length === 0 ? (
            <p className="text-xs text-slate-500">No question papers uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {papers.map((p) => (
                <div key={p.id} className="p-3 rounded border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Class {p.className} — {p.subject}
                    </p>
                    <p className="text-slate-500">{p.examType} ({p.year})</p>
                  </div>
                  <Badge variant="info">PDF</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
