/**
 * MCybTech CAL — Project Entry & Scoping Register
 *
 * Handles assessment engagement scoping and boundaries:
 * - Deterministic Project ID generation (PID-001, PID-002, etc.)
 * - Scope demarcation: Target scope, in-scope assets, out-of-scope restrictions
 * - Testing model selection (Black Box, Grey Box, White Box)
 * - Platform and Environment preset bindings
 */
import React, { useState, useEffect } from 'react';
import { Save, Trash2, Edit2, ChevronDown, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { vaultGetItem, vaultSetItem, vaultRemoveItem } from '../utils/storageVault';
import PaginationControls from '../components/PaginationControls';
import {
  createProject,
  getProjects,
  updateProject,
  deleteProject,
  getPlatforms,
  getEnvironments,
  seedPlatformsIfEmpty,
  seedEnvironmentsIfEmpty,
  generateSafePid,
  type Project,
  type Platform,
  type EnvironmentPreset
} from '../database/db';

type Status = Project['status'];
type SortField = 'pid' | 'name' | 'type' | 'platform' | 'date' | 'status';

export default function ProjectEntry() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentPreset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortField, setSortField] = useState<SortField>('pid');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Form state
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('');
  const [customPlatform, setCustomPlatform] = useState('');
  const [targetEnvironment, setTargetEnvironment] = useState('');
  const [customEnvironment, setCustomEnvironment] = useState('');
  const [targetIp, setTargetIp] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [scope, setScope] = useState('');
  const [outOfScope, setOutOfScope] = useState('');
  const [objectives, setObjectives] = useState('');
  const [assessmentType, setAssessmentType] = useState<'Black Box' | 'Grey Box' | 'White Box'>('Black Box');
  const [status, setStatus] = useState<Status>('active');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'on-hold'>('all');

  useEffect(() => {
    async function loadData() {
      try {
        const [ps, plats, envs] = await Promise.all([
          getProjects(),
          getPlatforms().then(async pList => pList.length === 0 ? await seedPlatformsIfEmpty() : pList),
          getEnvironments().then(async eList => eList.length === 0 ? await seedEnvironmentsIfEmpty() : eList),
        ]);
        setProjects(ps);
        setPlatforms(plats);
        setEnvironments(envs);
      } catch (err) {
        console.error('Error loading project entry data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const DRAFT_KEY = 'mcybtech_draft_project_entry';

  useEffect(() => {
    try {
      const saved = vaultGetItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.name) setName(d.name);
        if (d.platform) setPlatform(d.platform);
        if (d.customPlatform) setCustomPlatform(d.customPlatform);
        if (d.targetEnvironment) setTargetEnvironment(d.targetEnvironment);
        if (d.customEnvironment) setCustomEnvironment(d.customEnvironment);
        if (d.targetIp) setTargetIp(d.targetIp);
        if (d.startDate) setStartDate(d.startDate);
        if (d.endDate) setEndDate(d.endDate);
        if (d.scope) setScope(d.scope);
        if (d.outOfScope) setOutOfScope(d.outOfScope);
        if (d.objectives) setObjectives(d.objectives);
        if (d.assessmentType) setAssessmentType(d.assessmentType);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (name || targetIp || scope || outOfScope || objectives) {
      try {
        vaultSetItem(DRAFT_KEY, JSON.stringify({
          name, platform, customPlatform, targetEnvironment, customEnvironment,
          targetIp, startDate, endDate, scope, outOfScope, objectives, assessmentType
        }));
      } catch {}
    }
  }, [name, platform, customPlatform, targetEnvironment, customEnvironment, targetIp, startDate, endDate, scope, outOfScope, objectives, assessmentType]);

  function resetForm() {
    try { vaultRemoveItem(DRAFT_KEY); } catch {}
    setName('');
    setPlatform('');
    setCustomPlatform('');
    setTargetEnvironment('');
    setCustomEnvironment('');
    setTargetIp('');
    setStartDate('');
    setEndDate('');
    setScope('');
    setOutOfScope('');
    setObjectives('');
    setAssessmentType('Black Box');
    setStatus('active');
    setEditId(null);
  }

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);

    let resolvedPlatform = platform;
    if (platform === 'Custom') {
      resolvedPlatform = customPlatform.trim() || 'Custom';
    }

    let resolvedEnv = targetEnvironment;
    if (targetEnvironment === 'Custom') {
      resolvedEnv = customEnvironment.trim() || 'Custom';
    }

    try {
      if (editId) {
        setProjects(ps => ps.map(p => p.id === editId ? {
          ...p,
          name,
          platform: resolvedPlatform,
          targetEnvironment: resolvedEnv,
          targetIp,
          startDate,
          endDate,
          scope,
          outOfScope,
          objectives,
          assessmentType,
          status
        } : p));

        await updateProject(editId, {
          name,
          platform: resolvedPlatform,
          targetEnvironment: resolvedEnv,
          targetIp,
          startDate,
          endDate,
          scope,
          outOfScope,
          objectives,
          assessmentType,
          status
        });
      } else {
        const pid = await generateSafePid();
        const tempId = `temp-${Date.now()}`;
        const newProj: Project = {
          id: tempId,
          pid,
          name,
          platform: resolvedPlatform,
          targetEnvironment: resolvedEnv,
          targetIp,
          startDate,
          endDate,
          scope,
          outOfScope,
          objectives,
          assessmentType,
          status
        };

        setProjects(ps => [newProj, ...ps]);
        resetForm();

        const ref = await createProject({
          pid,
          name,
          platform: resolvedPlatform,
          targetEnvironment: resolvedEnv,
          targetIp,
          startDate,
          endDate,
          scope,
          outOfScope,
          objectives,
          assessmentType,
          status
        });

        setProjects(ps => ps.map(p => p.id === tempId ? { ...p, id: ref.id } : p));
      }
    } catch (err) {
      console.error('Error saving project:', err);
    } finally {
      setSaving(false);
      if (editId) resetForm();
    }
  }

  function handleEdit(p: Project) {
    setEditId(p.id!);
    setName(p.name);

    // Platform matching
    const matchedPlat = platforms.find(pl => pl.name === p.platform);
    if (matchedPlat) {
      setPlatform(matchedPlat.name);
      setCustomPlatform('');
    } else if (p.platform) {
      setPlatform('Custom');
      setCustomPlatform(p.platform);
    } else {
      setPlatform('');
      setCustomPlatform('');
    }

    // Environment matching
    const matchedEnv = environments.find(en => en.name === p.targetEnvironment);
    if (matchedEnv) {
      setTargetEnvironment(matchedEnv.name);
      setCustomEnvironment('');
    } else if (p.targetEnvironment) {
      setTargetEnvironment('Custom');
      setCustomEnvironment(p.targetEnvironment);
    } else {
      setTargetEnvironment('');
      setCustomEnvironment('');
    }

    setTargetIp(p.targetIp || '');
    setStartDate(p.startDate || '');
    setEndDate(p.endDate || '');
    setScope(p.scope || '');
    setOutOfScope(p.outOfScope || '');
    setObjectives(p.objectives || '');
    setAssessmentType((p.assessmentType as any) || 'Black Box');
    setStatus(p.status);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this assessment project?')) return;
    setProjects(ps => ps.filter(p => p.id !== id));
    if (editId === id) resetForm();
    try {
      await deleteProject(id);
    } catch (err) {
      console.error('Error deleting project:', err);
    }
  }

  const inputProps = {
    autoComplete: 'off' as const,
    autoCorrect: 'off' as const,
    autoCapitalize: 'off' as const,
    spellCheck: false as const,
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Assessment Creation Card */}
      <div className="card p-6 border border-[var(--border)]">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[var(--border)]">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {editId ? 'Edit Assessment Project' : 'New Assessment Project'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Define target scope, platform type, and technical engagement boundaries
            </p>
          </div>
          {editId && (
            <span className="text-xs font-mono text-brand-400 font-semibold px-2 py-1 rounded bg-brand-900/20 border border-brand-800/40">
              Editing Existing Project
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Project Name */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Project Name <span className="text-red-400">*</span>
            </label>
            <input
              className="input-base"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Enterprise Lab Environment Assessment, Internal Network Lab Review"
              {...inputProps}
            />
          </div>

          {/* Platform selection (loaded from Master Database) */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Assessment Platform / Lab
            </label>
            <div className="relative">
              <select
                className="input-base appearance-none pr-8"
                value={platform}
                onChange={e => setPlatform(e.target.value)}
              >
                <option value="">Select platform preset...</option>
                <option value="Custom">+ Custom (Specify below)</option>
                {platforms.map(p => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
                <option value="Custom">+ Custom (Specify below)</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            </div>
            {platform === 'Custom' && (
              <input
                className="input-base mt-2"
                value={customPlatform}
                onChange={e => setCustomPlatform(e.target.value)}
                placeholder="Enter custom lab or target platform name"
                {...inputProps}
              />
            )}
          </div>

          {/* Environment Type (loaded from Master Database) */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Target Environment
            </label>
            <div className="relative">
              <select
                className="input-base appearance-none pr-8"
                value={targetEnvironment}
                onChange={e => setTargetEnvironment(e.target.value)}
              >
                <option value="">Select environment preset...</option>
                <option value="Custom">+ Custom (Specify below)</option>
                {environments.map(env => (
                  <option key={env.id} value={env.name}>{env.name}</option>
                ))}
                <option value="Custom">+ Custom (Specify below)</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            </div>
            {targetEnvironment === 'Custom' && (
              <input
                className="input-base mt-2"
                value={customEnvironment}
                onChange={e => setCustomEnvironment(e.target.value)}
                placeholder="Enter custom environment specification"
                {...inputProps}
              />
            )}
          </div>

          {/* Target IP / URL */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Target IP / Subnet / Domain
            </label>
            <input
              className="input-mono"
              value={targetIp}
              onChange={e => setTargetIp(e.target.value)}
              placeholder="e.g. 10.10.11.20 or target.lab.internal"
              {...inputProps}
            />
          </div>

          {/* Assessment Type */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Assessment Type
            </label>
            <div className="flex gap-2">
              {(['Black Box', 'Grey Box', 'White Box'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAssessmentType(t)}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    assessmentType === t
                      ? 'bg-brand-600 text-white border-brand-500 shadow-sm'
                      : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border)] hover:border-brand-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Assessment Status
            </label>
            <div className="relative">
              <select
                className="input-base appearance-none pr-8"
                value={status}
                onChange={e => setStatus(e.target.value as Status)}
              >
                <option value="active">Active Engagement</option>
                <option value="completed">Completed / Signed Off</option>
                <option value="on-hold">On Hold</option>
                <option value="archived">Archived</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            </div>
          </div>

          {/* Engagement Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:col-span-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Assessment Start Date
              </label>
              <input
                type="date"
                className="input-base text-xs w-full"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Assessment Target End Date
              </label>
              <input
                type="date"
                className="input-base text-xs w-full"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* In-Scope */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              In-Scope Assets &amp; Endpoints
            </label>
            <textarea
              className="input-mono resize-y min-h-[90px]"
              value={scope}
              onChange={e => setScope(e.target.value)}
              placeholder="10.10.11.0/24&#10;https://api.staging.internal&#10;SSH Port 2222 on Gateway"
              {...inputProps}
            />
          </div>

          {/* Out-of-Scope */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Out-of-Scope Restrictions
            </label>
            <textarea
              className="input-mono resize-y min-h-[90px]"
              value={outOfScope}
              onChange={e => setOutOfScope(e.target.value)}
              placeholder="Production database (10.10.50.0/24)&#10;DoS / DDoS attacks prohibited&#10;Third-party payment gateways"
              {...inputProps}
            />
          </div>

          {/* Objectives */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Assessment Objectives &amp; Rules of Engagement
            </label>
            <textarea
              className="input-base resize-y min-h-[80px]"
              value={objectives}
              onChange={e => setObjectives(e.target.value)}
              placeholder="Identify critical privilege escalation paths, test for OWASP Top 10 web vulnerabilities, verify patch status on exposed management services."
              {...inputProps}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6 pt-4 border-t border-[var(--border)]">
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={!name.trim() || saving}
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : editId ? 'Update Assessment Project' : 'Save Assessment Project'}
          </button>
          {editId && (
            <button className="btn-secondary" onClick={resetForm}>Cancel</button>
          )}
        </div>
      </div>

      {/* Projects Ledger Table */}
      {(() => {
        const filteredProjects = projects.filter(p => {
          if (statusFilter === 'all') return true;
          return p.status === statusFilter;
        });

        const sortedProjects = [...filteredProjects].sort((a, b) => {
          let comparison = 0;
          if (sortField === 'pid') {
            const numA = parseInt((a.pid || '').replace(/\D/g, ''), 10) || 0;
            const numB = parseInt((b.pid || '').replace(/\D/g, ''), 10) || 0;
            comparison = numA - numB;
          } else if (sortField === 'name') {
            comparison = (a.name || '').localeCompare(b.name || '');
          } else if (sortField === 'type') {
            comparison = (a.assessmentType || 'Black Box').localeCompare(b.assessmentType || 'Black Box');
          } else if (sortField === 'platform') {
            comparison = (a.platform || '').localeCompare(b.platform || '');
          } else if (sortField === 'date') {
            const dateA = new Date(a.updatedAt || a.createdAt || a.startDate || 0).getTime();
            const dateB = new Date(b.updatedAt || b.createdAt || b.startDate || 0).getTime();
            comparison = dateA - dateB;
          } else if (sortField === 'status') {
            comparison = (a.status || '').localeCompare(b.status || '');
          }
          return sortDirection === 'asc' ? comparison : -comparison;
        });

        function handleHeaderClick(field: SortField) {
          if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
          } else {
            setSortField(field);
            setSortDirection('asc');
          }
        }

        return (
          <div className="card">
            <div className="px-5 py-4 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="section-header mb-0">Registered Assessment Projects ({projects.length})</p>
                <span className="text-xs text-[var(--text-muted)]">Active workspaces and historical engagement scopes</span>
              </div>

              {/* Status Filter & Sorting Controls */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Status Filter Buttons */}
                <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'completed', label: 'Completed' },
                    { id: 'on-hold', label: 'Paused' },
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => { setStatusFilter(f.id as any); setCurrentPage(1); }}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                        statusFilter === f.id
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1">
                    <ArrowUpDown className="w-3.5 h-3.5" /> Sort:
                  </span>

                  <select
                    className="input-base text-xs py-1.5 px-2.5 font-semibold"
                    value={sortField}
                    onChange={e => setSortField(e.target.value as any)}
                  >
                    <option value="pid">PID (PID-001...)</option>
                    <option value="name">Project Name (A-Z)</option>
                    <option value="type">Assessment Type</option>
                    <option value="platform">Platform / Lab</option>
                    <option value="date">Date Created / Modified</option>
                    <option value="status">Status</option>
                  </select>

                  <button
                    type="button"
                    className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5 shrink-0"
                    onClick={() => setSortDirection(d => d === 'asc' ? 'desc' : 'asc')}
                    title={`Currently: ${sortDirection === 'asc' ? 'Ascending' : 'Descending'}`}
                  >
                    {sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />}
                    <span>{sortDirection === 'asc' ? 'Asc' : 'Desc'}</span>
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading projects...</div>
            ) : sortedProjects.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                No projects registered yet. Fill out the form above to initialize your first assessment.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)] font-semibold uppercase select-none">
                      <th onClick={() => handleHeaderClick('pid')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>PID</span>
                          {sortField === 'pid' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th onClick={() => handleHeaderClick('name')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>Project Name</span>
                          {sortField === 'name' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th onClick={() => handleHeaderClick('type')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>Type</span>
                          {sortField === 'type' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th onClick={() => handleHeaderClick('platform')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>Platform</span>
                          {sortField === 'platform' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th className="px-5 py-3 text-left">Target</th>
                      <th onClick={() => handleHeaderClick('date')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>Timeline / Date</span>
                          {sortField === 'date' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th onClick={() => handleHeaderClick('status')} className="px-5 py-3 text-left cursor-pointer hover:text-brand-400 transition-colors">
                        <div className="flex items-center gap-1.5">
                          <span>Status</span>
                          {sortField === 'status' ? (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-brand-400" /> : <ArrowDown className="w-3.5 h-3.5 text-brand-400" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>
                      </th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedProjects.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((p, i, arr) => (
                      <tr
                        key={p.id}
                        className={`border-b border-[var(--border)] hover:bg-[var(--bg-input)] ${
                          i === arr.length - 1 ? 'border-0' : ''
                        }`}
                      >
                        <td className="px-5 py-3 font-mono text-xs font-bold text-brand-400">{p.pid}</td>
                        <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">{p.name}</td>
                        <td className="px-5 py-3 text-xs font-mono text-cyan-400">{p.assessmentType || 'Black Box'}</td>
                        <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">{p.platform || '—'}</td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--text-muted)]">{p.targetIp || '—'}</td>
                        <td className="px-5 py-3 font-mono text-[11px] text-[var(--text-muted)]">
                          {p.startDate || p.endDate ? `${p.startDate || '—'} → ${p.endDate || '—'}` : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <span className={p.status === 'active' ? 'badge-success' : 'badge-info'}>
                            {p.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-brand-400"
                              onClick={() => handleEdit(p)}
                              title="Edit Engagement"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-red-400"
                              onClick={() => handleDelete(p.id!)}
                              title="Delete Engagement"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {sortedProjects.length > 0 && (
              <PaginationControls
                totalItems={sortedProjects.length}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
              />
            )}
          </div>
        );
      })()}
    </div>
  );
}
