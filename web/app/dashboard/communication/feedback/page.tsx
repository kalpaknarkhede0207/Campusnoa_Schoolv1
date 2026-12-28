'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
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

const CATEGORIES = ['All', 'Academic', 'Fees', 'Transport', 'Discipline', 'General'];

export default function FeedbackPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showFilters = isFeatureEnabled('communication', 'feedbackCategoryFilters', true);
  const showWaReply = isFeatureEnabled('communication', 'feedbackWhatsappReply', true);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [selectedCategory, setSelectedCategory] = useState('All');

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

  const filtered = feedback.filter((f) =>
    selectedCategory === 'All'
      ? true
      : f.departmentType.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        f.feedbackType.toLowerCase().includes(selectedCategory.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Parent Feedback & Suggestions"
        description="Filter by category, reply officially, or send a one-tap WhatsApp follow-up."
      />
      <SectionTabs tabs={COMM_TABS} />

      {showFilters && (
      <div className="flex flex-wrap gap-1.5 mb-4">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              selectedCategory === cat
                ? 'bg-[#06285B] text-white border-[#06285B]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      )}

      <div className="space-y-3">
        {filtered.map((f) => {
          const waMessage = `Hello ${f.submittedBy}, regarding your ${f.departmentType} feedback at ${activeSchool?.name || 'our school'}: "${f.message.slice(0, 80)}" — ${f.reply || replyText[f.id] || 'Thank you for reaching out. Our team is looking into this.'}`;
          const waUrl = buildWhatsAppUrl(activeSchool?.contactNumber, waMessage);
          return (
            <Card key={f.id} className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900">{f.submittedBy}</span>
                  <Badge variant="default">{f.departmentType}</Badge>
                  <Badge variant="default">{f.feedbackType}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  {showWaReply && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold hover:bg-emerald-100"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Reply
                    </a>
                  )}
                  <Badge variant={f.status === 'RESOLVED' ? 'success' : 'warning'}>{f.status}</Badge>
                </div>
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
          );
        })}
        {filtered.length === 0 && (
          <Card className="p-6 text-center text-xs text-slate-500">
            No feedback entries in &ldquo;{selectedCategory}&rdquo;.
          </Card>
        )}
      </div>
    </div>
  );
}
