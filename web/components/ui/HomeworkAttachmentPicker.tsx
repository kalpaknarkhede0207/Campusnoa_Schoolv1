'use client';

import React, { useRef, useState } from 'react';
import { ExternalLink, FileText, Image as ImageIcon, Loader2, Paperclip, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';

const MAX_FILES = 5;
const MAX_R2_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_INLINE_PDF_BYTES = 1.5 * 1024 * 1024; // 1.5 MB inline safety cap

function compressImageToDataUrl(file: File, maxWidth = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function isPdfAttachment(url: string): boolean {
  return url.startsWith('data:application/pdf') || /\.pdf(\?|$)/i.test(url);
}

function attachmentLabel(url: string, index: number): string {
  if (isPdfAttachment(url)) return `PDF Document ${index + 1}`;
  return `Image ${index + 1}`;
}

export function HomeworkAttachmentPicker({
  schoolId,
  value,
  onChange,
}: {
  schoolId?: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');

    const remaining = MAX_FILES - value.length;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_FILES} attachments allowed per homework.`);
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    const added: string[] = [];

    setUploading(true);
    try {
      for (const file of files) {
        const isAllowed =
          file.type === 'application/pdf' ||
          file.type === 'image/jpeg' ||
          file.type === 'image/png' ||
          file.type === 'image/webp';
        if (!isAllowed) {
          setError(`Unsupported file "${file.name}". Use PDF, JPG, PNG, or WebP.`);
          continue;
        }
        if (file.size > MAX_R2_BYTES) {
          setError(`"${file.name}" exceeds the 5 MB limit.`);
          continue;
        }

        const presign = await apiFetch<{
          mode: 'r2' | 'inline';
          uploadUrl?: string;
          storageKey?: string;
        }>('/storage/presign-upload', {
          method: 'POST',
          schoolId,
          body: JSON.stringify({
            folder: 'homework',
            contentType: file.type,
            sizeBytes: file.size,
          }),
        });

        if (presign.mode === 'r2' && presign.uploadUrl && presign.storageKey) {
          const putRes = await fetch(presign.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': file.type },
            body: file,
          });
          if (!putRes.ok) {
            throw new Error(`Upload failed for "${file.name}".`);
          }
          added.push(`r2://${presign.storageKey}`);
        } else {
          // Inline fallback when R2 env vars aren't set yet
          if (file.type === 'application/pdf') {
            if (file.size > MAX_INLINE_PDF_BYTES) {
              setError(`"${file.name}" is over 1.5 MB. Enable Cloudflare R2 for larger PDFs.`);
              continue;
            }
            added.push(await fileToDataUrl(file));
          } else {
            added.push(await compressImageToDataUrl(file));
          }
        }
      }

      if (added.length > 0) {
        onChange([...value, ...added]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload attachment.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-[11px] font-semibold text-[#52627A]">
          Attachments (PDF or images · up to {MAX_FILES} files, 5 MB max each)
        </label>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={uploading || value.length >= MAX_FILES}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#0A66C2]/30 bg-white text-xs font-semibold text-[#0A66C2] hover:bg-blue-50 disabled:opacity-50 min-h-[36px]"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading…' : 'Attach PDF / Image'}
        </button>
      </div>

      {error && <p className="text-[11px] font-medium text-rose-700">{error}</p>}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((url, idx) => {
            const pdf = isPdfAttachment(url);
            return (
              <span
                key={`${url.slice(0, 32)}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[#F2F6F9] border border-slate-200 text-[11px] font-medium text-[#0B2545]"
              >
                {pdf ? <FileText className="w-3.5 h-3.5 text-rose-600" /> : <ImageIcon className="w-3.5 h-3.5 text-[#00735F]" />}
                <span>{attachmentLabel(url, idx)}</span>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, i) => i !== idx))}
                  aria-label="Remove attachment"
                  className="text-slate-400 hover:text-rose-600 ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AttachmentList({ urls }: { urls?: string[] | null }) {
  if (!urls || urls.length === 0) return null;
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {urls.map((url, idx) => {
        const pdf = isPdfAttachment(url);
        return (
          <a
            key={`${url.slice(0, 28)}-${idx}`}
            href={url}
            target="_blank"
            rel="noreferrer"
            download={pdf ? `homework-${idx + 1}.pdf` : `homework-image-${idx + 1}.jpg`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#F2F6F9] border border-slate-200 text-[11px] font-semibold text-[#0A66C2] hover:bg-blue-50 transition-colors"
          >
            {pdf ? <FileText className="w-3.5 h-3.5 text-rose-600" /> : <ImageIcon className="w-3.5 h-3.5 text-[#00735F]" />}
            <span>{attachmentLabel(url, idx)}</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </a>
        );
      })}
    </div>
  );
}
