'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Lock,
  Menu as MenuIcon,
  MessageCircle,
  Palette,
  QrCode,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Button, Card, PageHeader } from '@/components/ui/Primitives';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';
import {
  DEFAULT_FEE_REMINDER_TEMPLATE,
  DEFAULT_PAYMENT_ACK_TEMPLATE,
  renderFeeReminderMessage,
  renderPaymentAckMessage,
} from '@/lib/whatsapp';

interface SubFeatureItem {
  key: string;
  label: string;
  description: string;
  defaultEnabled: boolean;
  kind?: 'tab' | 'policy';
  href?: string;
}

interface ModuleCatalogItem {
  key: string;
  label: string;
  description: string;
  category: string;
  defaultEnabled: boolean;
}

interface ColorPreset {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  sidebarColor: string;
}

interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  enabledModules: Record<string, boolean>;
  templateConfig: {
    scholarNoLabel: string;
    receiptPrefix: string;
    footerNote: string;
    showPoweredBy: boolean;
    enabledClasses: string[];
  };
}

interface PortalModuleItem {
  key: string;
  label: string;
  route: string;
}

type StudioTab = 'profile' | 'branding' | 'modules' | 'menus' | 'documents' | 'payments' | 'licensing';

const CUSTOMIZABLE_MENUS: Array<{ href: string; defaultLabel: string; section: string }> = [
  { href: '/dashboard', defaultLabel: 'Home', section: 'Admin Sidebar' },
  { href: '/dashboard/admissions', defaultLabel: 'Admissions & Enquiries', section: 'Admin Sidebar' },
  { href: '/dashboard/students', defaultLabel: 'Student Directory', section: 'Admin Sidebar' },
  { href: '/dashboard/staff', defaultLabel: 'Staff, Leaves & Payroll', section: 'Admin Sidebar' },
  { href: '/dashboard/attendance', defaultLabel: 'Attendance', section: 'Admin Sidebar' },
  { href: '/dashboard/academics', defaultLabel: 'Homework & Diary', section: 'Admin Sidebar' },
  { href: '/dashboard/exams', defaultLabel: 'Timetable, Exams & Cards', section: 'Admin Sidebar' },
  { href: '/dashboard/fees', defaultLabel: 'Fees & Receipts', section: 'Admin Sidebar' },
  { href: '/dashboard/communication', defaultLabel: 'Notices & Messages', section: 'Admin Sidebar' },
  { href: '/dashboard/campus-life', defaultLabel: 'Events, Live Classes & Menu', section: 'Admin Sidebar' },
  { href: '/dashboard/operations', defaultLabel: 'Gate Pass, Certificates & Bus', section: 'Admin Sidebar' },
  { href: '/dashboard/front-office', defaultLabel: 'Visitors & Lost-Found', section: 'Admin Sidebar' },
  { href: '/dashboard/discipline', defaultLabel: 'Behavior & House Points', section: 'Admin Sidebar' },
  { href: '/dashboard/inventory', defaultLabel: 'Store & Supplies', section: 'Admin Sidebar' },
  { href: '/dashboard/library', defaultLabel: 'Library', section: 'Admin Sidebar' },
  { href: '/dashboard/compliance', defaultLabel: 'Govt. Reports & Registers', section: 'Admin Sidebar' },
  { href: '/dashboard/settings', defaultLabel: 'Users, Import & Setup', section: 'Admin Sidebar' },
];

