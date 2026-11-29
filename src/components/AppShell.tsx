import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, FolderPlus, Terminal, Wrench,
  FileText, BookOpen, LogOut, Sun, Moon, ChevronLeft, ChevronRight, RefreshCw, Search,
  ArrowLeft, ArrowRight, Settings as SettingsIcon, ClipboardList
} from 'lucide-react';
import MCybTechLogo from './MCybTechLogo';
import OmniSearchModal from './OmniSearchModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { seedPlatformsIfEmpty } from '../database/db';
import Dashboard from '../pages/Dashboard';
import ProjectEntry from '../pages/ProjectEntry';
import Workspace from '../pages/Workspace';
import Tools from '../pages/Tools';
import Reports from '../pages/Reports';
import UserGuide from '../pages/UserGuide';
import TermsPage from '../pages/TermsPage';
import Settings from '../pages/Settings';

type Section = 'dashboard' | 'project-entry' | 'workspace' | 'reports' | 'tools' | 'user-guide' | 'terms' | 'settings';

const NAV_ITEMS: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard',     label: 'Dashboard',            icon: LayoutDashboard },
  { id: 'project-entry', label: 'Project Entry',         icon: FolderPlus      },
  { id: 'workspace',     label: 'Pentest Workspace',     icon: Terminal        },
  { id: 'reports',       label: 'Reports & History',     icon: FileText        },
  { id: 'tools',         label: 'Custom Tool Library',   icon: Wrench          },
  { id: 'user-guide',    label: 'User Guide',           icon: BookOpen        },
  { id: 'terms',         label: 'Terms of Use',         icon: ClipboardList   },
  { id: 'settings',      label: 'Settings',             icon: SettingsIcon    },
];

