'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Bus, MapPin, Fuel, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from '../_tabs';

interface BusRouteItem {
  id: string;
  busNumber: string;
  routeNumber: string;
  routeName: string;
  driverName: string;
  driverPhone: string;
  currentLat: number;
  currentLng: number;
  speedKmH: number;
  stops: { stopName: string; pickupTime: string; dropTime: string }[];
  _count: { students: number };
}

export default function TransportPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showDriverGps = isFeatureEnabled('transport', 'driverLiveGps', true);
  const [routes, setRoutes] = useState<BusRouteItem[]>([]);
  const [logs, setLogs] = useState<{ id: string; busRouteId: string; logType: string; date: string; amount: number; liters?: number; notes?: string }[]>([]);
  const [logForm, setLogForm] = useState({ busRouteId: '', logType: 'DIESEL' as 'DIESEL' | 'SERVICE', amount: 3500, liters: 38, notes: '' });
  const [driverRouteId, setDriverRouteId] = useState<string | null>(null);
  const [driverForm, setDriverForm] = useState({ fullName: '', phone: '', password: '' });
  const [driverMsg, setDriverMsg] = useState('');

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverRouteId || !activeSchool?.id) return;
    await apiFetch(`/operations/transport/${driverRouteId}/driver`, {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify(driverForm),
    });
    setDriverMsg(`Driver login created for ${driverForm.phone}. They can sign in with their phone number.`);
    setDriverRouteId(null);
    setDriverForm({ fullName: '', phone: '', password: '' });
  };

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [rRes, lRes] = await Promise.all([
      apiFetch<{ routes: BusRouteItem[] }>('/operations/transport', { schoolId: activeSchool.id }),
      apiFetch<{ logs: typeof logs }>('/principal/vehicle-logs', { schoolId: activeSchool.id }),
    ]);
    setRoutes(rRes.routes);
    setLogs(lRes.logs);
    if (rRes.routes[0] && !logForm.busRouteId) {
      setLogForm((prev) => ({ ...prev, busRouteId: rRes.routes[0].id }));
    }
  }, [activeSchool?.id, logForm.busRouteId]);

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logForm.busRouteId || !activeSchool?.id) return;
    await apiFetch('/principal/vehicle-logs', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        ...logForm,
        amount: Number(logForm.amount),
        liters: logForm.liters ? Number(logForm.liters) : undefined,
      }),
    });
    setLogForm({ ...logForm, notes: '' });
    loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="School Bus Routes & GPS Fleet"
        description="Monitor bus stops, driver details, and live GPS coordinates."
      />
      <SectionTabs tabs={OPS_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {routes.map((r) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                  <Bus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {r.routeNumber}: {r.routeName}
                  </h4>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {r.busNumber} • {r._count.students} Students
                  </p>
                </div>
              </div>
              <Badge variant="success">{r.speedKmH} km/h</Badge>
            </div>

            <div className="mt-3 p-2.5 rounded bg-slate-50 border border-slate-200 text-xs space-y-1 tabular-nums">
              <p><strong>Driver:</strong> {r.driverName} ({r.driverPhone})</p>
              <p className="flex items-center gap-1 font-mono text-blue-700">
                <MapPin className="w-3.5 h-3.5" /> {r.currentLat.toFixed(4)}, {r.currentLng.toFixed(4)}
              </p>
              {showDriverGps && (
                <button
                  type="button"
                  onClick={() => {
                    setDriverRouteId(r.id);
                    setDriverForm({ fullName: r.driverName, phone: r.driverPhone, password: '' });
                    setDriverMsg('');
                  }}
                  className="mt-1.5 px-2.5 py-1 rounded bg-[#06285B] text-white text-[11px] font-semibold"
                >
                  Setup / Reset Driver Login
                </button>
              )}
            </div>

            <div className="mt-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase text-slate-400">Stops</p>
              {r.stops.map((st, idx) => (
                <div key={idx} className="flex justify-between text-xs text-slate-600 tabular-nums">
                  <span>{st.stopName}</span>
                  <span className="font-mono text-slate-500">{st.pickupTime} / {st.dropTime}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {driverMsg && (
        <Card className="p-3 mt-4 bg-emerald-50 border-emerald-200 text-emerald-800 text-xs font-medium">
          {driverMsg}
        </Card>
      )}

      {driverRouteId && (
        <Card className="p-4 mt-4 text-xs border-blue-200 bg-blue-50/40">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Create / Reset Driver Mobile Login</h3>
          <form onSubmit={handleCreateDriver} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              required
              placeholder="Driver Full Name"
              value={driverForm.fullName}
              onChange={(e) => setDriverForm({ ...driverForm, fullName: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
            />
            <input
              required
              placeholder="Driver Phone Number"
              value={driverForm.phone}
              onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
            />
            <input
              required
              minLength={6}
              type="password"
              placeholder="Temporary Password (6+ chars)"
              value={driverForm.password}
              onChange={(e) => setDriverForm({ ...driverForm, password: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm">Save Login</Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => setDriverRouteId(null)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="p-5 mt-5 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
          <Fuel className="w-4 h-4 text-amber-700" /> Bus Diesel &amp; Service Logbook
        </h2>
        <form onSubmit={handleAddLog} className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4">
          <select
            value={logForm.busRouteId}
            onChange={(e) => setLogForm({ ...logForm, busRouteId: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
          >
            {routes.map((r) => <option key={r.id} value={r.id}>{r.routeNumber} ({r.busNumber})</option>)}
          </select>
          <select
            value={logForm.logType}
            onChange={(e) => setLogForm({ ...logForm, logType: e.target.value as 'DIESEL' | 'SERVICE' })}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
          >
            <option value="DIESEL">DIESEL</option>
            <option value="SERVICE">SERVICE / REPAIR</option>
          </select>
          <input
            type="number"
            required
            placeholder="Amount ₹"
            value={logForm.amount}
            onChange={(e) => setLogForm({ ...logForm, amount: Number(e.target.value) })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <input
            placeholder="Notes / Odometer..."
            value={logForm.notes}
            onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <Button type="submit" size="sm"><Plus className="w-3.5 h-3.5" /> Add Log</Button>
        </form>
        <div className="divide-y divide-slate-100 tabular-nums">
          {logs.map((l) => (
            <div key={l.id} className="py-2 flex justify-between items-center">
              <span>
                <Badge variant={l.logType === 'DIESEL' ? 'info' : 'warning'}>{l.logType}</Badge>{' '}
                <span className="ml-1.5 text-slate-700">{l.date} {l.notes ? `• ${l.notes}` : ''}</span>
              </span>
              <span className="font-semibold text-slate-900">₹{l.amount.toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
