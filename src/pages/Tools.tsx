/**
 * MCybTech CAL — Tool Library & Operational Playbooks
 *
 * Centralized tool repository and knowledge base:
 * - Tool Inventory (TID): command syntax templates with placeholder arguments
 * - Troubleshooting Playbook: documented error workarounds with source PID, SID, and TID tags
 * - Platforms and Lab Environments integration via PlatformEnvironmentManager
 * - Testing Phases integration via PlatformEnvironmentManager
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Copy, Check, ChevronDown, ChevronRight, Wrench, Search,
  Trash2, Edit2, Terminal, X, Save,
  RefreshCw, Folder, FolderOpen, Layers, List,
  BookOpen, Shield, Tag, AlertTriangle, CheckCircle2
} from 'lucide-react';
import {
  getTools, createTool, updateTool, deleteTool,
  getPlaybookEntries, createPlaybookEntry, updatePlaybookEntry, deletePlaybookEntry,
  type Tool, type ToolCommand, type PlaybookEntry
} from '../database/db';
import PlatformEnvironmentManager from '../components/PlatformEnvironmentManager';

const inputProps = {
  autoComplete: 'off' as const,
  autoCorrect: 'off' as const,
  autoCapitalize: 'off' as const,
  spellCheck: false as const,
};

function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }, [text]);
  return { copied, copy };
}

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); copy(); }}
      className="btn-ghost p-1.5 text-xs flex items-center gap-1.5 flex-shrink-0"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      {label && <span>{copied ? 'Copied!' : label}</span>}
    </button>
  );
}

function getNextTid(toolList: Tool[] = []): string {
  let maxNum = 0;
  for (const t of toolList) {
    if (t.tid) {
      const match = t.tid.match(/TID-(\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  }
  return `TID-${String(maxNum + 1).padStart(3, '0')}`;
}

const TOOL_PRESET_CATEGORIES = [
  'Reconnaissance & OSINT',
  'Port Scanning & Enumeration',
  'Web Application & Proxy',
  'Vulnerability Assessment & Fuzzing',
  'Privilege Escalation',
  'Password Cracking & Wordlists',
  'Exploitation & Payloads',
  'Lateral Movement & Pivoting',
  'Post-Exploitation & Local Recon',
  'Network & Wireless',
];

const SEVERITY_SELECT_OPTIONS = [
  { value: 'none', label: 'None', dot: '⚪' },
  { value: 'info', label: 'Info', dot: '🔵' },
  { value: 'low', label: 'Low', dot: '🟡' },
  { value: 'medium', label: 'Medium', dot: '🟠' },
  { value: 'high', label: 'High', dot: '🔴' },
  { value: 'critical', label: 'Critical', dot: '🔴' },
];

export default function Tools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grouped' | 'list'>('grouped');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [categoryPreset, setCategoryPreset] = useState<string>('Reconnaissance & OSINT');

  // Sub-Tools explorer view state
  const [toolSubView, setToolSubView] = useState<'tools' | 'subtools'>('tools');
  const [selectedToolForSubtools, setSelectedToolForSubtools] = useState<string>('all');
  const [subtoolSearch, setSubtoolSearch] = useState('');
  const [showQuickAddSubtool, setShowQuickAddSubtool] = useState(false);
  const [quickParentId, setQuickParentId] = useState('');
  const [quickCmd, setQuickCmd] = useState('');
  const [quickPurpose, setQuickPurpose] = useState('');

  // Active sub-tab
  const [activeTab, setActiveTab] = useState<'tools' | 'playbook' | 'platforms' | 'environments'>('tools');

  // Form state for creating or editing tool
  const [showForm, setShowForm] = useState(false);
  const [editToolId, setEditToolId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [platform, setPlatform] = useState('');
  const [version, setVersion] = useState('');
  const [description, setDescription] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [commandList, setCommandList] = useState<ToolCommand[]>([
    { id: '1', command: '', purpose: '' }
  ]);
  const [saving, setSaving] = useState(false);

  // ── TROUBLESHOOTING PLAYBOOK STATE ──
  const [playbookEntries, setPlaybookEntries] = useState<PlaybookEntry[]>([]);
  const [pbSearch, setPbSearch] = useState('');
  const [pbSelectedCategory, setPbSelectedCategory] = useState('All');
  const [showPbForm, setShowPbForm] = useState(false);
  const [editPbId, setEditPbId] = useState<string | null>(null);
  const [pbName, setPbName] = useState('');
  const [pbCategory, setPbCategory] = useState('');
  const [pbIssue, setPbIssue] = useState('');
  const [pbFixSolution, setPbFixSolution] = useState('');
  const [pbProcedures, setPbProcedures] = useState<string[]>(['']);
  const [pbCommands, setPbCommands] = useState('');
  const [pbResult, setPbResult] = useState('');
  const [pbSeverity, setPbSeverity] = useState('none');
  const [pbTags, setPbTags] = useState<string[]>([]);
  const [pbTagInput, setPbTagInput] = useState('');
  const [savingPb, setSavingPb] = useState(false);

  useEffect(() => {
    getTools().then(setTools);
    getPlaybookEntries().then(setPlaybookEntries);
  }, []);

  // Quick Add Sub-Tool to selected parent tool
  async function handleQuickAddSubTool() {
    if (!quickParentId || !quickCmd.trim()) return;
    const targetTool = tools.find(t => t.id === quickParentId);
    if (!targetTool) return;

    const newCommand: ToolCommand = {
      id: String(Date.now()),
      command: quickCmd.trim(),
      purpose: quickPurpose.trim() || 'Execution module',
    };

    const existingCmds = (targetTool.commands && targetTool.commands.length > 0)
      ? targetTool.commands
      : targetTool.defaultCommand
        ? [{ id: '1', command: targetTool.defaultCommand, purpose: 'Default command' }]
        : [];

    const updatedCommands = [...existingCmds, newCommand];

    setTools(prev => prev.map(t => t.id === quickParentId ? { ...t, commands: updatedCommands } : t));

    try {
      await updateTool(quickParentId, { commands: updatedCommands });
      setQuickCmd('');
      setQuickPurpose('');
      setShowQuickAddSubtool(false);
    } catch (err) {
      console.error('Error adding sub-tool command:', err);
    }
  }

  // Quick Delete single sub-tool command
  async function handleDeleteSubtoolCommand(toolId: string, cmdId: string) {
    const targetTool = tools.find(t => t.id === toolId);
    if (!targetTool || !targetTool.commands) return;

    const updatedCommands = targetTool.commands.filter(c => c.id !== cmdId);
    setTools(prev => prev.map(t => t.id === toolId ? { ...t, commands: updatedCommands } : t));

    try {
      await updateTool(toolId, { commands: updatedCommands });
    } catch (err) {
      console.error('Error deleting sub-tool command:', err);
    }
  }

  function handleOpenCreate() {
    setEditToolId(null);
    setName('');
    setCategory(categoryPreset);
    setPlatform('');
    setVersion('');
    setDescription('');
    setReferenceUrl('');
    setCommandList([{ id: '1', command: '', purpose: '' }]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEditTool(t: Tool) {
    setEditToolId(t.id!);
    setName(t.name);
    setCategory(t.category);
    setPlatform(t.platform || '');
    setVersion(t.version || '');
    setDescription(t.description || '');
    setReferenceUrl(t.referenceUrl || '');
    if (t.commands && t.commands.length > 0) {
      setCommandList(t.commands.map(c => ({ ...c })));
    } else if (t.defaultCommand) {
      setCommandList([{ id: '1', command: t.defaultCommand, purpose: 'Default command' }]);
    } else {
      setCommandList([{ id: '1', command: '', purpose: '' }]);
    }
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeleteTool(id: string) {
    if (!window.confirm('Delete this tool from the library?')) return;
    setTools(prev => prev.filter(t => t.id !== id));
    try {
      await deleteTool(id);
    } catch (err) {
      console.error('Error deleting tool:', err);
    }
  }

  function addCommandRow() {
    setCommandList(prev => [...prev, { id: String(Date.now()), command: '', purpose: '' }]);
  }

  function removeCommandRow(id: string) {
    setCommandList(prev => prev.filter(c => c.id !== id));
  }

  function updateCommandRow(id: string, field: 'command' | 'purpose', val: string) {
    setCommandList(prev => prev.map(c => c.id === id ? { ...c, [field]: val } : c));
  }

  async function handleSaveTool() {
    if (!name.trim()) return;
    setSaving(true);
    const validCommands = commandList.filter(c => c.command.trim().length > 0);
    const defCmd = validCommands.length > 0 ? validCommands[0].command : undefined;

    try {
      if (editToolId) {
        setTools(prev => prev.map(t => t.id === editToolId ? {
          ...t,
          name: name.trim(),
          category: category.trim() || 'General',
          platform: platform.trim(),
          version: version.trim(),
          description: description.trim(),
          referenceUrl: referenceUrl.trim(),
          defaultCommand: defCmd,
          commands: validCommands,
        } : t));

        await updateTool(editToolId, {
          name: name.trim(),
          category: category.trim() || 'General',
          platform: platform.trim(),
          version: version.trim(),
          description: description.trim(),
          referenceUrl: referenceUrl.trim(),
          defaultCommand: defCmd,
          commands: validCommands,
        });
      } else {
        const tid = getNextTid(tools);
        const tempId = `temp-${Date.now()}`;
        const newTool: Tool = {
          id: tempId,
          tid,
          name: name.trim(),
          category: category.trim() || 'General',
          platform: platform.trim(),
          version: version.trim(),
          description: description.trim(),
          referenceUrl: referenceUrl.trim(),
          defaultCommand: defCmd,
          commands: validCommands,
        };

        setTools(prev => [newTool, ...prev]);

        const ref = await createTool({
          tid,
          name: name.trim(),
          category: category.trim() || 'General',
          platform: platform.trim(),
          version: version.trim(),
          description: description.trim(),
          referenceUrl: referenceUrl.trim(),
          defaultCommand: defCmd,
          commands: validCommands,
        });

        setTools(prev => prev.map(t => t.id === tempId ? { ...t, id: ref.id } : t));
      }
      setShowForm(false);
    } catch (err) {
      console.error('Error saving tool:', err);
    } finally {
      setSaving(false);
    }
  }

  // ── PLAYBOOK CRUD HANDLERS ──
  function handleOpenCreatePb() {
    setEditPbId(null);
    setPbName('');
    setPbCategory('');
    setPbIssue('');
    setPbFixSolution('');
    setPbProcedures(['']);
    setPbCommands('');
    setPbResult('');
    setPbSeverity('none');
    setPbTags([]);
    setPbTagInput('');
    setShowPbForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEditPb(entry: PlaybookEntry) {
    setEditPbId(entry.id!);
    setPbName(entry.name);
    setPbCategory(entry.category || '');
    setPbIssue(entry.issue || '');
    setPbFixSolution(entry.fixSolution || '');
    setPbProcedures(entry.procedures && entry.procedures.length > 0 ? [...entry.procedures] : ['']);
    setPbCommands(entry.commands || '');
    setPbResult(entry.result || '');
    setPbSeverity(entry.severity || 'none');
    setPbTags(entry.tags ? [...entry.tags] : []);
    setPbTagInput('');
    setShowPbForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeletePb(id: string) {
    if (!window.confirm('Delete this playbook entry?')) return;
    setPlaybookEntries(prev => prev.filter(p => p.id !== id));
    try {
      await deletePlaybookEntry(id);
    } catch (err) {
      console.error('Error deleting playbook entry:', err);
    }
  }

  function addProcedureStep() {
    setPbProcedures(prev => [...prev, '']);
  }

  function removeProcedureStep(index: number) {
    setPbProcedures(prev => prev.filter((_, idx) => idx !== index));
  }

  function updateProcedureStep(index: number, val: string) {
    setPbProcedures(prev => prev.map((step, idx) => idx === index ? val : step));
  }

  function handleAddPbTag() {
    const trimmed = pbTagInput.trim().toLowerCase();
    if (!trimmed) return;
    if (!pbTags.includes(trimmed)) {
      setPbTags(prev => [...prev, trimmed]);
    }
    setPbTagInput('');
  }

  function handleRemovePbTag(tagToRemove: string) {
    setPbTags(prev => prev.filter(t => t !== tagToRemove));
  }

  async function handleSavePlaybook() {
    if (!pbName.trim()) {
      alert('A Title / Name is required for the playbook entry.');
      return;
    }
    setSavingPb(true);
    const cleanedProcedures = pbProcedures.map(p => p.trim()).filter(p => p.length > 0);

    const dataPayload = {
      name: pbName.trim(),
      category: pbCategory.trim() || 'General',
      issue: pbIssue.trim() || undefined,
      fixSolution: pbFixSolution.trim() || undefined,
      procedures: cleanedProcedures.length > 0 ? cleanedProcedures : undefined,
      commands: pbCommands.trim() || undefined,
      result: pbResult.trim() || undefined,
      severity: pbSeverity || 'none',
      tags: pbTags.length > 0 ? pbTags : undefined,
    };

    try {
      if (editPbId) {
        setPlaybookEntries(prev => prev.map(p => p.id === editPbId ? { ...p, ...dataPayload, updatedAt: new Date().toISOString() } : p));
        await updatePlaybookEntry(editPbId, dataPayload);
      } else {
        const ref = await createPlaybookEntry(dataPayload);
        const newEntry: PlaybookEntry = {
          id: ref.id,
          ...dataPayload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setPlaybookEntries(prev => [newEntry, ...prev]);
      }
      setShowPbForm(false);
    } catch (err) {
      console.error('Error saving playbook entry:', err);
    } finally {
      setSavingPb(false);
    }
  }

  // Derive categories for tools
  const categories = ['All', ...Array.from(new Set(tools.map(t => t.category).filter(Boolean)))];

  // Derive categories for playbook
  const pbCategories: string[] = ['All', ...Array.from(new Set(playbookEntries.map(p => p.category || '').filter(Boolean)))];

  // Filter tools
  const filtered = tools.filter(t => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      (t.tid || '').toLowerCase().includes(q) ||
      (t.category || '').toLowerCase().includes(q) ||
      (t.platform || '').toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q) ||
      (t.commands || []).some(c => c.command.toLowerCase().includes(q) || c.purpose.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  // Group tools by category
  const groupedTools = Object.entries(
    filtered.reduce((acc, tool) => {
      const cat = tool.category || 'General';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(tool);
      return acc;
    }, {} as Record<string, Tool[]>)
  );

  const toggleGroupCollapse = (catName: string) => {
    setCollapsedGroups(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  // Filter playbook entries
  const filteredPb = playbookEntries.filter(p => {
    const matchesCat = pbSelectedCategory === 'All' || p.category === pbSelectedCategory;
    const q = pbSearch.toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.issue || '').toLowerCase().includes(q) ||
      (p.fixSolution || '').toLowerCase().includes(q) ||
      (p.commands || '').toLowerCase().includes(q) ||
      (p.tags || []).some(t => t.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  // Flat tool row renderer
  function renderToolRow(t: Tool) {
    const isExpanded = expandedId === t.id;
    const cmds = (t.commands && t.commands.length > 0)
      ? t.commands
      : t.defaultCommand
        ? [{ id: '1', command: t.defaultCommand, purpose: 'Default execution' }]
        : [];

    return (
      <div key={t.id} className="p-4 bg-[var(--bg-card)] hover:bg-[var(--bg-input)]/20 transition-colors">
        <div className="flex items-start justify-between gap-4">
          <div
            className="flex-1 cursor-pointer select-none"
            onClick={() => setExpandedId(isExpanded ? null : t.id!)}
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs font-bold text-brand-400 bg-brand-900/20 px-2 py-0.5 rounded border border-brand-800/40">
                {t.tid}
              </span>
              <h3 className="text-sm font-bold text-[var(--text-primary)] hover:text-brand-400 transition-colors">
                {t.name}
              </h3>
              {t.version && (
                <span className="text-xs text-[var(--text-muted)] font-mono">({t.version})</span>
              )}
              {t.platform && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-secondary)]">
                  {t.platform}
                </span>
              )}
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-300 border border-brand-500/30">
                {t.category}
              </span>
            </div>
            {t.description && (
              <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                {t.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-brand-400"
              onClick={() => handleEditTool(t)}
              title="Edit tool"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-red-400"
              onClick={() => handleDeleteTool(t.id!)}
              title="Delete tool"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              onClick={() => setExpandedId(isExpanded ? null : t.id!)}
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expanded commands view */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3">
            {cmds.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Configured Syntax &amp; Commands ({cmds.length}):
                </p>
                {cmds.map((c, idx) => (
                  <div
                    key={c.id || idx}
                    className="p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">{c.purpose}</span>
                      <CopyBtn text={c.command} label="Copy Syntax" />
                    </div>
                    <code className="block font-mono text-xs text-slate-900 dark:text-emerald-400 font-semibold bg-[var(--bg-card)] p-2 rounded border border-[var(--border)] break-all whitespace-pre-wrap">
                      {c.command}
                    </code>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] italic">No commands recorded for this tool.</p>
            )}

            {t.referenceUrl && (
              <div className="pt-2 flex items-center justify-between gap-2 p-2 rounded bg-[var(--bg-secondary)] border border-[var(--border)]">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <span className="text-xs font-semibold text-[var(--text-secondary)] shrink-0">Documentation:</span>
                  <span className="text-xs text-brand-400 font-mono truncate select-all">{t.referenceUrl}</span>
                </div>
                <CopyBtn text={t.referenceUrl} label="Copy URL" />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Platform Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Custom Tool Library &amp; Knowledge</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Add your own tools and commands for your personal reference.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'tools' && (
            <button
              className="btn-primary self-start sm:self-auto"
              onClick={handleOpenCreate}
            >
              <Plus className="w-4 h-4" /> Add Tool
            </button>
          )}
          {activeTab === 'playbook' && (
            <button
              className="btn-primary self-start sm:self-auto"
              onClick={handleOpenCreatePb}
            >
              <Plus className="w-4 h-4" /> Add Playbook Entry
            </button>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-2">
        <button
          type="button"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'tools'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-[var(--border)]'
          }`}
          onClick={() => setActiveTab('tools')}
        >
          <Wrench className="w-3.5 h-3.5" />
          Custom Tool Library ({tools.length})
        </button>

        <button
          type="button"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'playbook'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-[var(--border)]'
          }`}
          onClick={() => setActiveTab('playbook')}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Troubleshooting Playbook ({playbookEntries.length})
        </button>

        <button
          type="button"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'platforms'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-[var(--border)]'
          }`}
          onClick={() => setActiveTab('platforms')}
        >
          <Layers className="w-3.5 h-3.5" />
          Target Platforms
        </button>

        <button
          type="button"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'environments'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] border border-[var(--border)]'
          }`}
          onClick={() => setActiveTab('environments')}
        >
          <Folder className="w-3.5 h-3.5" />
          Environments &amp; Phases
        </button>
      </div>

      {/* ── TAB 1: CUSTOM TOOL LIBRARY ────────────────────────────────────────── */}
      {activeTab === 'tools' && (
        <div className="space-y-6">

          {/* Tool Create / Edit Card */}
          {showForm && (
            <div className="card p-6 border-2 border-brand-600 bg-[var(--bg-secondary)] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {editToolId ? 'Edit Tool Reference' : 'Add New Tool to Library'}
                </h3>
                <button
                  type="button"
                  className="btn-ghost p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  onClick={() => setShowForm(false)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tool Name *</label>
                  <input
                    className="input-base text-xs"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter tool name"
                    {...inputProps}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Category *</label>
                  <div className="flex gap-2">
                    <input
                      className="input-base text-xs flex-1"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      placeholder="Category name"
                      {...inputProps}
                    />
                    <select
                      className="input-base text-xs w-40"
                      value={categoryPreset}
                      onChange={e => {
                        setCategoryPreset(e.target.value);
                        setCategory(e.target.value);
                      }}
                    >
                      {TOOL_PRESET_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Platform / Interface</label>
                  <input
                    className="input-base text-xs"
                    value={platform}
                    onChange={e => setPlatform(e.target.value)}
                    placeholder="e.g. CLI, GUI, Python script..."
                    {...inputProps}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tool Version</label>
                  <input
                    className="input-mono text-xs"
                    value={version}
                    onChange={e => setVersion(e.target.value)}
                    placeholder="e.g. v1.0"
                    {...inputProps}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description &amp; Operational Purpose</label>
                  <textarea
                    className="input-base text-xs resize-y min-h-[5rem] w-full"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="What does this tool do and how do you use it?"
                    {...inputProps}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reference URL (Optional)</label>
                  <input
                    className="input-base text-xs"
                    value={referenceUrl}
                    onChange={e => setReferenceUrl(e.target.value)}
                    placeholder="https://..."
                    {...inputProps}
                  />
                </div>
              </div>

              {/* Commands Builder */}
              <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">Commands &amp; Syntax</span>
                  <button
                    type="button"
                    className="btn-secondary text-xs px-2.5 py-1 flex items-center gap-1"
                    onClick={addCommandRow}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Command Variant
                  </button>
                </div>

                {commandList.map((cmd, idx) => (
                  <div key={cmd.id} className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[var(--text-muted)] font-bold">Variant #{idx + 1}</span>
                      {commandList.length > 1 && (
                        <button
                          type="button"
                          className="btn-ghost p-1 text-[var(--text-muted)] hover:text-red-400"
                          onClick={() => removeCommandRow(cmd.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      className="input-base text-xs"
                      placeholder="Purpose / Scenario description"
                      value={cmd.purpose}
                      onChange={e => updateCommandRow(cmd.id, 'purpose', e.target.value)}
                      {...inputProps}
                    />
                    <textarea
                      className="input-mono text-xs resize-y min-h-[4rem] w-full text-slate-900 dark:text-emerald-400 font-semibold"
                      placeholder="Enter command syntax..."
                      value={cmd.command}
                      onChange={e => updateCommandRow(cmd.id, 'command', e.target.value)}
                      {...inputProps}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary text-xs"
                  disabled={!name.trim() || saving}
                  onClick={handleSaveTool}
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : editToolId ? 'Update Tool' : 'Save Tool'}
                </button>
              </div>
            </div>
          )}

          {/* Tools List View */}
          <div className="card">
            <div className="p-4 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Category Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
                {categories.map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                      selectedCategory === c
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)]'
                    }`}
                    onClick={() => setSelectedCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[var(--bg-secondary)] p-0.5 rounded-lg border border-[var(--border)]">
                  <button
                    type="button"
                    className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1.5 ${
                      viewMode === 'grouped'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    onClick={() => setViewMode('grouped')}
                    title="Group by Category Folders"
                  >
                    <Folder className="w-3.5 h-3.5" />
                    <span>Groups</span>
                  </button>
                  <button
                    type="button"
                    className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1.5 ${
                      viewMode === 'list'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    onClick={() => setViewMode('list')}
                    title="Show All Tools Flat List"
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    className="input-base text-xs pl-9"
                    placeholder="Search tools, commands, category..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    {...inputProps}
                  />
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--text-muted)]">
                {tools.length === 0
                  ? 'No tools added yet. Add your own tools and commands above for your reference.'
                  : 'No tools found matching your search. Click "Add Tool" above to create one.'}
              </div>
            ) : viewMode === 'grouped' ? (
              <div className="divide-y divide-[var(--border)]">
                {groupedTools.map(([catName, toolsInCat]) => {
                  const isCollapsed = !!collapsedGroups[catName];
                  return (
                    <div key={catName} className="border-b border-[var(--border)] last:border-b-0">
                      <div
                        className="px-4 py-3 bg-[var(--bg-secondary)] flex items-center justify-between cursor-pointer select-none hover:bg-[var(--bg-input)]/30 transition-colors"
                        onClick={() => toggleGroupCollapse(catName)}
                      >
                        <div className="flex items-center gap-2.5">
                          {isCollapsed ? <Folder className="w-4 h-4 text-brand-400" /> : <FolderOpen className="w-4 h-4 text-brand-400" />}
                          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wide">
                            {catName}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-muted)]">
                            {toolsInCat.length} tool{toolsInCat.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                        )}
                      </div>
                      {!isCollapsed && (
                        <div className="divide-y divide-[var(--border)] pl-2 sm:pl-4 bg-[var(--bg-card)]">
                          {toolsInCat.map(renderToolRow)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {filtered.map(renderToolRow)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: TROUBLESHOOTING PLAYBOOK ──────────────────────────────────── */}
      {activeTab === 'playbook' && (
        <div className="space-y-6">

          {/* Playbook Form */}
          {showPbForm && (
            <div className="card p-6 border-2 border-brand-600 bg-[var(--bg-secondary)] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {editPbId ? 'Edit Troubleshooting Playbook Entry' : 'New Troubleshooting Playbook Entry'}
                </h3>
                <button
                  type="button"
                  className="btn-ghost p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  onClick={() => setShowPbForm(false)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Playbook Entry Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    className="input-base text-xs"
                    value={pbName}
                    onChange={e => setPbName(e.target.value)}
                    placeholder="e.g. SSH Connection Timeout / Firewall SYN Drop"
                    {...inputProps}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Category <span className="text-[11px] text-[var(--text-muted)] font-normal">(Optional)</span>
                  </label>
                  <input
                    className="input-base text-xs"
                    value={pbCategory}
                    onChange={e => setPbCategory(e.target.value)}
                    placeholder="e.g. Network, Web Application, Authentication..."
                    {...inputProps}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-orange-400 mb-1">
                    Issue Description / Error Faced <span className="text-[11px] text-[var(--text-muted)] font-normal">(Optional)</span>
                  </label>
                  <textarea
                    className="input-base text-xs resize-y min-h-[5rem] w-full"
                    value={pbIssue}
                    onChange={e => setPbIssue(e.target.value)}
                    placeholder="Describe the exact error or obstacle..."
                    {...inputProps}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-emerald-800 dark:text-emerald-400 mb-1">
                    Fix / Resolution Solution <span className="text-[11px] text-[var(--text-muted)] font-normal">(Optional)</span>
                  </label>
                  <textarea
                    className="input-base text-xs resize-y min-h-[5rem] w-full"
                    value={pbFixSolution}
                    onChange={e => setPbFixSolution(e.target.value)}
                    placeholder="Explain how you bypassed, fixed, or mitigated the issue..."
                    {...inputProps}
                  />
                </div>

                {/* Auto-numbering Procedures Builder */}
                <div className="md:col-span-2 space-y-3 pt-3 border-t border-[var(--border)]">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[var(--text-primary)]">
                      Step-by-Step Procedures (Auto-Numbered)
                    </label>
                    <button
                      type="button"
                      className="btn-secondary text-xs px-2.5 py-1 flex items-center gap-1"
                      onClick={addProcedureStep}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Step
                    </button>
                  </div>

                  <div className="space-y-2">
                    {pbProcedures.map((proc, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border)] text-xs font-bold font-mono flex items-center justify-center text-brand-400 shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          className="input-base text-xs flex-1"
                          placeholder={`Procedure step ${idx + 1}...`}
                          value={proc}
                          onChange={e => updateProcedureStep(idx, e.target.value)}
                          {...inputProps}
                        />
                        {pbProcedures.length > 1 && (
                          <button
                            type="button"
                            className="btn-ghost p-1 text-[var(--text-muted)] hover:text-red-400 shrink-0"
                            onClick={() => removeProcedureStep(idx)}
                            title="Remove step"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Commands */}
                <div className="md:col-span-2 pt-2">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Terminal Commands Executed <span className="text-[11px] text-[var(--text-muted)] font-normal">(Optional)</span>
                  </label>
                  <textarea
                    className="input-mono text-xs resize-y min-h-[5rem] w-full text-slate-900 dark:text-emerald-400 font-semibold"
                    value={pbCommands}
                    onChange={e => setPbCommands(e.target.value)}
                    placeholder="Enter commands or scripts applied..."
                    {...inputProps}
                  />
                </div>

                {/* Result */}
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Result / Outcome
                  </label>
                  <input
                    className="input-base text-xs"
                    value={pbResult}
                    onChange={e => setPbResult(e.target.value)}
                    placeholder="Outcome observed after applying the fix"
                    {...inputProps}
                  />
                </div>

                {/* Severity Selector */}
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Severity
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {SEVERITY_SELECT_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPbSeverity(opt.value)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                          pbSeverity === opt.value
                            ? 'bg-brand-600 text-white border-brand-500 shadow-sm'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-brand-500'
                        }`}
                      >
                        <span className="text-[10px]">{opt.dot}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tags Builder */}
                <div className="md:col-span-2 pt-2 border-t border-[var(--border)]">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Tags &amp; Keywords
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      className="input-base text-xs flex-1 max-w-xs"
                      placeholder="Type tag (e.g. firewall, rce, ssh) and click Add"
                      value={pbTagInput}
                      onChange={e => setPbTagInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddPbTag(); } }}
                      {...inputProps}
                    />
                    <button
                      type="button"
                      className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1"
                      onClick={handleAddPbTag}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Tag
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pbTags.map(tag => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/30"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => handleRemovePbTag(tag)}
                          className="hover:text-red-400 font-bold ml-1 leading-none"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border)]">
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => setShowPbForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary text-xs"
                  disabled={!pbName.trim() || savingPb}
                  onClick={handleSavePlaybook}
                >
                  <Save className="w-4 h-4" />
                  {savingPb ? 'Saving...' : editPbId ? 'Update Playbook Entry' : 'Save Playbook Entry'}
                </button>
              </div>
            </div>
          )}

          {/* Playbook List Card */}
          <div className="card">
            <div className="p-4 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Category Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
                {pbCategories.map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                      pbSelectedCategory === c
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)]'
                    }`}
                    onClick={() => setPbSelectedCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                <input
                  className="input-base text-xs pl-9"
                  placeholder="Search by name, category, tag, or keyword..."
                  value={pbSearch}
                  onChange={e => setPbSearch(e.target.value)}
                  {...inputProps}
                />
              </div>
            </div>

            {filteredPb.length === 0 ? (
              <div className="p-10 text-center text-sm text-[var(--text-muted)]">
                {playbookEntries.length === 0
                  ? 'No playbook entries added yet. Click "Add Playbook Entry" above to document your troubleshooting procedures.'
                  : 'No playbook entries match your filter. Click "Add Playbook Entry" to create a new one.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {filteredPb.map(entry => (
                  <div key={entry.id} className="p-5 space-y-3.5 bg-[var(--bg-card)] hover:bg-[var(--bg-input)]/10 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="text-sm font-bold text-[var(--text-primary)]">{entry.name}</h3>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-300 border border-brand-500/30">
                            {entry.category}
                          </span>
                          {entry.severity && entry.severity !== 'none' && (
                            <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold border ${
                              entry.severity === 'critical' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/40' :
                              entry.severity === 'high' ? 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/40' :
                              entry.severity === 'medium' ? 'bg-amber-500/15 text-amber-900 dark:text-amber-400 border-amber-500/40' :
                              entry.severity === 'low' ? 'bg-yellow-500/15 text-yellow-900 dark:text-yellow-400 border-yellow-500/40' :
                              'bg-blue-500/15 text-blue-900 dark:text-blue-400 border-blue-500/40'
                            }`}>
                              {entry.severity}
                            </span>
                          )}
                          {entry.importedFromPid && (
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-blue-500/15 text-blue-900 dark:text-blue-400 border border-blue-500/40" title="Source Project ID">
                              PID: {entry.importedFromPid}
                            </span>
                          )}
                          {entry.importedFromSid && (
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-purple-500/15 text-purple-900 dark:text-purple-300 border border-purple-500/40" title="Source Step ID">
                              Step: {entry.importedFromSid}
                            </span>
                          )}
                          {entry.importedFromTid && (
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-950 dark:text-emerald-400 border border-emerald-500/40" title="Associated Tool">
                              Tool: {entry.importedFromTid}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-brand-400"
                          onClick={() => handleEditPb(entry)}
                          title="Edit Playbook Entry"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-[var(--text-muted)] hover:text-red-400"
                          onClick={() => handleDeletePb(entry.id!)}
                          title="Delete Playbook Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Issue & Solution Grid */}
                    {(entry.issue || entry.fixSolution) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {entry.issue && (
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 space-y-1">
                            <span className="font-bold text-rose-700 dark:text-red-400 uppercase text-[10px] flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-red-400" /> Issue / Obstacle
                            </span>
                            <p className="text-rose-950 dark:text-red-200 leading-relaxed whitespace-pre-wrap font-medium">{entry.issue}</p>
                          </div>
                        )}
                        {entry.fixSolution && (
                          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                            <span className="font-bold text-emerald-800 dark:text-emerald-400 uppercase text-[10px] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> Fix / Solution
                            </span>
                            <p className="text-emerald-950 dark:text-emerald-200 leading-relaxed whitespace-pre-wrap font-medium">{entry.fixSolution}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Procedures */}
                    {entry.procedures && entry.procedures.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                          Procedures:
                        </span>
                        <ol className="list-decimal pl-5 space-y-1 text-xs text-[var(--text-primary)]">
                          {entry.procedures.map((proc, i) => (
                            <li key={i} className="leading-relaxed">{proc}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Commands with Copy Button */}
                    {entry.commands && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                            Commands:
                          </span>
                          <CopyBtn text={entry.commands} label="Copy Commands" />
                        </div>
                        <code className="block font-mono text-xs text-slate-900 dark:text-emerald-400 font-semibold bg-[var(--bg-secondary)] p-2.5 rounded-lg border border-[var(--border)] whitespace-pre-wrap break-all">
                          {entry.commands}
                        </code>
                      </div>
                    )}

                    {/* Result */}
                    {entry.result && (
                      <div className="text-xs text-[var(--text-muted)] font-mono">
                        <strong className="text-[var(--text-secondary)]">Result:</strong> {entry.result}
                      </div>
                    )}

                    {/* Tags */}
                    {entry.tags && entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {entry.tags.map(tag => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-cyan-500/15 text-cyan-950 dark:text-cyan-300 border border-cyan-500/40"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: TARGET PLATFORMS ────────────────────────────────────────── */}
      {activeTab === 'platforms' && (
        <PlatformEnvironmentManager initialTab="platforms" />
      )}

      {/* ── TAB 4: ENVIRONMENTS & PHASES ──────────────────────────────────── */}
      {activeTab === 'environments' && (
        <PlatformEnvironmentManager initialTab="environments" />
      )}
    </div>
  );
}
