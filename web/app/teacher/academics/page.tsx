'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, Share2, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { ALL_SCHOOL_SUBJECTS } from '@/lib/constants';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { AttachmentList, HomeworkAttachmentPicker } from '@/components/ui/HomeworkAttachmentPicker';

interface HomeworkItem {
  id: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  attachmentUrls?: string[];
}

interface LessonPlanItem {
  id: string;
  className: string;
  section: string;
  subject: string;
  topic: string;
  startDate: string;
  endDate: string;
  noOfPeriods: number;
}

interface DiaryItem {
  id: string;
  date: string;
  className: string;
  section: string;
  subject: string;
  topicTaught: string;
  status: string;
}

interface NoteItem {
  id: string;
  className: string;
  subject: string;
  chapter: string;
  topic: string;
  description?: string;
}

interface GeneratedQuiz {
  title: string;
  questions: { id: string; question: string; options: string[]; correctOptionIndex: number; marks: number }[];
}

export default function TeacherAcademicsPage() {
  const { activeSchool, isRoleFeatureEnabled } = useAuth();
  const showHw = isRoleFeatureEnabled('TEACHER', 'academics', 'assignHomework', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_homework',
  });
  const showPlans = isRoleFeatureEnabled('TEACHER', 'academics', 'lessonPlans', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_lesson_plans',
  });
  const showNotes = isRoleFeatureEnabled('TEACHER', 'academics', 'chapterNotes', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_notes',
  });
  const showHwAttachments = isRoleFeatureEnabled('TEACHER', 'academics', 'homeworkAttachments', {
    schoolModuleKey: 'academics',
    schoolFeatureKey: 'tab_acad_homework',
  });
  const [staffId, setStaffId] = useState('');
  const [classes, setClasses] = useState<{ className: string; section: string }[]>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlanItem[]>([]);
  const [diaries, setDiaries] = useState<DiaryItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [tab, setTab] = useState<'hw' | 'plans' | 'notes'>('hw');

  const [hwForm, setHwForm] = useState({
    subject: 'Mathematics',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    attachmentUrls: [] as string[],
  });
  const [cwForm, setCwForm] = useState({ subject: 'Mathematics', topicTaught: '', activity: '' });
  const [planForm, setPlanForm] = useState({
    subject: 'Mathematics',
    topic: '',
    description: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
    noOfPeriods: 4,
  });
  const [noteForm, setNoteForm] = useState({ subject: 'Mathematics', chapter: '', topic: '', description: '' });
  const [quizTopic, setQuizTopic] = useState('');
  const [quizPreview, setQuizPreview] = useState<GeneratedQuiz | null>(null);
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [ov, hwRes, lpRes, dRes, nRes] = await Promise.all([
      apiFetch<{ staff?: { id: string }; assignedClasses: { className: string; section: string }[] }>('/teacher/overview', {
        schoolId: activeSchool.id,
      }),
      apiFetch<{ homework: HomeworkItem[] }>('/academics/homework', { schoolId: activeSchool.id }),
      apiFetch<{ lessonPlans: LessonPlanItem[] }>('/academics/lesson-plans', { schoolId: activeSchool.id }),
      apiFetch<{ diaries: DiaryItem[] }>('/academics/diaries', { schoolId: activeSchool.id }),
      apiFetch<{ notes: NoteItem[] }>('/academics/notes', { schoolId: activeSchool.id }),
    ]);
    if (ov.staff?.id) setStaffId(ov.staff.id);
    setClasses(ov.assignedClasses);
    setHomework(hwRes.homework);
    setLessonPlans(lpRes.lessonPlans);
    setDiaries(dRes.diaries);
    setNotes(nRes.notes);
    if (ov.assignedClasses[0] && !selectedKey) {
      setSelectedKey(`${ov.assignedClasses[0].className}|${ov.assignedClasses[0].section}`);
    }
  }, [activeSchool?.id, selectedKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [cls, sec] = selectedKey.split('|');

  const handleAssignHw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cls || !sec || !activeSchool?.id) return;
    await apiFetch('/academics/homework', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        className: cls,
        section: sec,
        ...hwForm,
        assignDate: new Date().toISOString().slice(0, 10),
      }),
    });
    setHwForm({ ...hwForm, title: '', description: '', attachmentUrls: [] });
    setMsg(`Homework posted to Class ${cls}-${sec}.`);
    loadData();
  };

  const handleLogClasswork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cls || !sec || !activeSchool?.id) return;
    await apiFetch('/academics/classwork', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({ className: cls, section: sec, ...cwForm }),
    });
    setCwForm({ ...cwForm, topicTaught: '', activity: '' });
    setMsg(`Classwork saved for Class ${cls}-${sec}.`);
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cls || !sec || !staffId || !activeSchool?.id) return;
    await apiFetch('/academics/lesson-plans', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        staffId,
        className: cls,
        section: sec,
        ...planForm,
        noOfPeriods: Number(planForm.noOfPeriods),
      }),
    });
    setPlanForm({ ...planForm, topic: '', description: '' });
    setMsg(`Lesson plan saved for Class ${cls}-${sec}.`);
    loadData();
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cls || !activeSchool?.id) return;
    await apiFetch('/academics/notes', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({ className: cls, section: sec, ...noteForm }),
    });
    setNoteForm({ ...noteForm, chapter: '', topic: '', description: '' });
    setMsg(`Chapter note published for Class ${cls}.`);
    loadData();
  };

  const handleGenerateQuiz = async () => {
    if (!cls || !quizTopic.trim() || !activeSchool?.id) return;
    const res = await apiFetch<{ preview: GeneratedQuiz }>('/ai/generate-quiz', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        className: cls,
        subject: hwForm.subject,
        topic: quizTopic,
        count: 4,
        mode: 'QUIZ',
      }),
    });
    setQuizPreview(res.preview);
  };

  const handlePublishQuiz = async () => {
    if (!cls || !quizPreview || !activeSchool?.id) return;
    const today = new Date().toISOString().slice(0, 10);
    await apiFetch('/exams/online', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        title: quizPreview.title,
        className: cls,
        subject: hwForm.subject,
        date: today,
        startTime: '09:00 AM',
        endTime: '05:00 PM',
        durationMinutes: 20,
        totalMarks: quizPreview.questions.reduce((s, q) => s + q.marks, 0),
        questions: quizPreview.questions,
      }),
    });
    setQuizPreview(null);
    setQuizTopic('');
    setMsg(`Published MCQ Quiz for Class ${cls}.`);
  };

  const classHomework = homework.filter((h) => h.className === cls && h.section === sec);
  const whatsappText = encodeURIComponent(
    `Class ${cls}-${sec} Homework Digest:\n` +
      classHomework
        .slice(0, 4)
        .map((h) => `• ${h.subject}: ${h.title} (Due ${h.dueDate})`)
        .join('\n')
  );

  return (
    <div>
      <PageHeader
        title="Homework, Lesson Plans, Notes & Quiz Builder"
        description="Assign class tasks, publish study notes, log lesson plans, and generate online MCQ quizzes."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              {classes.map((c) => (
                <option key={`${c.className}|${c.section}`} value={`${c.className}|${c.section}`}>
                  Class {c.className}-{c.section}
                </option>
              ))}
            </select>
            {classHomework.length > 0 && (
              <a
                href={`https://wa.me/?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
              >
                <Share2 className="w-3.5 h-3.5" /> WhatsApp Digest
              </a>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap gap-1.5 mb-5 border-b border-slate-200 pb-2">
        {[
          { key: 'hw', label: 'Homework, Classwork & Quiz', visible: showHw },
          { key: 'plans', label: 'Lesson Plans & Teacher Diary', visible: showPlans },
          { key: 'notes', label: 'Chapter Notes', visible: showNotes },
        ]
          .filter((t) => t.visible)
          .map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              tab === t.key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-xs font-medium text-emerald-800">
          {msg}
        </Card>
      )}

      {tab === 'hw' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-blue-700" /> Post Class Homework
              </h2>
              <form onSubmit={handleAssignHw} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={hwForm.subject}
                    onChange={(e) => setHwForm({ ...hwForm, subject: e.target.value })}
                    className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
                  >
                    {ALL_SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input
                    type="date"
                    value={hwForm.dueDate}
                    onChange={(e) => setHwForm({ ...hwForm, dueDate: e.target.value })}
                    className="px-3 py-2 rounded-md border border-slate-300 text-xs"
                  />
                </div>
                <input
                  required
                  placeholder="Homework Title *"
                  value={hwForm.title}
                  onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Instructions & page numbers..."
                  value={hwForm.description}
                  onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
                {showHwAttachments && (
                  <HomeworkAttachmentPicker
                    schoolId={activeSchool?.id}
                    value={hwForm.attachmentUrls}
                    onChange={(urls) => setHwForm({ ...hwForm, attachmentUrls: urls })}
                  />
                )}
                <Button type="submit">Post Homework</Button>
              </form>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Log Today&apos;s Classwork</h2>
              <form onSubmit={handleLogClasswork} className="space-y-3">
                <select
                  value={cwForm.subject}
                  onChange={(e) => setCwForm({ ...cwForm, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
                >
                  {ALL_SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  required
                  placeholder="Topic Covered *"
                  value={cwForm.topicTaught}
                  onChange={(e) => setCwForm({ ...cwForm, topicTaught: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
                <input
                  required
                  placeholder="Classroom Activity / Exercise *"
                  value={cwForm.activity}
                  onChange={(e) => setCwForm({ ...cwForm, activity: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
                <Button type="submit" variant="outline">Save Classwork Log</Button>
              </form>
            </Card>
          </div>

          <Card className="p-5 mb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-700" /> Quiz &amp; Worksheet Builder (Class {cls})
              </h2>
              <div className="flex gap-2">
                <input
                  value={quizTopic}
                  onChange={(e) => setQuizTopic(e.target.value)}
                  placeholder="Topic (e.g. Triangles / Fractions)"
                  className="px-3 py-1.5 rounded-md border border-slate-300 text-xs"
                />
                <Button size="sm" variant="outline" onClick={handleGenerateQuiz} disabled={!quizTopic.trim()}>
                  Generate Preview
                </Button>
              </div>
            </div>
            {quizPreview && (
              <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{quizPreview.title}</span>
                  <Button size="sm" onClick={handlePublishQuiz}>Publish Online Quiz</Button>
                </div>
                {quizPreview.questions.map((q, idx) => (
                  <p key={q.id} className="text-slate-700">
                    {idx + 1}. {q.question} <Badge variant="default">{q.marks}m</Badge>
                  </p>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Posted Homework (Class {cls}-{sec})
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {classHomework.length === 0 ? (
                <p className="text-slate-500 py-4">No homework posted for this section.</p>
              ) : (
                classHomework.map((h) => (
                  <div key={h.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{h.title}</p>
                      <p className="text-slate-500">{h.description}</p>
                      <AttachmentList urls={h.attachmentUrls} />
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <Badge variant="info">{h.subject}</Badge>
                      <p className="text-[11px] text-slate-400 mt-1">Due {h.dueDate}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}

      {tab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Create Weekly Lesson Plan</h2>
            <form onSubmit={handleCreatePlan} className="space-y-3 mb-4">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={planForm.subject}
                  onChange={(e) => setPlanForm({ ...planForm, subject: e.target.value })}
                  className="px-3 py-2 rounded border border-slate-300 bg-white"
                >
                  {ALL_SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={planForm.noOfPeriods}
                  onChange={(e) => setPlanForm({ ...planForm, noOfPeriods: Number(e.target.value) })}
                  className="px-3 py-2 rounded border border-slate-300"
                />
              </div>
              <input
                required
                placeholder="Chapter / Lesson Topic *"
                value={planForm.topic}
                onChange={(e) => setPlanForm({ ...planForm, topic: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <textarea
                required
                rows={2}
                placeholder="Teaching objectives & methodology..."
                value={planForm.description}
                onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit">Save Lesson Plan</Button>
            </form>
            <div className="divide-y divide-slate-100">
              {lessonPlans.map((lp) => (
                <div key={lp.id} className="py-2 flex justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{lp.topic}</p>
                    <p className="text-slate-500">{lp.className}-{lp.section} • {lp.subject}</p>
                  </div>
                  <Badge variant="info">{lp.noOfPeriods} periods</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Teacher Diary Verification Log</h2>
            <div className="divide-y divide-slate-100">
              {diaries.length === 0 ? (
                <p className="text-slate-500">No diary entries logged yet.</p>
              ) : (
                diaries.map((d) => (
                  <div key={d.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-slate-900">{d.topicTaught}</p>
                      <p className="text-slate-500">{d.date} • {d.className}-{d.section} ({d.subject})</p>
                    </div>
                    <Badge variant={d.status === 'VERIFIED' ? 'success' : 'warning'}>{d.status}</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Publish Chapter Note (Class {cls})</h2>
            <form onSubmit={handleCreateNote} className="space-y-3">
              <select
                value={noteForm.subject}
                onChange={(e) => setNoteForm({ ...noteForm, subject: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
              >
                {ALL_SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input
                required
                placeholder="Chapter (e.g. Chapter 4) *"
                value={noteForm.chapter}
                onChange={(e) => setNoteForm({ ...noteForm, chapter: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <input
                required
                placeholder="Topic Title *"
                value={noteForm.topic}
                onChange={(e) => setNoteForm({ ...noteForm, topic: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <textarea
                rows={3}
                placeholder="Summary / key formulas..."
                value={noteForm.description}
                onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit">Publish Note</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Published Notes</h2>
            <div className="divide-y divide-slate-100">
              {notes.map((n) => (
                <div key={n.id} className="py-2.5">
                  <Badge variant="purple">{n.className} • {n.subject} • {n.chapter}</Badge>
                  <p className="font-semibold text-slate-900 mt-1">{n.topic}</p>
                  {n.description && <p className="text-slate-600 mt-0.5">{n.description}</p>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
