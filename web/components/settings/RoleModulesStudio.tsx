'use client';

import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronDown,
  GraduationCap,
  Lock,
  RotateCcw,
  Search,
  ToggleLeft,
  ToggleRight,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export interface StudioSubFeatureItem {
  key: string;
  label: string;
  description: string;
  defaultEnabled: boolean;
  kind?: 'tab' | 'policy';
  href?: string;
  schoolModuleKey?: string;
  schoolFeatureKey?: string;
}

export interface StudioModuleItem {
  key: string;
  label: string;
  description: string;
  category: string;
  defaultEnabled: boolean;
}

export interface StudioPortalModuleItem {
  key: string;
  label: string;
  route: string;
}

export interface StudioDelegatableItem {
  key: string;
  label: string;
  description: string;
  href: string;
}

export type RoleSubFeaturesState = Record<'TEACHER' | 'PARENT', Record<string, Record<string, boolean>>>;

interface RoleModulesStudioProps {
  canEdit: boolean;
  moduleCatalog: StudioModuleItem[];
  subFeatureCatalog: Record<string, StudioSubFeatureItem[]>;
  roleSubFeatureCatalog: Record<'TEACHER' | 'PARENT', Record<string, StudioSubFeatureItem[]>>;
  teacherDelegatableModules: StudioDelegatableItem[];
  portalModules: Record<'TEACHER' | 'PARENT', StudioPortalModuleItem[]>;
  licensedModules: Record<string, boolean>;
  enabledModules: Record<string, boolean>;
  enabledSubFeatures: Record<string, boolean>;
  roleModuleAccess: Record<string, Record<string, boolean>>;
  roleSubFeatures: RoleSubFeaturesState;
  teacherDelegatedModules: Record<string, boolean>;
  allowPrincipalAttendanceMarking: boolean;
  onChangeEnabledModules: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onChangeEnabledSubFeatures: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onChangeRoleModuleAccess: React.Dispatch<React.SetStateAction<Record<string, Record<string, boolean>>>>;
  onChangeRoleSubFeatures: React.Dispatch<React.SetStateAction<RoleSubFeaturesState>>;
  onChangeTeacherDelegatedModules: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  onTogglePrincipalAttendance: () => void;
}

type StudioRoleView = 'PRINCIPAL' | 'TEACHER' | 'PARENT';
type StatusFilter = 'ALL' | 'ON' | 'OFF';

