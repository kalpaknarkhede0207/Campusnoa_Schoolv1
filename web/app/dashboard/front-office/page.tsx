'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, UserCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

interface Visitor {
  id: string;
  passNo: string;
  visitorName: string;
  phone: string;
  purpose: string;
  meetingWith: string;
  date: string;
  inTime: string;
}

interface LostItem {
  id: string;
  itemName: string;
  foundWhere: string;
  foundDate: string;
  description?: string;
  status: string;
  claimedBy?: string;
}

export default function FrontOfficePage() {
  const { activeSchool } = useAuth();
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [items, setItems] = useState<LostItem[]>([]);
  const [openVisitor, setOpenVisitor] = useState(false);
  const [openLost, setOpenLost] = useState(false);
  const [claimTarget, setClaimTarget] = useState<LostItem | null>(null);
  const [claimedByName, setClaimedByName] = useState('');

  const [vForm, setVForm] = useState({ visitorName: '', phone: '', purpose: '', meetingWith: '' });
  const [lForm, setLForm] = useState({ itemName: '', foundWhere: '', description: '' });
  const [foLogs, setFoLogs] = useState<{ id: string; logType: string; date: string; personName: string; phone?: string; subject: string; status: string }[]>([]);
  const [foForm, setFoForm] = useState({ logType: 'CALL' as 'CALL' | 'COURIER' | 'COMPLAINT', personName: '', phone: '', subject: '' });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [vRes, lRes, foRes] = await Promise.all([
      apiFetch<{ visitors: Visitor[] }>('/principal/visitors', { schoolId: activeSchool.id }),
      apiFetch<{ items: LostItem[] }>('/principal/lost-found', { schoolId: activeSchool.id }),
      apiFetch<{ logs: typeof foLogs }>('/principal/front-office-logs', { schoolId: activeSchool.id }),
    ]);
    setVisitors(vRes.visitors);
    setItems(lRes.items);
    setFoLogs(foRes.logs);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/visitors', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(vForm),
    });
    setOpenVisitor(false);
    setVForm({ visitorName: '', phone: '', purpose: '', meetingWith: '' });
    loadData();
  };

  const handleAddLost = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/lost-found', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(lForm),
    });
    setOpenLost(false);
    setLForm({ itemName: '', foundWhere: '', description: '' });
    loadData();
  };

  const handleMarkClaimed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimTarget || !claimedByName.trim()) return;
    await apiFetch(`/principal/lost-found/${claimTarget.id}/claim`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ claimedBy: claimedByName.trim() }),
    });
    setClaimTarget(null);
    setClaimedByName('');
    loadData();
  };

  const handleAddFoLog = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/front-office-logs', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(foForm),
    });
    setFoForm({ ...foForm, personName: '', phone: '', subject: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Front Office — Visitors & Lost & Found"
        description="Reception visitor gate passes and campus lost-and-found handover register."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpenLost(true)}>
              <Plus className="w-3.5 h-3.5" /> Log Lost Item
            </Button>
            <Button onClick={() => setOpenVisitor(true)}>
              <Plus className="w-3.5 h-3.5" /> Issue Visitor Pass
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
            Visitor Logbook
          </div>
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {visitors.length === 0 ? (
              <p className="p-6 text-center text-slate-500">No visitors logged yet.</p>
            ) : (
              visitors.map((v) => (
                <div key={v.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {v.visitorName} <span className="text-slate-400 font-mono">({v.passNo})</span>
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Meeting: {v.meetingWith} • {v.purpose}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{v.phone}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <p>{v.date}</p>
                    <p>{v.inTime}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
            Campus Lost &amp; Found
          </div>
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {items.length === 0 ? (
              <p className="p-6 text-center text-slate-500">No lost-and-found items logged.</p>
            ) : (
              items.map((it) => (
                <div key={it.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{it.itemName}</p>
                    <p className="text-slate-600 mt-0.5">Found at: {it.foundWhere}</p>
                    {it.description && <p className="text-[11px] text-slate-500 mt-0.5">{it.description}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">Logged: {it.foundDate}</p>
                    {it.claimedBy && (
                      <p className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800">
                        <UserCheck className="w-3 h-3" /> Claimed by: {it.claimedBy}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge variant={it.status === 'CLAIMED' ? 'success' : 'warning'}>{it.status}</Badge>
                    {it.status !== 'CLAIMED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setClaimTarget(it);
                          setClaimedByName('');
                        }}
                      >
                        Handover
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5 mt-5 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Phone Calls, Courier &amp; Front Office Desk Log</h2>
        <form onSubmit={handleAddFoLog} className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4">
          <select
            value={foForm.logType}
            onChange={(e) => setFoForm({ ...foForm, logType: e.target.value as 'CALL' | 'COURIER' | 'COMPLAINT' })}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
          >
            <option value="CALL">Phone Call</option>
            <option value="COURIER">Courier / Parcel</option>
            <option value="COMPLAINT">Parent Complaint</option>
          </select>
          <input
            required
            placeholder="Caller / Sender Name *"
            value={foForm.personName}
            onChange={(e) => setFoForm({ ...foForm, personName: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <input
            placeholder="Phone"
            value={foForm.phone}
            onChange={(e) => setFoForm({ ...foForm, phone: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <input
            required
            placeholder="Subject / Parcel / Query *"
            value={foForm.subject}
            onChange={(e) => setFoForm({ ...foForm, subject: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <Button type="submit" size="sm"><Plus className="w-3.5 h-3.5" /> Log Entry</Button>
        </form>
        <div className="divide-y divide-slate-100 tabular-nums">
          {foLogs.map((l) => (
            <div key={l.id} className="py-2 flex justify-between items-center">
              <div>
                <Badge variant="info">{l.logType}</Badge>{' '}
                <span className="font-semibold text-slate-900 ml-1.5">{l.personName}</span>
                <span className="text-slate-600 ml-1.5">— {l.subject}</span>
              </div>
              <span className="text-slate-400">{l.date}</span>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={openVisitor} onClose={() => setOpenVisitor(false)} title="Issue Visitor Pass">
        <form onSubmit={handleAddVisitor} className="space-y-3">
          <input
            required
            placeholder="Visitor Full Name *"
            value={vForm.visitorName}
            onChange={(e) => setVForm({ ...vForm, visitorName: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Mobile Number *"
            value={vForm.phone}
            onChange={(e) => setVForm({ ...vForm, phone: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Meeting With (e.g. Principal / Class 5th Teacher) *"
            value={vForm.meetingWith}
            onChange={(e) => setVForm({ ...vForm, meetingWith: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Purpose *"
            value={vForm.purpose}
            onChange={(e) => setVForm({ ...vForm, purpose: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenVisitor(false)}>Cancel</Button>
            <Button type="submit">Generate Pass</Button>
          </div>
        </form>
      </Modal>

      <Modal open={openLost} onClose={() => setOpenLost(false)} title="Log Found Campus Item">
        <form onSubmit={handleAddLost} className="space-y-3">
          <input
            required
            placeholder="Item Name (e.g. Milton Steel Water Bottle) *"
            value={lForm.itemName}
            onChange={(e) => setLForm({ ...lForm, itemName: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Location Found (e.g. Class 3rd-A / Bus 02) *"
            value={lForm.foundWhere}
            onChange={(e) => setLForm({ ...lForm, foundWhere: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            placeholder="Additional markings / color..."
            value={lForm.description}
            onChange={(e) => setLForm({ ...lForm, description: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenLost(false)}>Cancel</Button>
            <Button type="submit">Save Item</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title={`Record Handover: ${claimTarget?.itemName || ''}`}
      >
        <form onSubmit={handleMarkClaimed} className="space-y-3">
          <input
            required
            placeholder="Claimed By (Student / Parent Name & Scholar #) *"
            value={claimedByName}
            onChange={(e) => setClaimedByName(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setClaimTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Handover</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
