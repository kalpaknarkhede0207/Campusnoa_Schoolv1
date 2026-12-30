'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { AttachmentList } from '@/components/ui/HomeworkAttachmentPicker';

interface ParentAcademics {
  homework: { id: string; subject: string; title: string; description: string; dueDate: string; attachmentUrls?: string[] }[];
  progressCards: {
    id: string;
    examName: string;
    percentage: number;
    overallGrade: string;
    teacherRemarks?: string;
    subjects: { subject: string; maxMarks: number; marksObtained: number; grade: string }[];
  }[];
}

export default function ParentAcademicsPage() {
  const { activeSchool, activeStudentId, isRoleFeatureEnabled } = useAuth();
  const showHomework = isRoleFeatureEnabled('PARENT', 'academics', 'homework', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_homework',
  });
  const showAttachments = isRoleFeatureEnabled('PARENT', 'academics', 'homeworkAttachments', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_homework',
  });
  const showProgressCards = isRoleFeatureEnabled('PARENT', 'academics', 'progressCards', {
    schoolModuleKey: 'exams',
    schoolFeatureKey: 'tab_exams_progress_cards',
  });
  const [data, setData] = useState<ParentAcademics | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ParentAcademics>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Homework Tracker & Term Progress Cards"
        description="Track assigned homework and review published assessment results."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        {showHomework && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Assigned Homework</h2>
          <div className="divide-y divide-slate-100">
            {data?.homework.length ? (
              data.homework.map((h) => (
                <div key={h.id} className="py-3">
                  <div className="flex justify-between items-center">
                    <Badge variant="info">{h.subject}</Badge>
                    <span className="text-[11px] text-slate-500 tabular-nums">Due {h.dueDate}</span>
                  </div>
                  <p className="font-semibold text-slate-900 mt-1">{h.title}</p>
                  <p className="text-slate-600 mt-0.5">{h.description}</p>
                  {showAttachments && <AttachmentList urls={h.attachmentUrls} />}
                </div>
              ))
            ) : (
              <p className="text-slate-500">No homework posted right now.</p>
            )}
          </div>
        </Card>
        )}

        {showProgressCards && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Progress Cards</h2>
          {data?.progressCards.length ? (
            <div className="space-y-4">
              {data.progressCards.map((c) => (
                <div key={c.id} className="p-3.5 rounded border border-slate-200 tabular-nums">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-slate-900">{c.examName}</span>
                    <div className="flex gap-1.5">
                      <Badge variant="info">{c.percentage}%</Badge>
                      <Badge variant="success">Grade {c.overallGrade}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {c.subjects.map((s, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>{s.subject}</span>
                        <span className="font-medium">{s.marksObtained} / {s.maxMarks} ({s.grade})</span>
                      </div>
                    ))}
                  </div>
                  {c.teacherRemarks && (
                    <p className="mt-2 text-[11px] text-slate-600 bg-slate-50 p-2 rounded">
                      {c.teacherRemarks}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500">No progress cards published yet.</p>
          )}
        </Card>
        )}
      </div>
    </div>
  );
}
