'use client';

import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from '../_tabs';

interface VerifiedGatePass {
  id: string;
  passNumber: string;
  pickupPin?: string;
  accompaniedBy: string;
  relationWithStudent: string;
  reason: string;
  status: string;
  verifiedBy?: string;
  verifiedAt?: string;
  student: {
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    scholarNo: string;
  };
}

export default function GateDeskPage() {
  const { activeSchool } = useAuth();
  const [pickupPin, setPickupPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<VerifiedGatePass | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id || pickupPin.length !== 4) return;
    setLoading(true);
    setError('');
    setVerifiedPass(null);
    try {
      const res = await apiFetch<{ gatePass: VerifiedGatePass }>('/principal/gate-desk/verify', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ pickupPin }),
      });
      setVerifiedPass(res.gatePass);
      setPickupPin('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Security Gate Pickup PIN Desk"
        description="Verify 4-digit parent pickup PINs for Nursery to 10th early dispersal."
      />
      <SectionTabs tabs={OPS_TABS} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound className="w-4 h-4 text-blue-700" />
            <h2 className="text-sm font-semibold text-slate-900">Enter 4-Digit Guardian Pickup PIN</h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Parents generate a one-time 4-digit Pickup PIN from their Parent Portal gate pass request.
          </p>
          <form onSubmit={handleVerify} className="flex items-center gap-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              placeholder="e.g. 4829"
              value={pickupPin}
              onChange={(e) => setPickupPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-40 px-4 py-2.5 rounded-md border border-slate-300 text-lg font-mono tracking-[0.35em] text-center tabular-nums"
            />
            <Button type="submit" disabled={loading || pickupPin.length !== 4}>
              {loading ? 'Verifying...' : 'Verify & Release'}
            </Button>
          </form>
          {error && (
            <p className="mt-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded px-3 py-2">
              {error}
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Gate Clearance Status
          </h2>
          {!verifiedPass ? (
            <p className="text-xs text-slate-500 py-6">
              Submit a 4-digit PIN on the left to inspect student, class, and authorized guardian identity.
            </p>
          ) : (
            <div className="space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-slate-900">{verifiedPass.passNumber}</span>
                <Badge variant="success">CLEARED &amp; APPROVED</Badge>
              </div>
              <p className="text-slate-700">
                <span className="font-medium">Student:</span> {verifiedPass.student.firstName}{' '}
                {verifiedPass.student.lastName} (Class {verifiedPass.student.className}-{verifiedPass.student.section}, Scholar #{verifiedPass.student.scholarNo})
              </p>
              <p className="text-slate-700">
                <span className="font-medium">Guardian:</span> {verifiedPass.accompaniedBy} ({verifiedPass.relationWithStudent})
              </p>
              <p className="text-slate-600">
                <span className="font-medium">Reason:</span> {verifiedPass.reason}
              </p>
              {verifiedPass.verifiedBy && (
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  Verified by {verifiedPass.verifiedBy}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
