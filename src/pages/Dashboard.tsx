/**
 * MCybTech CAL — Executive Dashboard
 *
 * Provides a high-level operational overview:
 * - Metrics summary: total projects, execution steps, and identified findings
 * - Active engagement selector with automatic workspace synchronization
 * - Recent technical activity feed with tool and status tags
 */
import React, { useEffect, useState } from 'react';
import { FolderOpen, List, AlertTriangle, Terminal, Clock, ShieldCheck, RefreshCw, ChevronDown, Search } from 'lucide-react';
import MCybTechLogo from '../components/MCybTechLogo';
import PaginationControls from '../components/PaginationControls';
import { getProjects, getSteps, getFindings, getUserStorageKey, type Project, type Step } from '../database/db';
import { vaultGetItem, vaultSetItem } from '../utils/storageVault';
import { useAuth } from '../context/AuthContext';

interface Props {
  onNavigate: (section: any) => void;
}

export default function Dashboard({ onNavigate }: Props) {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [recentSteps, setRecentSteps] = useState<Step[]>([]);
  const [totalSteps, setTotalSteps] = useState(0);
  const [totalFindings, setTotalFindings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedActiveId, setSelectedActiveId] = useState<string>(() => {
    return vaultGetItem(getUserStorageKey('active_project_id')) || '';
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');

  async function loadDashboardData(showRefreshIndicator = false) {
    if (showRefreshIndicator) setRefreshing(true);
    try {
      const ps = await getProjects();
      setProjects(ps);
      setLoading(false);

      // Fetch all steps across all projects for totals
      const allStepArrays = await Promise.all(ps.map(p => getSteps(p.id!).catch(() => [])));
      const allStepsFlat = allStepArrays.flat();
      setTotalSteps(allStepsFlat.length);
      setRecentSteps(allStepsFlat.slice(-10).reverse());

      // Fetch total findings across all projects
      let findingsCount = 0;
      try {
        const allFindingsArrays = await Promise.all(ps.map(p => getFindings(p.id!).catch(() => [])));
        findingsCount = allFindingsArrays.flat().length;
      } catch {}
      setTotalFindings(findingsCount);
    } catch (err) {
      console.error('Dashboard load error:', err);
      setLoading(false);
    } finally {
      if (showRefreshIndicator) {
        setTimeout(() => setRefreshing(false), 400);
      }
    }
  }

  useEffect(() => {
    loadDashboardData();
  }, []);

  const activeCount = projects.filter(p => p.status === 'active').length;
  const activeProject = (selectedActiveId ? projects.find(p => p.id === selectedActiveId) : null) ||
    projects.find(p => p.status === 'active') ||
    projects[0];

  function handleSelectActive(projectId: string) {
    setSelectedActiveId(projectId);
    vaultSetItem(getUserStorageKey('active_project_id'), projectId);
  }

  function handleOpenInWorkspace(projectId: string) {
    vaultSetItem(getUserStorageKey('active_project_id'), projectId);
    onNavigate('workspace');
  }

  if (loading) return <LoadingState />;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Platform Brand Header */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-brand-600 bg-gradient-to-r from-[var(--bg-card)] via-[var(--bg-card)] to-brand-900/10">
        <div className="flex items-center gap-4">
          <MCybTechLogo size={40} variant="icon" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                MCybTech CAL &mdash; Cybersecurity Assessment Ledger
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-500/20 text-brand-300 border border-brand-500/40">
                v1.0
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1 flex items-center gap-1.5 flex-wrap">
              <span>Welcome back, <strong className="text-[var(--text-primary)]">{profile?.displayName || user?.email?.split('@')[0] || 'Operator'}</strong></span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                {profile?.roleTag === 'Custom' ? (profile?.customRole || 'Custom') : (profile?.roleTag || 'Practitioner')}
              </span>
              <span>&bull; Cybersecurity Assessment Ledger</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {activeProject && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Active: {activeProject.pid} &mdash; {activeProject.name}
            </span>
          )}
          <button
            type="button"
            className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
            onClick={() => loadDashboardData(true)}
            title="Refresh dashboard data from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand-400' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={<FolderOpen className="w-5 h-5 text-brand-400" />}
          label="Active Projects"
          value={String(activeCount)}
          sub={`${projects.length} total`}
        />
        <MetricCard
          icon={<List className="w-5 h-5 text-cyan-400" />}
          label="Total Steps Logged"
          value={String(totalSteps)}
          sub="across all projects"
        />
        <MetricCard
          icon={<AlertTriangle className="w-5 h-5 text-orange-400" />}
          label="Total Findings"
          value={String(totalFindings)}
          sub="all assessments"
        />
        <MetricCard
          icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />}
          label="Total Projects"
          value={String(projects.length)}
          sub="all assessments"
        />
      </div>

      {/* Active assessment */}
      {activeProject && (
        <div className="card p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
            <div>
              <p className="section-header">Active Assessment</p>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-xs font-bold text-brand-400 bg-brand-900/20 px-2 py-0.5 rounded border border-brand-800/40">
                  {activeProject.pid}
                </span>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">{activeProject.name}</h2>
              </div>
              {activeProject.platform && (
                <p className="text-sm text-[var(--text-secondary)] mt-1">{activeProject.platform}</p>
              )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {/* Quick Project Switcher */}
              <div className="relative">
                <select
                  className="input-base text-xs py-1 px-2.5 pr-7 font-semibold"
                  value={activeProject.id}
                  onChange={e => handleSelectActive(e.target.value)}
                  title="Switch current active assessment"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.pid} — {p.name} ({p.status.toUpperCase()})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
              </div>

              <span className={activeProject.status === 'active' ? 'badge-success' : 'badge-info'}>
                {activeProject.status.toUpperCase()}
              </span>
            </div>
          </div>

          {activeProject.targetIp && (
            <p className="font-mono text-xs text-[var(--text-muted)] mb-4">Target: {activeProject.targetIp}</p>
          )}

          <div className="flex gap-3">
            <button
              className="btn-primary text-xs px-3 py-2 flex items-center gap-1.5"
              onClick={() => handleOpenInWorkspace(activeProject.id!)}
            >
              <Terminal className="w-3.5 h-3.5" />
              Resume Workspace
            </button>
            <button
              className="btn-secondary text-xs px-3 py-2"
              onClick={() => onNavigate('reports')}
            >
              View All Projects
            </button>
          </div>
        </div>
      )}

      {/* Assessment projects table (Searchable + Defaults to Recent Projects) */}
      {(() => {
        const isSearching = searchQuery.trim().length > 0;
        const displayProjects = isSearching
          ? projects.filter(p =>
              p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.pid.toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.platform || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.targetIp || '').toLowerCase().includes(searchQuery.toLowerCase())
            )
          : projects.slice(0, 5);

        return (
          <div className="card">
            <div className="px-5 py-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <p className="section-header mb-0">
                  {isSearching ? `Search Results (${displayProjects.length})` : 'Recent Projects'}
                </p>
                {!isSearching && projects.length > 5 && (
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">
                    (Showing 5 recent of {projects.length})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search by PID, name, IP..."
                    className="input-base text-xs pl-8 pr-7 py-1.5 w-56 sm:w-64"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs"
                      title="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="btn-ghost text-xs p-1 text-[var(--text-muted)] hover:text-brand-400 flex items-center gap-1"
                  onClick={() => loadDashboardData(true)}
                  title="Refresh table"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div className="p-10 text-center text-[var(--text-muted)] text-sm">
                No projects yet.{' '}
                <button className="text-brand-400 hover:underline font-bold" onClick={() => onNavigate('project-entry')}>
                  Create your first project.
                </button>
              </div>
            ) : displayProjects.length === 0 ? (
              <div className="p-8 text-center text-[var(--text-muted)] text-xs space-y-2">
                <p>No assessment projects matched &ldquo;<span className="text-[var(--text-primary)] font-mono">{searchQuery}</span>&rdquo;</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-brand-400 hover:underline"
                >
                  Clear search to view recent projects
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      {['PID', 'Project Name', 'Platform', 'Target IP', 'Status', 'Action'].map(h => (
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {displayProjects.map((p, i, arr) => (
                      <tr key={p.id} className={`border-b border-[var(--border)] hover:bg-[var(--bg-input)] transition-colors ${i === arr.length - 1 ? 'border-0' : ''}`}>
                        <td className="px-5 py-3 font-mono text-xs font-bold text-brand-400">{p.pid}</td>
                        <td className="px-5 py-3 font-medium text-[var(--text-primary)]">{p.name}</td>
                        <td className="px-5 py-3 text-[var(--text-secondary)]">{p.platform || '—'}</td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--text-muted)]">{p.targetIp || '—'}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3">
                          <button
                            type="button"
                            className="text-xs font-semibold text-brand-400 hover:text-brand-300 hover:underline flex items-center gap-1"
                            onClick={() => handleOpenInWorkspace(p.id!)}
                            title={`Open ${p.name} in Workspace`}
                          >
                            Open →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* Recent activity */}
      {recentSteps.length > 0 && (
        <div className="card">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <p className="section-header mb-0">Recent Execution Log</p>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {recentSteps.slice(0, 8).map(step => (
              <div key={step.id} className="px-5 py-3 flex items-center gap-3">
                <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
                <span className="font-mono text-xs text-brand-400 flex-shrink-0">{step.sid}</span>
                <span className="text-sm text-[var(--text-primary)] truncate">{step.title}</span>
                {step.toolName && (
                  <span className="ml-auto font-mono text-xs text-[var(--text-muted)] flex-shrink-0 hidden sm:inline">{step.toolName}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3 mb-3">
        {icon}
        <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-3xl font-bold text-[var(--text-primary)]">{value}</p>
      <p className="text-xs text-[var(--text-muted)] mt-1">{sub}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: 'badge-success',
    completed: 'badge-info',
    'on-hold': 'badge-medium',
    archived: 'badge-info',
  };
  return <span className={map[status] || 'badge-info'}>{status.toUpperCase()}</span>;
}

function LoadingState() {
  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="card p-5 animate-pulse">
          <div className="h-4 bg-[var(--border)] rounded w-32 mb-3" />
          <div className="h-8 bg-[var(--border)] rounded w-16" />
        </div>
      ))}
    </div>
  );
}
