'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { COMM_TABS } from '../_tabs';

interface FeedbackItem {
  id: string;
  submittedBy: string;
  feedbackType: string;
  departmentType: string;
  message: string;
  reply?: string;
  status: string;
}

export default function FeedbackPage() {
  const { activeSchool } = useAuth();
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ feedback: FeedbackItem[] }>('/communication/feedback', {
      schoolId: activeSchool.id,
    });
    setFeedback(res.feedback);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReply = async (id: string) => {
    const reply = replyText[id];
    if (!reply?.trim()) return;
    await apiFetch(`/communication/feedback/${id}/reply`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ reply }),
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Parent Feedback & Suggestions"
        description="Respond to parent queries and resolve department tickets."
      />
      <SectionTabs tabs={COMM_TABS} />

      <div className="space-y-3">
        {feedback.map((f) => (
          <Card key={f.id} className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-900">{f.submittedBy}</span>
                <Badge variant="default">{f.departmentType}</Badge>
                <Badge variant="default">{f.feedbackType}</Badge>
              </div>
              <Badge variant={f.status === 'RESOLVED' ? 'success' : 'warning'}>{f.status}</Badge>
            </div>
            <p className="text-xs text-slate-700 mt-2">{f.message}</p>
            {f.reply ? (
              <div className="mt-2.5 p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <strong>School Response:</strong> {f.reply}
              </div>
            ) : (
              <div className="mt-2.5 flex gap-2">
                <input
                  value={replyText[f.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [f.id]: e.target.value })}
                  placeholder="Write official response..."
                  className="flex-1 px-3 py-1.5 rounded-md border border-slate-300 text-xs"
                />
                <Button size="sm" onClick={() => handleReply(f.id)}>
                  Reply &amp; Resolve
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
