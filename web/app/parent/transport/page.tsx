'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bus, Phone } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';

interface TransportData {
  student: {
    busStopName?: string;
    busRoute: {
      routeNumber: string;
      routeName: string;
      busNumber: string;
      driverName: string;
      driverPhone: string;
      isOnline: boolean;
      currentLat?: number;
      currentLng?: number;
      speedKmH?: number;
      lastUpdated?: string;
      stops: { name?: string; stopName?: string; pickupTime: string }[];
    } | null;
  };
  busBoardings: { id: string; action?: string; eventType?: string; stopName: string; loggedAt: string }[];
}

export default function ParentTransportPage() {
  const { activeSchool, activeStudentId, isRoleFeatureEnabled } = useAuth();
  const showLiveMap = isRoleFeatureEnabled('PARENT', 'transport', 'busLiveGps', {
    schoolModuleKey: 'transport',
    schoolFeatureKey: 'parentLiveBusMap',
  });
  const [data, setData] = useState<TransportData | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<TransportData>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const route = data?.student?.busRoute;
  const hasCoords = typeof route?.currentLat === 'number' && typeof route?.currentLng === 'number';
  const mapUrl = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${route!.currentLng! - 0.015}%2C${route!.currentLat! - 0.01}%2C${route!.currentLng! + 0.015}%2C${route!.currentLat! + 0.01}&layer=mapnik&marker=${route!.currentLat!}%2C${route!.currentLng!}`
    : '';

  return (
    <div>
      <PageHeader
        title="School Bus Route, Driver Contact & GPS"
        description="Assigned bus stop schedule, live GPS status, and boarding/alighting alerts."
      />

      {!route ? (
        <Card className="p-6 text-xs text-slate-500">
          This child is registered as a Day Scholar (school bus transport not opted).
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Bus className="w-4 h-4 text-blue-700" /> {route.routeNumber} — {route.routeName}
              </h2>
              <Badge variant={route.isOnline ? 'success' : 'default'}>
                {route.isOnline ? 'GPS ONLINE' : 'OFFLINE'}
              </Badge>
            </div>
            <p className="text-slate-600 mb-2">
              Bus Number: <span className="font-mono font-semibold text-slate-900">{route.busNumber}</span> • Stop: {data?.student.busStopName || 'Assigned Stop'}
            </p>
            <p className="text-slate-600 mb-4 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" /> Driver: {route.driverName} ({route.driverPhone})
            </p>
            {showLiveMap && hasCoords && (
              <div className="mb-4 rounded-lg overflow-hidden border border-slate-200">
                <iframe
                  title="Live Bus Location"
                  src={mapUrl}
                  className="w-full h-56 border-0"
                  loading="lazy"
                />
                <div className="px-3 py-2 bg-slate-50 flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                  <span>Speed: <strong>{route.speedKmH ?? 0} km/h</strong></span>
                  <span>
                    {route.lastUpdated
                      ? `Updated ${new Date(route.lastUpdated).toLocaleTimeString()}`
                      : 'Auto-refreshes every 15s'}
                  </span>
                </div>
              </div>
            )}
            {route.stops && route.stops.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-1.5">
                {route.stops.map((s, idx) => (
                  <div key={idx} className="flex justify-between tabular-nums">
                    <span className="font-medium text-slate-800">{s.stopName || s.name}</span>
                    <span className="text-slate-500">{s.pickupTime}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Boarding &amp; Alighting Alerts</h2>
            {data?.busBoardings.length ? (
              <div className="divide-y divide-slate-100 tabular-nums">
                {data.busBoardings.map((b) => (
                  <div key={b.id} className="py-2 flex justify-between">
                    <span>{b.stopName}</span>
                    <Badge variant="info">{b.action || b.eventType}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No boarding logs recorded today.</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
