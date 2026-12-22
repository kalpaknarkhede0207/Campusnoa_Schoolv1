'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? getHomePathForRole(user.role) : '/login');
    }
  }, [loading, user, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8]">
      <div className="text-xs font-medium text-slate-500">Redirecting...</div>
    </div>
  );
}
