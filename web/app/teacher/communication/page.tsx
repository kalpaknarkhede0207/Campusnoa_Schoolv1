'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface Circular {
  id: string;
  title: string;
  date: string;
  targetClass?: string;
  content: string;
}

interface ChatMsg {
  id: string;
  senderName: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export default function TeacherCommunicationPage() {
  const { activeSchool } = useAuth();
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [text, setText] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [cRes, mRes] = await Promise.all([
      apiFetch<{ circulars: Circular[] }>('/communication/circulars', { schoolId: activeSchool.id }),
      apiFetch<{ messages: ChatMsg[] }>('/communication/chat', { schoolId: activeSchool.id }),
    ]);
    setCirculars(cRes.circulars);
    setMessages(mRes.messages);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !activeSchool?.id) return;
    await apiFetch('/communication/chat', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({ recipientId: 'class-parents', message: text }),
    });
    setText('');
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Circulars & Parent Inbox"
        description="School notices and class parent-teacher messages."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">School Circulars</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {circulars.map((c) => (
              <div key={c.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{c.title}</span>
                  <Badge variant="info">{c.targetClass || 'All'}</Badge>
                </div>
                <p className="text-slate-600 mt-1">{c.content}</p>
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{c.date}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 flex flex-col">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Parent Chat Broadcast / Inbox</h2>
          <div className="flex-1 space-y-2 max-h-80 overflow-y-auto mb-3 text-xs">
            {messages.length === 0 ? (
              <p className="text-slate-500">No chat messages yet.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">{m.senderName}</span>
                    <span>{m.senderRole}</span>
                  </div>
                  <p className="text-slate-700 mt-1">{m.message}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write update to class parents..."
              className="flex-1 px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <Button type="submit" size="sm"><Send className="w-3.5 h-3.5" /> Send</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
