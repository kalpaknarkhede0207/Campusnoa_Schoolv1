'use client';

import React from 'react';
import { Button, Card } from '@/components/ui/Primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#f3f5f8] flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-6 text-center space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Something went wrong</h2>
        <p className="text-sm text-slate-600">
          {error.message || 'An unexpected error occurred in the ERP workspace.'}
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Button onClick={() => reset()}>Reload Workspace</Button>
          <Button variant="outline" onClick={() => (window.location.href = '/login')}>
            Back to Login
          </Button>
        </div>
      </Card>
    </div>
  );
}