export default function AppShell() {
  const { user, profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [section, setSection] = useState<Section>('dashboard');
  const [navHistory, setNavHistory] = useState<Section[]>(['dashboard']);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  function navigateSection(newSec: Section) {
    if (newSec === section) return;
    setSection(newSec);
    setNavHistory(prev => {
      const sliced = prev.slice(0, historyIdx + 1);
      return [...sliced, newSec];
    });
    setHistoryIdx(prev => prev + 1);
  }

  function handleGoBack() {
    if (historyIdx > 0) {
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setSection(navHistory[nextIdx]);
    }
  }

  function handleGoForward() {
    if (historyIdx < navHistory.length - 1) {
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      setSection(navHistory[nextIdx]);
    }
  }

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(v => !v);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (user) {
      seedPlatformsIfEmpty().catch(() => {});
    }
  }, [user]);

  function renderSection() {
    switch (section) {
      case 'dashboard':     return <Dashboard onNavigate={(sec) => navigateSection(sec as Section)} />;
      case 'project-entry': return <ProjectEntry />;
      case 'workspace':     return <Workspace />;
      case 'reports':       return <Reports />;
      case 'tools':         return <Tools />;
      case 'user-guide':    return <UserGuide onNavigate={(sec) => navigateSection(sec as Section)} />;
      case 'terms':         return <TermsPage />;
      case 'settings':      return <Settings />;
      default:              return <Dashboard onNavigate={(sec) => navigateSection(sec as Section)} />;
    }
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden print:h-auto print:w-auto print:overflow-visible print:block" style={{ background: 'var(--bg-primary)' }}>
      {/* ── SIDEBAR (STAYS FIXED - NEVER SCROLLS OUT OF VIEW) ──────────────── */}
      <aside
        className={`h-full flex-shrink-0 flex flex-col border-r border-[var(--border)] transition-all duration-200 z-20 print:hidden ${
          sidebarCollapsed ? 'w-16' : 'w-56'
        }`}
        style={{ background: 'var(--bg-secondary)' }}
      >
        {/* Logo */}
        <div className={`flex items-center border-b border-[var(--border)] h-14 ${sidebarCollapsed ? 'justify-center px-2' : 'px-4 justify-between'}`}>
          {sidebarCollapsed ? (
            <MCybTechLogo size={30} variant="icon" />
          ) : (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <MCybTechLogo size={28} variant="full" />
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-0.5 px-2 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => navigateSection(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-brand-600/15 text-brand-400 border border-brand-800/50'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
                title={sidebarCollapsed ? label : undefined}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!sidebarCollapsed && <span>{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Left-Panel Footer: Sign Out & Collapse */}
        <div className="border-t border-[var(--border)] p-2 space-y-1">
          {/* Professional Logout Button */}
          <button
            type="button"
            onClick={signOut}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 transition-all ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title="Sign out of MCybTech CAL"
          >
            <LogOut className="w-4 h-4 flex-shrink-0 text-red-400" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>

          {/* Professional App Version */}
          <div className={`px-2 py-1 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} text-[10px] font-mono text-[var(--text-muted)] border-t border-[var(--border)]/40 pt-1.5`}>
            {!sidebarCollapsed && <span className="opacity-75">Build</span>}
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border)] font-bold text-brand-400">
              v1.0
            </span>
          </div>

          {/* Collapse toggle */}
          <div className="pt-1 border-t border-[var(--border)]/50">
            <button
              onClick={() => setSidebarCollapsed(v => !v)}
              className="btn-ghost w-full justify-center py-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden print:h-auto print:overflow-visible print:block">
        {/* Fixed Header */}
        <header
          className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-[var(--border)] z-10 print:hidden"
          style={{ background: 'var(--bg-secondary)' }}
        >
          {/* Back/Forward Navigation & Page Title */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-0.5 bg-[var(--bg-card)] border border-[var(--border)] rounded-lg p-0.5 shadow-sm">
              <button
                type="button"
                onClick={handleGoBack}
                disabled={historyIdx <= 0}
                className="btn-ghost p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-20 disabled:hover:text-[var(--text-muted)] cursor-pointer disabled:cursor-not-allowed"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleGoForward}
                disabled={historyIdx >= navHistory.length - 1}
                className="btn-ghost p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-20 disabled:hover:text-[var(--text-muted)] cursor-pointer disabled:cursor-not-allowed"
                title="Go Forward"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <h1 className="text-sm font-semibold text-[var(--text-primary)]">
              {NAV_ITEMS.find(n => n.id === section)?.label}
            </h1>
            
            {/* Quick Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border)] rounded-lg hover:border-brand-500 hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-sm w-56 lg:w-72"
              title="Quick Search (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
              <span className="flex-1 text-left truncate">Search projects, steps, tools...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[var(--bg-secondary)] border border-[var(--border)] rounded text-[var(--text-muted)]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Search Trigger (Mobile icon) */}
            <button
              onClick={() => setSearchOpen(true)}
              className="md:hidden btn-ghost p-2 rounded-lg text-[var(--text-muted)] hover:text-brand-400"
              title="Quick Search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Refresh */}
            <button
              onClick={() => window.location.reload()}
              className="btn-ghost p-2 rounded-lg"
              title="Refresh Application"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="btn-ghost p-2 rounded-lg"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User Profile Badge + Logout */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-[var(--border)]">
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)] truncate max-w-[140px]">
                  {profile?.displayName || user?.email?.split('@')[0] || 'Operator'}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shrink-0">
                  {profile?.roleTag === 'Custom' ? (profile?.customRole || 'Custom') : (profile?.roleTag || 'Practitioner')}
                </span>
              </div>
              <button
                onClick={signOut}
                className="btn-ghost p-2 rounded-lg text-[var(--text-muted)] hover:text-red-400"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Independent scrollable page content */}
        <main className="flex-1 overflow-y-auto p-6 print:p-0 print:overflow-visible print:h-auto print:block">
          {renderSection()}
        </main>

        {/* Global Omni-Search Modal */}
        <OmniSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onNavigate={(sec) => navigateSection(sec as Section)}
        />
      </div>
    </div>
  );
}
