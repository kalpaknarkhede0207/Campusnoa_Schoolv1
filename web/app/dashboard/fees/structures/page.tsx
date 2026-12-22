'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Copy, Edit2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { FEE_TABS } from '../_tabs';

interface FeeStructure {
  id: string;
  className: string;
  session: string;
  installmentName: string;
  dueDate: string;
  totalFee: number;
  lateFeePerDay?: number;
  graceDays?: number;
  heads: { name: string; amount: number }[];
}

export default function FeeStructuresPage() {
  const { activeSchool } = useAuth();
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [openModal, setOpenModal] = useState(false);
  const [openCopy, setOpenCopy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const [form, setForm] = useState({
    className: 'Nursery',
    session: '2026-2027',
    installmentName: 'Annual Tuition Package',
    dueDate: '2026-09-30',
    lateFeePerDay: 20,
    graceDays: 7,
    heads: [
      { name: 'Tuition Fee', amount: 12000 },
      { name: 'Activity & Lab Fee', amount: 3000 },
    ],
  });

  const [copyForm, setCopyForm] = useState({
    fromSession: '2026-2027',
    toSession: '2027-2028',
    incrementPct: 5,
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ structures: FeeStructure[] }>('/fees/structures', {
      schoolId: activeSchool.id,
    });
    setStructures(res.structures);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      className: 'Nursery',
      session: activeSchool?.session || '2026-2027',
      installmentName: 'Annual Tuition Package',
      dueDate: '2026-09-30',
      lateFeePerDay: 20,
      graceDays: 7,
      heads: [
        { name: 'Tuition Fee', amount: 12000 },
        { name: 'Activity & Lab Fee', amount: 3000 },
      ],
    });
    setOpenModal(true);
  };

  const openEdit = (st: FeeStructure) => {
    setEditingId(st.id);
    setForm({
      className: st.className,
      session: st.session,
      installmentName: st.installmentName,
      dueDate: st.dueDate,
      lateFeePerDay: st.lateFeePerDay || 0,
      graceDays: st.graceDays || 0,
      heads: st.heads.length > 0 ? st.heads : [{ name: 'Tuition Fee', amount: st.totalFee }],
    });
    setOpenModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      lateFeePerDay: Number(form.lateFeePerDay),
      graceDays: Number(form.graceDays),
      heads: form.heads.filter((h) => h.name.trim() && Number(h.amount) > 0).map((h) => ({ name: h.name.trim(), amount: Number(h.amount) })),
    };
    if (editingId) {
      await apiFetch(`/fees/structures/${editingId}`, {
        method: 'PUT',
        schoolId: activeSchool?.id,
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch('/fees/structures', {
        method: 'POST',
        schoolId: activeSchool?.id,
        body: JSON.stringify(payload),
      });
    }
    setOpenModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/fees/structures/${id}`, { method: 'DELETE', schoolId: activeSchool?.id });
    loadData();
  };

  const handleCopySession = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ copiedCount: number }>('/fees/structures/copy-session', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...copyForm, incrementPct: Number(copyForm.incrementPct) }),
    });
    setOpenCopy(false);
    setMsg(`Copied ${res.copiedCount} fee structures to session ${copyForm.toSession}.`);
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Fee Structures (Nursery - 10th)"
        description="Class-wise annual fee heads, late-fee rules, and session rollover copy."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpenCopy(true)}>
              <Copy className="w-3.5 h-3.5" /> Copy Session
            </Button>
            <Button onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" /> Add Fee Structure
            </Button>
          </div>
        }
      />
      <SectionTabs tabs={FEE_TABS} />

      {msg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-sm text-emerald-800 font-medium">
          {msg}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {structures.map((st) => (
          <Card key={st.id} className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="info">Class {st.className}</Badge>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 tabular-nums">Due {st.dueDate}</span>
                <button onClick={() => openEdit(st)} className="text-slate-400 hover:text-blue-700" title="Edit">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleDelete(st.id)} className="text-slate-400 hover:text-rose-600" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <h3 className="text-base font-semibold text-slate-900">{st.installmentName}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Session {st.session}
              {st.lateFeePerDay ? ` • Late Fee ₹${st.lateFeePerDay}/day` : ''}
            </p>
            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-sm tabular-nums">
              {st.heads.map((h) => (
                <div key={h.name} className="flex justify-between text-slate-600">
                  <span>{h.name}</span>
                  <span>₹{h.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold text-slate-900 border-t border-slate-200 pt-1.5">
                <span>Total Package</span>
                <span>₹{st.totalFee.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title={editingId ? 'Edit Fee Structure' : 'Create Fee Structure'}>
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className="px-3 py-2 rounded border border-slate-300 bg-white">
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input required placeholder="Session" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Package / Installment Name *" value={form.installmentName} onChange={(e) => setForm({ ...form, installmentName: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
            <input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Late Fee / Day (₹)</label>
              <input type="number" min={0} value={form.lateFeePerDay} onChange={(e) => setForm({ ...form, lateFeePerDay: Number(e.target.value) })} className="w-full px-3 py-2 rounded border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Grace Days</label>
              <input type="number" min={0} value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: Number(e.target.value) })} className="w-full px-3 py-2 rounded border border-slate-300" />
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-700">Fee Heads</span>
              <button
                type="button"
                onClick={() => setForm({ ...form, heads: [...form.heads, { name: '', amount: 1000 }] })}
                className="text-xs text-blue-700 font-medium hover:underline"
              >
                + Add Head
              </button>
            </div>
            {form.heads.map((h, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  required
                  placeholder="Head Name"
                  value={h.name}
                  onChange={(e) => {
                    const next = [...form.heads];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setForm({ ...form, heads: next });
                  }}
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300"
                />
                <input
                  type="number"
                  required
                  min={1}
                  value={h.amount}
                  onChange={(e) => {
                    const next = [...form.heads];
                    next[idx] = { ...next[idx], amount: Number(e.target.value) };
                    setForm({ ...form, heads: next });
                  }}
                  className="w-28 px-2.5 py-1.5 rounded border border-slate-300"
                />
                {form.heads.length > 1 && (
                  <button type="button" onClick={() => setForm({ ...form, heads: form.heads.filter((_, i) => i !== idx) })} className="text-rose-600 text-xs">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <Button type="submit" className="w-full">Save Fee Structure</Button>
        </form>
      </Modal>

      <Modal open={openCopy} onClose={() => setOpenCopy(false)} title="Copy Fee Structures to New Session">
        <form onSubmit={handleCopySession} className="space-y-3 text-sm">
          <input required placeholder="From Session (e.g. 2026-2027)" value={copyForm.fromSession} onChange={(e) => setCopyForm({ ...copyForm, fromSession: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
          <input required placeholder="To Session (e.g. 2027-2028)" value={copyForm.toSession} onChange={(e) => setCopyForm({ ...copyForm, toSession: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
          <div>
            <label className="block text-xs text-slate-500 mb-1">Annual Fee Increment (%)</label>
            <input type="number" value={copyForm.incrementPct} onChange={(e) => setCopyForm({ ...copyForm, incrementPct: Number(e.target.value) })} className="w-full px-3 py-2 rounded border border-slate-300" />
          </div>
          <Button type="submit" className="w-full">Copy All Class Packages</Button>
        </form>
      </Modal>
    </div>
  );
}
