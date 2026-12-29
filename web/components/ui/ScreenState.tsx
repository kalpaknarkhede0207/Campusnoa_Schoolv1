'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Inbox, RefreshCw, WifiOff } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return online;
}

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      className="mb-4 px-4 py-3 rounded-[14px] bg-amber-50 border border-amber-300 text-[#9A4B00] text-sm font-medium flex items-center gap-2"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>You are offline. Showing saved information — changes will sync once back online.</span>
    </div>
  );
}

export function SavedToast({ message, visible }: { message: string; visible: boolean }) {
  if (!visible) return null;
  const istTime = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      role="status"
      className="mb-4 px-4 py-3 rounded-[14px] bg-[#DDF2ED] border border-[#00735F]/30 text-[#00735F] text-sm font-semibold flex items-center justify-between gap-2"
    >
      <span className="flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        {message}
      </span>
      <span className="text-xs font-normal opacity-80">{istTime} IST</span>
    </div>
  );
}

export function ScreenState({
  state,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Records will appear here once added.',
  errorMessage = 'Something went wrong while loading this screen.',
  onRetry,
  action,
  skeletonRows = 3,
}: {
  state: 'loading' | 'empty' | 'error' | 'offline';
  emptyTitle?: string;
  emptyDescription?: string;
  errorMessage?: string;
  onRetry?: () => void;
  action?: React.ReactNode;
  skeletonRows?: number;
}) {
  if (state === 'loading') {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="h-4 w-1/3 rounded bg-slate-200 mb-2.5" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
          </Card>
        ))}
      </div>
    );
  }

  if (state === 'offline') {
    return (
      <Card className="p-6 text-center space-y-2 border-amber-300 bg-amber-50/70">
        <WifiOff className="w-8 h-8 text-[#9A4B00] mx-auto" />
        <h3 className="text-base font-bold text-[#9A4B00]">You are offline</h3>
        <p className="text-sm text-[#52627A]">Connect to the internet to refresh this data.</p>
        {onRetry && (
          <div className="pt-2">
            <Button variant="outline" onClick={onRetry}>
              <RefreshCw className="w-4 h-4" /> Try Again
            </Button>
          </div>
        )}
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card className="p-6 text-center space-y-2 border-rose-200 bg-rose-50/50">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
        <h3 className="text-base font-bold text-rose-900">Unable to load</h3>
        <p className="text-sm text-[#52627A]">{errorMessage}</p>
        {onRetry && (
          <div className="pt-2">
            <Button variant="outline" onClick={onRetry}>
              <RefreshCw className="w-4 h-4" /> Retry
            </Button>
          </div>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-8 text-center space-y-2">
      <Inbox className="w-8 h-8 text-[#52627A] mx-auto opacity-70" />
      <h3 className="text-base font-bold text-[#0B2545]">{emptyTitle}</h3>
      <p className="text-sm text-[#52627A]">{emptyDescription}</p>
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </Card>
  );
}
