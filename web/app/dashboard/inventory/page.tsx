'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minStock: number;
}

interface InventoryIndent {
  id: string;
  itemName: string;
  quantity: number;
  requestedBy: string;
  status: string;
}

export default function InventoryPage() {
  const { activeSchool } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [indents, setIndents] = useState<InventoryIndent[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Uniforms & Books', quantity: 50, unit: 'pcs', minStock: 10 });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ items: InventoryItem[]; indents: InventoryIndent[] }>('/principal/inventory', {
      schoolId: activeSchool.id,
    });
    setItems(res.items);
    setIndents(res.indents);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/inventory', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...form, quantity: Number(form.quantity), minStock: Number(form.minStock) }),
    });
    setOpenAdd(false);
    setForm({ name: '', category: 'Uniforms & Books', quantity: 50, unit: 'pcs', minStock: 10 });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="School Store & Inventory"
        description="Track uniforms, textbooks, lab kits, stationery, and department stock indents."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Stock Item
          </Button>
        }
      />

      <Card className="overflow-hidden mb-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">In Stock</th>
                <th className="px-4 py-3 text-right">Reorder Level</th>
                <th className="px-4 py-3">Stock Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No store items added.</td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{it.name}</td>
                    <td className="px-4 py-3 text-slate-600">{it.category}</td>
                    <td className="px-4 py-3 text-right font-semibold">{it.quantity} {it.unit}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{it.minStock} {it.unit}</td>
                    <td className="px-4 py-3">
                      <Badge variant={it.quantity <= it.minStock ? 'danger' : 'success'}>
                        {it.quantity <= it.minStock ? 'LOW STOCK' : 'IN STOCK'}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {indents.length > 0 && (
        <Card className="p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-3">
            Department Indents
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {indents.map((ind) => (
              <div key={ind.id} className="py-2 flex items-center justify-between">
                <span>
                  <span className="font-semibold text-slate-900">{ind.itemName}</span> ({ind.quantity}) — {ind.requestedBy}
                </span>
                <Badge variant="info">{ind.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Inventory Item">
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            required
            placeholder="Item Name (e.g. Class 9th Science Lab Manual) *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Category *"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              required
              placeholder="Qty"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <input
              required
              placeholder="Unit (pcs/sets)"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <input
              type="number"
              required
              placeholder="Min Stock"
              value={form.minStock}
              onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
              className="px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Add Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
