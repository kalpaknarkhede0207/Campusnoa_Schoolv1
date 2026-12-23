'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Image as ImageIcon,
  Palette,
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
        resolve(canvas.toDataURL(mime, 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function TemplateStudioPage() {
  const { user, activeSchool, refreshSchools } = useAuth();

  const [presets, setPresets] = useState<TemplatePreset[]>([]);
  const [colorPresets, setColorPresets] = useState<ColorPreset[]>([]);
  const [moduleCatalog, setModuleCatalog] = useState<ModuleCatalogItem[]>([]);
  const [portalModules, setPortalModules] = useState<Record<string, PortalModuleItem[]>>({});
  const [roleModuleAccess, setRoleModuleAccess] = useState<Record<string, Record<string, boolean>>>({});

  const [templatePreset, setTemplatePreset] = useState('FULL_K10');
  const [tagline, setTagline] = useState('');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [principalSignatureUrl, setPrincipalSignatureUrl] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState('#06285B');
  const [secondaryColor, setSecondaryColor] = useState('#009B72');
  const [accentColor, setAccentColor] = useState('#0066CC');
  const [sidebarColor, setSidebarColor] = useState('#06285B');
  const [enabledModules, setEnabledModules] = useState<Record<string, boolean>>({});
  const [scholarNoLabel, setScholarNoLabel] = useState('Scholar No.');
  const [receiptPrefix, setReceiptPrefix] = useState('REC/2026-27/');
  const [footerNote, setFooterNote] = useState('Thank you for trusting our institution.');
  const [showPoweredBy, setShowPoweredBy] = useState(true);
  const [allowPrincipalAttendanceMarking, setAllowPrincipalAttendanceMarking] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'SCHOOL_ADMIN';

  useEffect(() => {
    apiFetch<{
      presets: TemplatePreset[];
      colorPresets: ColorPreset[];
      moduleCatalog: ModuleCatalogItem[];
      portalModules?: Record<string, PortalModuleItem[]>;
      defaultRoleModuleAccess?: Record<string, Record<string, boolean>>;
    }>('/schools/presets')
      .then((res) => {
        setPresets(res.presets);
        setColorPresets(res.colorPresets);
        setModuleCatalog(res.moduleCatalog);
        if (res.portalModules) setPortalModules(res.portalModules);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeSchool) return;
    setTemplatePreset(activeSchool.templatePreset || 'FULL_K10');
    setTagline(activeSchool.tagline || '');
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
    setScholarNoLabel(typeof cfg.scholarNoLabel === 'string' && cfg.scholarNoLabel ? cfg.scholarNoLabel : 'Scholar No.');
    setReceiptPrefix(typeof cfg.receiptPrefix === 'string' && cfg.receiptPrefix ? cfg.receiptPrefix : 'REC/2026-27/');
    setFooterNote(typeof cfg.footerNote === 'string' && cfg.footerNote ? cfg.footerNote : 'Thank you for trusting our institution.');
    setShowPoweredBy(cfg.showPoweredBy !== false);
    setAllowPrincipalAttendanceMarking(cfg.allowPrincipalAttendanceMarking === true);

    const mergedRoleAccess: Record<string, Record<string, boolean>> = {};
    const savedRoleAccess = (cfg.roleModuleAccess && typeof cfg.roleModuleAccess === 'object')
      ? cfg.roleModuleAccess
      : {};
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
    return moduleCatalog.filter((m) => enabledModules[m.key] !== false).length;
  }, [moduleCatalog, enabledModules]);

  const applyPreset = (preset: TemplatePreset) => {
    setTemplatePreset(preset.id);
    setEnabledModules({ ...preset.enabledModules });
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
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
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
    setScholarNoLabel('Scholar No.');
    setReceiptPrefix('REC/2026-27/');
    setFooterNote('Thank you for trusting our institution.');
    setShowPoweredBy(true);
    setAllowPrincipalAttendanceMarking(false);
    setStatusMsg({ type: 'ok', text: 'Reset to CampusNoa default look — click Save Template to apply.' });
  };

  const handleSave = async () => {
    if (!activeSchool || !canEdit) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await apiFetch(`/schools/${activeSchool.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          tagline: tagline.trim() || undefined,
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
            scholarNoLabel: scholarNoLabel.trim() || 'Scholar No.',
            receiptPrefix: receiptPrefix.trim() || 'REC/2026-27/',
            footerNote: footerNote.trim(),
            showPoweredBy,
            allowPrincipalAttendanceMarking,
            roleModuleAccess,
          },
        }),
      });
      await refreshSchools();
      setStatusMsg({ type: 'ok', text: 'Template saved! Sidebar theme, logo, and enabled modules updated live.' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save template' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Settings & Masters
          </Link>
          <PageHeader
            title="Template Studio — White-Label Customizer"
            description="Customize this school's logo, colors, active modules, and labels from one centralized platform — zero coding required."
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Left Controls Column */}
        <div className="xl:col-span-2 space-y-5">
          {/* 1. Starter Presets */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#009B72]" />
              <h2 className="text-[15px] font-bold text-slate-900">1. Starter Template Preset</h2>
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

          {/* 2. Brand Colors & Logo */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#0066CC]" />
              <h2 className="text-[15px] font-bold text-slate-900">2. Brand Colors & Logo</h2>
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

          {/* 3. Module Toggles */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#009B72]" />
                <h2 className="text-[15px] font-bold text-slate-900">3. Active Modules (Feature Flags)</h2>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {enabledCount} / {moduleCatalog.length} Enabled
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Toggle any module ON or OFF to keep this school&apos;s sidebar clean and focused.
            </p>

            <div className="space-y-4">
              {Object.entries(groupedModules).map(([category, items]) => (
                <div key={category} className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {category}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {items.map((mod) => {
                      const on = enabledModules[mod.key] !== false;
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            setEnabledModules((prev) => ({
                              ...prev,
                              [mod.key]: !on,
                            }))
                          }
                          className={`flex items-start justify-between gap-3 p-3 rounded-lg border text-left transition-all ${
                            on
                              ? 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-50/70'
                              : 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">{mod.label}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{mod.description}</p>
                          </div>
                          {on ? (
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

          {/* 4. Portal Access by Role (Teacher / Parent) */}
          <Card className="p-5 space-y-4">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">
                4. Portal Access by Role (Teacher &amp; Parent)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Control exactly which modules each role portal can access. A module is enabled only when both its school-wide switch above and its role switch here are ON. Home desks always stay ON.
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
                        const schoolEnabled = enabledModules[item.key] !== false;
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
                              !schoolEnabled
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
                              {!schoolEnabled && (
                                <p className="text-[10px] font-medium text-amber-700">
                                  School-wide OFF
                                </p>
                              )}
                            </div>
                            {effectiveOn ? (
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
          </Card>

          {/* 5. Labels & Receipt Defaults */}
          <Card className="p-5 space-y-4">
            <h2 className="text-[15px] font-bold text-slate-900">5. Labels & Print Defaults</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 block">School Tagline</span>
                <input
                  type="text"
                  value={tagline}
                  disabled={!canEdit}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Excellence in Education"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 block">Student ID Label Alias</span>
                <input
                  type="text"
                  value={scholarNoLabel}
                  disabled={!canEdit}
                  onChange={(e) => setScholarNoLabel(e.target.value)}
                  placeholder="Scholar No. / GR No. / Admission No."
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
              <label className="space-y-1">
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
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showPoweredBy}
                disabled={!canEdit}
                onChange={(e) => setShowPoweredBy(e.target.checked)}
                className="rounded border-slate-300"
              />
              Show &ldquo;Powered by CampusNoa&rdquo; on printed documents &amp; footer
            </label>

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
            </div>
          </Card>
        </div>

        {/* Right Sticky Live Preview */}
        <div className="xl:sticky xl:top-5 space-y-4">
          <Card className="p-4 border-2" style={{ borderColor: accentColor }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
                Live School Preview
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {templatePreset}
              </span>
            </div>

            {/* Simulated Sidebar + Header */}
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#f3f5f8]">
              <div className="p-3.5 text-white space-y-2.5" style={{ backgroundColor: sidebarColor }}>
                <CampusNoaLogo
                  variant="dark"
                  compact
                  customLogoUrl={logoUrl || null}
                  schoolName={activeSchool?.name}
                />
                <div className="space-y-1">
                  <div
                    className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-white"
                    style={{ backgroundColor: accentColor }}
                  >
                    Principal Brief
                  </div>
                  <div className="px-2.5 py-1 text-[11px] text-white/80">
                    Students · Attendance · Fees
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-3 bg-white">
                <div>
                  <p className="text-sm font-bold" style={{ color: primaryColor }}>
                    {activeSchool?.name || 'Your School Name'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {tagline || 'Nursery to 10th Standard · Session 2026-2027'}
                  </p>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Sample Receipt Header
                  </p>
                  <p className="text-xs font-semibold text-slate-900">
                    {receiptPrefix}1042
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {scholarNoLabel}: 240 · Deepa Chaturvedi (9th-A)
                  </p>
                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-200">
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
                  <span>{enabledCount} active modules</span>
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
