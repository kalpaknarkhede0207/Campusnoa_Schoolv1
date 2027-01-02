'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch } from './api';

export interface SchoolDocumentSettings {
  receiptShowLogo?: boolean;
  receiptShowGst?: boolean;
  receiptShowCashierSignature?: boolean;
  idCardOrientation?: 'LANDSCAPE' | 'PORTRAIT';
  idCardShowLogo?: boolean;
  idCardShowBloodGroup?: boolean;
  idCardShowFatherMobile?: boolean;
  signatureLeft?: string;
  signatureMiddle?: string;
  signatureRight?: string;
}

export interface FeeReminderConfig {
  enabled?: boolean;
  daysBeforeDue?: number;
  remindOnDueDate?: boolean;
  repeatEveryDays?: number;
  reminderTemplate?: string;
  ackTemplate?: string;
}

export interface SchoolTemplateConfig {
  scholarNoLabel?: string;
  receiptPrefix?: string;
  footerNote?: string;
  showPoweredBy?: boolean;
  allowPrincipalAttendanceMarking?: boolean;
  planName?: string;
  licensedModules?: Record<string, boolean>;
  enabledSubFeatures?: Record<string, boolean>;
  feeReminderConfig?: FeeReminderConfig;
  enabledAppRoles?: {
    SCHOOL_ADMIN?: boolean;
    TEACHER?: boolean;
    PARENT?: boolean;
    DRIVER?: boolean;
  };
  staffCheckInWindow?: {
    enabled?: boolean;
    startTime?: string;
    endTime?: string;
  };
  welcomeBannerUrl?: string | null;
  welcomeSubtitle?: string;
  customMenuLabels?: Record<string, string>;
  documentSettings?: SchoolDocumentSettings;
  enabledClasses?: string[];
  roleModuleAccess?: Record<string, Record<string, boolean>>;
  roleSubFeatures?: Record<'TEACHER' | 'PARENT', Record<string, Record<string, boolean>>>;
  teacherDelegatedModules?: Record<string, boolean>;
  upiId?: string;
  upiPayeeName?: string;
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
  pincode: string;
  contactNumber: string;
  whatsappNumber?: string | null;
  email: string;
  website?: string | null;
  logoUrl?: string | null;
  primaryColor: string;
  secondaryColor?: string | null;
  accentColor?: string | null;
  sidebarColor?: string | null;
  stampUrl?: string | null;
  principalSignatureUrl?: string | null;
  enabledModules?: Record<string, boolean> | null;
  templateConfig?: SchoolTemplateConfig | null;
  templatePreset?: string | null;
  session: string;
  board: string;
  affiliationNo?: string;
  geoFenceLat?: number;
  geoFenceLng?: number;
  geoFenceRadiusMeters: number;
  subscriptionTier: string;
  isActive: boolean;
  _count?: { students: number; staff: number; busRoutes: number };
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  schoolId: string | null;
  staffId?: string | null;
  studentId?: string | null;
  siblingGroupCode?: string | null;
}

