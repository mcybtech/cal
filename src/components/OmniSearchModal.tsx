import React, { useState, useEffect, useRef } from 'react';
import { Search, X, FolderKanban, Wrench, ArrowRight, LayoutDashboard, FolderPlus, Terminal, FileText, BookOpen, Layers } from 'lucide-react';
import { getProjects, getTools, getUserStorageKey, type Project, type Tool } from '../database/db';
import { vaultSetItem } from '../utils/storageVault';

interface OmniSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (section: string) => void;
}

type ScopeTab = 'all' | 'projects' | 'tools' | 'shortcuts';

export default function OmniSearchModal({ isOpen, onClose, onNavigate }: OmniSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ScopeTab>('all');
  const [projects, setProjects] = useState<Project[]>([]);
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      Promise.all([getProjects(), getTools()])
        .then(([pList, tList]) => {
          setProjects(pList);
          setTools(tList);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setActiveTab('all');
    }
  }, [isOpen]);

  // Handle escape to close
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  // Filter projects
  const filteredProjects = projects.filter(p =>
    !q ||
    (p.pid || '').toLowerCase().includes(q) ||
    (p.name || '').toLowerCase().includes(q) ||
    (p.targetIp || '').toLowerCase().includes(q) ||
    (p.platform || '').toLowerCase().includes(q) ||
    (p.targetEnvironment || '').toLowerCase().includes(q)
  );

  // Filter tools
  const filteredTools = tools.filter(t =>
    !q ||
    (t.tid || '').toLowerCase().includes(q) ||
    (t.name || '').toLowerCase().includes(q) ||
    (t.category || '').toLowerCase().includes(q) ||
    (t.description || '').toLowerCase().includes(q) ||
    (t.commands || []).some(c => c.command.toLowerCase().includes(q) || (c.purpose || '').toLowerCase().includes(q))
  );

  const shortcuts = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'project-entry', label: 'Project Entry', icon: FolderPlus },
    { id: 'workspace', label: 'Pentest Workspace', icon: Terminal },
    { id: 'tools', label: 'Tools & Technologies', icon: Wrench },
    { id: 'reports', label: 'Reports & History', icon: FileText },
    { id: 'user-guide', label: 'User Guide', icon: BookOpen },
  ];

  const filteredShortcuts = shortcuts.filter(s =>
    !q || s.label.toLowerCase().includes(q)
  );

  function handleSelectProject(proj: Project) {
    if (proj.id) {
      vaultSetItem(getUserStorageKey('active_project_id'), proj.id);
    }
    onNavigate('workspace');
    onClose();
  }

  function handleSelectTool() {
    onNavigate('tools');
    onClose();
  }

  // Determine items to display based on active tab and query
  const showShortcuts = (activeTab === 'all' || activeTab === 'shortcuts') && filteredShortcuts.length > 0;
  const showProjects = (activeTab === 'all' || activeTab === 'projects') && filteredProjects.length > 0;
  const showTools = (activeTab === 'all' || activeTab === 'tools') && filteredTools.length > 0;

  // When no query is typed, show clean recent list (max 3) instead of dumping the whole database!
  const displayedProjects = q || activeTab === 'projects' ? filteredProjects.slice(0, 8) : filteredProjects.slice(0, 3);
  const displayedTools = q || activeTab === 'tools' ? filteredTools.slice(0, 8) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-secondary)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[82vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-3.5 sm:p-4 border-b border-[var(--border)] flex items-center gap-3 bg-[var(--bg-card)]">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-brand-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
            placeholder="Search projects, IPs, tools, or shortcuts..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono font-semibold bg-[var(--bg-secondary)] border border-[var(--border)] rounded text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Filter Scope Tabs */}
        <div className="px-3.5 py-2 border-b border-[var(--border)]/70 bg-[var(--bg-secondary)] flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-all ${
              activeTab === 'all'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            All Results
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('projects')}
            className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-all flex items-center gap-1 ${
              activeTab === 'projects'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <span>Projects</span>
            <span className="opacity-75 text-[10px] font-mono">({filteredProjects.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tools')}
            className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-all flex items-center gap-1 ${
              activeTab === 'tools'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <span>Tools</span>
            <span className="opacity-75 text-[10px] font-mono">({filteredTools.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shortcuts')}
            className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-all ${
              activeTab === 'shortcuts'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            Shortcuts
          </button>
        </div>

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {loading ? (
            <div className="text-center py-8 text-xs text-[var(--text-muted)]">Searching across workspace...</div>
          ) : (
            <>
              {/* Navigation Shortcuts */}
              {showShortcuts && (!q || activeTab === 'shortcuts') && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Navigation Shortcuts
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
                    {filteredShortcuts.map(nav => {
                      const Icon = nav.icon;
                      return (
                        <button
                          key={nav.id}
                          onClick={() => {
                            onNavigate(nav.id);
                            onClose();
                          }}
                          className="px-2.5 py-2 text-xs font-semibold rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-primary)] hover:border-brand-500 hover:text-brand-400 transition-all text-left flex items-center justify-between group shadow-sm"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Icon className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                            <span className="truncate text-[var(--text-primary)] group-hover:text-brand-400 font-medium">{nav.label}</span>
                          </span>
                          <ArrowRight className="w-3 h-3 text-[var(--text-muted)] group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Assessment Projects */}
              {showProjects && displayedProjects.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      {q ? `Matching Projects (${filteredProjects.length})` : 'Recent Projects'}
                    </span>
                    {!q && filteredProjects.length > 3 && (
                      <button
                        onClick={() => setActiveTab('projects')}
                        className="text-[11px] text-brand-400 hover:underline font-medium"
                      >
                        View all ({filteredProjects.length})
                      </button>
                    )}
                  </div>
                  <div className="space-y-1 pt-0.5">
                    {displayedProjects.map(p => (
                      <button
                        key={p.id}
                        onClick={() => handleSelectProject(p)}
                        className="w-full text-left p-2 sm:p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-brand-500 hover:bg-brand-500/5 transition-all flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 shrink-0">
                            {p.pid || 'PID'}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-brand-400 truncate block">
                              {p.name}
                            </span>
                            <div className="text-[10px] text-[var(--text-muted)] font-mono flex items-center gap-2 truncate mt-0.5">
                              {p.targetIp && <span>IP: {p.targetIp}</span>}
                              {p.platform && <span>• {p.platform}</span>}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text-muted)] group-hover:text-brand-400 flex items-center gap-1 font-mono shrink-0 ml-2">
                          Open <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tools & Technologies */}
              {showTools && displayedTools.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      {q ? `Matching Tools (${filteredTools.length})` : 'Registered Tools'}
                    </span>
                    {!q && filteredTools.length > 8 && (
                      <button
                        onClick={() => setActiveTab('tools')}
                        className="text-[11px] text-brand-400 hover:underline font-medium"
                      >
                        View all ({filteredTools.length})
                      </button>
                    )}
                  </div>
                  <div className="space-y-1 pt-0.5">
                    {displayedTools.map(t => (
                      <button
                        key={t.id}
                        onClick={handleSelectTool}
                        className="w-full text-left p-2 sm:p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] hover:border-brand-500 hover:bg-brand-500/5 transition-all flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30 shrink-0">
                            {t.tid || 'TID'}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-brand-400 truncate">
                                {t.name}
                              </span>
                              {t.category && (
                                <span className="text-[10px] text-[var(--text-muted)] shrink-0">({t.category})</span>
                              )}
                            </div>
                            {t.description && (
                              <p className="text-[10px] text-[var(--text-muted)] line-clamp-1 mt-0.5">{t.description}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-[var(--text-muted)] group-hover:text-brand-400 flex items-center gap-1 font-mono shrink-0 ml-2">
                          View <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Clean Empty State */}
              {!loading && q && filteredProjects.length === 0 && filteredTools.length === 0 && filteredShortcuts.length === 0 && (
                <div className="text-center py-10 text-xs text-[var(--text-muted)] space-y-1">
                  <p>No matching items found for <strong className="text-[var(--text-primary)]">"{query}"</strong>.</p>
                  <p className="text-[11px] opacity-75">Try searching by target IP, PID, tool name, or module.</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer info */}
        <div className="px-3.5 py-2 border-t border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span className="font-medium text-brand-400/90">MCybTech Quick Search</span>
          <button
            type="button"
            onClick={onClose}
            className="sm:hidden text-xs font-semibold text-brand-400"
          >
            Close
          </button>
          <span className="hidden sm:inline font-mono">Press Esc to exit</span>
        </div>
      </div>
    </div>
  );
}
