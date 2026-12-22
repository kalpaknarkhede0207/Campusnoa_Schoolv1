export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export const SOCKET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

export interface ApiOptions extends RequestInit {
  schoolId?: string | null;
  studentId?: string | null;
  token?: string | null;
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const token =
    options.token ??
    (typeof window !== 'undefined' ? localStorage.getItem('campusnoa_token') : null);
  const activeSchoolId =
    options.schoolId ??
    (typeof window !== 'undefined' ? localStorage.getItem('campusnoa_school_id') : null);
  const activeStudentId =
    options.studentId ??
    (typeof window !== 'undefined' ? localStorage.getItem('campusnoa_student_id') : null);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (activeSchoolId) {
    headers['x-school-id'] = activeSchoolId;
  }
  if (activeStudentId) {
    headers['x-student-id'] = activeStudentId;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