export function RoleModulesStudio({
  canEdit,
  moduleCatalog,
  subFeatureCatalog,
  roleSubFeatureCatalog,
  teacherDelegatableModules,
  portalModules,
  licensedModules,
  enabledModules,
  enabledSubFeatures,
  roleModuleAccess,
  roleSubFeatures,
  teacherDelegatedModules,
  allowPrincipalAttendanceMarking,
  onChangeEnabledModules,
  onChangeEnabledSubFeatures,
  onChangeRoleModuleAccess,
  onChangeRoleSubFeatures,
  onChangeTeacherDelegatedModules,
  onTogglePrincipalAttendance,
}: RoleModulesStudioProps) {
  const [roleView, setRoleView] = useState<StudioRoleView>('PRINCIPAL');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [expandedKey, setExpandedKey] = useState<string>('');

  const q = search.trim().toLowerCase();

  const isSchoolModuleOn = (moduleKey: string) =>
    licensedModules[moduleKey] !== false && enabledModules[moduleKey] !== false;

  const isSchoolFeatureOn = (moduleKey: string, featureKey: string) => {
    if (!isSchoolModuleOn(moduleKey)) return false;
    if (typeof enabledSubFeatures[featureKey] === 'boolean') return enabledSubFeatures[featureKey];
    const meta = (subFeatureCatalog[moduleKey] || []).find((i) => i.key === featureKey);
    return meta ? meta.defaultEnabled : true;
  };

  const getRoleSubState = (role: 'TEACHER' | 'PARENT', moduleKey: string, sf: StudioSubFeatureItem) => {
    const schoolBlocked =
      (sf.schoolModuleKey && !isSchoolModuleOn(sf.schoolModuleKey)) ||
      (sf.schoolModuleKey && sf.schoolFeatureKey && !isSchoolFeatureOn(sf.schoolModuleKey, sf.schoolFeatureKey));
    const roleModOn = roleModuleAccess[role]?.[moduleKey] !== false;
    const raw = roleSubFeatures[role]?.[moduleKey]?.[sf.key];
    const ownOn = typeof raw === 'boolean' ? raw : sf.defaultEnabled;
    return {
      schoolBlocked: Boolean(schoolBlocked),
      roleModOn,
      ownOn,
      effectiveOn: !schoolBlocked && roleModOn && ownOn,
    };
  };

  // Summary counts for the active role pill
  const summary = useMemo(() => {
    if (roleView === 'PRINCIPAL') {
      const totalMods = moduleCatalog.length;
      const onMods = moduleCatalog.filter((m) => isSchoolModuleOn(m.key)).length;
      const allSubs = Object.entries(subFeatureCatalog).flatMap(([mk, items]) =>
        items.map((sf) => ({ mk, sf }))
      );
      const onSubs = allSubs.filter(({ mk, sf }) => isSchoolFeatureOn(mk, sf.key)).length;
      return { totalMods, onMods, totalSubs: allSubs.length, onSubs };
    }
    const mods = portalModules[roleView] || [];
    const onMods = mods.filter(
      (m) => isSchoolModuleOn(m.key) && roleModuleAccess[roleView]?.[m.key] !== false
    ).length;
    const cat = roleSubFeatureCatalog[roleView] || {};
    const allSubs = Object.entries(cat).flatMap(([mk, items]) => items.map((sf) => ({ mk, sf })));
    const onSubs = allSubs.filter(({ mk, sf }) => getRoleSubState(roleView, mk, sf).effectiveOn).length;
    return { totalMods: mods.length, onMods, totalSubs: allSubs.length, onSubs };
  }, [
    roleView,
    moduleCatalog,
    subFeatureCatalog,
    portalModules,
    roleSubFeatureCatalog,
    licensedModules,
    enabledModules,
    enabledSubFeatures,
    roleModuleAccess,
    roleSubFeatures,
  ]);

  const handleResetActiveRole = () => {
    if (!canEdit) return;
    if (roleView === 'PRINCIPAL') {
      const nextMods: Record<string, boolean> = {};
      moduleCatalog.forEach((m) => {
        nextMods[m.key] = licensedModules[m.key] !== false;
      });
      const nextSubs: Record<string, boolean> = {};
      Object.values(subFeatureCatalog).forEach((items) => {
        items.forEach((sf) => {
          nextSubs[sf.key] = sf.defaultEnabled;
        });
      });
      onChangeEnabledModules(nextMods);
      onChangeEnabledSubFeatures(nextSubs);
      return;
    }
    const mods = portalModules[roleView] || [];
    onChangeRoleModuleAccess((prev) => ({
      ...prev,
      [roleView]: Object.fromEntries(mods.map((m) => [m.key, true])),
    }));
    const cat = roleSubFeatureCatalog[roleView] || {};
    const nextRoleSubs: Record<string, Record<string, boolean>> = {};
    Object.entries(cat).forEach(([mk, items]) => {
      nextRoleSubs[mk] = Object.fromEntries(items.map((sf) => [sf.key, sf.defaultEnabled]));
    });
    onChangeRoleSubFeatures((prev) => ({
      ...prev,
      [roleView]: nextRoleSubs,
    }));
  };

  const renderToggleRow = (params: {
    key: string;
    label: string;
    description: string;
    checked: boolean;
    disabled: boolean;
    lockNote?: string;
    onClick: () => void;
  }) => (
    <button
      key={params.key}
      type="button"
      disabled={params.disabled}
      onClick={params.onClick}
      className={`w-full flex items-start justify-between gap-3 p-3 rounded-[10px] border text-left transition-all min-h-[44px] ${
        params.lockNote
          ? 'bg-amber-50/50 border-amber-200/80 opacity-85 cursor-not-allowed'
          : params.checked
            ? 'bg-[#DDF2ED]/60 border-[#00735F]/25 hover:bg-[#DDF2ED]'
            : 'bg-[#F2F6F9] border-slate-200 opacity-80 hover:opacity-100'
      } ${params.disabled && !params.lockNote ? 'cursor-not-allowed' : ''}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#0B2545]">{params.label}</p>
        <p className="text-[11px] text-[#52627A] mt-0.5 leading-snug">{params.description}</p>
        {params.lockNote && (
          <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9A4B00] mt-1">
            <Lock className="w-3 h-3 shrink-0" /> {params.lockNote}
          </p>
        )}
      </div>
      {params.lockNote ? (
        <Lock className="w-4 h-4 text-[#9A4B00] shrink-0 mt-0.5" />
      ) : params.checked ? (
        <ToggleRight className="w-6 h-6 text-[#00735F] shrink-0" />
      ) : (
        <ToggleLeft className="w-6 h-6 text-slate-400 shrink-0" />
      )}
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Top Controls Card */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B2545]">Modules &amp; Inner Features</h2>
            <p className="text-xs text-[#52627A] mt-0.5">
              Choose a role below to customize its menu modules and inner tabs. Turning a feature off in Principal Dashboard hides it for the whole school.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-[10px] bg-[#F2F6F9] border border-slate-200 self-start">
            {(
              [
                { id: 'PRINCIPAL', label: 'Principal Dashboard', Icon: Building2 },
                { id: 'TEACHER', label: 'Teacher App', Icon: GraduationCap },
                { id: 'PARENT', label: 'Parent App', Icon: Users },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = roleView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setRoleView(id);
                    setExpandedKey('');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-xs font-semibold transition-all whitespace-nowrap min-h-[38px] ${
                    active
                      ? 'bg-[#0B2545] text-white shadow-sm'
                      : 'text-[#52627A] hover:text-[#0B2545]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary + Search + Status filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#52627A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules or inner features…"
              className="w-full pl-8 pr-3 py-2 text-xs rounded-[10px] border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A66C2]/25 focus:border-[#0A66C2]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#DDF2ED] text-[#00735F]">
              {summary.onMods}/{summary.totalMods} modules · {summary.onSubs}/{summary.totalSubs} features ON
            </span>
            <div className="inline-flex rounded-[8px] border border-slate-200 bg-[#F2F6F9] p-0.5">
              {(['ALL', 'ON', 'OFF'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold transition-colors ${
                    statusFilter === f ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#52627A]'
                  }`}
                >
                  {f === 'ALL' ? 'All' : f === 'ON' ? 'Enabled' : 'Hidden'}
                </button>
              ))}
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={handleResetActiveRole}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-slate-200 text-[11px] font-semibold text-[#52627A] hover:text-[#0B2545] hover:bg-slate-50"
              >
                <RotateCcw className="w-3 h-3" /> Enable all
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Principal / School-Wide Grid */}
      {roleView === 'PRINCIPAL' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {moduleCatalog
              .filter((mod) => {
                const on = isSchoolModuleOn(mod.key);
                if (statusFilter === 'ON' && !on) return false;
                if (statusFilter === 'OFF' && on) return false;
                if (!q) return true;
                const subs = subFeatureCatalog[mod.key] || [];
                return (
                  mod.label.toLowerCase().includes(q) ||
                  mod.description.toLowerCase().includes(q) ||
                  subs.some(
                    (sf) =>
                      sf.label.toLowerCase().includes(q) ||
                      sf.description.toLowerCase().includes(q)
                  )
                );
              })
              .map((mod) => {
                const isLicensed = licensedModules[mod.key] !== false;
                const on = isLicensed && enabledModules[mod.key] !== false;
                const subItems = subFeatureCatalog[mod.key] || [];
                const activeSubCount = subItems.filter((sf) => isSchoolFeatureOn(mod.key, sf.key)).length;
                const isOpen = expandedKey === mod.key || (Boolean(q) && subItems.some((sf) => sf.label.toLowerCase().includes(q)));
                const tabItems = subItems.filter((sf) => sf.kind === 'tab');
                const policyItems = subItems.filter((sf) => sf.kind !== 'tab');

                return (
                  <Card key={mod.key} className="overflow-hidden border border-slate-200">
                    <div className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[#0B2545]">{mod.label}</h3>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F2F6F9] text-[#52627A]">
                            {mod.category}
                          </span>
                          {!isLicensed && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#9A4B00]">
                              <Lock className="w-2.5 h-2.5" /> Locked
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#52627A] mt-1 leading-snug">{mod.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canEdit || !isLicensed}
                        onClick={() =>
                          onChangeEnabledModules((prev) => ({ ...prev, [mod.key]: !on }))
                        }
                        aria-label={`Toggle ${mod.label}`}
                        className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-end disabled:cursor-not-allowed"
                      >
                        {!isLicensed ? (
                          <Lock className="w-5 h-5 text-[#9A4B00]" />
                        ) : on ? (
                          <ToggleRight className="w-7 h-7 text-[#00735F]" />
                        ) : (
                          <ToggleLeft className="w-7 h-7 text-slate-400" />
                        )}
                      </button>
                    </div>

                    {subItems.length > 0 && (
                      <div className="border-t border-slate-100 bg-[#F2F6F9]/60">
                        <button
                          type="button"
                          onClick={() => setExpandedKey(expandedKey === mod.key ? '' : mod.key)}
                          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#0A66C2] hover:bg-[#F2F6F9] transition-colors"
                        >
                          <span>
                            Inner features ({activeSubCount} / {subItems.length} ON)
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 space-y-3">
                            {tabItems.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-[11px] font-semibold text-[#52627A]">
                                  Tabs &amp; pages inside module
                                </p>
                                <div className="space-y-1.5">
                                  {tabItems.map((sf) =>
                                    renderToggleRow({
                                      key: sf.key,
                                      label: sf.label,
                                      description: sf.description,
                                      checked: isSchoolFeatureOn(mod.key, sf.key),
                                      disabled: !canEdit || !on,
                                      lockNote: !on ? 'Turn on parent module above to customize' : undefined,
                                      onClick: () =>
                                        onChangeEnabledSubFeatures((prev) => ({
                                          ...prev,
                                          [sf.key]: !isSchoolFeatureOn(mod.key, sf.key),
                                        })),
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                            {policyItems.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-[11px] font-semibold text-[#52627A]">
                                  Policies &amp; field options
                                </p>
                                <div className="space-y-1.5">
                                  {policyItems.map((sf) =>
                                    renderToggleRow({
                                      key: sf.key,
                                      label: sf.label,
                                      description: sf.description,
                                      checked: isSchoolFeatureOn(mod.key, sf.key),
                                      disabled: !canEdit || !on,
                                      lockNote: !on ? 'Turn on parent module above to customize' : undefined,
                                      onClick: () =>
                                        onChangeEnabledSubFeatures((prev) => ({
                                          ...prev,
                                          [sf.key]: !isSchoolFeatureOn(mod.key, sf.key),
                                        })),
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
          </div>

          <Card className="p-4">
            <button
              type="button"
              disabled={!canEdit}
              onClick={onTogglePrincipalAttendance}
              className="w-full flex items-center justify-between gap-3 text-left"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B2545]">
                  Allow Principal to mark attendance directly (Owner-Principal mode)
                </p>
                <p className="text-xs text-[#52627A] mt-0.5">
                  Keep OFF when teaching staff mark attendance — Principals see a view-only tracker showing who marked each class.
                </p>
              </div>
              {allowPrincipalAttendanceMarking ? (
                <ToggleRight className="w-7 h-7 text-[#00735F] shrink-0" />
              ) : (
                <ToggleLeft className="w-7 h-7 text-slate-400 shrink-0" />
              )}
            </button>
          </Card>
        </div>
      )}

      {/* Teacher or Parent Role Grid */}
      {(roleView === 'TEACHER' || roleView === 'PARENT') && (
        <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(portalModules[roleView] || [])
            .filter((mod) => {
              const schoolOn = isSchoolModuleOn(mod.key);
              const roleOn = schoolOn && roleModuleAccess[roleView]?.[mod.key] !== false;
              if (statusFilter === 'ON' && !roleOn) return false;
              if (statusFilter === 'OFF' && roleOn) return false;
              if (!q) return true;
              const subs = roleSubFeatureCatalog[roleView]?.[mod.key] || [];
              return (
                mod.label.toLowerCase().includes(q) ||
                subs.some(
                  (sf) =>
                    sf.label.toLowerCase().includes(q) ||
                    sf.description.toLowerCase().includes(q)
                )
              );
            })
            .map((mod) => {
              const isLicensed = licensedModules[mod.key] !== false;
              const schoolOn = isSchoolModuleOn(mod.key);
              const roleOn = roleModuleAccess[roleView]?.[mod.key] !== false;
              const effectiveModOn = schoolOn && roleOn;
              const subItems = roleSubFeatureCatalog[roleView]?.[mod.key] || [];
              const onSubCount = subItems.filter(
                (sf) => getRoleSubState(roleView, mod.key, sf).effectiveOn
              ).length;
              const cardKey = `${roleView}:${mod.key}`;
              const isOpen =
                expandedKey === cardKey ||
                (Boolean(q) && subItems.some((sf) => sf.label.toLowerCase().includes(q)));

              return (
                <Card key={cardKey} className="overflow-hidden border border-slate-200">
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#0B2545]">{mod.label}</h3>
                        {!isLicensed ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-[#9A4B00]">
                            <Lock className="w-2.5 h-2.5" /> Upgrade plan
                          </span>
                        ) : !schoolOn ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-[#9A4B00] border border-amber-200">
                            Off at school level
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-[#52627A] mt-0.5 font-mono">{mod.route}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canEdit || !schoolOn}
                      onClick={() =>
                        onChangeRoleModuleAccess((prev) => ({
                          ...prev,
                          [roleView]: {
                            ...(prev[roleView] || {}),
                            [mod.key]: !roleOn,
                          },
                        }))
                      }
                      aria-label={`Toggle ${mod.label} for ${roleView}`}
                      className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-end disabled:cursor-not-allowed"
                    >
                      {!isLicensed ? (
                        <Lock className="w-5 h-5 text-[#9A4B00]" />
                      ) : effectiveModOn ? (
                        <ToggleRight className="w-7 h-7 text-[#00735F]" />
                      ) : (
                        <ToggleLeft className="w-7 h-7 text-slate-400" />
                      )}
                    </button>
                  </div>

                  {subItems.length > 0 && (
                    <div className="border-t border-slate-100 bg-[#F2F6F9]/60">
                      <button
                        type="button"
                        onClick={() => setExpandedKey(expandedKey === cardKey ? '' : cardKey)}
                        className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#0A66C2] hover:bg-[#F2F6F9] transition-colors"
                      >
                        <span>
                          Inner features ({onSubCount} / {subItems.length} ON)
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 space-y-1.5">
                          {subItems.map((sf) => {
                            const st = getRoleSubState(roleView, mod.key, sf);
                            const lockNote = st.schoolBlocked
                              ? 'Off at school level — enable in Principal Dashboard'
                              : !st.roleModOn
                                ? `Turn on ${mod.label} above to customize`
                                : undefined;
                            return renderToggleRow({
                              key: `${cardKey}:${sf.key}`,
                              label: sf.label,
                              description: sf.description,
                              checked: st.effectiveOn,
                              disabled: !canEdit || st.schoolBlocked || !st.roleModOn,
                              lockNote,
                              onClick: () =>
                                onChangeRoleSubFeatures((prev) => ({
                                  ...prev,
                                  [roleView]: {
                                    ...(prev[roleView] || {}),
                                    [mod.key]: {
                                      ...(prev[roleView]?.[mod.key] || {}),
                                      [sf.key]: !st.ownOn,
                                    },
                                  },
                                })),
                            });
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
        </div>

        {roleView === 'TEACHER' && teacherDelegatableModules.length > 0 && (
          <Card className="p-4 sm:p-5 space-y-3 border border-[#0A66C2]/25 bg-white">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">
                  Delegated Principal Tasks (Transfer to Teacher App)
                </h3>
                <p className="text-xs text-[#52627A] mt-0.5">
                  Hand over selected Principal tasks to teachers when needed — each task appears automatically in the Teacher Portal sidebar.
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#0A66C2] border border-blue-200">
                {teacherDelegatableModules.filter((d) => teacherDelegatedModules[d.key] === true).length} / {teacherDelegatableModules.length} delegated
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {teacherDelegatableModules.map((item) => {
                const isOn = teacherDelegatedModules[item.key] === true;
                return renderToggleRow({
                  key: `delegate-${item.key}`,
                  label: item.label,
                  description: item.description,
                  checked: isOn,
                  disabled: !canEdit,
                  onClick: () =>
                    onChangeTeacherDelegatedModules((prev) => ({
                      ...prev,
                      [item.key]: !isOn,
                    })),
                });
              })}
            </div>
          </Card>
        )}
        </div>
      )}
    </div>
  );
}
