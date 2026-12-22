'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { COMM_TABS } from '../_tabs';

interface ChatMsg {
  id: string;
  senderName: string;
  senderRole: string;
  message: string;
}

export default function InboxPage() {
  const { activeSchool } = useAuth();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ messages: ChatMsg[] }>('/communication/chat', {
      schoolId: activeSchool.id,
    });
    setMessages(res.messages);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    await apiFetch('/communication/chat', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ recipientId: 'ALL_PARENTS_STAFF', message: chatInput }),
    });
    setChatInput('');
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Staff & Parent Broadcast Inbox"
        description="Direct communication log between administration, teachers, and parents."
      />
      <SectionTabs tabs={COMM_TABS} />

      <Card className="p-4">
        <div className="space-y-2.5 max-h-80 overflow-y-auto mb-4">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">No messages sent yet.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-3 rounded bg-slate-50 border border-slate-200 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-900">{m.senderName}</span>
                  <Badge variant="default">{m.senderRole}</Badge>
                </div>
                <p className="text-slate-700 mt-1">{m.message}</p>
              </div>
            ))
          )}
        </div>
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <Button type="submit">
            <Send className="w-3.5 h-3.5" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
