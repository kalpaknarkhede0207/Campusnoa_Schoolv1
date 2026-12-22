'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Grid3X3 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from '../_tabs';

interface Room {
  id: string;
  roomNo: string;
  roomName: string;
  rows: number;
  benchesPerRow: number;
  seatsPerBench: number;
  capacity: number;
}

interface SeatingRow {
  id: string;
  examTitle: string;
  examDate: string;
  seatLabel: string;
  invigilatorName?: string;
  room: { roomNo: string; roomName: string };
  student: { scholarNo: string; examRollNo?: string; firstName: string; lastName: string; className: string; section: string };
}

export default function ExamRoomsPage() {
  const { activeSchool } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [allocations, setAllocations] = useState<SeatingRow[]>([]);
  const [roomForm, setRoomForm] = useState({ roomNo: '', roomName: '', rows: 5, benchesPerRow: 4, seatsPerBench: 2 });
  const [allocForm, setAllocForm] = useState({
    examTitle: 'Half-Yearly Examination 2026-27',
    examDate: new Date().toISOString().slice(0, 10),
    className: '10th',
    section: 'A',
    invigilatorName: 'Diksha Sharma',
  });
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [rRes, sRes] = await Promise.all([
      apiFetch<{ rooms: Room[] }>('/exams/rooms', { schoolId: activeSchool.id }),
      apiFetch<{ allocations: SeatingRow[] }>(`/exams/seating?examTitle=${encodeURIComponent(allocForm.examTitle)}`, {
        schoolId: activeSchool.id,
      }),
    ]);
    setRooms(rRes.rooms);
    setAllocations(sRes.allocations);
  }, [activeSchool?.id, allocForm.examTitle]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/exams/rooms', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({
        ...roomForm,
        rows: Number(roomForm.rows),
        benchesPerRow: Number(roomForm.benchesPerRow),
        seatsPerBench: Number(roomForm.seatsPerBench),
      }),
    });
    setRoomForm({ roomNo: '', roomName: '', rows: 5, benchesPerRow: 4, seatsPerBench: 2 });
    loadData();
  };

  const handleDeleteRoom = async (id: string) => {
    await apiFetch(`/exams/rooms/${id}`, { method: 'DELETE', schoolId: activeSchool?.id });
    loadData();
  };

  const handleAutoAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const res = await apiFetch<{ allocatedCount: number }>('/exams/seating/auto-allocate', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(allocForm),
    });
    setMsg(`Allocated ${res.allocatedCount} seats across active exam rooms.`);
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Exam Rooms & Seating Allocation"
        description="Configure exam hall layouts (rows × benches), auto-assign seats, and manage invigilator duty charts."
      />
      <SectionTabs tabs={EXAM_TABS} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Add Exam Room / Hall</h2>
          <form onSubmit={handleAddRoom} className="space-y-2.5 text-xs">
            <input required placeholder="Room No (e.g. HALL-1) *" value={roomForm.roomNo} onChange={(e) => setRoomForm({ ...roomForm, roomNo: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
            <input required placeholder="Room Name (e.g. Assembly Hall) *" value={roomForm.roomName} onChange={(e) => setRoomForm({ ...roomForm, roomName: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min={1} placeholder="Rows" value={roomForm.rows} onChange={(e) => setRoomForm({ ...roomForm, rows: Number(e.target.value) })} className="px-2.5 py-2 rounded border border-slate-300" />
              <input type="number" min={1} placeholder="Benches" value={roomForm.benchesPerRow} onChange={(e) => setRoomForm({ ...roomForm, benchesPerRow: Number(e.target.value) })} className="px-2.5 py-2 rounded border border-slate-300" />
              <input type="number" min={1} max={3} placeholder="Seats" value={roomForm.seatsPerBench} onChange={(e) => setRoomForm({ ...roomForm, seatsPerBench: Number(e.target.value) })} className="px-2.5 py-2 rounded border border-slate-300" />
            </div>
            <Button type="submit" size="sm" className="w-full"><Plus className="w-3.5 h-3.5" /> Save Room</Button>
          </form>

          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {rooms.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{r.roomNo} — {r.roomName}</p>
                  <p className="text-slate-500">{r.rows}×{r.benchesPerRow}×{r.seatsPerBench} = {r.capacity} seats</p>
                </div>
                <button onClick={() => handleDeleteRoom(r.id)} className="text-slate-400 hover:text-rose-600 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Grid3X3 className="w-4 h-4 text-blue-700" /> Auto-Allocate Student Seating &amp; Invigilator
          </h2>
          <form onSubmit={handleAutoAllocate} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-4 text-xs">
            <input required value={allocForm.examTitle} onChange={(e) => setAllocForm({ ...allocForm, examTitle: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded border border-slate-300" />
            <select value={allocForm.className} onChange={(e) => setAllocForm({ ...allocForm, className: e.target.value })} className="px-2.5 py-2 rounded border border-slate-300 bg-white">
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={allocForm.section} onChange={(e) => setAllocForm({ ...allocForm, section: e.target.value })} className="px-2.5 py-2 rounded border border-slate-300 bg-white">
              {SECTIONS.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </select>
            <Button type="submit" size="sm">Auto-Assign Seats</Button>
          </form>
          <div className="mb-3 flex items-center gap-3 text-xs">
            <input placeholder="Invigilator Name" value={allocForm.invigilatorName} onChange={(e) => setAllocForm({ ...allocForm, invigilatorName: e.target.value })} className="px-3 py-1.5 rounded border border-slate-300" />
            <input type="date" value={allocForm.examDate} onChange={(e) => setAllocForm({ ...allocForm, examDate: e.target.value })} className="px-3 py-1.5 rounded border border-slate-300" />
            {msg && <span className="font-medium text-emerald-700">{msg}</span>}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                  <th className="px-3 py-2">Room</th>
                  <th className="px-3 py-2">Seat</th>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Roll / Scholar</th>
                  <th className="px-3 py-2">Invigilator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allocations.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-medium">{a.room.roomNo}</td>
                    <td className="px-3 py-2"><Badge variant="info">{a.seatLabel}</Badge></td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{a.student.firstName} {a.student.lastName} ({a.student.className}-{a.student.section})</td>
                    <td className="px-3 py-2 font-mono">{a.student.examRollNo || a.student.scholarNo}</td>
                    <td className="px-3 py-2 text-slate-600">{a.invigilatorName || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
