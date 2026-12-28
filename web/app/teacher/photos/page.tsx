'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Lock, Trash2, Upload } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface AssignedStudent {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
}

interface UploadedPhoto {
  id: string;
  eventTitle: string;
  eventDate: string;
  caption?: string;
  imageData: string;
  tags: {
    id: string;
    student: AssignedStudent;
  }[];
}

interface CompressedImage {
  blob: Blob;
  previewUrl: string;
}

function compressImage(file: File): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const previewUrl = canvas.toDataURL('image/jpeg', 0.78);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Image compression failed'));
            resolve({ blob, previewUrl });
          },
          'image/jpeg',
          0.78
        );
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function TeacherEventPhotosPage() {
  const { activeSchool } = useAuth();
  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [eventTitle, setEventTitle] = useState('Annual Day Function');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [stRes, phRes] = await Promise.all([
      apiFetch<{ students: AssignedStudent[] }>('/teacher/students', { schoolId: activeSchool.id }),
      apiFetch<{ photos: UploadedPhoto[] }>('/teacher/event-photos', { schoolId: activeSchool.id }),
    ]);
    setStudents(stRes.students);
    setPhotos(phRes.photos);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setImageData(compressed.previewUrl);
    setImageBlob(compressed.blob);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageData || selectedIds.length === 0) return;
    setSaving(true);
    setMsg('');
    try {
      let storageKey: string | undefined;
      let sizeBytes: number | undefined;

      if (imageBlob) {
        const presign = await apiFetch<
          { mode: 'r2'; uploadUrl: string; storageKey: string; expiresIn: number } | { mode: 'inline' }
        >('/storage/presign-upload', {
          method: 'POST',
          schoolId: activeSchool?.id,
          body: JSON.stringify({
            folder: 'events',
            contentType: 'image/jpeg',
            sizeBytes: imageBlob.size,
          }),
        });

        if (presign.mode === 'r2') {
          const putRes = await fetch(presign.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'image/jpeg' },
            body: imageBlob,
          });
          if (!putRes.ok) {
            throw new Error(`Cloud storage upload failed (${putRes.status})`);
          }
          storageKey = presign.storageKey;
          sizeBytes = imageBlob.size;
        }
      }

      await apiFetch('/teacher/event-photos', {
        method: 'POST',
        schoolId: activeSchool?.id,
        body: JSON.stringify({
          eventTitle,
          eventDate,
          caption: caption || undefined,
          ...(storageKey
            ? { storageKey, sizeBytes }
            : { imageData }),
          studentIds: selectedIds,
        }),
      });
      setImageData('');
      setImageBlob(null);
      setCaption('');
      setSelectedIds([]);
      setMsg('Photo uploaded privately. Only the tagged student(s) parents can view this photograph.');
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/teacher/event-photos/${id}`, { method: 'DELETE', schoolId: activeSchool?.id });
    loadData();
  };

  const filteredStudents = students.filter((s) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    return (
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
      s.scholarNo.toLowerCase().includes(q) ||
      `${s.className}-${s.section}`.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Private Event & Function Photos"
        description="Upload school event photographs directly to tagged students' parents—never shared in open group chats."
      />

      <Card className="p-4 mb-5 bg-emerald-50/70 border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900">
        <Lock className="w-4 h-4 text-[#009B72] shrink-0" />
        <span>
          <strong>Parent Privacy Protected:</strong> Only parents of the student(s) you check below will see this photo in their Child Photos tab.
        </span>
      </Card>

      {msg && (
        <Card className="p-3 mb-4 bg-blue-50 border-blue-200 text-sm font-medium text-[#06285B]">
          {msg}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#0066CC]" /> Upload Event Photo &amp; Tag Students
          </h2>
          <form onSubmit={handleUpload} className="space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Event / Function Name *"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded border border-slate-300"
              />
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="px-3 py-2 rounded border border-slate-300"
              />
            </div>

            <input
              placeholder="Caption (e.g. Cultural Dance Performance, Prize Distribution)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300"
            />

            <div className="border border-dashed border-slate-300 rounded-lg p-4 bg-slate-50">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">
                Select Event Photograph (JPEG / PNG)
              </label>
              <input type="file" accept="image/*" onChange={handleFileChange} className="text-xs" />
              {imageData && (
                <div className="mt-3">
                  <img src={imageData} alt="Preview" className="max-h-48 rounded border border-slate-200 object-contain" />
                </div>
              )}
            </div>

            <Button type="submit" disabled={saving || !imageData || selectedIds.length === 0}>
              <Camera className="w-4 h-4" />
              {saving ? 'Uploading...' : `Share Privately with ${selectedIds.length} Tagged Student(s)`}
            </Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-2">
            Tag Students in Photo ({selectedIds.length} selected)
          </h2>
          <input
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Filter your class students..."
            className="w-full px-3 py-1.5 rounded border border-slate-300 text-xs mb-3"
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
            {filteredStudents.map((s) => {
              const checked = selectedIds.includes(s.id);
              return (
                <label key={s.id} className="py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 px-1 rounded">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                        )
                      }
                    />
                    <span className="font-medium text-slate-900 truncate">
                      {s.firstName} {s.lastName}
                    </span>
                  </div>
                  <Badge variant="info">{s.className}-{s.section}</Badge>
                </label>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Uploaded Event Photos ({photos.length})</h2>
        {photos.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No event photos uploaded by you yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {photos.map((p) => (
              <Card key={p.id} className="overflow-hidden border-slate-200">
                <img src={p.imageData} alt={p.eventTitle} className="w-full h-44 object-cover bg-slate-100" />
                <div className="p-3.5 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{p.eventTitle}</p>
                      <p className="text-slate-500">{p.eventDate}</p>
                    </div>
                    <button onClick={() => handleDelete(p.id)} className="text-slate-400 hover:text-rose-600 p-1" title="Delete photo">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {p.caption && <p className="text-slate-600">{p.caption}</p>}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.tags.map((t) => (
                      <Badge key={t.id} variant="success">
                        {t.student.firstName} {t.student.lastName} ({t.student.className}-{t.student.section})
                      </Badge>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
