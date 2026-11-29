/**
 * MCybTech CAL — System Settings & Administration
 *
 * Configuration and maintenance console:
 * - Operator profile and credential updates (local user ID and password)
 * - Visual appearance (dark/light theme toggle)
 * - Deterministic ID resequencing and gap repair (PID, TID, SID, EID)
 * - Full JSON data backup (with optional credential redaction) and restore
 * - Database sanitization and factory reset
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  User, Moon, Sun, Monitor, Hash, Database,
  Check, AlertTriangle, Download, Upload, RotateCcw, RotateCw,
  Save, Trash2, LogOut, CheckCircle2, AlertCircle,
  RefreshCw, Sparkles, ChevronRight, Settings as SettingsIcon,
  Palette, Key, Shield, ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, type ThemeMode } from '../context/ThemeContext';
import {
  updateUserProfile, clearAllAccountData, restoreBackup,
  exportFullBackup, getProjects, getTools, getSteps,
  updateProjectPid, updateToolTid, updateStepSid,
  getAllEvidence, getEvidence, updateEvidenceEid,
  getUserStorageKey,
  type UserRoleTag, type Project, type Tool, type Step, type EvidenceItem
} from '../database/db';
import { vaultGetItem, vaultSetItem } from '../utils/storageVault';
import { updateLocalCredentials, getLocalAccount } from '../services/localAuth';
import { TERMS_CONTENT, TERMS_NOTICE } from '../components/TermsAgreementModal';
type Tab = 'account' | 'appearance' | 'ids' | 'data' | 'policy';
type IdScope = 'projects' | 'tools' | 'steps' | 'evidence';

const PRESET_ROLES: UserRoleTag[] = [
  'Student', 'Practitioner', 'Penetration Tester', 'Bug Bounty Hunter', 'Custom'
];

interface DraftItem {
  id: string;
  currentId: string;
  name: string;
  extra?: string;
}

const TAB_NAV = [
  {
    id: 'account',
    label: 'Account & Profile',
    desc: 'Name, credentials, sign out',
    icon: User,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    desc: 'Dark, light, system theme',
    icon: Palette,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/30',
  },
  {
    id: 'ids',
    label: 'ID Manager',
    desc: 'Reorder PID, TID, SID, EID',
    icon: Hash,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
  },
  {
    id: 'data',
    label: 'Data & Backups',
    desc: 'Export, import, clear data',
    icon: Database,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
  },
  {
    id: 'policy',
    label: 'Terms of Use',
    desc: 'Authorized lab rules & ethics',
    icon: Shield,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
  },
] as const;

export default function Settings() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { theme, themeMode, setThemeMode } = useTheme();

  const [activeTab, setActiveTab] = useState<Tab>('account');
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ── ACCOUNT STATE ──
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [roleTag, setRoleTag] = useState<UserRoleTag>(profile?.roleTag || 'Practitioner');
  const [customRole, setCustomRole] = useState(profile?.customRole || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // ── CREDENTIALS UPDATE STATE ──
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [credError, setCredError] = useState<string | null>(null);
  const [credSuccess, setCredSuccess] = useState<string | null>(null);
  const [updatingCreds, setUpdatingCreds] = useState(false);

  async function handleUpdateCredentials(e: React.FormEvent) {
    e.preventDefault();
    setCredError(null);
    setCredSuccess(null);
    if (!currentPassword) {
      setCredError('Current password required to verify identity.');
      return;
    }
    if (newPassword) {
      if (newPassword.length < 7 || newPassword.length > 12) {
        setCredError('New password must be between 7 and 12 characters.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setCredError('New passwords do not match.');
        return;
      }
    }
    if (!newPassword && (!newUserId || !newUserId.trim())) {
      setCredError('Provide a new User ID or a new password.');
      return;
    }

    setUpdatingCreds(true);
    try {
      await updateLocalCredentials(currentPassword, newUserId.trim() || undefined, newPassword || undefined);
      setCredSuccess('Credentials updated successfully. Old password data completely purged.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNewUserId('');
      refreshProfile();
    } catch (err: any) {
      setCredError(err.message || 'Failed to update credentials.');
    } finally {
      setUpdatingCreds(false);
    }
  }

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setRoleTag(profile.roleTag || 'Practitioner');
      setCustomRole(profile.customRole || '');
    }
  }, [profile]);

  async function handleSaveProfile() {
    setSavingProfile(true);
    setSaveSuccess(null);
    setErrorMessage(null);
    try {
      await updateUserProfile({
        displayName: displayName.trim(),
        roleTag,
        customRole: roleTag === 'Custom' ? customRole.trim() : undefined,
      });
      await refreshProfile();
      setSaveSuccess('Profile saved!');
      setTimeout(() => setSaveSuccess(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  // ── ID MANAGER STATE ──
  const [idScope, setIdScope] = useState<IdScope>('projects');
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [selectedProjectIdForSteps, setSelectedProjectIdForSteps] = useState('');
  const [loadingItems, setLoadingItems] = useState(false);
  const [historyStack, setHistoryStack] = useState<DraftItem[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [isApplyingChanges, setIsApplyingChanges] = useState(false);
  const [showIdConfirmModal, setShowIdConfirmModal] = useState(false);
  const [idCautionChecked, setIdCautionChecked] = useState(false);

  const currentDraft = historyIndex >= 0 && historyIndex < historyStack.length
    ? historyStack[historyIndex] : [];

  const duplicateIds = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of currentDraft) {
      const clean = item.currentId.trim().toUpperCase();
      counts.set(clean, (counts.get(clean) || 0) + 1);
    }
    const dupes = new Set<string>();
    counts.forEach((cnt, val) => {
      if (cnt > 1 && val) dupes.add(val);
    });
    return dupes;
  }, [currentDraft]);

  const hasDuplicates = duplicateIds.size > 0;

  const idStats = React.useMemo(() => {
    const prefix = idScope === 'projects' ? 'PID' : idScope === 'tools' ? 'TID' : idScope === 'steps' ? 'SID' : 'EID';
    let highestNum = 0;
    for (const item of currentDraft) {
      const match = item.currentId.match(new RegExp(`${prefix}-(\\d+)`, 'i'));
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > highestNum) highestNum = n;
      }
    }
    const nextNum = highestNum + 1;
    return {
      highestId: highestNum > 0 ? `${prefix}-${String(highestNum).padStart(3, '0')}` : 'None',
      nextId: `${prefix}-${String(nextNum).padStart(3, '0')}`,
      totalCount: currentDraft.length,
    };
  }, [currentDraft, idScope]);

  const loadCurrentScopeItems = useCallback(async () => {
    setLoadingItems(true);
    try {
      if (idScope === 'projects') {
        const ps = await getProjects();
        setProjectsList(ps);
        const draft = ps.map(p => ({
          id: p.id!, currentId: p.pid || 'PID-???',
          name: p.name, extra: p.targetIp ? `IP: ${p.targetIp}` : (p.platform || ''),
        }));
        setHistoryStack([draft]); setHistoryIndex(0); setHasPendingChanges(false);
      } else if (idScope === 'tools') {
        const ts = await getTools();
        const draft = ts.map(t => ({
          id: t.id!, currentId: t.tid || 'TID-???',
          name: t.name, extra: t.category,
        }));
        setHistoryStack([draft]); setHistoryIndex(0); setHasPendingChanges(false);
      } else if (idScope === 'steps') {
        const ps = await getProjects();
        setProjectsList(ps);
        const pid = selectedProjectIdForSteps || ps[0]?.id || '';
        setSelectedProjectIdForSteps(pid);
        if (pid) {
          const ss = await getSteps(pid);
          const draft = ss.map(s => ({
            id: s.id!, currentId: s.sid || `SID-${String(s.order || 1).padStart(3, '0')}`,
            name: s.toolName || s.command || s.title || `Step #${s.order}`, extra: s.phase,
          }));
          setHistoryStack([draft]); setHistoryIndex(0); setHasPendingChanges(false);
        } else {
          setHistoryStack([[]]); setHistoryIndex(0); setHasPendingChanges(false);
        }
      } else if (idScope === 'evidence') {
        const ps = await getProjects();
        setProjectsList(ps);
        const pid = selectedProjectIdForSteps || ps[0]?.id || '';
        setSelectedProjectIdForSteps(pid);
        const evList = pid ? await getEvidence(pid) : await getAllEvidence();
        const draft = evList.map(e => ({
          id: e.id!, currentId: e.eid || `EID-${String(e.order || 1).padStart(3, '0')}`,
          name: e.title || 'Untitled Evidence', extra: e.evidenceType,
        }));
        setHistoryStack([draft]); setHistoryIndex(0); setHasPendingChanges(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load items.');
    } finally { setLoadingItems(false); }
  }, [idScope, selectedProjectIdForSteps]);

  useEffect(() => {
    if (activeTab === 'ids') loadCurrentScopeItems();
  }, [activeTab, idScope, loadCurrentScopeItems]);

  const pushSnapshot = (newDraft: DraftItem[]) => {
    const next = historyStack.slice(0, historyIndex + 1);
    next.push(newDraft);
    setHistoryStack(next); setHistoryIndex(next.length - 1); setHasPendingChanges(true);
  };

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) setHistoryIndex(p => p - 1);
  }, [historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < historyStack.length - 1) setHistoryIndex(p => p + 1);
  }, [historyIndex, historyStack.length]);

  useEffect(() => {
    if (activeTab !== 'ids') return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault(); handleRedo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTab, handleUndo, handleRedo]);

  function handleAutoSequence() {
    if (!currentDraft.length) return;
    const prefix = idScope === 'projects' ? 'PID' : idScope === 'tools' ? 'TID' : idScope === 'steps' ? 'SID' : 'EID';
    pushSnapshot(currentDraft.map((item, i) => ({
      ...item, currentId: `${prefix}-${String(i + 1).padStart(3, '0')}`,
    })));
  }

  function handleEditId(idx: number, raw: string) {
    const val = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    pushSnapshot(currentDraft.map((item, i) => i === idx ? { ...item, currentId: val } : item));
  }

  function handleShift(from: number, to: number) {
    if (from < 0 || to < 0 || from >= currentDraft.length || to >= currentDraft.length) return;
    const updated = [...currentDraft];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    const prefix = idScope === 'projects' ? 'PID' : idScope === 'tools' ? 'TID' : idScope === 'steps' ? 'SID' : 'EID';
    pushSnapshot(updated.map((item, i) => ({
      ...item, currentId: `${prefix}-${String(i + 1).padStart(3, '0')}`,
    })));
  }

  function requestApply() {
    if (hasDuplicates) {
      setErrorMessage('Cannot apply changes: Duplicate IDs detected. Resolve duplicates first.');
      return;
    }
    setShowIdConfirmModal(true);
    setIdCautionChecked(false);
  }

  async function handleConfirmApply() {
    setShowIdConfirmModal(false);
    setIsApplyingChanges(true); setSaveSuccess(null); setErrorMessage(null);
    try {
      if (idScope === 'projects') {
        for (const item of currentDraft) await updateProjectPid(item.id, item.currentId);
      } else if (idScope === 'tools') {
        for (const item of currentDraft) await updateToolTid(item.id, item.currentId);
      } else if (idScope === 'steps') {
        for (let i = 0; i < currentDraft.length; i++)
          await updateStepSid(currentDraft[i].id, currentDraft[i].currentId, i + 1);
      } else if (idScope === 'evidence') {
        for (let i = 0; i < currentDraft.length; i++)
          await updateEvidenceEid(currentDraft[i].id, currentDraft[i].currentId, i + 1);
      }
      setHasPendingChanges(false);
      setSaveSuccess('IDs updated successfully!');
      setTimeout(() => setSaveSuccess(null), 3000);
      await loadCurrentScopeItems();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save IDs.');
    } finally { setIsApplyingChanges(false); }
  }

  // ── BACKUP STATE ──
  const [redactSecrets, setRedactSecrets] = useState(() => {
    try {
      const s = vaultGetItem(getUserStorageKey('redact_backup_secrets'));
      return s !== null ? s === 'true' : true;
    } catch { return true; }
  });
  const [exportingBackup, setExportingBackup] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [parsedBackupData, setParsedBackupData] = useState<any>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [tagIpid, setTagIpid] = useState(true);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [confirmDeleteInput, setConfirmDeleteInput] = useState('');
  const [isClearingData, setIsClearingData] = useState(false);

  const toggleRedact = (v: boolean) => {
    setRedactSecrets(v);
    try { vaultSetItem(getUserStorageKey('redact_backup_secrets'), String(v)); } catch {}
  };

  async function handleExport() {
    setExportingBackup(true);
    try {
      const backup = await exportFullBackup({ redactSecrets });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MCybTech_Backup_${new Date().toISOString().slice(0, 10)}_${redactSecrets ? 'Sanitized' : 'Full'}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveSuccess('Backup downloaded! Notice: This backup contains assessment data and evidence logs. Store it safely.');
      setTimeout(() => setSaveSuccess(null), 6000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Export failed.');
    } finally { setExportingBackup(false); }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.data || parsed.projects) { setParsedBackupData(parsed); setShowImportModal(true); }
        else setErrorMessage('Invalid backup file format.');
      } catch { setErrorMessage('Failed to parse JSON file.'); }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleConfirmRestore() {
    if (!parsedBackupData) return;
    setIsRestoring(true);
    try {
      const res = await restoreBackup(parsedBackupData, { mode: importMode, tagIpid });
      setShowImportModal(false); setParsedBackupData(null);
      setSaveSuccess(`Restored ${res.projectCount} project(s) and ${res.toolCount} tool(s)!`);
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Restore failed.');
    } finally { setIsRestoring(false); }
  }

  async function handleConfirmClear() {
    // Compare case-insensitively — CSS uppercase only changes display, not actual value
    if (confirmDeleteInput.trim().toUpperCase() !== 'DELETE DATA') return;
    setIsClearingData(true);
    try {
      await clearAllAccountData();
      setShowClearModal(false); setConfirmDeleteInput('');
      setSaveSuccess('All data cleared. Your login is preserved.');
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to clear data.');
    } finally { setIsClearingData(false); }
  }

  const activeRoleBadge = roleTag === 'Custom' ? (customRole || 'Custom') : roleTag;
  const initials = (displayName || user?.email || 'U')[0].toUpperCase();
  // Check typed value case-insensitively for button enable
  const deleteConfirmed = confirmDeleteInput.trim().toUpperCase() === 'DELETE DATA';

  return (
    <div className="w-full max-w-[1400px] mx-auto pb-12 animate-fade-in">

      {/* ── TOASTS ── */}
      <div className="space-y-2 mb-5">
        {saveSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 text-xs flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" /><span className="font-semibold">{saveSuccess}</span></div>
            <button onClick={() => setSaveSuccess(null)} className="opacity-50 hover:opacity-100 ml-4">✕</button>
          </div>
        )}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-500 text-xs flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /><span className="font-semibold">{errorMessage}</span></div>
            <button onClick={() => setErrorMessage(null)} className="opacity-50 hover:opacity-100 ml-4">✕</button>
          </div>
        )}
      </div>

      <div className="flex gap-6 items-start">

        {/* ══════════════════════════════════════════════ */}
        {/* SIDEBAR NAVIGATION                            */}
        {/* ══════════════════════════════════════════════ */}
        <div className="w-64 shrink-0 space-y-3">
          {/* Profile card at top of sidebar */}
          <div className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-bold text-base shrink-0 shadow-md">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                {displayName || user?.email?.split('@')[0] || 'Operator'}
              </div>
              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-600/20 text-brand-400 border border-brand-500/30">
                {activeRoleBadge}
              </span>
            </div>
          </div>

          {/* Nav items */}
          <nav className="card overflow-hidden divide-y divide-[var(--border)]">
            {TAB_NAV.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id as Tab); setSaveSuccess(null); setErrorMessage(null); }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all group ${
                    active
                      ? 'bg-brand-600/10 border-l-2 border-l-brand-500'
                      : 'hover:bg-[var(--bg-secondary)] border-l-2 border-l-transparent'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tab.bg} border ${tab.border}`}>
                    <Icon className={`w-4 h-4 ${tab.color}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-semibold truncate ${active ? 'text-brand-400' : 'text-[var(--text-primary)]'}`}>
                      {tab.label}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">{tab.desc}</div>
                  </div>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-opacity ${active ? 'text-brand-400 opacity-100' : 'opacity-0 group-hover:opacity-40'}`} />
                </button>
              );
            })}
          </nav>

          {/* Version info */}
          <div className="px-2 text-[10px] text-[var(--text-muted)] font-mono">
            Platform Build v1.0
          </div>
        </div>

        {/* ══════════════════════════════════════════════ */}
        {/* CONTENT AREA                                  */}
        {/* ══════════════════════════════════════════════ */}
        <div className="flex-1 min-w-0">

          {/* ─── TAB: ACCOUNT & PROFILE ─── */}
          {activeTab === 'account' && (
            <div className="space-y-5 animate-fade-in">
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[var(--border)]">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
                    <User className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">Identity & Profile</h2>
                    <p className="text-[11px] text-[var(--text-muted)]">Displayed in the sidebar, header, and reports</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left — Form */}
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[var(--text-primary)] block">Display Name</label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={e => setDisplayName(e.target.value)}
                        placeholder="e.g. Alex M., CyberLead, Recon7"
                        className="input w-full"
                      />
                      <p className="text-[11px] text-[var(--text-muted)]">Replaces your email in navigation bars.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-[var(--text-primary)] block">Professional Role Tag</label>
                      <div className="grid grid-cols-2 gap-2">
                        {PRESET_ROLES.map(role => {
                          const selected = roleTag === role;
                          return (
                            <button
                              key={role}
                              type="button"
                              onClick={() => setRoleTag(role)}
                              className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                                selected
                                  ? 'bg-brand-600/15 border-brand-500 shadow-sm'
                                  : 'bg-[var(--bg-secondary)] border-[var(--border)] hover:border-brand-500/50'
                              }`}
                            >
                              <span className={`text-xs font-semibold ${selected ? 'text-brand-400' : 'text-[var(--text-primary)]'}`}>
                                {role}
                              </span>
                              {selected && <Check className="w-3.5 h-3.5 text-brand-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {roleTag === 'Custom' && (
                        <input
                          type="text"
                          value={customRole}
                          onChange={e => setCustomRole(e.target.value)}
                          placeholder="e.g. Red Team Operator, Threat Hunter"
                          className="input w-full text-xs mt-1"
                        />
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        onClick={handleSaveProfile}
                        disabled={savingProfile}
                        className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingProfile ? 'Saving...' : 'Save Profile'}
                      </button>
                    </div>
                  </div>

                  {/* Right — Preview + Account */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] space-y-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Live Preview</p>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border)]">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow">
                          {(displayName || user?.email || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-[var(--text-primary)]">{displayName || 'Your Name'}</span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-600/20 text-brand-400 border border-brand-500/30">
                              {activeRoleBadge}
                            </span>
                          </div>
                          <p className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5 truncate">{user?.email}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] space-y-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Local Operator</p>
                      <p className="text-xs font-mono text-[var(--text-primary)] truncate">{displayName || user?.displayName || user?.email || 'Standalone Local User'}</p>
                      <button
                        onClick={signOut}
                        className="w-full py-2 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security & Credentials (Single-User Local Auth) */}
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[var(--border)]">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                    <Key className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">Security & Credentials</h2>
                    <p className="text-[11px] text-[var(--text-muted)]">Update User ID or password (7 to 12 characters). Old password data is purged completely.</p>
                  </div>
                </div>

                <form onSubmit={handleUpdateCredentials} className="max-w-xl space-y-4">
                  {credSuccess && (
                    <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>{credSuccess}</span>
                    </div>
                  )}

                  {credError && (
                    <div className="p-3 rounded-xl border border-red-500/40 bg-red-950/40 text-xs text-red-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{credError}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[var(--text-primary)] block">
                      Current Password <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password to verify identity"
                      className="input w-full text-xs"
                      autoComplete="off"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[var(--text-primary)] block">
                        New User ID <span className="text-[10px] text-[var(--text-muted)]">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={newUserId}
                        onChange={e => setNewUserId(e.target.value)}
                        placeholder="Leave blank to keep current"
                        className="input w-full text-xs"
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[var(--text-primary)] block">
                        New Password <span className="text-[10px] text-[var(--text-muted)]">(7 to 12 characters)</span>
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        maxLength={12}
                        className="input w-full text-xs"
                        autoComplete="off"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[var(--text-primary)] block">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmNewPassword}
                        onChange={e => setConfirmNewPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        maxLength={12}
                        className="input w-full text-xs"
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={updatingCreds}
                      className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2"
                    >
                      <Key className="w-3.5 h-3.5" />
                      {updatingCreds ? 'Updating...' : 'Update Credentials'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ─── TAB: APPEARANCE ─── */}
          {activeTab === 'appearance' && (
            <div className="card p-6 space-y-6 animate-fade-in">
              <div className="flex items-center gap-2 pb-4 border-b border-[var(--border)]">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
                  <Palette className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">Appearance & Theme</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">Choose how the interface looks</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    mode: 'dark' as ThemeMode,
                    icon: Moon,
                    label: 'Dark Mode',
                    desc: 'High-contrast cyber interface. Easy on the eyes in dim environments.',
                    activeClass: 'ring-2 ring-cyan-500/40 border-cyan-500 bg-slate-900',
                    iconClass: 'text-cyan-400 bg-slate-800 border-slate-700',
                    labelClass: 'text-white',
                    descClass: 'text-slate-400',
                    badge: 'bg-cyan-500 text-slate-950',
                  },
                  {
                    mode: 'light' as ThemeMode,
                    icon: Sun,
                    label: 'Light Mode',
                    desc: 'Clean daylight palette. Great for presentations and bright rooms.',
                    activeClass: 'ring-2 ring-blue-400/40 border-blue-500 bg-slate-50',
                    iconClass: 'text-amber-500 bg-amber-50 border-amber-200',
                    labelClass: 'text-slate-900',
                    descClass: 'text-slate-500',
                    badge: 'bg-blue-600 text-white',
                  },
                  {
                    mode: 'system' as ThemeMode,
                    icon: Monitor,
                    label: 'System Default',
                    desc: 'Automatically follows your OS dark/light schedule.',
                    activeClass: 'ring-2 ring-brand-500/40 border-brand-500 bg-brand-950/30',
                    iconClass: 'text-brand-400 bg-brand-500/10 border-brand-500/30',
                    labelClass: 'text-[var(--text-primary)]',
                    descClass: 'text-[var(--text-muted)]',
                    badge: 'bg-brand-600 text-white',
                  },
                ].map(opt => {
                  const Icon = opt.icon;
                  const active = themeMode === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => setThemeMode(opt.mode)}
                      className={`p-5 rounded-2xl border text-left transition-all relative ${
                        active ? opt.activeClass : 'border-[var(--border)] bg-[var(--bg-secondary)] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${opt.iconClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        {active && (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${opt.badge}`}>ACTIVE</span>
                        )}
                      </div>
                      <h3 className={`text-sm font-bold mb-1.5 ${opt.labelClass}`}>{opt.label}</h3>
                      <p className={`text-xs leading-relaxed ${opt.descClass}`}>{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] text-xs font-mono">
                <span className="text-[var(--text-muted)]">Currently active</span>
                <span className="font-bold text-brand-400 uppercase tracking-wider">{theme} mode</span>
              </div>
            </div>
          )}

          {/* ─── TAB: ID MANAGER ─── */}
          {activeTab === 'ids' && (
            <div className="card p-6 space-y-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                    <Hash className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">ID Sequence Manager</h2>
                    <p className="text-[11px] text-[var(--text-muted)]">Edit, reorder, or re-sequence PIDs, TIDs, SIDs, EIDs</p>
                  </div>
                </div>

                {/* Scope switcher */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                  {(['projects', 'tools', 'steps', 'evidence'] as IdScope[]).map(scope => (
                    <button
                      key={scope}
                      onClick={() => setIdScope(scope)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        idScope === scope ? 'bg-brand-600 text-white shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {scope === 'projects' ? 'PID' : scope === 'tools' ? 'TID' : scope === 'steps' ? 'SID' : 'EID'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stats & Sequence Helper Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] text-xs">
                <div>
                  <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Active Scope</span>
                  <div className="font-bold text-[var(--text-primary)] font-mono text-sm">
                    {idScope === 'projects' ? 'Project IDs (PID)' : idScope === 'tools' ? 'Tool IDs (TID)' : idScope === 'steps' ? 'Step IDs (SID)' : 'Evidence IDs (EID)'}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Highest ID In Use</span>
                  <div className="font-bold text-cyan-400 font-mono text-sm">
                    {idStats.highestId}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Next Auto-Assign ID</span>
                  <div className="font-bold text-brand-400 font-mono text-sm">
                    {idStats.nextId}
                  </div>
                </div>
              </div>

              {/* Duplicate ID Warning Barrier */}
              {hasDuplicates && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs flex items-center justify-between gap-3 animate-fade-in">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                    <div>
                      <span className="font-bold block">Duplicate ID Conflict Detected!</span>
                      <span className="text-[11px] opacity-90">
                        The following ID(s) are duplicated: <strong className="font-mono underline">{Array.from(duplicateIds).join(', ')}</strong>. Every record must have a unique identifier before saving.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoSequence}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold text-xs shrink-0 hover:bg-rose-600 transition-colors"
                  >
                    Auto-Resolve Gaps
                  </button>
                </div>
              )}

              {/* Project selector for Steps or Evidence */}
              {(idScope === 'steps' || idScope === 'evidence') && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                  <label className="text-xs font-semibold text-[var(--text-primary)] shrink-0">Filter By Project:</label>
                  <select
                    value={selectedProjectIdForSteps}
                    onChange={e => setSelectedProjectIdForSteps(e.target.value)}
                    className="input text-xs flex-1 max-w-xs py-1.5"
                  >
                    {projectsList.map(p => (
                      <option key={p.id} value={p.id}>{p.pid} — {p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button onClick={handleUndo} disabled={historyIndex <= 0}
                    className="btn btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-30" title="Undo (Ctrl+Z)">
                    <RotateCcw className="w-3.5 h-3.5" /> Undo {historyIndex > 0 && <span className="text-[10px] opacity-60">({historyIndex})</span>}
                  </button>
                  <button onClick={handleRedo} disabled={historyIndex >= historyStack.length - 1}
                    className="btn btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 disabled:opacity-30" title="Redo (Ctrl+Y)">
                    <RotateCw className="w-3.5 h-3.5" /> Redo
                  </button>
                  <div className="w-px h-5 bg-[var(--border)]" />
                  <button onClick={handleAutoSequence}
                    className="px-3 py-1.5 rounded-lg border border-cyan-500/30 text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold flex items-center gap-1.5 transition-all">
                    <Sparkles className="w-3.5 h-3.5" /> Auto Re-align Sequence
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {hasPendingChanges && (
                    <button onClick={loadCurrentScopeItems} className="text-xs text-[var(--text-muted)] hover:text-rose-500 px-2 py-1.5 transition-all">
                      Discard
                    </button>
                  )}
                  <button
                    onClick={requestApply}
                    disabled={!hasPendingChanges || isApplyingChanges || hasDuplicates}
                    className={`btn px-4 py-1.5 text-xs font-bold flex items-center gap-2 ${
                      hasPendingChanges && !hasDuplicates
                        ? 'btn-primary'
                        : 'opacity-30 cursor-not-allowed bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border)]'
                    }`}
                    title={hasDuplicates ? 'Resolve duplicate IDs before saving' : undefined}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isApplyingChanges ? 'Saving...' : 'Apply & Save'}
                  </button>
                </div>
              </div>

              {/* Hint */}
              <p className="text-[11px] text-[var(--text-muted)] px-1 leading-relaxed">
                💡 Edit IDs directly in the field (e.g. <span className="font-mono text-cyan-400">PID-004</span> or <span className="font-mono text-cyan-400">EID-001</span>) or use ▲ ▼ to reorder rows.
                Click <strong className="text-[var(--text-primary)]">Auto Re-align Sequence</strong> to eliminate gaps and sequence from 001.
                Changes only persist to the ledger when you click <strong className="text-[var(--text-primary)]">Apply & Save</strong>.
              </p>

              {/* Table */}
              {loadingItems ? (
                <div className="p-10 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                  <RefreshCw className="w-4 h-4 animate-spin text-brand-400" /> Loading...
                </div>
              ) : currentDraft.length === 0 ? (
                <div className="p-10 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border)] rounded-xl">
                  No {idScope} records found. Create entries in the workspace to manage their sequence.
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--border)] overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-secondary)] border-b border-[var(--border)] text-[10px] uppercase font-mono tracking-wider text-[var(--text-muted)]">
                      <tr>
                        <th className="py-3 px-3 w-10 text-center">#</th>
                        <th className="py-3 px-4 w-40">ID</th>
                        <th className="py-3 px-4">Name / Title</th>
                        <th className="py-3 px-4 w-40 hidden md:table-cell">Type / Extra</th>
                        <th className="py-3 px-4 w-24 text-right">Move</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]/50 bg-[var(--bg-card)]">
                      {currentDraft.map((item, idx) => {
                        const isDupe = duplicateIds.has(item.currentId.trim().toUpperCase());
                        return (
                          <tr key={item.id} className={`transition-colors group ${
                            isDupe ? 'bg-rose-500/10 hover:bg-rose-500/15' : 'hover:bg-brand-500/5'
                          }`}>
                            <td className="py-3 px-3 text-center font-mono text-[var(--text-muted)] text-[11px]">{idx + 1}</td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={item.currentId}
                                  onChange={e => handleEditId(idx, e.target.value)}
                                  className={`px-2.5 py-1.5 text-xs font-mono font-bold w-28 rounded-lg border bg-[var(--bg-secondary)] focus:outline-none focus:ring-1 uppercase transition-all ${
                                    isDupe
                                      ? 'border-rose-500 text-rose-500 focus:ring-rose-500/40 ring-1 ring-rose-500/30'
                                      : 'border-[var(--border)] text-[var(--text-primary)] focus:border-brand-500 focus:ring-brand-500/30'
                                  }`}
                                />
                                {isDupe && (
                                  <span title="Duplicate ID">
                                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-semibold text-[var(--text-primary)] max-w-[200px] truncate">{item.name}</td>
                            <td className="py-3 px-4 text-[var(--text-muted)] text-[11px] font-mono truncate hidden md:table-cell">{item.extra || '—'}</td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button onClick={() => handleShift(idx, idx - 1)} disabled={idx === 0}
                                  className="p-1.5 rounded border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-brand-500 hover:text-brand-400 text-[var(--text-muted)] disabled:opacity-20 transition-all text-[10px]">▲</button>
                                <button onClick={() => handleShift(idx, idx + 1)} disabled={idx === currentDraft.length - 1}
                                  className="p-1.5 rounded border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-brand-500 hover:text-brand-400 text-[var(--text-muted)] disabled:opacity-20 transition-all text-[10px]">▼</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ─── TAB: DATA & BACKUPS ─── */}
          {activeTab === 'data' && (
            <div className="space-y-5 animate-fade-in">
              <div className="card p-6 space-y-5">
                <div className="flex items-center gap-2 pb-4 border-b border-[var(--border)]">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                    <Database className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">Data & Backups</h2>
                    <p className="text-[11px] text-[var(--text-muted)]">Export or restore your workspace data</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Export */}
                  <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] flex flex-col gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Download className="w-4 h-4 text-brand-400" />
                        <h3 className="text-xs font-bold text-[var(--text-primary)]">Export Backup</h3>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        Download all projects, findings, tools, and loot as a portable JSON file.
                      </p>
                      <label className="flex items-center gap-2 mt-3 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={redactSecrets}
                          onChange={e => toggleRedact(e.target.checked)}
                          className="rounded border-[var(--border)] text-brand-600 focus:ring-0 w-4 h-4"
                        />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">Redact Secrets (Recommended)</span>
                      </label>
                      <p className="text-[10px] text-[var(--text-muted)] ml-6 mt-0.5">Masks passwords with [REDACTED]. Preference saved.</p>
                    </div>
                    <button onClick={handleExport} disabled={exportingBackup}
                      className="btn btn-primary w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2 mt-auto">
                      <Download className="w-4 h-4" />
                      {exportingBackup ? 'Packaging...' : 'Download Backup (JSON)'}
                    </button>
                  </div>

                  {/* Import */}
                  <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] flex flex-col gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Upload className="w-4 h-4 text-cyan-400" />
                        <h3 className="text-xs font-bold text-[var(--text-primary)]">Restore from Backup</h3>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        Restore projects and findings from a previously exported MCybTech backup file.
                      </p>
                      <p className="text-[11px] text-cyan-500 font-medium mt-2">
                        Merge mode keeps existing data safe.
                      </p>
                    </div>
                    <div className="mt-auto">
                      <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileSelected} className="hidden" />
                      <button onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2.5 text-xs font-bold border border-cyan-500/40 text-cyan-500 bg-cyan-500/10 hover:bg-cyan-500/20 rounded-xl flex items-center justify-center gap-2 transition-all">
                        <Upload className="w-4 h-4" /> Select Backup File
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="p-5 rounded-2xl border-2 border-rose-500/40 bg-rose-500/5">
                <div className="flex items-center gap-2 text-rose-500 mb-3">
                  <AlertTriangle className="w-4 h-4" />
                  <h3 className="text-sm font-bold">Danger Zone</h3>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-4">
                  Permanently delete all projects, findings, tool executions, and loot.
                  <span className="block mt-1 font-semibold text-[var(--text-primary)]">Your login account will NOT be deleted.</span>
                </p>
                <div className="flex justify-end">
                  <button
                    onClick={() => { setConfirmDeleteInput(''); setShowClearModal(true); }}
                    className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/40 hover:bg-rose-500 text-rose-500 hover:text-white text-xs font-bold transition-all flex items-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear All Data
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB: TERMS OF USE & USER AGREEMENT ─── */}
          {activeTab === 'policy' && (
            <div className="space-y-5 animate-fade-in">
              <div className="card p-6 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[var(--text-primary)]">MCybTech CAL — Terms of Use &amp; User Agreement</h2>
                      <p className="text-[11px] text-[var(--text-muted)]">Version 1.0 &bull; 14-Point Active User Agreement</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Agreement Active
                  </span>
                </div>

                {/* Terms Notice Banner */}
                <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-xs flex items-start gap-3">
                  <Shield className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <p className="font-normal leading-relaxed text-[var(--text-secondary)]">
                    {TERMS_NOTICE}
                  </p>
                </div>

                <div className="space-y-4 text-xs leading-relaxed">
                  {TERMS_CONTENT.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] space-y-1.5">
                      <h3 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                        {item.title}
                      </h3>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>{/* end content area */}
      </div>{/* end flex layout */}

      {/* ══════════════════════════════════════════════ */}
      {/* IMPORT RESTORE MODAL                          */}
      {/* ══════════════════════════════════════════════ */}
      {showImportModal && parsedBackupData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-[var(--bg-primary)] border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-4 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">Confirm Restore</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Choose how to handle existing data</p>
                </div>
              </div>
              <button onClick={() => setShowImportModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-lg leading-none">✕</button>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] space-y-1 text-xs font-mono">
              {[
                ['Projects', (parsedBackupData?.data?.projects || parsedBackupData?.projects || []).length, 'text-cyan-500'],
                ['Tools', (parsedBackupData?.data?.tools || parsedBackupData?.tools || []).length, 'text-brand-400'],
                ['Date', parsedBackupData?.exportedAt ? new Date(parsedBackupData.exportedAt).toLocaleDateString() : 'Unknown', 'text-[var(--text-primary)]'],
              ].map(([label, val, cls]) => (
                <div key={String(label)} className="flex justify-between items-center py-1">
                  <span className="text-[var(--text-muted)]">{label}</span>
                  <span className={`font-bold ${cls}`}>{String(val)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--text-primary)]">Restoration Mode</p>
              {[
                { value: 'merge', label: 'Keep Both (Merge & Append)', desc: 'Existing data untouched. Backup added alongside.', accent: 'brand' },
                { value: 'replace', label: 'Replace All (Clean Restore)', desc: 'Clears current data, then restores backup.', accent: 'rose' },
              ].map(opt => (
                <label key={opt.value} className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  importMode === opt.value
                    ? opt.accent === 'rose' ? 'bg-rose-500/10 border-rose-500' : 'bg-brand-600/10 border-brand-500'
                    : 'bg-[var(--bg-secondary)] border-[var(--border)]'
                }`}>
                  <input type="radio" name="importMode" checked={importMode === opt.value}
                    onChange={() => setImportMode(opt.value as any)} className="mt-0.5 shrink-0" />
                  <div>
                    <span className={`text-xs font-bold block ${opt.accent === 'rose' ? 'text-rose-500' : 'text-[var(--text-primary)]'}`}>{opt.label}</span>
                    <span className="text-[11px] text-[var(--text-muted)] mt-0.5 block">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] cursor-pointer">
              <input type="checkbox" checked={tagIpid} onChange={e => setTagIpid(e.target.checked)} className="rounded w-4 h-4" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">Tag imported projects as IPID (IPID-001, IPID-002…)</span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button onClick={() => setShowImportModal(false)} className="btn btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button onClick={handleConfirmRestore} disabled={isRestoring} className="btn btn-primary px-5 py-2 text-xs font-bold flex items-center gap-2">
                <Upload className="w-3.5 h-3.5" />{isRestoring ? 'Restoring...' : 'Confirm Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* CLEAR DATA MODAL                              */}
      {/* ══════════════════════════════════════════════ */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[var(--bg-primary)] border-2 border-rose-500/60 rounded-2xl shadow-2xl p-6 space-y-4 animate-scale-in">
            <div className="flex items-center gap-3 pb-3 border-b border-rose-500/20">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Permanent Data Purge</h3>
                <span className="text-[11px] text-rose-500 font-semibold">This action cannot be undone</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/8 border border-rose-500/20 space-y-1.5 text-xs text-[var(--text-primary)] leading-relaxed">
              <p><strong className="text-rose-500">Warning:</strong> All projects, findings, tool commands, evidence, and loot will be permanently deleted.</p>
              <p className="text-[var(--text-muted)]">
                • Your login (email &amp; password) will <strong className="text-[var(--text-primary)]">NOT</strong> be deleted.<br />
                • You will remain signed in with an empty workspace.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-primary)] block">
                Type <code className="text-rose-500 font-mono font-bold bg-rose-500/10 px-1 rounded">DELETE DATA</code> to confirm:
              </label>
              {/* onChange stores value as-is; comparison uses .toUpperCase() so both "delete data" and "DELETE DATA" work */}
              <input
                type="text"
                value={confirmDeleteInput}
                onChange={e => setConfirmDeleteInput(e.target.value)}
                placeholder="Type here..."
                className="input w-full font-mono font-bold tracking-wider"
                autoFocus
              />
              {confirmDeleteInput.length > 0 && !deleteConfirmed && (
                <p className="text-[11px] text-rose-500">Keep typing: DELETE DATA</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button onClick={() => setShowClearModal(false)} className="btn btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button
                onClick={handleConfirmClear}
                disabled={!deleteConfirmed || isClearingData}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  deleteConfirmed
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/30 cursor-pointer'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border)] cursor-not-allowed opacity-50'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isClearingData ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ID SEQUENCE CHANGE CAUTION MODAL               */}
      {/* ══════════════════════════════════════════════ */}
      {showIdConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[var(--bg-primary)] border-2 border-amber-500/60 rounded-2xl shadow-2xl p-6 space-y-4 animate-scale-in">
            <div className="flex items-center gap-3 pb-3 border-b border-amber-500/20">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Caution: Modify ID Sequence</h3>
                <span className="text-[11px] text-amber-500 font-semibold">Alters historical ledger identifiers</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2 text-xs text-[var(--text-primary)] leading-relaxed">
              <p>
                You are about to re-sequence <strong>{currentDraft.length}</strong> {idScope.toUpperCase()} record(s).
              </p>
              <ul className="text-[11px] text-[var(--text-muted)] space-y-1 list-disc pl-4">
                <li>Modifying sequential identifiers changes the historical timeline of this ledger.</li>
                <li>Cross-references in past exported reports may not match updated IDs.</li>
              </ul>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={idCautionChecked}
                onChange={e => setIdCautionChecked(e.target.checked)}
                className="rounded mt-0.5 w-4 h-4 text-brand-600 focus:ring-0"
              />
              <span className="text-xs text-[var(--text-secondary)] font-medium">
                I understand this modifies ledger history and confirm I want to save these ID changes.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowIdConfirmModal(false)}
                className="btn btn-secondary px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                disabled={!idCautionChecked || isApplyingChanges}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  idCautionChecked
                    ? 'btn-primary shadow-lg cursor-pointer'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border)] cursor-not-allowed opacity-50'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                {isApplyingChanges ? 'Applying...' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
