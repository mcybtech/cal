import React, { useState, useEffect, useRef } from 'react';
import { Layers, Server, Cpu, Plus, Edit2, Trash2, Check } from 'lucide-react';
import {
  getPlatforms, createPlatform, updatePlatform, deletePlatform, seedPlatformsIfEmpty,
  getEnvironments, createEnvironment, updateEnvironment, deleteEnvironment, seedEnvironmentsIfEmpty,
  getPhases, createPhase, updatePhase, deletePhase, seedPhasesIfEmpty,
  type Platform, type EnvironmentPreset, type PhasePreset,
} from '../database/db';

const inputProps = {
  autoComplete: 'off' as const,
  autoCorrect: 'off' as const,
  autoCapitalize: 'off' as const,
  spellCheck: false as const,
};

interface PlatformEnvironmentManagerProps {
  initialTab?: 'platforms' | 'environments';
}

/**
 * PlatformEnvironmentManager Component
 * 
 * Manages configuration presets for assessment operations:
 * - Platforms: Target platforms and lab types (Local VM, Cloud, Physical, etc.)
 * - Environments: Target architecture types (Web App, Active Directory, API, etc.)
 * - Phases: Operational assessment methodologies and stages
 */
export default function PlatformEnvironmentManager({ initialTab = 'platforms' }: PlatformEnvironmentManagerProps) {
  const [tab, setTab] = useState<'platforms' | 'environments'>(initialTab);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Input element refs for keyboard focus
  const platformInputRef = useRef<HTMLInputElement>(null);
  const envInputRef = useRef<HTMLInputElement>(null);
  const phaseInputRef = useRef<HTMLInputElement>(null);

  // State: Platforms
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [newPlatform, setNewPlatform] = useState('');
  const [editingPlatformId, setEditingPlatformId] = useState<string | null>(null);
  const [editingPlatformName, setEditingPlatformName] = useState('');

  // State: Environments
  const [environments, setEnvironments] = useState<EnvironmentPreset[]>([]);
  const [newEnv, setNewEnv] = useState('');
  const [editingEnvId, setEditingEnvId] = useState<string | null>(null);
  const [editingEnvName, setEditingEnvName] = useState('');

  // State: Phases
  const [phases, setPhases] = useState<PhasePreset[]>([]);
  const [newPhase, setNewPhase] = useState('');
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingPhaseName, setEditingPhaseName] = useState('');

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab]);

  // Load presets from local storage on mount
  useEffect(() => {
    getPlatforms().then(async p => p.length === 0 ? await seedPlatformsIfEmpty() : p).then(setPlatforms);
    getEnvironments().then(async e => e.length === 0 ? await seedEnvironmentsIfEmpty() : e).then(setEnvironments);
    getPhases().then(async ph => ph.length === 0 ? await seedPhasesIfEmpty() : ph).then(setPhases);
  }, []);

  function showSuccess(msg: string) {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  }

  // ---------------------------------------------------------------------------
  // Platform Handlers
  // ---------------------------------------------------------------------------
  async function handleAddPlatform() {
    if (!newPlatform.trim()) {
      platformInputRef.current?.focus();
      return;
    }
    const nameToAdd = newPlatform.trim();
    const tempId = `temp-${Date.now()}`;
    setPlatforms(prev => [...prev, { id: tempId, name: nameToAdd, order: prev.length }]);
    setNewPlatform('');
    showSuccess(`Platform "${nameToAdd}" added successfully.`);

    try {
      const ref = await createPlatform({ name: nameToAdd, order: platforms.length });
      setPlatforms(prev => prev.map(p => p.id === tempId ? { ...p, id: ref.id } : p));
    } catch (err) {
      console.error('Failed to save platform:', err);
    }
  }

  async function handleUpdatePlatform(id: string) {
    if (!editingPlatformName.trim()) return;
    const updated = editingPlatformName.trim();
    setPlatforms(prev => prev.map(p => p.id === id ? { ...p, name: updated } : p));
    setEditingPlatformId(null);
    showSuccess(`Platform updated to "${updated}".`);
    updatePlatform(id, { name: updated }).catch(console.error);
  }

  async function handleDeletePlatform(id: string) {
    const item = platforms.find(p => p.id === id);
    setPlatforms(prev => prev.filter(p => p.id !== id));
    showSuccess(`Platform "${item?.name || ''}" removed.`);
    deletePlatform(id).catch(console.error);
  }

  // ---------------------------------------------------------------------------
  // Environment Handlers
  // ---------------------------------------------------------------------------
  async function handleAddEnv() {
    if (!newEnv.trim()) {
      envInputRef.current?.focus();
      return;
    }
    const nameToAdd = newEnv.trim();
    const tempId = `temp-${Date.now()}`;
    setEnvironments(prev => [...prev, { id: tempId, name: nameToAdd, order: prev.length }]);
    setNewEnv('');
    showSuccess(`Environment "${nameToAdd}" added successfully.`);

    try {
      const ref = await createEnvironment(nameToAdd);
      setEnvironments(prev => prev.map(e => e.id === tempId ? { ...e, id: ref.id } : e));
    } catch (err) {
      console.error('Failed to save environment:', err);
    }
  }

  async function handleUpdateEnv(id: string) {
    if (!editingEnvName.trim()) return;
    const updated = editingEnvName.trim();
    setEnvironments(prev => prev.map(e => e.id === id ? { ...e, name: updated } : e));
    setEditingEnvId(null);
    showSuccess(`Environment updated to "${updated}".`);
    updateEnvironment(id, updated).catch(console.error);
  }

  async function handleDeleteEnv(id: string) {
    const item = environments.find(e => e.id === id);
    setEnvironments(prev => prev.filter(e => e.id !== id));
    showSuccess(`Environment "${item?.name || ''}" removed.`);
    deleteEnvironment(id).catch(console.error);
  }

  // ---------------------------------------------------------------------------
  // Phase Handlers
  // ---------------------------------------------------------------------------
  async function handleAddPhase() {
    if (!newPhase.trim()) {
      phaseInputRef.current?.focus();
      return;
    }
    const nameToAdd = newPhase.trim();
    const tempId = `temp-${Date.now()}`;
    setPhases(prev => [...prev, { id: tempId, name: nameToAdd, order: prev.length }]);
    setNewPhase('');
    showSuccess(`Phase "${nameToAdd}" added successfully.`);

    try {
      const ref = await createPhase(nameToAdd);
      setPhases(prev => prev.map(p => p.id === tempId ? { ...p, id: ref.id } : p));
    } catch (err) {
      console.error('Failed to save phase:', err);
    }
  }

  async function handleUpdatePhase(id: string) {
    if (!editingPhaseName.trim()) return;
    const updated = editingPhaseName.trim();
    setPhases(prev => prev.map(p => p.id === id ? { ...p, name: updated } : p));
    setEditingPhaseId(null);
    showSuccess(`Phase updated to "${updated}".`);
    updatePhase(id, updated).catch(console.error);
  }

  async function handleDeletePhase(id: string) {
    const item = phases.find(p => p.id === id);
    setPhases(prev => prev.filter(p => p.id !== id));
    showSuccess(`Phase "${item?.name || ''}" removed.`);
    deletePhase(id).catch(console.error);
  }

  return (
    <div className="w-full space-y-6">
      {/* Success Notification Banner */}
      {successMsg && (
        <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/20 text-xs text-emerald-400 flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" /> {successMsg}
          </span>
          <button
            type="button"
            className="ml-4 text-emerald-300 hover:text-[var(--text-primary)] font-bold text-sm"
            onClick={() => setSuccessMsg(null)}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── TAB: PLATFORMS & LABS ────────────────────────────────────────── */}
      {tab === 'platforms' && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-400" />
                Target Platforms &amp; Lab Environments ({platforms.length})
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                These platforms automatically populate the dropdown in Project Entry and Pentest Workspace.
              </p>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <input
              ref={platformInputRef}
              className="input-base text-xs flex-1"
              placeholder="Enter new platform name (e.g. Local VM Lab, Authorized Network, Staging...)"
              value={newPlatform}
              onChange={e => setNewPlatform(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddPlatform(); }}
              {...inputProps}
            />
            <button
              type="button"
              className="btn-primary text-xs px-3.5 py-2 flex items-center gap-1.5 shrink-0 cursor-pointer"
              onClick={handleAddPlatform}
            >
              <Plus className="w-3.5 h-3.5" /> Add Platform
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
            {platforms.map(p => (
              <div
                key={p.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-xs"
              >
                {editingPlatformId === p.id ? (
                  <div className="flex items-center gap-1.5 w-full">
                    <input
                      className="input-base text-xs py-0.5 px-1.5 flex-1"
                      value={editingPlatformName}
                      onChange={e => setEditingPlatformName(e.target.value)}
                      autoFocus
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleUpdatePlatform(p.id!);
                        if (e.key === 'Escape') setEditingPlatformId(null);
                      }}
                      {...inputProps}
                    />
                    <button className="btn-ghost p-1 text-green-400" onClick={() => handleUpdatePlatform(p.id!)}>✓</button>
                    <button className="btn-ghost p-1 text-[var(--text-muted)]" onClick={() => setEditingPlatformId(null)}>✕</button>
                  </div>
                ) : (
                  <>
                    <span className="font-semibold text-[var(--text-primary)] truncate mr-2">{p.name}</span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn-ghost p-1 text-[var(--text-muted)] hover:text-brand-400"
                        onClick={() => { setEditingPlatformId(p.id!); setEditingPlatformName(p.name); }}
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost p-1 text-[var(--text-muted)] hover:text-red-400"
                        onClick={() => handleDeletePlatform(p.id!)}
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB: ENVIRONMENTS & PHASES ──────────────────────────────────── */}
      {tab === 'environments' && (
        <div className="space-y-6">
          {/* Environments Presets */}
          <div className="card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand-400" />
                  Target Environment Types ({environments.length})
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Managed environment presets (Cloud, Web App, Active Directory, REST API, etc.).
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                ref={envInputRef}
                className="input-base text-xs flex-1"
                placeholder="Enter new environment type..."
                value={newEnv}
                onChange={e => setNewEnv(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddEnv(); }}
                {...inputProps}
              />
              <button
                type="button"
                className="btn-primary text-xs px-3.5 py-2 flex items-center gap-1.5 shrink-0 cursor-pointer"
                onClick={handleAddEnv}
              >
                <Plus className="w-3.5 h-3.5" /> Add Environment
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
              {environments.map(env => (
                <div key={env.id} className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-xs">
                  {editingEnvId === env.id ? (
                    <div className="flex items-center gap-1.5 w-full">
                      <input
                        className="input-base text-xs py-0.5 px-1.5 flex-1"
                        value={editingEnvName}
                        onChange={e => setEditingEnvName(e.target.value)}
                        autoFocus
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleUpdateEnv(env.id!);
                          if (e.key === 'Escape') setEditingEnvId(null);
                        }}
                        {...inputProps}
                      />
                      <button className="btn-ghost p-1 text-green-400" onClick={() => handleUpdateEnv(env.id!)}>✓</button>
                      <button className="btn-ghost p-1 text-[var(--text-muted)]" onClick={() => setEditingEnvId(null)}>✕</button>
                    </div>
                  ) : (
                    <>
                      <span className="font-semibold text-[var(--text-primary)] truncate mr-2">{env.name}</span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          className="btn-ghost p-1 text-[var(--text-muted)] hover:text-brand-400"
                          onClick={() => { setEditingEnvId(env.id!); setEditingEnvName(env.name); }}
                          title="Rename"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost p-1 text-[var(--text-muted)] hover:text-red-400"
                          onClick={() => handleDeleteEnv(env.id!)}
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Assessment Phases */}
          <div className="card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  Assessment Phases &amp; Methodology Steps ({phases.length})
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Methodology phases available in the Pentest Workspace phase selector.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                ref={phaseInputRef}
                className="input-base text-xs flex-1"
                placeholder="Enter new testing phase..."
                value={newPhase}
                onChange={e => setNewPhase(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddPhase(); }}
                {...inputProps}
              />
              <button
                type="button"
                className="btn-primary text-xs px-3.5 py-2 flex items-center gap-1.5 shrink-0 cursor-pointer"
                onClick={handleAddPhase}
              >
                <Plus className="w-3.5 h-3.5" /> Add Phase
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {phases.map(ph => (
                <div key={ph.id} className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-xs">
                  {editingPhaseId === ph.id ? (
                    <div className="flex items-center gap-1.5 w-full">
                      <input
                        className="input-base text-xs py-0.5 px-1.5 flex-1"
                        value={editingPhaseName}
                        onChange={e => setEditingPhaseName(e.target.value)}
                        autoFocus
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleUpdatePhase(ph.id!);
                          if (e.key === 'Escape') setEditingPhaseId(null);
                        }}
                        {...inputProps}
                      />
                      <button className="btn-ghost p-1 text-green-400" onClick={() => handleUpdatePhase(ph.id!)}>✓</button>
                      <button className="btn-ghost p-1 text-[var(--text-muted)]" onClick={() => setEditingPhaseId(null)}>✕</button>
                    </div>
                  ) : (
                    <>
                      <span className="font-semibold text-[var(--text-primary)] truncate mr-2">{ph.name}</span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          className="btn-ghost p-1 text-[var(--text-muted)] hover:text-brand-400"
                          onClick={() => { setEditingPhaseId(ph.id!); setEditingPhaseName(ph.name); }}
                          title="Rename"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost p-1 text-[var(--text-muted)] hover:text-red-400"
                          onClick={() => handleDeletePhase(ph.id!)}
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
