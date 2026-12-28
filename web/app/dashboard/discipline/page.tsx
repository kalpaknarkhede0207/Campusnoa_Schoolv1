'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Award, Plus, ShieldAlert, Trophy } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';

interface DisciplineRow {
  id: string;
  studentId: string;
  studentName: string;
  classLabel: string;
  house: string;
  date: string;
  entryType: 'MERIT' | 'INCIDENT';
  points: number;
  category: string;
  severity: string;
  description: string;
  actionTaken?: string | null;
  escalated: boolean;
  recordedBy: string;
}

interface HouseStanding {
  house: string;
  merits: number;
  incidents: number;
  netPoints: number;
}

interface EscalatedStudent {
  studentId: string;
  studentName: string;
  classLabel: string;
  incidentCount: number;
}

export default function DisciplinePage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showHouseBoard = isFeatureEnabled('discipline', 'housePointsLeaderboard', true);
  const showEscalation = isFeatureEnabled('discipline', 'threeStrikeEscalation', true);
  const [records, setRecords] = useState<DisciplineRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<HouseStanding[]>([]);
  const [escalated, setEscalated] = useState<EscalatedStudent[]>([]);
  const [form, setForm] = useState({
    studentId: '',
    entryType: 'MERIT' as 'MERIT' | 'INCIDENT',
    category: 'Leadership & Kindness',
    severity: 'LOW' as 'LOW' | 'MEDIUM' | 'HIGH',
    points: 5,
    description: '',
    actionTaken: '',
  });
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{
      records: DisciplineRow[];
      houseLeaderboard: HouseStanding[];
      escalatedStudents: EscalatedStudent[];
    }>('/principal/discipline', { schoolId: activeSchool.id });
    setRecords(res.records);
    setLeaderboard(res.houseLeaderboard);
    setEscalated(res.escalatedStudents);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !activeSchool?.id) return;
    setMsg('');
    const res = await apiFetch<{ escalated: boolean }>('/principal/discipline', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        ...form,
        points: form.entryType === 'MERIT' ? Math.abs(Number(form.points)) : -Math.abs(Number(form.points)),
        actionTaken: form.actionTaken || undefined,
      }),
    });
    setForm({ ...form, description: '', actionTaken: '' });
    setMsg(
      res.escalated
        ? 'Incident logged. Student reached 3+ incidents and is flagged for Principal follow-up!'
        : `${form.entryType === 'MERIT' ? 'Merit (+)' : 'Incident (−)'} logged successfully.`
    );
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Behavior, Merits & House Points"
        description="Reward positive behavior, log incidents, track House Points, and catch 3-strike escalations early."
      />

      {showEscalation && escalated.length > 0 && (
        <Card className="p-4 mb-5 bg-rose-50 border-rose-200">
          <h2 className="text-sm font-semibold text-rose-800 flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-4 h-4" /> Auto-Escalated Students (3+ Incidents)
          </h2>
          <div className="flex flex-wrap gap-2">
            {escalated.map((st) => (
              <span
                key={st.studentId}
                className="px-3 py-1 rounded-full bg-white border border-rose-200 text-xs font-semibold text-rose-800"
              >
                {st.studentName} ({st.classLabel}) — {st.incidentCount} incidents
              </span>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <Card className={`p-5 ${showHouseBoard ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-700" /> Log Merit (+) or Incident (−)
          </h2>
          {msg && (
            <div className="mb-3 p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              {msg}
            </div>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <StudentPicker
                value={form.studentId}
                showClassFilter={false}
                placeholder="Search student..."
                onSelect={(id) => setForm({ ...form, studentId: id })}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, entryType: 'MERIT', category: 'Leadership & Kindness', points: 5 })}
                className={`flex-1 py-2 rounded-lg font-semibold border flex items-center justify-center gap-1 ${
                  form.entryType === 'MERIT'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                <Award className="w-3.5 h-3.5" /> Merit (+)
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, entryType: 'INCIDENT', category: 'Classroom Behavior', points: 5 })}
                className={`flex-1 py-2 rounded-lg font-semibold border flex items-center justify-center gap-1 ${
                  form.entryType === 'INCIDENT'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Incident (−)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="px-2.5 py-2 rounded border border-slate-300"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={form.points}
                onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                placeholder="Points"
                className="px-2.5 py-2 rounded border border-slate-300"
              />
            </div>
            <input
              required
              placeholder="Short description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded border border-slate-300"
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" disabled={!form.studentId}>Save Record</Button>
            </div>
          </form>
        </Card>

        {showHouseBoard && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" /> House Points Leaderboard
          </h2>
          <div className="space-y-2 text-xs">
            {leaderboard.length === 0 ? (
              <p className="text-slate-500">No house points recorded yet.</p>
            ) : (
              leaderboard.map((h, i) => (
                <div key={h.house} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">#{i + 1} {h.house}</p>
                    <p className="text-[11px] text-slate-500">+{h.merits} merits • {h.incidents} incidents</p>
                  </div>
                  <Badge variant={h.netPoints >= 0 ? 'success' : 'danger'}>
                    {h.netPoints >= 0 ? `+${h.netPoints}` : h.netPoints} pts
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
          Recent Behavior Log ({records.length})
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {records.map((r) => (
            <div key={r.id} className="p-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900 flex items-center gap-2">
                  {r.studentName} <span className="text-slate-400 font-normal">({r.classLabel} • {r.house})</span>
                  {r.escalated && <Badge variant="danger">ESCALATED</Badge>}
                </p>
                <p className="text-slate-600 mt-0.5">{r.category} — {r.description}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{r.date} • By {r.recordedBy}</p>
              </div>
              <Badge variant={r.entryType === 'MERIT' ? 'success' : 'danger'}>
                {r.points >= 0 ? `+${r.points}` : r.points} pts
              </Badge>
            </div>
          ))}
          {records.length === 0 && (
            <p className="p-6 text-center text-slate-500">No behavior entries logged yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
