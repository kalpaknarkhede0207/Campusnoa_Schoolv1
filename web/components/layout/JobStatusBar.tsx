'use client';

import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Loader2 } from 'lucide-react';
import { SOCKET_BASE_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface JobEvent {
  id: string;
  type: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  progressPct: number;
}

export function JobStatusBar() {
  const { activeSchool } = useAuth();
  const [activeJob, setActiveJob] = useState<JobEvent | null>(null);

  useEffect(() => {
    if (!activeSchool?.id) return;
    let cancelled = false;
    const socket = io(SOCKET_BASE_URL, {
      transports: ['polling', 'websocket'],
    });

    socket.on('connect', () => {
      if (cancelled) {
        socket.disconnect();
        return;
      }
      socket.emit('join:school', activeSchool.id);
    });

    socket.on('job:update', (job: JobEvent) => {
      if (cancelled) return;
      if (job.status === 'PENDING' || job.status === 'RUNNING') {
        setActiveJob(job);
      } else {
        setActiveJob(job);
        setTimeout(() => {
          setActiveJob((curr) => (curr?.id === job.id ? null : curr));
        }, 3500);
      }
    });

    return () => {
      cancelled = true;
      if (socket.connected) {
        socket.disconnect();
      } else {
        socket.io.opts.reconnection = false;
      }
    };
  }, [activeSchool?.id]);

  if (!activeJob) return null;

  return (
    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 tabular-nums">
      {(activeJob.status === 'PENDING' || activeJob.status === 'RUNNING') && (
        <Loader2 className="w-3 h-3 animate-spin text-blue-700" />
      )}
      <span>
        {activeJob.type.replace(/_/g, ' ')}: {activeJob.status} ({activeJob.progressPct}%)
      </span>
    </div>
  );
}
