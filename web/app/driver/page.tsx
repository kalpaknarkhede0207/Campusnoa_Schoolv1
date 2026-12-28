'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bus, LogOut, MapPin, Navigation, Play, Square, Users } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card } from '@/components/ui/Primitives';

interface DriverStudent {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  busStopName?: string | null;
  fatherMobile?: string | null;
}

interface DriverRouteData {
  route: {
    id: string;
    busNumber: string;
    routeNumber: string;
    routeName: string;
    driverName: string;
    driverPhone: string;
    currentLat: number;
    currentLng: number;
    speedKmH: number;
    isOnline: boolean;
    lastUpdated: string;
    students: DriverStudent[];
  };
  todayLogs: { id: string; studentId: string; action: string; tripType: string; loggedAt: string }[];
}

export default function DriverPortalPage() {
  const { user, activeSchool, logout } = useAuth();
  const [data, setData] = useState<DriverRouteData | null>(null);
  const [error, setError] = useState('');
  const [tripActive, setTripActive] = useState(false);
  const [lastPing, setLastPing] = useState<string>('');
  const [coords, setCoords] = useState<{ lat: number; lng: number; speed: number } | null>(null);
  const watchRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);

  const loadRoute = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<DriverRouteData>('/driver/route', { schoolId: activeSchool.id });
      setData(res);
      setTripActive(res.route.isOnline);
      setCoords({ lat: res.route.currentLat, lng: res.route.currentLng, speed: res.route.speedKmH });
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load assigned bus route.');
    }
  }, [activeSchool?.id]);

  useEffect(() => {
    loadRoute();
  }, [loadRoute]);

  const stopGpsWatch = useCallback(() => {
    if (watchRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  const startGpsWatch = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('GPS location is not supported by this browser.');
      return;
    }
    stopGpsWatch();
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const speedKmH = pos.coords.speed ? Math.max(0, Math.round(pos.coords.speed * 3.6)) : 0;
        setCoords({ lat, lng, speed: speedKmH });

        const now = Date.now();
        if (now - lastSentRef.current >= 10000) {
          lastSentRef.current = now;
          try {
            await apiFetch('/driver/location', {
              method: 'POST',
              schoolId: activeSchool?.id,
              body: JSON.stringify({ lat, lng, speedKmH }),
            });
            setLastPing(new Date().toLocaleTimeString());
          } catch {
            // Silent retry on next watch tick
          }
        }
      },
      (geoErr) => {
        setError(`GPS error: ${geoErr.message}. Enable Location permission on your phone.`);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }, [activeSchool?.id, stopGpsWatch]);

  useEffect(() => {
    return () => stopGpsWatch();
  }, [stopGpsWatch]);

  const toggleTrip = async () => {
    const nextState = !tripActive;
    await apiFetch('/driver/trip-status', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ isOnline: nextState }),
    });
    setTripActive(nextState);
    if (nextState) {
      lastSentRef.current = 0;
      startGpsWatch();
    } else {
      stopGpsWatch();
    }
  };

  const logBoarding = async (st: DriverStudent, action: 'BOARDED' | 'DROPPED') => {
    await apiFetch('/driver/boarding', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({
        studentId: st.id,
        tripType: action === 'BOARDED' ? 'PICKUP' : 'DROP',
        action,
        stopName: st.busStopName || 'Assigned Stop',
      }),
    });
    loadRoute();
  };

  const latestByStudent = new Map<string, string>();
  if (data?.todayLogs) {
    for (const l of data.todayLogs) {
      if (!latestByStudent.has(l.studentId)) {
        latestByStudent.set(l.studentId, l.action);
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <div className="bg-[#06285B] text-white px-4 py-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">Driver GPS Console</p>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Bus className="w-5 h-5" /> {data?.route.routeNumber || 'Loading...'}
          </h1>
          <p className="text-xs text-slate-300">{user?.fullName}</p>
        </div>
        <button
          onClick={logout}
          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-4">
        {error && (
          <Card className="p-3 bg-rose-50 border-rose-200 text-rose-700 text-xs">{error}</Card>
        )}

        {data && (
          <>
            <Card className="p-5 text-center space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">{data.route.routeName}</span>
                <Badge variant={tripActive ? 'success' : 'default'}>
                  {tripActive ? 'LIVE TRIP ON' : 'TRIP STOPPED'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">Bus: <strong className="text-slate-900">{data.route.busNumber}</strong></p>

              <Button
                onClick={toggleTrip}
                className={`w-full py-4 text-base font-bold justify-center rounded-xl ${
                  tripActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#009B72] hover:bg-emerald-700'
                }`}
              >
                {tripActive ? (
                  <><Square className="w-5 h-5 mr-2" /> End Trip &amp; Stop GPS</>
                ) : (
                  <><Play className="w-5 h-5 mr-2" /> Start Trip &amp; Share Live GPS</>
                )}
              </Button>

              {coords && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between tabular-nums">
                  <span className="flex items-center gap-1.5 font-mono text-blue-700">
                    <MapPin className="w-3.5 h-3.5" /> {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    <Navigation className="w-3.5 h-3.5 text-emerald-600" /> {coords.speed} km/h
                  </span>
                </div>
              )}
              {lastPing && (
                <p className="text-[11px] text-emerald-700">Last live GPS ping sent at {lastPing}</p>
              )}
            </Card>

            <Card className="p-4">
              <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-700" /> Students on Route ({data.route.students.length})
              </h2>
              <div className="divide-y divide-slate-100">
                {data.route.students.map((st) => {
                  const status = latestByStudent.get(st.id);
                  return (
                    <div key={st.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {st.firstName} {st.lastName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {st.className}-{st.section} • {st.busStopName || 'Main Stop'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {status && <Badge variant={status === 'BOARDED' ? 'success' : 'info'}>{status}</Badge>}
                        <button
                          onClick={() => logBoarding(st, 'BOARDED')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                        >
                          Board
                        </button>
                        <button
                          onClick={() => logBoarding(st, 'DROPPED')}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold"
                        >
                          Drop
                        </button>
                      </div>
                    </div>
                  );
                })}
                {data.route.students.length === 0 && (
                  <p className="text-xs text-slate-500 py-3">No students assigned to this route yet.</p>
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
