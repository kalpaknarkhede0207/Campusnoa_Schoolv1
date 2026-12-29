import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  clearAuthStorage,
  getStoredSchoolId,
  getStoredStudentId,
  getStoredToken,
  setStoredSchoolId,
  setStoredStudentId,
  setStoredToken,
} from './api';
import { COLORS } from '../theme';

export interface SchoolTemplateConfig {
  scholarNoLabel?: string;
  planName?: string;
  licensedModules?: Record<string, boolean>;
  enabledAppRoles?: {
    SCHOOL_ADMIN?: boolean;
    TEACHER?: boolean;
    PARENT?: boolean;
    DRIVER?: boolean;
  };
  enabledSubFeatures?: Record<string, Record<string, boolean>>;
  staffCheckInWindow?: {
    enabled?: boolean;
    startTime?: string;
    endTime?: string;
  };
  welcomeBannerUrl?: string | null;
  welcomeSubtitle?: string;
  customMenuLabels?: Record<string, string>;
  roleModuleAccess?: Record<string, Record<string, boolean>>;
  allowPrincipalAttendanceMarking?: boolean;
  [key: string]: unknown;
}

export interface SchoolTenant {
  id: string;
  name: string;
  code: string;
  tagline?: string | null;
  address: string;
  city: string;
  state: string;
  session: string;
  board: string;
  logoUrl?: string | null;
  primaryColor: string;
  secondaryColor?: string | null;
  accentColor?: string | null;
  enabledModules?: Record<string, boolean> | null;
  templateConfig?: SchoolTemplateConfig | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  schoolId: string | null;
  staffId?: string | null;
  studentId?: string | null;
}

export interface BrandColors {
  primary: string;
  teal: string;
  blue: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  activeSchool: SchoolTenant | null;
  activeStudentId: string | null;
  loading: boolean;
  brand: BrandColors;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  selectStudent: (studentId: string) => Promise<void>;
  refreshSchool: () => Promise<void>;
  isModuleEnabled: (moduleKey?: string, role?: string) => boolean;
  isFeatureEnabled: (moduleKey: string, featureKey: string, defaultValue?: boolean) => boolean;
  getLabel: (key: string, fallback: string) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeSchool, setActiveSchool] = useState<SchoolTenant | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      const token = await getStoredToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const meRes = await apiFetch<{ user: AuthUser }>('/auth/me');
      setUser(meRes.user);

      const savedStu = await getStoredStudentId();
      if (savedStu) setActiveStudentId(savedStu);
      else if (meRes.user.studentId) {
        setActiveStudentId(meRes.user.studentId);
        await setStoredStudentId(meRes.user.studentId);
      }

      const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools');
      const savedSchoolId = await getStoredSchoolId();
      const picked =
        schoolsRes.schools.find((s) => s.id === savedSchoolId) ||
        schoolsRes.schools[0] ||
        null;
      setActiveSchool(picked);
      if (picked) await setStoredSchoolId(picked.id);
    } catch {
      await clearAuthStorage();
      setUser(null);
      setActiveSchool(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (identifier: string, password: string): Promise<AuthUser> => {
    const res = await apiFetch<{
      token: string;
      user: AuthUser & { school?: SchoolTenant };
    }>('/auth/login', {
      method: 'POST',
      token: null,
      schoolId: null,
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });

    await setStoredToken(res.token);
    setUser(res.user);

    if (res.user.studentId) {
      setActiveStudentId(res.user.studentId);
      await setStoredStudentId(res.user.studentId);
    } else {
      setActiveStudentId(null);
    }

    const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools', {
      token: res.token,
    });
    const picked = res.user.school || schoolsRes.schools[0] || null;
    setActiveSchool(picked);
    if (picked) await setStoredSchoolId(picked.id);

    return res.user;
  };

  const logout = async () => {
    await clearAuthStorage();
    setUser(null);
    setActiveSchool(null);
    setActiveStudentId(null);
  };

  const selectStudent = async (studentId: string) => {
    setActiveStudentId(studentId);
    await setStoredStudentId(studentId);
  };

  const refreshSchool = async () => {
    if (!user) return;
    const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools');
    const picked =
      schoolsRes.schools.find((s) => s.id === activeSchool?.id) ||
      schoolsRes.schools[0] ||
      null;
    setActiveSchool(picked);
  };

  const isModuleEnabled = useCallback(
    (moduleKey?: string, role?: string) => {
      if (!moduleKey) return true;
      const licensed = activeSchool?.templateConfig?.licensedModules;
      if (licensed && typeof licensed === 'object' && licensed[moduleKey] === false) return false;
      const flags = activeSchool?.enabledModules;
      if (flags && typeof flags === 'object' && flags[moduleKey] === false) return false;
      if (role) {
        const roleFlags = activeSchool?.templateConfig?.roleModuleAccess;
        if (roleFlags && typeof roleFlags === 'object' && roleFlags[role]?.[moduleKey] === false) {
          return false;
        }
      }
      return true;
    },
    [activeSchool]
  );

  const isFeatureEnabled = useCallback(
    (moduleKey: string, featureKey: string, defaultValue = true) => {
      if (!isModuleEnabled(moduleKey)) return false;
      const subMap = activeSchool?.templateConfig?.enabledSubFeatures;
      const val = subMap?.[moduleKey]?.[featureKey];
      if (typeof val === 'boolean') return val;
      return defaultValue;
    },
    [activeSchool, isModuleEnabled]
  );

  const getLabel = useCallback(
    (key: string, fallback: string) => {
      const cfg = activeSchool?.templateConfig;
      const val = cfg && typeof cfg === 'object' ? cfg[key] : undefined;
      return typeof val === 'string' && val.trim() ? val.trim() : fallback;
    },
    [activeSchool]
  );

  const brand: BrandColors = {
    primary: activeSchool?.primaryColor || COLORS.navy,
    teal: activeSchool?.secondaryColor || COLORS.teal,
    blue: activeSchool?.accentColor || COLORS.blue,
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        activeSchool,
        activeStudentId,
        loading,
        brand,
        login,
        logout,
        selectStudent,
        refreshSchool,
        isModuleEnabled,
        isFeatureEnabled,
        getLabel,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