export function getHomePathForRole(role?: string | null): string {
  switch (role) {
    case 'TEACHER':
      return '/teacher';
    case 'PARENT':
      return '/parent';
    case 'DRIVER':
      return '/driver';
    default:
      return '/dashboard';
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  schools: SchoolTenant[];
  activeSchool: SchoolTenant | null;
  activeStudentId: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  selectSchool: (schoolId: string) => void;
  selectStudent: (studentId: string) => void;
  refreshSchools: () => Promise<void>;
  isModuleEnabled: (moduleKey?: string, role?: string) => boolean;
  isFeatureEnabled: (moduleKey: string, featureKey: string, defaultValue?: boolean) => boolean;
  isRoleFeatureEnabled: (
    role: 'TEACHER' | 'PARENT',
    moduleKey: string,
    featureKey: string,
    options?: { schoolModuleKey?: string; schoolFeatureKey?: string; defaultValue?: boolean }
  ) => boolean;
  isTeacherDelegated: (delegationKey: string) => boolean;
  isModuleLicensed: (moduleKey?: string) => boolean;
  isRoleEnabledInApp: (role: string) => boolean;
  getLabel: (key: string, fallback: string) => string;
  getMenuLabel: (href: string, fallback: string) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [schools, setSchools] = useState<SchoolTenant[]>([]);
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('campusnoa_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const meRes = await apiFetch<{ user: AuthUser }>('/auth/me');
      setUser(meRes.user);

      const savedStudentId = localStorage.getItem('campusnoa_student_id');
      if (savedStudentId) {
        setActiveStudentId(savedStudentId);
      } else if (meRes.user.studentId) {
        setActiveStudentId(meRes.user.studentId);
        localStorage.setItem('campusnoa_student_id', meRes.user.studentId);
      }

      const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools');
      setSchools(schoolsRes.schools);

      const savedSchoolId = localStorage.getItem('campusnoa_school_id');
      const validSaved = schoolsRes.schools.find((s) => s.id === savedSchoolId);
      const fallback = validSaved || schoolsRes.schools[0] || null;
      if (fallback) {
        setActiveSchoolId(fallback.id);
        localStorage.setItem('campusnoa_school_id', fallback.id);
      }
    } catch {
      localStorage.removeItem('campusnoa_token');
      localStorage.removeItem('campusnoa_school_id');
      localStorage.removeItem('campusnoa_student_id');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (identifier: string, password: string) => {
    const res = await apiFetch<{
      token: string;
      user: AuthUser & { school?: SchoolTenant };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });

    localStorage.setItem('campusnoa_token', res.token);
    setUser(res.user);

    if (res.user.studentId) {
      setActiveStudentId(res.user.studentId);
      localStorage.setItem('campusnoa_student_id', res.user.studentId);
    } else {
      localStorage.removeItem('campusnoa_student_id');
      setActiveStudentId(null);
    }

    const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools', {
      token: res.token,
    });
    setSchools(schoolsRes.schools);

    const defaultSchool = res.user.school || schoolsRes.schools[0] || null;
    if (defaultSchool) {
      setActiveSchoolId(defaultSchool.id);
      localStorage.setItem('campusnoa_school_id', defaultSchool.id);
    }

    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('campusnoa_token');
    localStorage.removeItem('campusnoa_school_id');
    localStorage.removeItem('campusnoa_student_id');
    setUser(null);
    setSchools([]);
    setActiveSchoolId(null);
    setActiveStudentId(null);
  };

  const selectSchool = (schoolId: string) => {
    setActiveSchoolId(schoolId);
    localStorage.setItem('campusnoa_school_id', schoolId);
  };

  const selectStudent = (studentId: string) => {
    setActiveStudentId(studentId);
    localStorage.setItem('campusnoa_student_id', studentId);
  };

  const refreshSchools = async () => {
    const schoolsRes = await apiFetch<{ schools: SchoolTenant[] }>('/schools');
    setSchools(schoolsRes.schools);
  };

  const activeSchool = schools.find((s) => s.id === activeSchoolId) || schools[0] || null;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', activeSchool?.primaryColor || '#06285B');
    root.style.setProperty('--brand-secondary', activeSchool?.secondaryColor || '#009B72');
    root.style.setProperty('--brand-accent', activeSchool?.accentColor || '#0066CC');
    root.style.setProperty('--brand-sidebar', activeSchool?.sidebarColor || activeSchool?.primaryColor || '#06285B');
  }, [activeSchool]);

  const isModuleLicensed = useCallback(
    (moduleKey?: string) => {
      if (!moduleKey) return true;
      const licensed = activeSchool?.templateConfig?.licensedModules;
      if (licensed && typeof licensed === 'object' && licensed[moduleKey] === false) {
        return false;
      }
      return true;
    },
    [activeSchool]
  );

  const isRoleEnabledInApp = useCallback(
    (role: string) => {
      if (role === 'SUPER_ADMIN') return true;
      const appRoles = activeSchool?.templateConfig?.enabledAppRoles;
      if (!appRoles || typeof appRoles !== 'object') return true;
      const key =
        role === 'ACCOUNTANT' || role === 'STAFF'
          ? 'SCHOOL_ADMIN'
          : (role as 'SCHOOL_ADMIN' | 'TEACHER' | 'PARENT');
      return appRoles[key] !== false;
    },
    [activeSchool]
  );

  const isModuleEnabled = useCallback(
    (moduleKey?: string, role?: string) => {
      if (!moduleKey) return true;
      if (!isModuleLicensed(moduleKey)) return false;
      const flags = activeSchool?.enabledModules;
      if (flags && typeof flags === 'object' && flags[moduleKey] === false) {
        return false;
      }
      if (role) {
        const roleFlags = activeSchool?.templateConfig?.roleModuleAccess;
        if (roleFlags && typeof roleFlags === 'object' && roleFlags[role]?.[moduleKey] === false) {
          return false;
        }
      }
      return true;
    },
    [activeSchool, isModuleLicensed]
  );

  const isFeatureEnabled = useCallback(
    (moduleKey: string, featureKey: string, defaultValue = true) => {
      if (!isModuleEnabled(moduleKey)) return false;
      const sub = activeSchool?.templateConfig?.enabledSubFeatures;
      if (sub && typeof sub === 'object' && typeof sub[featureKey] === 'boolean') {
        return sub[featureKey];
      }
      return defaultValue;
    },
    [activeSchool, isModuleEnabled]
  );

  const isRoleFeatureEnabled = useCallback(
    (
      role: 'TEACHER' | 'PARENT',
      moduleKey: string,
      featureKey: string,
      options?: { schoolModuleKey?: string; schoolFeatureKey?: string; defaultValue?: boolean }
    ) => {
      const defaultValue = options?.defaultValue ?? true;
      // 1. Smart cascade: if disabled at school/Principal level, hide for Teacher/Parent automatically
      if (options?.schoolModuleKey && !isModuleEnabled(options.schoolModuleKey)) {
        return false;
      }
      if (options?.schoolModuleKey && options?.schoolFeatureKey) {
        if (!isFeatureEnabled(options.schoolModuleKey, options.schoolFeatureKey, true)) {
          return false;
        }
      }
      // 2. Role-level module toggle
      const roleMods = activeSchool?.templateConfig?.roleModuleAccess;
      if (roleMods && typeof roleMods === 'object' && roleMods[role]?.[moduleKey] === false) {
        return false;
      }
      // 3. Role-level inner feature toggle
      const roleSub = activeSchool?.templateConfig?.roleSubFeatures?.[role]?.[moduleKey];
      if (roleSub && typeof roleSub === 'object' && typeof roleSub[featureKey] === 'boolean') {
        return roleSub[featureKey];
      }
      return defaultValue;
    },
    [activeSchool, isModuleEnabled, isFeatureEnabled]
  );

  const isTeacherDelegated = useCallback(
    (delegationKey: string) => {
      const delegated = activeSchool?.templateConfig?.teacherDelegatedModules;
      if (delegated && typeof delegated === 'object' && delegated[delegationKey] === true) {
        return true;
      }
      return false;
    },
    [activeSchool]
  );

  const getLabel = useCallback(
    (key: string, fallback: string) => {
      const cfg = activeSchool?.templateConfig;
      const val = cfg && typeof cfg === 'object' ? cfg[key] : undefined;
      return typeof val === 'string' && val.trim() ? val.trim() : fallback;
    },
    [activeSchool]
  );

  const getMenuLabel = useCallback(
    (href: string, fallback: string) => {
      const labels = activeSchool?.templateConfig?.customMenuLabels;
      const val = labels && typeof labels === 'object' ? labels[href] : undefined;
      return typeof val === 'string' && val.trim() ? val.trim() : fallback;
    },
    [activeSchool]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        schools,
        activeSchool,
        activeStudentId,
        loading,
        login,
        logout,
        selectSchool,
        selectStudent,
        refreshSchools,
        isModuleEnabled,
        isFeatureEnabled,
        isRoleFeatureEnabled,
        isTeacherDelegated,
        isModuleLicensed,
        isRoleEnabledInApp,
        getLabel,
        getMenuLabel,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
