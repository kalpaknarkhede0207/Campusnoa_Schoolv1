import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../config';

const TOKEN_KEY = 'campusnoa_token';
const SCHOOL_KEY = 'campusnoa_school_id';
const STUDENT_KEY = 'campusnoa_student_id';

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}
export async function setStoredToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}
export async function getStoredSchoolId(): Promise<string | null> {
  return SecureStore.getItemAsync(SCHOOL_KEY);
}
export async function setStoredSchoolId(id: string): Promise<void> {
  await SecureStore.setItemAsync(SCHOOL_KEY, id);
}
export async function getStoredStudentId(): Promise<string | null> {
  return SecureStore.getItemAsync(STUDENT_KEY);
}
export async function setStoredStudentId(id: string): Promise<void> {
  await SecureStore.setItemAsync(STUDENT_KEY, id);
}
export async function clearAuthStorage(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(SCHOOL_KEY),
    SecureStore.deleteItemAsync(STUDENT_KEY),
  ]);
}

interface FetchOptions extends RequestInit {
  token?: string | null;
  schoolId?: string | null;
}

export async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  const token = opts.token !== undefined ? opts.token : await getStoredToken();
  const schoolId = opts.schoolId !== undefined ? opts.schoolId : await getStoredSchoolId();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (schoolId) headers['x-school-id'] = schoolId;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...opts,
    headers,
  });

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = data as { error?: string; message?: string } | null;
    throw new Error(errObj?.error || errObj?.message || `Request failed (${res.status})`);
  }

  return data as T;
}