function compressImageToDataUrl(file: File, maxWidth = 520): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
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
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function TemplateStudioPage() {
  const { user, activeSchool, refreshSchools } = useAuth();

  const [tab, setTab] = useState<StudioTab>('profile');
  const [presets, setPresets] = useState<TemplatePreset[]>([]);
  const [colorPresets, setColorPresets] = useState<ColorPreset[]>([]);
  const [moduleCatalog, setModuleCatalog] = useState<ModuleCatalogItem[]>([]);
  const [portalModules, setPortalModules] = useState<Record<string, PortalModuleItem[]>>({});
  const [roleModuleAccess, setRoleModuleAccess] = useState<Record<string, Record<string, boolean>>>({});

  // Panel A: School Profile
  const [schoolName, setSchoolName] = useState('');
  const [tagline, setTagline] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [board, setBoard] = useState('CBSE');
  const [affiliationNo, setAffiliationNo] = useState('');
  const [session, setSession] = useState('2026-2027');

  // Panel B: Branding, Colors & Welcome Banner
  const [templatePreset, setTemplatePreset] = useState('FULL_K10');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [principalSignatureUrl, setPrincipalSignatureUrl] = useState<string>('');
  const [welcomeBannerUrl, setWelcomeBannerUrl] = useState<string>('');
  const [welcomeSubtitle, setWelcomeSubtitle] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState('#06285B');
  const [secondaryColor, setSecondaryColor] = useState('#009B72');
  const [accentColor, setAccentColor] = useState('#0066CC');
  const [sidebarColor, setSidebarColor] = useState('#06285B');

  // Panel C: Modules & Role Access
  const [enabledModules, setEnabledModules] = useState<Record<string, boolean>>({});
  const [allowPrincipalAttendanceMarking, setAllowPrincipalAttendanceMarking] = useState(false);
  const [checkInWindowEnabled, setCheckInWindowEnabled] = useState(false);
  const [checkInStartTime, setCheckInStartTime] = useState('07:30');
  const [checkInEndTime, setCheckInEndTime] = useState('09:30');

  // Panel F: Vendor Plan & Licensing (SUPER_ADMIN only)
  const [planName, setPlanName] = useState('Full Campus ERP');
  const [licensedModules, setLicensedModules] = useState<Record<string, boolean>>({});
  const [enabledAppRoles, setEnabledAppRoles] = useState<{
    SCHOOL_ADMIN: boolean;
    TEACHER: boolean;
    PARENT: boolean;
    DRIVER: boolean;
  }>({ SCHOOL_ADMIN: true, TEACHER: true, PARENT: true, DRIVER: true });

  // Panel D: Custom Menu Labels
  const [customMenuLabels, setCustomMenuLabels] = useState<Record<string, string>>({});

  // Panel E: Document & Print Studio
  const [scholarNoLabel, setScholarNoLabel] = useState('Roll No.');
  const [receiptPrefix, setReceiptPrefix] = useState('REC/2026-27/');
  const [footerNote, setFooterNote] = useState('Thank you for trusting our institution.');
  const [showPoweredBy, setShowPoweredBy] = useState(true);
  const [receiptShowLogo, setReceiptShowLogo] = useState(true);
  const [receiptShowGst, setReceiptShowGst] = useState(false);
  const [receiptShowCashierSignature, setReceiptShowCashierSignature] = useState(true);
  const [idCardOrientation, setIdCardOrientation] = useState<'LANDSCAPE' | 'PORTRAIT'>('LANDSCAPE');
  const [idCardShowLogo, setIdCardShowLogo] = useState(true);
  const [idCardShowBloodGroup, setIdCardShowBloodGroup] = useState(true);
  const [idCardShowFatherMobile, setIdCardShowFatherMobile] = useState(true);
  const [signatureLeft, setSignatureLeft] = useState('Class Teacher');
  const [signatureMiddle, setSignatureMiddle] = useState('Parent / Guardian');
  const [signatureRight, setSignatureRight] = useState('Principal');

  // Panel G: UPI & Payments
  const [upiId, setUpiId] = useState('');
  const [upiPayeeName, setUpiPayeeName] = useState('');
  const [upiPreviewUrl, setUpiPreviewUrl] = useState('');

  // Inner Sub-Features & Automated WhatsApp Fee Reminder Timeline
  const [subFeatureCatalog, setSubFeatureCatalog] = useState<Record<string, SubFeatureItem[]>>({});
  const [enabledSubFeatures, setEnabledSubFeatures] = useState<Record<string, boolean>>({});
  const [expandedModuleKey, setExpandedModuleKey] = useState<string>('fees');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [daysBeforeDue, setDaysBeforeDue] = useState(7);
  const [remindOnDueDate, setRemindOnDueDate] = useState(true);
  const [repeatEveryDays, setRepeatEveryDays] = useState(7);
  const [reminderTemplate, setReminderTemplate] = useState(DEFAULT_FEE_REMINDER_TEMPLATE);
  const [ackTemplate, setAckTemplate] = useState(DEFAULT_PAYMENT_ACK_TEMPLATE);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canEdit = isSuperAdmin || user?.role === 'SCHOOL_ADMIN';

  useEffect(() => {
    apiFetch<{
      presets: TemplatePreset[];
      colorPresets: ColorPreset[];
      moduleCatalog: ModuleCatalogItem[];
      subFeatureCatalog?: Record<string, SubFeatureItem[]>;
      portalModules?: Record<string, PortalModuleItem[]>;
    }>('/schools/presets')
      .then((res) => {
        setPresets(res.presets);
        setColorPresets(res.colorPresets);
        setModuleCatalog(res.moduleCatalog);
        if (res.subFeatureCatalog) setSubFeatureCatalog(res.subFeatureCatalog);
        if (res.portalModules) setPortalModules(res.portalModules);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeSchool) return;
    setSchoolName(activeSchool.name || '');
    setTagline(activeSchool.tagline || '');
    setAddress(activeSchool.address || '');
    setCity(activeSchool.city || '');
    setStateName(activeSchool.state || '');
    setPincode(activeSchool.pincode || '');
    setContactNumber(activeSchool.contactNumber || '');
    setWhatsappNumber(activeSchool.whatsappNumber || '');
    setSchoolEmail(activeSchool.email || '');
    setWebsite(activeSchool.website || '');
    setBoard(activeSchool.board || 'CBSE');
    setAffiliationNo(activeSchool.affiliationNo || '');
    setSession(activeSchool.session || '2026-2027');

    setTemplatePreset(activeSchool.templatePreset || 'FULL_K10');
    setLogoUrl(activeSchool.logoUrl || '');
    setStampUrl(activeSchool.stampUrl || '');
    setPrincipalSignatureUrl(activeSchool.principalSignatureUrl || '');
    setPrimaryColor(activeSchool.primaryColor || '#06285B');
    setSecondaryColor(activeSchool.secondaryColor || '#009B72');
    setAccentColor(activeSchool.accentColor || '#0066CC');
    setSidebarColor(activeSchool.sidebarColor || activeSchool.primaryColor || '#06285B');

    const defaultFlags: Record<string, boolean> = {};
    for (const m of moduleCatalog) defaultFlags[m.key] = m.defaultEnabled;
    setEnabledModules({
      ...defaultFlags,
      ...(activeSchool.enabledModules || {}),
    });

    const cfg = activeSchool.templateConfig || {};
    setPlanName(typeof cfg.planName === 'string' && cfg.planName ? cfg.planName : 'Full Campus ERP');
    const savedLicensed =
      cfg.licensedModules && typeof cfg.licensedModules === 'object' ? cfg.licensedModules : {};
    const mergedLicensed: Record<string, boolean> = {};
    for (const m of moduleCatalog) {
      mergedLicensed[m.key] = savedLicensed[m.key] !== false;
    }
    setLicensedModules(mergedLicensed);
    const savedAppRoles =
      cfg.enabledAppRoles && typeof cfg.enabledAppRoles === 'object' ? cfg.enabledAppRoles : {};
    setEnabledAppRoles({
      SCHOOL_ADMIN: savedAppRoles.SCHOOL_ADMIN !== false,
      TEACHER: savedAppRoles.TEACHER !== false,
      PARENT: savedAppRoles.PARENT !== false,
      DRIVER: savedAppRoles.DRIVER !== false,
    });
    setWelcomeBannerUrl(typeof cfg.welcomeBannerUrl === 'string' ? cfg.welcomeBannerUrl : '');
    setWelcomeSubtitle(typeof cfg.welcomeSubtitle === 'string' ? cfg.welcomeSubtitle : '');
    setCustomMenuLabels(
      cfg.customMenuLabels && typeof cfg.customMenuLabels === 'object'
        ? { ...cfg.customMenuLabels }
        : {}
    );
    setScholarNoLabel(typeof cfg.scholarNoLabel === 'string' && cfg.scholarNoLabel ? cfg.scholarNoLabel : 'Roll No.');
    setReceiptPrefix(typeof cfg.receiptPrefix === 'string' && cfg.receiptPrefix ? cfg.receiptPrefix : 'REC/2026-27/');
    setFooterNote(typeof cfg.footerNote === 'string' && cfg.footerNote ? cfg.footerNote : 'Thank you for trusting our institution.');
    setShowPoweredBy(cfg.showPoweredBy !== false);
    setAllowPrincipalAttendanceMarking(cfg.allowPrincipalAttendanceMarking === true);
    const savedWin = cfg.staffCheckInWindow;
    setCheckInWindowEnabled(savedWin?.enabled === true);
    setCheckInStartTime(typeof savedWin?.startTime === 'string' && savedWin.startTime ? savedWin.startTime : '07:30');
    setCheckInEndTime(typeof savedWin?.endTime === 'string' && savedWin.endTime ? savedWin.endTime : '09:30');
    setUpiId(typeof cfg.upiId === 'string' ? cfg.upiId : '');
    setUpiPayeeName(typeof cfg.upiPayeeName === 'string' ? cfg.upiPayeeName : '');
    setEnabledSubFeatures(
      cfg.enabledSubFeatures && typeof cfg.enabledSubFeatures === 'object'
        ? { ...cfg.enabledSubFeatures }
        : {}
    );
    const frc = cfg.feeReminderConfig || {};
    setReminderEnabled(frc.enabled !== false);
    setDaysBeforeDue(typeof frc.daysBeforeDue === 'number' ? frc.daysBeforeDue : 7);
    setRemindOnDueDate(frc.remindOnDueDate !== false);
    setRepeatEveryDays(typeof frc.repeatEveryDays === 'number' ? frc.repeatEveryDays : 7);
    setReminderTemplate(
      typeof frc.reminderTemplate === 'string' && frc.reminderTemplate
        ? frc.reminderTemplate
        : DEFAULT_FEE_REMINDER_TEMPLATE
    );
    setAckTemplate(
      typeof frc.ackTemplate === 'string' && frc.ackTemplate
        ? frc.ackTemplate
        : DEFAULT_PAYMENT_ACK_TEMPLATE
    );

    const ds = cfg.documentSettings || {};
    setReceiptShowLogo(ds.receiptShowLogo !== false);
    setReceiptShowGst(ds.receiptShowGst === true);
    setReceiptShowCashierSignature(ds.receiptShowCashierSignature !== false);
    setIdCardOrientation(ds.idCardOrientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE');
    setIdCardShowLogo(ds.idCardShowLogo !== false);
    setIdCardShowBloodGroup(ds.idCardShowBloodGroup !== false);
    setIdCardShowFatherMobile(ds.idCardShowFatherMobile !== false);
    setSignatureLeft(typeof ds.signatureLeft === 'string' && ds.signatureLeft ? ds.signatureLeft : 'Class Teacher');
    setSignatureMiddle(typeof ds.signatureMiddle === 'string' && ds.signatureMiddle ? ds.signatureMiddle : 'Parent / Guardian');
    setSignatureRight(typeof ds.signatureRight === 'string' && ds.signatureRight ? ds.signatureRight : 'Principal');

    const mergedRoleAccess: Record<string, Record<string, boolean>> = {};
    const savedRoleAccess =
      cfg.roleModuleAccess && typeof cfg.roleModuleAccess === 'object' ? cfg.roleModuleAccess : {};
    for (const [role, items] of Object.entries(portalModules)) {
      mergedRoleAccess[role] = {};
      for (const item of items) {
        mergedRoleAccess[role][item.key] = savedRoleAccess[role]?.[item.key] !== false;
      }
    }
    setRoleModuleAccess(mergedRoleAccess);
  }, [activeSchool, moduleCatalog, portalModules]);

  const groupedModules = useMemo(() => {
    const groups: Record<string, ModuleCatalogItem[]> = {};
    for (const item of moduleCatalog) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [moduleCatalog]);

  const enabledCount = useMemo(() => {
    if (moduleCatalog.length === 0) return 0;
    return moduleCatalog.filter((m) => licensedModules[m.key] !== false && enabledModules[m.key] !== false).length;
  }, [moduleCatalog, enabledModules, licensedModules]);

  const licensedCount = useMemo(() => {
    if (moduleCatalog.length === 0) return 0;
    return moduleCatalog.filter((m) => licensedModules[m.key] !== false).length;
  }, [moduleCatalog, licensedModules]);

  const applyPreset = (preset: TemplatePreset) => {
    setTemplatePreset(preset.id);
    setEnabledModules((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(preset.enabledModules)) {
        next[k] = licensedModules[k] === false ? false : v;
      }
      return next;
    });
    setScholarNoLabel(preset.templateConfig.scholarNoLabel);
    setReceiptPrefix(preset.templateConfig.receiptPrefix);
    setFooterNote(preset.templateConfig.footerNote);
    setShowPoweredBy(preset.templateConfig.showPoweredBy);
    setStatusMsg({ type: 'ok', text: `Applied "${preset.name}" preset — click Save Template to persist.` });
  };

  const applyColorPreset = (cp: ColorPreset) => {
    setPrimaryColor(cp.primaryColor);
    setSecondaryColor(cp.secondaryColor);
    setAccentColor(cp.accentColor);
    setSidebarColor(cp.sidebarColor);
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxWidth = 520
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, maxWidth);
      setter(dataUrl);
      setStatusMsg(null);
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Image upload failed' });
    }
  };

  const handleResetDefault = () => {
    setLogoUrl('');
    setStampUrl('');
    setPrincipalSignatureUrl('');
    setWelcomeBannerUrl('');
    setWelcomeSubtitle('');
    setPrimaryColor('#06285B');
    setSecondaryColor('#009B72');
    setAccentColor('#0066CC');
    setSidebarColor('#06285B');
    setTemplatePreset('FULL_K10');
    const full: Record<string, boolean> = {};
    for (const m of moduleCatalog) full[m.key] = true;
    setEnabledModules(full);
    const fullRoles: Record<string, Record<string, boolean>> = {};
    for (const [role, items] of Object.entries(portalModules)) {
      fullRoles[role] = {};
      for (const item of items) fullRoles[role][item.key] = true;
    }
    setRoleModuleAccess(fullRoles);
    setCustomMenuLabels({});
    setScholarNoLabel('Roll No.');
    setReceiptPrefix('REC/2026-27/');
    setFooterNote('Thank you for trusting our institution.');
    setShowPoweredBy(true);
    setAllowPrincipalAttendanceMarking(false);
    setReceiptShowLogo(true);
    setReceiptShowGst(false);
    setReceiptShowCashierSignature(true);
    setIdCardOrientation('LANDSCAPE');
    setIdCardShowLogo(true);
    setIdCardShowBloodGroup(true);
    setIdCardShowFatherMobile(true);
    setSignatureLeft('Class Teacher');
    setSignatureMiddle('Parent / Guardian');
    setSignatureRight('Principal');
    setStatusMsg({ type: 'ok', text: 'Reset to CampusNoa defaults — click Save Template to apply.' });
  };

  const isValidUpiId = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim());

  useEffect(() => {
    let cancelled = false;
    if (!isValidUpiId) {
      setUpiPreviewUrl('');
      return;
    }
    const pn = encodeURIComponent((upiPayeeName.trim() || schoolName.trim() || 'School Fee'));
    const pa = encodeURIComponent(upiId.trim());
    const uri = `upi://pay?pa=${pa}&pn=${pn}&am=100&cu=INR&tn=CampusNoa%20Test`;
    QRCode.toDataURL(uri, { width: 220, margin: 2, color: { dark: '#06285B', light: '#FFFFFF' } })
      .then((url) => {
        if (!cancelled) setUpiPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setUpiPreviewUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [upiId, upiPayeeName, schoolName, isValidUpiId]);

  const handleSave = async () => {
    if (!activeSchool || !canEdit) return;
    if (schoolName.trim().length < 2) {
      setStatusMsg({ type: 'err', text: 'School name must be at least 2 characters.' });
      return;
    }
    if (!schoolEmail.trim() || !schoolEmail.includes('@')) {
      setStatusMsg({ type: 'err', text: 'Please enter a valid school email address.' });
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    const cleanedMenuLabels: Record<string, string> = {};
    for (const [href, label] of Object.entries(customMenuLabels)) {
      const trimmed = label.trim();
      if (trimmed) cleanedMenuLabels[href] = trimmed;
    }

    try {
      await apiFetch(`/schools/${activeSchool.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: schoolName.trim(),
          tagline: tagline.trim() || undefined,
          address: address.trim() || activeSchool.address,
          city: city.trim() || activeSchool.city,
          state: stateName.trim() || activeSchool.state,
          pincode: pincode.trim() || activeSchool.pincode,
          contactNumber: contactNumber.trim() || activeSchool.contactNumber,
          whatsappNumber: whatsappNumber.trim() || undefined,
          email: schoolEmail.trim(),
          website: website.trim() || undefined,
          board: board.trim() || activeSchool.board,
          affiliationNo: affiliationNo.trim() || undefined,
          session: session.trim() || activeSchool.session,
          logoUrl: logoUrl || null,
          stampUrl: stampUrl || null,
          principalSignatureUrl: principalSignatureUrl || null,
          primaryColor,
          secondaryColor,
          accentColor,
          sidebarColor,
          templatePreset,
          enabledModules,
          templateConfig: {
            ...(activeSchool.templateConfig || {}),
            ...(isSuperAdmin
              ? {
                  planName: planName.trim() || 'Custom Bundle',
                  licensedModules,
                  enabledAppRoles,
                }
              : {}),
            scholarNoLabel: scholarNoLabel.trim() || 'Roll No.',
            receiptPrefix: receiptPrefix.trim() || 'REC/2026-27/',
            footerNote: footerNote.trim(),
            showPoweredBy,
            allowPrincipalAttendanceMarking,
            staffCheckInWindow: {
              enabled: checkInWindowEnabled,
              startTime: checkInStartTime || '07:30',
              endTime: checkInEndTime || '09:30',
            },
            upiId: upiId.trim(),
            upiPayeeName: upiPayeeName.trim(),
            enabledSubFeatures,
            feeReminderConfig: {
              enabled: reminderEnabled,
              daysBeforeDue: Number(daysBeforeDue) || 0,
              remindOnDueDate,
              repeatEveryDays: Number(repeatEveryDays) || 7,
              reminderTemplate: reminderTemplate.trim() || DEFAULT_FEE_REMINDER_TEMPLATE,
              ackTemplate: ackTemplate.trim() || DEFAULT_PAYMENT_ACK_TEMPLATE,
            },
            welcomeBannerUrl: welcomeBannerUrl || null,
            welcomeSubtitle: welcomeSubtitle.trim(),
            customMenuLabels: cleanedMenuLabels,
            documentSettings: {
              receiptShowLogo,
              receiptShowGst,
              receiptShowCashierSignature,
              idCardOrientation,
              idCardShowLogo,
              idCardShowBloodGroup,
              idCardShowFatherMobile,
              signatureLeft: signatureLeft.trim() || 'Class Teacher',
              signatureMiddle: signatureMiddle.trim() || 'Parent / Guardian',
              signatureRight: signatureRight.trim() || 'Principal',
            },
            roleModuleAccess,
          },
        }),
      });
      await refreshSchools();
      setStatusMsg({
        type: 'ok',
        text: 'Template saved! School profile, theme, welcome banner, menu labels, and print defaults updated live.',
      });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save template' });
    } finally {
      setSaving(false);
    }
  };

  const tabs: Array<{ key: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'profile', label: 'School Profile', icon: Building2 },
    { key: 'branding', label: 'Branding & Banner', icon: Palette },
    { key: 'modules', label: 'Modules & Roles', icon: Sliders },
    { key: 'menus', label: 'Menu Labels', icon: MenuIcon },
    { key: 'documents', label: 'Print & Documents', icon: FileText },
    { key: 'payments', label: 'UPI & Payments', icon: QrCode },
    ...(isSuperAdmin ? [{ key: 'licensing' as const, label: 'Plan & Licensing', icon: Lock }] : []),
  ];

  const previewFeesLabel = customMenuLabels['/dashboard/fees']?.trim() || 'Fees & Receipts';
  const previewStudentsLabel = customMenuLabels['/dashboard/students']?.trim() || 'Student Directory';
  const previewBriefLabel = customMenuLabels['/dashboard']?.trim() || 'Home';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Users, Import &amp; Setup
          </Link>
          <PageHeader
            title="Template Studio — Self-Serve School Builder"
            description="Customize your school profile, welcome banner, colors, active modules, sidebar labels, and printed documents — zero coding required."
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleResetDefault} disabled={!canEdit || saving}>
            <RotateCcw className="w-4 h-4" />
            Reset Default
          </Button>
          <Button onClick={handleSave} disabled={!canEdit || saving}>
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Template'}
          </Button>
        </div>
      </div>

      {!canEdit && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
          Read-only view: Only a School Admin or Super Admin can save template customizations.
        </div>
      )}

      {statusMsg && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                active
                  ? 'text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              style={active ? { backgroundColor: accentColor } : undefined}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Left Controls Column */}
        <div className="xl:col-span-2 space-y-5">
          {/* PANEL A: School Profile */}
          {tab === 'profile' && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0066CC]" />
                <h2 className="text-[15px] font-bold text-slate-900">School Identity &amp; Profile</h2>
              </div>
              <p className="text-xs text-slate-500">
                Update your institution&apos;s official details used across the dashboard, receipts, report cards, and ID cards.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700 block">School Name *</span>
                  <input
                    type="text"
                    value={schoolName}
                    disabled={!canEdit}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Your School Name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700 block">School Tagline / Motto</span>
                  <input
                    type="text"
                    value={tagline}
                    disabled={!canEdit}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Empowering Young Minds"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700 block">Street Address</span>
                  <input
                    type="text"
                    value={address}
                    disabled={!canEdit}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">City</span>
                  <input
                    type="text"
                    value={city}
                    disabled={!canEdit}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">State</span>
                  <input
                    type="text"
                    value={stateName}
                    disabled={!canEdit}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Pincode</span>
                  <input
                    type="text"
                    value={pincode}
                    disabled={!canEdit}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Contact Phone</span>
                  <input
                    type="text"
                    value={contactNumber}
                    disabled={!canEdit}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">WhatsApp Number</span>
                  <input
                    type="text"
                    value={whatsappNumber}
                    disabled={!canEdit}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+91 98260 00000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Official Email *</span>
                  <input
                    type="email"
                    value={schoolEmail}
                    disabled={!canEdit}
                    onChange={(e) => setSchoolEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Website</span>
                  <input
                    type="text"
                    value={website}
                    disabled={!canEdit}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://yourschool.edu.in"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Education Board</span>
                  <input
                    type="text"
                    value={board}
                    disabled={!canEdit}
                    onChange={(e) => setBoard(e.target.value)}
                    placeholder="CBSE / ICSE / State Board"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Affiliation No.</span>
                  <input
                    type="text"
                    value={affiliationNo}
                    disabled={!canEdit}
                    onChange={(e) => setAffiliationNo(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Academic Session</span>
                  <input
                    type="text"
                    value={session}
                    disabled={!canEdit}
                    onChange={(e) => setSession(e.target.value)}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>
              </div>
            </Card>
          )}

          {/* PANEL B: Branding, Colors & Welcome Banner */}
          {tab === 'branding' && (
            <>
              <Card className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#0066CC]" />
                  <h2 className="text-[15px] font-bold text-slate-900">Brand Colors &amp; Official Assets</h2>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 mb-2">Quick Theme Palettes</p>
                  <div className="flex flex-wrap gap-2">
                    {colorPresets.map((cp) => {
                      const active =
                        sidebarColor.toLowerCase() === cp.sidebarColor.toLowerCase() &&
                        secondaryColor.toLowerCase() === cp.secondaryColor.toLowerCase();
                      return (
                        <button
                          key={cp.id}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => applyColorPreset(cp)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all ${
                            active
                              ? 'border-[#0066CC] bg-blue-50 text-slate-900'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                          }`}
                        >
                          <span className="flex items-center -space-x-1">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white"
                              style={{ backgroundColor: cp.sidebarColor }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white"
                              style={{ backgroundColor: cp.secondaryColor }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white"
                              style={{ backgroundColor: cp.accentColor }}
                            />
                          </span>
                          {cp.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {[
                    { label: 'Sidebar', val: sidebarColor, set: setSidebarColor },
                    { label: 'Primary', val: primaryColor, set: setPrimaryColor },
                    { label: 'Secondary', val: secondaryColor, set: setSecondaryColor },
                    { label: 'Active Accent', val: accentColor, set: setAccentColor },
                  ].map((c) => (
                    <label key={c.label} className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600 block">{c.label}</span>
                      <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1.5 bg-white">
                        <input
                          type="color"
                          value={c.val}
                          disabled={!canEdit}
                          onChange={(e) => c.set(e.target.value)}
                          className="w-7 h-7 rounded cursor-pointer border-0 p-0 bg-transparent"
                        />
                        <input
                          type="text"
                          value={c.val}
                          disabled={!canEdit}
                          onChange={(e) => c.set(e.target.value)}
                          className="w-full text-xs font-mono text-slate-700 focus:outline-none"
                        />
                      </div>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                  {[
                    { label: 'School Logo', value: logoUrl, setter: setLogoUrl, hint: 'Replaces sidebar logo' },
                    { label: 'Official Stamp', value: stampUrl, setter: setStampUrl, hint: 'Used on receipts/TC' },
                    { label: 'Principal Signature', value: principalSignatureUrl, setter: setPrincipalSignatureUrl, hint: 'Used on certificates' },
                  ].map((asset) => (
                    <div key={asset.label} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-800">{asset.label}</span>
                        {asset.value && canEdit && (
                          <button
                            type="button"
                            onClick={() => asset.setter('')}
                            className="text-[10px] font-semibold text-rose-600 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="h-14 rounded-md bg-white border border-dashed border-slate-300 flex items-center justify-center overflow-hidden px-2">
                        {asset.value ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={asset.value} alt={asset.label} className="max-h-12 w-auto object-contain" />
                        ) : (
                          <div className="flex items-center gap-1 text-[11px] text-slate-400">
                            <ImageIcon className="w-3.5 h-3.5" />
                            {asset.hint}
                          </div>
                        )}
                      </div>
                      <label className="inline-flex w-full items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        Upload Image
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={!canEdit}
                          onChange={(e) => handleImageUpload(e, asset.setter)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#009B72]" />
                    <h2 className="text-[15px] font-bold text-slate-900">Dashboard Welcome Banner</h2>
                  </div>
                  {welcomeBannerUrl && canEdit && (
                    <button
                      type="button"
                      onClick={() => setWelcomeBannerUrl('')}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove Banner
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Upload a wide campus photo or branded cover banner shown at the top of the Principal Dashboard.
                </p>

                <div className="h-36 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative">
                  {welcomeBannerUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={welcomeBannerUrl} alt="Welcome Banner" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex flex-col justify-end p-3">
                        <p className="text-sm font-bold text-white">{schoolName || activeSchool?.name}</p>
                        {welcomeSubtitle && <p className="text-[11px] text-slate-100">{welcomeSubtitle}</p>}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400">Recommended wide image (e.g. 1200×360 px)</p>
                  )}
                </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">Welcome Banner Subtitle</span>
                    <input
                      type="text"
                      value={welcomeSubtitle}
                      disabled={!canEdit}
                      onChange={(e) => setWelcomeSubtitle(e.target.value)}
                      placeholder="Welcome to our digital campus workspace"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Welcome Banner
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={!canEdit}
                      onChange={(e) => handleImageUpload(e, setWelcomeBannerUrl, 1280)}
                      className="hidden"
                    />
                  </label>
                </div>
              </Card>
            </>
          )}

          {/* PANEL C: Modules & Role Access */}
          {tab === 'modules' && (
            <>
              <Card className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#009B72]" />
                  <h2 className="text-[15px] font-bold text-slate-900">Starter Template Preset</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Pick a quick blueprint to configure modules and labels in one click, then fine-tune below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {presets.map((preset) => {
                    const selected = templatePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => applyPreset(preset)}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          selected
                            ? 'border-[#0066CC] bg-blue-50/60 ring-1 ring-[#0066CC]/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{preset.name}</span>
                          {selected && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0066CC] text-white">
                              <Check className="w-3 h-3" /> Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{preset.description}</p>
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-[#009B72]" />
                    <h2 className="text-[15px] font-bold text-slate-900">Active Modules (Feature Flags)</h2>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {enabledCount} / {moduleCatalog.length} Enabled
                  </span>
                </div>
                <div className="space-y-4">
                  {Object.entries(groupedModules).map(([category, items]) => (
                    <div key={category} className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {category}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {items.map((mod) => {
                          const isLicensed = licensedModules[mod.key] !== false;
                          const on = isLicensed && enabledModules[mod.key] !== false;
                          return (
                            <button
                              key={mod.key}
                              type="button"
                              disabled={!canEdit || !isLicensed}
                              onClick={() =>
                                setEnabledModules((prev) => ({
                                  ...prev,
                                  [mod.key]: !on,
                                }))
                              }
                              className={`flex items-start justify-between gap-3 p-3 rounded-lg border text-left transition-all ${
                                !isLicensed
                                  ? 'bg-amber-50/40 border-amber-200 cursor-not-allowed'
                                  : on
                                    ? 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-50/70'
                                    : 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-xs font-semibold text-slate-900">{mod.label}</p>
                                  {!isLicensed && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                                      <Lock className="w-2.5 h-2.5" /> Locked • Upgrade
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {isLicensed
                                    ? mod.description
                                    : 'Not included in your current plan. Contact Kalvion Technologies to unlock.'}
                                </p>
                              </div>
                              {!isLicensed ? (
                                <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                              ) : on ? (
                                <ToggleRight className="w-6 h-6 text-[#009B72] shrink-0" />
                              ) : (
                                <ToggleLeft className="w-6 h-6 text-slate-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Customize Inner Features (Inside Each Module)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fine-tune exactly which buttons, tabs, and policies are active inside every enabled module for this school.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {Object.entries(subFeatureCatalog).map(([moduleKey, subItems]) => {
                    const modMeta = moduleCatalog.find((m) => m.key === moduleKey);
                    const modLicensed = licensedModules[moduleKey] !== false;
                    const modEnabled = modLicensed && enabledModules[moduleKey] !== false;
                    const isOpen = expandedModuleKey === moduleKey;
                    const activeSubCount = subItems.filter((sf) =>
                      typeof enabledSubFeatures[sf.key] === 'boolean'
                        ? enabledSubFeatures[sf.key]
                        : sf.defaultEnabled
                    ).length;

                    return (
                      <div
                        key={moduleKey}
                        className={`rounded-xl border overflow-hidden ${
                          modEnabled ? 'border-slate-200 bg-white' : 'border-slate-200/70 bg-slate-50 opacity-70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedModuleKey(isOpen ? '' : moduleKey)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {modMeta?.label || moduleKey}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap">
                              {activeSubCount} / {subItems.length} ON
                            </span>
                            {!modEnabled && (
                              <span className="text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                                Parent Module OFF
                              </span>
                            )}
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (() => {
                          const tabItems = subItems.filter((sf) => sf.kind === 'tab');
                          const policyItems = subItems.filter((sf) => sf.kind !== 'tab');
                          const renderToggle = (sf: SubFeatureItem) => {
                            const checked =
                              typeof enabledSubFeatures[sf.key] === 'boolean'
                                ? enabledSubFeatures[sf.key]
                                : sf.defaultEnabled;
                            return (
                              <button
                                key={sf.key}
                                type="button"
                                disabled={!canEdit || !modEnabled}
                                onClick={() =>
                                  setEnabledSubFeatures((prev) => ({
                                    ...prev,
                                    [sf.key]: !checked,
                                  }))
                                }
                                className={`flex items-start justify-between gap-2.5 p-2.5 rounded-lg border text-left transition-all ${
                                  checked
                                    ? 'bg-emerald-50/40 border-emerald-200'
                                    : 'bg-slate-50 border-slate-200 opacity-80'
                                } ${!modEnabled ? 'cursor-not-allowed' : ''}`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-900">{sf.label}</p>
                                  <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                    {sf.description}
                                  </p>
                                </div>
                                {checked ? (
                                  <ToggleRight className="w-5 h-5 text-[#009B72] shrink-0" />
                                ) : (
                                  <ToggleLeft className="w-5 h-5 text-slate-400 shrink-0" />
                                )}
                              </button>
                            );
                          };
                          return (
                            <div className="px-4 pb-3.5 pt-2 border-t border-slate-100 space-y-3">
                              {tabItems.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Tabs &amp; Pages Inside Module ({tabItems.length})
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {tabItems.map(renderToggle)}
                                  </div>
                                </div>
                              )}
                              {policyItems.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Policies &amp; Field Options ({policyItems.length})
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {policyItems.map(renderToggle)}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Portal Access by Role (Teacher &amp; Parent)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Control exactly which modules each role portal can access. A module is enabled only when both its school-wide switch above and its role switch here are ON.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {(['TEACHER', 'PARENT'] as const).map((role) => {
                    const items = portalModules[role] || [];
                    const roleTitle = role === 'TEACHER' ? 'Teacher Portal' : 'Parent Portal';
                    return (
                      <div
                        key={role}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                      >
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          {roleTitle}
                        </p>
                        <div className="space-y-1.5">
                          {items.map((item) => {
                            const isLicensed = licensedModules[item.key] !== false;
                            const schoolEnabled = isLicensed && enabledModules[item.key] !== false;
                            const roleOn = roleModuleAccess[role]?.[item.key] !== false;
                            const effectiveOn = schoolEnabled && roleOn;
                            return (
                              <button
                                key={`${role}-${item.key}`}
                                type="button"
                                disabled={!canEdit || !schoolEnabled}
                                onClick={() =>
                                  setRoleModuleAccess((prev) => ({
                                    ...prev,
                                    [role]: {
                                      ...(prev[role] || {}),
                                      [item.key]: !roleOn,
                                    },
                                  }))
                                }
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left transition-all ${
                                  !isLicensed
                                    ? 'bg-amber-50/50 border-amber-200 opacity-85 cursor-not-allowed'
                                    : !schoolEnabled
                                      ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                                      : effectiveOn
                                        ? 'bg-white border-emerald-200 hover:bg-emerald-50/40'
                                        : 'bg-white border-slate-200 opacity-80 hover:opacity-100'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-900 truncate">
                                    {item.label}
                                  </p>
                                  {!isLicensed ? (
                                    <p className="text-[10px] font-medium text-amber-700">
                                      Locked • Upgrade plan
                                    </p>
                                  ) : (
                                    !schoolEnabled && (
                                      <p className="text-[10px] font-medium text-slate-500">
                                        School-wide OFF
                                      </p>
                                    )
                                  )}
                                </div>
                                {!isLicensed ? (
                                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                                ) : effectiveOn ? (
                                  <ToggleRight className="w-5 h-5 text-[#009B72] shrink-0" />
                                ) : (
                                  <ToggleLeft className="w-5 h-5 text-slate-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setAllowPrincipalAttendanceMarking((prev) => !prev)}
                    className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-lg border text-left transition-all ${
                      allowPrincipalAttendanceMarking
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        Allow Principal to Mark Attendance (Owner-Principal Mode)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Keep <strong>OFF</strong> when the school has teaching staff — Principals will see a view-only attendance tracker showing which teacher marked each class. Turn <strong>ON</strong> only when the Principal is the school owner and marks attendance directly.
                      </p>
                    </div>
                    {allowPrincipalAttendanceMarking ? (
                      <ToggleRight className="w-6 h-6 text-[#009B72] shrink-0" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-400 shrink-0" />
                    )}
                  </button>

                  <div className="mt-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Staff Self GPS Check-In Time Window (IST)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Control the daily school hours when Teachers can tap <strong>Self GPS Check-in</strong>. Outside this window, check-in closes automatically.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCheckInWindowEnabled((v) => !v)}
                        aria-label="Toggle staff check-in time window"
                      >
                        {checkInWindowEnabled ? (
                          <ToggleRight className="w-6 h-6 text-[#00735F]" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-slate-400" />
                        )}
                      </button>
                    </div>
                    {checkInWindowEnabled && (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <label className="text-[11px] font-medium text-slate-700">
                          Window Opens (IST)
                          <input
                            type="time"
                            value={checkInStartTime}
                            onChange={(e) => setCheckInStartTime(e.target.value)}
                            className="mt-1 w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-700">
                          Window Closes (IST)
                          <input
                            type="time"
                            value={checkInEndTime}
                            onChange={(e) => setCheckInEndTime(e.target.value)}
                            className="mt-1 w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </>
          )}

          {/* PANEL D: Custom Sidebar Menu Labels */}
          {tab === 'menus' && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <MenuIcon className="w-4 h-4 text-[#0066CC]" />
                  <h2 className="text-[15px] font-bold text-slate-900">Custom Sidebar Menu Labels</h2>
                </div>
                {Object.keys(customMenuLabels).length > 0 && canEdit && (
                  <button
                    type="button"
                    onClick={() => setCustomMenuLabels({})}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Reset All Labels
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Rename any sidebar item to match your school&apos;s terminology (e.g., &ldquo;Fees &amp; Receipts&rdquo; → &ldquo;Tuition &amp; Fees&rdquo;, &ldquo;Circulars &amp; Inbox&rdquo; → &ldquo;Notice Board&rdquo;). Leave blank to keep the default label.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CUSTOMIZABLE_MENUS.map((m) => (
                  <label key={m.href} className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      Default: <span className="text-slate-900">{m.defaultLabel}</span>
                    </span>
                    <input
                      type="text"
                      value={customMenuLabels[m.href] || ''}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setCustomMenuLabels((prev) => ({
                          ...prev,
                          [m.href]: e.target.value,
                        }))
                      }
                      placeholder={m.defaultLabel}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* PANEL E: Dynamic Document & Print Studio */}
          {tab === 'documents' && (
            <div className="space-y-5">
              <Card className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0066CC]" />
                  <h2 className="text-[15px] font-bold text-slate-900">Fee Receipt &amp; Label Settings</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">Student ID Label Alias</span>
                    <input
                      type="text"
                      value={scholarNoLabel}
                      disabled={!canEdit}
                      onChange={(e) => setScholarNoLabel(e.target.value)}
                      placeholder="Roll No. / GR No. / Admission No."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">Fee Receipt Prefix</span>
                    <input
                      type="text"
                      value={receiptPrefix}
                      disabled={!canEdit}
                      onChange={(e) => setReceiptPrefix(e.target.value)}
                      placeholder="REC/2026-27/"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-slate-700 block">Receipt Footer Note</span>
                    <input
                      type="text"
                      value={footerNote}
                      disabled={!canEdit}
                      onChange={(e) => setFooterNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {[
                    { label: 'Show School Logo on Receipt', val: receiptShowLogo, set: setReceiptShowLogo },
                    { label: 'Show GST / Tax Line on Receipt', val: receiptShowGst, set: setReceiptShowGst },
                    { label: 'Show Cashier Signature Line', val: receiptShowCashierSignature, set: setReceiptShowCashierSignature },
                    { label: 'Show "Powered by CampusNoa"', val: showPoweredBy, set: setShowPoweredBy },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={opt.val}
                        disabled={!canEdit}
                        onChange={(e) => opt.set(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <h2 className="text-[15px] font-bold text-slate-900">Student ID Card Defaults</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 block">Default Orientation</span>
                    <select
                      value={idCardOrientation}
                      disabled={!canEdit}
                      onChange={(e) => setIdCardOrientation(e.target.value as 'LANDSCAPE' | 'PORTRAIT')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="LANDSCAPE">Landscape Card</option>
                      <option value="PORTRAIT">Portrait Card</option>
                    </select>
                  </label>
                  <div className="space-y-2">
                    {[
                      { label: 'Show School Logo on ID Card', val: idCardShowLogo, set: setIdCardShowLogo },
                      { label: 'Show Blood Group', val: idCardShowBloodGroup, set: setIdCardShowBloodGroup },
                      { label: 'Show Father Mobile Number', val: idCardShowFatherMobile, set: setIdCardShowFatherMobile },
                    ].map((opt) => (
                      <label key={opt.label} className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={opt.val}
                          disabled={!canEdit}
                          onChange={(e) => opt.set(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <h2 className="text-[15px] font-bold text-slate-900">Report Card &amp; TC Signature Labels</h2>
                <p className="text-xs text-slate-500">
                  Customize the 3 signature titles printed at the bottom of student report cards.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">Left Signature</span>
                    <input
                      type="text"
                      value={signatureLeft}
                      disabled={!canEdit}
                      onChange={(e) => setSignatureLeft(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">Middle Signature</span>
                    <input
                      type="text"
                      value={signatureMiddle}
                      disabled={!canEdit}
                      onChange={(e) => setSignatureMiddle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">Right Signature</span>
                    <input
                      type="text"
                      value={signatureRight}
                      disabled={!canEdit}
                      onChange={(e) => setSignatureRight(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </label>
                </div>
              </Card>
            </div>
          )}

          {/* PANEL G: UPI & Payments */}
          {tab === 'payments' && (
            <Card className="p-5 space-y-5">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#009B72]" />
                  School UPI &amp; Dynamic Fee QR Settings
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  When parents select UPI in the Parent Portal (PhonePe, Google Pay, Paytm, or BHIM),
                  CampusNoa generates a dynamic amount-locked QR code for this UPI ID with a 2-minute timer.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">
                    UPI ID (Principal / School Account)
                  </span>
                  <input
                    type="text"
                    value={upiId}
                    disabled={!canEdit}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. schoolname@okaxis or 9876543210@ybl"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  {upiId.trim().length > 0 && !isValidUpiId && (
                    <span className="text-[11px] text-rose-600 block">
                      Enter a valid UPI ID containing &ldquo;@&rdquo; (for example: name@okaxis)
                    </span>
                  )}
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">
                    Payee Name (Shown in PhonePe / GPay)
                  </span>
                  <input
                    type="text"
                    value={upiPayeeName}
                    disabled={!canEdit}
                    onChange={(e) => setUpiPayeeName(e.target.value)}
                    placeholder={schoolName || 'e.g. Campusnoa Public School'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-[#F4F7FA] flex flex-col sm:flex-row items-center gap-5">
                <div className="w-40 h-40 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                  {upiPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={upiPreviewUrl} alt="Test UPI QR Code" className="w-36 h-36 object-contain" />
                  ) : (
                    <div className="text-center px-3">
                      <QrCode className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-400">Enter a valid UPI ID to preview QR</p>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5 text-xs text-slate-600">
                  <p className="font-bold text-[#06285B] text-sm">Live Sample QR Preview (₹100 Test)</p>
                  <p>
                    Payee: <strong className="text-slate-900">{upiPayeeName.trim() || schoolName || 'School Name'}</strong>
                  </p>
                  <p className="font-mono text-[11px]">
                    UPI ID: <strong className="text-slate-900">{upiId.trim() || 'Not set'}</strong>
                  </p>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Parents enter the 12-digit UTR / Reference Number after paying. Every UPI payment waits
                    in your <strong>Fees &amp; Receipts → Pending UPI Verifications</strong> queue until you approve it.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {tab === 'payments' && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#009B72]" />
                    WhatsApp Fee Reminder Timeline &amp; Messages
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure your school&apos;s reminder schedule and pre-filled WhatsApp messages for overdue fees and instant payment acknowledgements.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reminderEnabled}
                    disabled={!canEdit}
                    onChange={(e) => setReminderEnabled(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Enable Reminders
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">Days Before Due Date</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    disabled={!canEdit}
                    value={daysBeforeDue}
                    onChange={(e) => setDaysBeforeDue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">Repeat Every (Overdue Days)</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    disabled={!canEdit}
                    value={repeatEveryDays}
                    onChange={(e) => setRepeatEveryDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </label>
                <label className="flex items-center gap-2 sm:pt-6 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remindOnDueDate}
                    disabled={!canEdit}
                    onChange={(e) => setRemindOnDueDate(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Remind on Due Date
                </label>
              </div>

              <div className="space-y-2 text-xs">
                <label className="font-semibold text-slate-700 block">
                  Fee Reminder WhatsApp Message
                </label>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={reminderTemplate}
                  onChange={(e) => setReminderTemplate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <p className="text-[10px] text-slate-500">
                  Variables: <code>{'{studentName}'}</code> <code>{'{className}'}</code>{' '}
                  <code>{'{amount}'}</code> <code>{'{dueDate}'}</code> <code>{'{schoolName}'}</code>{' '}
                  <code>{'{portalUrl}'}</code>
                </p>
                <div className="p-2.5 rounded-lg bg-[#E7F8ED] border border-emerald-200 text-[11px] text-emerald-950">
                  <strong className="block text-[10px] uppercase tracking-wider text-emerald-700 mb-0.5">
                    Live WhatsApp Preview
                  </strong>
                  {renderFeeReminderMessage(reminderTemplate, {
                    studentName: 'Aastha Jain',
                    className: '1st-A',
                    amount: 4500,
                    schoolName: schoolName || 'Campusnoa Public School',
                    dueDate: '5th of month',
                    portalUrl: 'https://campusnoa.in/parent/fees',
                  })}
                </div>
              </div>

              <div className="space-y-2 text-xs pt-2 border-t border-slate-200">
                <label className="font-semibold text-slate-700 block">
                  Payment Verified Acknowledgement Message
                </label>
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  value={ackTemplate}
                  onChange={(e) => setAckTemplate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <p className="text-[10px] text-slate-500">
                  Variables: <code>{'{studentName}'}</code> <code>{'{amount}'}</code>{' '}
                  <code>{'{receiptNo}'}</code> <code>{'{date}'}</code> <code>{'{schoolName}'}</code>
                </p>
                <div className="p-2.5 rounded-lg bg-[#E7F8ED] border border-emerald-200 text-[11px] text-emerald-950">
                  <strong className="block text-[10px] uppercase tracking-wider text-emerald-700 mb-0.5">
                    Live Acknowledgement Preview
                  </strong>
                  {renderPaymentAckMessage(ackTemplate, {
                    studentName: 'Aastha Jain',
                    amount: 4500,
                    receiptNo: 'RCPT-2026-0012',
                    date: '2026-12-27',
                    schoolName: schoolName || 'Campusnoa Public School',
                  })}
                </div>
              </div>
            </Card>
          )}

          {/* PANEL F: Vendor Plan & Licensing (SUPER_ADMIN ONLY) */}
          {tab === 'licensing' && isSuperAdmin && (
            <Card className="p-5 space-y-4 border-2 border-amber-300">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-700" />
                  <h2 className="text-[15px] font-bold text-slate-900">
                    Plan &amp; Licensing (Vendor-Only Control)
                  </h2>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                  {licensedCount} / {moduleCatalog.length} Licensed
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Only Kalvion Technologies (<strong>SUPER_ADMIN</strong>) can see this panel. Modules switched OFF here are completely hidden from the school&apos;s sidebars and show a <strong>Locked • Upgrade</strong> badge in the Principal&apos;s Template Studio.
              </p>

              <div className="pt-2 pb-2 border-b border-slate-200 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Allowed App Roles (Web + Android APK + iOS Web App)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {([
                    { key: 'SCHOOL_ADMIN', label: 'Principal / Admin App', desc: 'Dashboard, fees, setup' },
                    { key: 'TEACHER', label: 'Teacher App', desc: 'Attendance, marks, photos' },
                    { key: 'PARENT', label: 'Parent App', desc: 'My Child, fees, private gallery' },
                    { key: 'DRIVER', label: 'Driver GPS App', desc: 'Live bus trip & boarding' },
                  ] as const).map((r) => {
                    const active = enabledAppRoles[r.key];
                    return (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() =>
                          setEnabledAppRoles((prev) => ({
                            ...prev,
                            [r.key]: !prev[r.key],
                          }))
                        }
                        className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-rose-50/40 border-rose-200 opacity-85'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{r.label}</p>
                          <p className="text-[10px] text-slate-500 truncate">{r.desc}</p>
                        </div>
                        {active ? (
                          <ToggleRight className="w-5 h-5 text-[#009B72] shrink-0" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Plan / Package Name</span>
                  <input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="e.g. Finance + Events Bundle"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const allOn: Record<string, boolean> = {};
                      for (const m of moduleCatalog) allOn[m.key] = true;
                      setLicensedModules(allOn);
                    }}
                  >
                    Unlock All
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const starterOnly: Record<string, boolean> = {};
                      for (const m of moduleCatalog) {
                        starterOnly[m.key] = m.key === 'fees' || m.key === 'campusLife' || m.key === 'students';
                      }
                      setLicensedModules(starterOnly);
                      setPlanName('Finance + Events Bundle');
                    }}
                  >
                    Finance + Events Only
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
                {moduleCatalog.map((mod) => {
                  const licensed = licensedModules[mod.key] !== false;
                  return (
                    <button
                      key={`lic-${mod.key}`}
                      type="button"
                      onClick={() => {
                        const nextVal = !licensed;
                        setLicensedModules((prev) => ({ ...prev, [mod.key]: nextVal }));
                        if (!nextVal) {
                          setEnabledModules((prev) => ({ ...prev, [mod.key]: false }));
                        }
                      }}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border text-left transition-all ${
                        licensed
                          ? 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50'
                          : 'bg-slate-50 border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">{mod.label}</p>
                        <p className="text-[11px] text-slate-500 truncate">{mod.category}</p>
                      </div>
                      {licensed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Licensed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 shrink-0">
                          <Lock className="w-3.5 h-3.5" /> Locked
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}
        </div>

        {/* Right Sticky Live Preview */}
        <div className="xl:sticky xl:top-5 space-y-4">
          <Card className="p-4 border-2" style={{ borderColor: accentColor }}>
            <div className="flex items-center justify-between mb-3 gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
                Live School Preview
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 truncate">
                {planName}
              </span>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#f3f5f8]">
              <div className="p-3.5 text-white space-y-2.5" style={{ backgroundColor: sidebarColor }}>
                <CampusNoaLogo
                  variant="dark"
                  compact
                  customLogoUrl={logoUrl || null}
                  schoolName={schoolName || activeSchool?.name}
                />
                <div className="space-y-1">
                  <div
                    className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-white truncate"
                    style={{ backgroundColor: accentColor }}
                  >
                    {previewBriefLabel}
                  </div>
                  <div className="px-2.5 py-1 text-[11px] text-white/80 truncate">
                    {previewStudentsLabel} · {previewFeesLabel}
                  </div>
                </div>
              </div>

              {welcomeBannerUrl && (
                <div className="relative h-20 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={welcomeBannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent flex flex-col justify-end p-2.5">
                    <p className="text-[11px] font-bold text-white truncate">{schoolName || activeSchool?.name}</p>
                    {welcomeSubtitle && (
                      <p className="text-[9px] text-slate-200 truncate">{welcomeSubtitle}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="p-3.5 space-y-3 bg-white">
                <div>
                  <p className="text-sm font-bold truncate" style={{ color: primaryColor }}>
                    {schoolName || activeSchool?.name || 'Your School Name'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {tagline || 'Nursery to 10th Standard'}
                  </p>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Sample Receipt &amp; ID Preview
                  </p>
                  <p className="text-xs font-semibold text-slate-900">
                    {receiptPrefix}1042
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {scholarNoLabel}: 240 · ID: {idCardOrientation}
                  </p>
                  <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                    {signatureLeft} · {signatureMiddle} · {signatureRight}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {footerNote}
                  </p>
                </div>

                <button
                  type="button"
                  className="w-full py-2 rounded-lg text-xs font-semibold text-white"
                  style={{ backgroundColor: secondaryColor }}
                >
                  + Collect Fee Receipt
                </button>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    {Object.values(enabledAppRoles).filter(Boolean).length}/4 roles · {licensedCount} licensed · {enabledCount} active
                  </span>
                  {showPoweredBy && <span>Powered by CampusNoa</span>}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
