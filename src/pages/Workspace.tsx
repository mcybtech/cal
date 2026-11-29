/**
 * MCybTech CAL — Pentest Workspace
 *
 * Primary execution recording console for authorized assessments:
 * - Chronological Execution Steps (SID) with CLI commands and raw terminal output
 * - Obstacles & Remediation Workflow with optional forwarding to Troubleshooting Playbook
 * - Supporting Evidence Vault (EID) with multi-image gallery (no raw base64 exposure)
 * - Discovered Credentials & Access Loot (LootEntry) with privilege tier tagging
 * - Vulnerability Findings Register (FID)
 * - Scratchpad Notes for temporary diagnostic observations
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus, Copy, Check, ChevronDown, ChevronRight, Wrench, AlertTriangle,
  CheckCircle, StickyNote, Trash2, Shield, ArrowRightLeft, Terminal, Edit2, X,
  Image as ImageIcon, FileText, Camera, BookOpen, ExternalLink, Send
} from 'lucide-react';
import { vaultGetItem, vaultSetItem, vaultRemoveItem } from '../utils/storageVault';
import {
  getProjects, updateProject, getSteps, createStep, updateStep, deleteStep,
  getToolSessions, createToolSession,
  getNotes, createNote, deleteNote,
  getLoot, createLoot, updateLoot, deleteLoot,
  getFindings, createFinding,
  getEvidence, createEvidence, updateEvidence, deleteEvidence,
  createPlaybookEntry,
  getTools,
  getPhases,
  seedPhasesIfEmpty,
  getUserStorageKey,
  type Project, type Step, type ToolSession, type Finding, type Tool,
  type EmergencyNote, type LootEntry, type EvidenceItem, type PhasePreset
} from '../database/db';

type StepStatus = 'success' | 'failed' | 'vulnerable' | 'blocked' | 'pending';

const STATUS_CONFIG: Record<StepStatus, { label: string; cls: string }> = {
  success:    { label: 'SUCCESS',    cls: 'badge-success'  },
  failed:     { label: 'FAILED',     cls: 'badge-danger'   },
  vulnerable: { label: 'VULNERABLE', cls: 'badge-warning'  },
  blocked:    { label: 'BLOCKED',    cls: 'badge-danger'   },
  pending:    { label: 'PENDING',    cls: 'badge-pending'  },
};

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

function CopyBtn({ text }: { text: string }) {
  const { copied, copy } = useCopy(text);
  return (
    <button
      type="button"
      onClick={copy}
      className="btn-ghost p-1 text-xs flex items-center gap-1 flex-shrink-0"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      <span className="text-[11px]">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sequential Collision-Free ID Generators (Max + 1 Logic)
// ─────────────────────────────────────────────────────────────────────────────
function getNextFid(findingsList: { fid?: string }[] = [], stepsList: { findingId?: string }[] = []): string {
  let maxNum = 0;
  for (const f of findingsList) {
    const match = (f.fid || '').match(/FID-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  for (const s of stepsList) {
    const match = (s.findingId || '').match(/FID-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `FID-${String(maxNum + 1).padStart(3, '0')}`;
}

function getNextSid(stepsList: { sid?: string }[] = []): string {
  let maxNum = 0;
  for (const s of stepsList) {
    const match = (s.sid || '').match(/SID-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `SID-${String(maxNum + 1).padStart(3, '0')}`;
}

function getNextTsid(sessionsList: { tsid?: string }[] = []): string {
  let maxNum = 0;
  for (const ts of sessionsList) {
    const match = (ts.tsid || '').match(/TSID-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `TSID-${String(maxNum + 1).padStart(3, '0')}`;
}

function getNextEid(evidenceList: { eid?: string }[] = []): string {
  let maxNum = 0;
  for (const ev of evidenceList) {
    const match = (ev.eid || '').match(/EID-(\d+)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `EID-${String(maxNum + 1).padStart(3, '0')}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP CARD (Shows all fields clearly & supports inline edit)
// ─────────────────────────────────────────────────────────────────────────────
function StepCard({
  step,
  tools = [],
  findings = [],
  steps = [],
  onDelete,
  onUpdate,
  onClone
}: {
  step: Step;
  tools?: Tool[];
  findings?: Finding[];
  steps?: Step[];
  onDelete: () => void;
  onUpdate: (updated: Partial<Step>) => void;
  onClone?: () => void;
}) {
  const [outputOpen, setOutputOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [forwardSuccess, setForwardSuccess] = useState<string | null>(null);

  // Edit draft state
  const [draftTitle, setDraftTitle] = useState(step.title);
  const [draftToolName, setDraftToolName] = useState(step.toolName || '');
  const [draftCustomTool, setDraftCustomTool] = useState('');
  const [draftToolVersion, setDraftToolVersion] = useState(step.toolVersion || '');
  const [draftTargetAsset, setDraftTargetAsset] = useState(step.targetAsset || '');
  const [draftCommand, setDraftCommand] = useState(step.command || '');
  const [draftResult, setDraftResult] = useState(step.result || '');
  const [draftError, setDraftError] = useState(step.errorFaced || '');
  const [draftFix, setDraftFix] = useState(step.fixApplied || '');
  const [draftRawOutput, setDraftRawOutput] = useState(step.rawOutput || '');
  const [draftNotes, setDraftNotes] = useState(step.notes || '');
  const [draftStatus, setDraftStatus] = useState<StepStatus>((step.status as StepStatus) || 'pending');
  const [draftSeverity, setDraftSeverity] = useState<string>(step.severity || 'none');
  const [draftIsFinding, setDraftIsFinding] = useState(!!step.isFinding);
  const [draftFindingTitle, setDraftFindingTitle] = useState(step.isFinding ? step.title : '');
  const [draftFindingSeverity, setDraftFindingSeverity] = useState<'critical' | 'high' | 'medium' | 'low' | 'info'>('high');
  const [draftFindingDesc, setDraftFindingDesc] = useState(step.isFinding ? (step.result || '') : '');

  async function handleForwardToPlaybook() {
    const errorText = isEditing ? draftError.trim() : (step.errorFaced || '').trim();
    const fixText = isEditing ? draftFix.trim() : (step.fixApplied || '').trim();
    const cmdText = isEditing ? draftCommand.trim() : (step.command || '').trim();
    const titleText = isEditing ? draftTitle.trim() : (step.title || '').trim();
    const toolText = isEditing ? draftToolName.trim() : (step.toolName || '').trim();
    if (!errorText && !fixText) return;
    try {
      await createPlaybookEntry({
        name: titleText || (toolText ? `${toolText} Troubleshooting` : 'Step Execution Resolution'),
        category: toolText || 'General',
        issue: errorText || 'Execution Obstacle / Error Faced',
        fixSolution: fixText || 'Executed workaround commands',
        commands: cmdText,
        importedFromSid: step.sid,
        tags: [step.phase || 'Workspace'].filter(Boolean),
      });
      setForwardSuccess(`Imported from Step ${step.sid} to Troubleshooting Playbook!`);
      setTimeout(() => setForwardSuccess(null), 3500);
    } catch (err: any) {
      console.error('Failed to forward to playbook:', err);
    }
  }

  function handleSaveEdit() {
    const resolvedTool = draftToolName === 'custom' ? draftCustomTool.trim() : draftToolName;
    let localFindingId = step.findingId;
    if (draftIsFinding && !localFindingId) {
      localFindingId = getNextFid(findings, steps);
    }
    onUpdate({
      title: draftTitle,
      toolName: resolvedTool,
      toolVersion: draftToolVersion,
      targetAsset: draftTargetAsset,
      command: draftCommand,
      result: draftResult,
      errorFaced: draftError,
      fixApplied: draftFix,
      rawOutput: draftRawOutput,
      notes: draftNotes,
      status: draftStatus,
      severity: draftSeverity === 'none' ? undefined : draftSeverity,
      isFinding: draftIsFinding,
      findingId: draftIsFinding ? localFindingId : undefined,
    });
    setIsEditing(false);
  }

  const hasContent = step.command || step.errorFaced || step.fixApplied || step.result || step.rawOutput || step.notes || step.isFinding;

  return (
    <div className="card border-l-4 border-l-brand-600 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-card)]">
        <div className="flex items-center gap-3 flex-wrap flex-1 mr-2">
          <span className="sid-badge font-mono">{step.sid}</span>
          <span className="text-sm font-bold text-[var(--text-primary)]">{step.title}</span>
          {step.severity && step.severity !== 'none' && (
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase border ${
              step.severity === 'critical' ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
              step.severity === 'high' ? 'bg-red-500/15 text-red-400 border-red-500/30' :
              step.severity === 'medium' ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' :
              step.severity === 'low' ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' :
              'bg-blue-500/15 text-blue-400 border-blue-500/30'
            }`}>
              {step.severity.toUpperCase()}
            </span>
          )}
          {step.status && (
            <span className={STATUS_CONFIG[step.status as StepStatus]?.cls || 'badge-pending'}>
              {STATUS_CONFIG[step.status as StepStatus]?.label || step.status.toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {onClone && (
            <button
              type="button"
              className="btn-ghost p-1 text-[var(--text-muted)] hover:text-brand-400"
              onClick={onClone}
              title="Duplicate / Clone this step"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            className="btn-ghost p-1 text-[var(--text-muted)] hover:text-brand-400"
            onClick={() => setIsEditing(v => !v)}
            title="Edit step"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="btn-ghost p-1 text-red-400 hover:text-red-300"
            onClick={onDelete}
            title="Delete step"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Meta row: Tool & Target */}
      {(step.toolName || step.targetAsset) && (
        <div className="px-5 py-2 flex items-center gap-4 flex-wrap border-b border-[var(--border)] bg-[var(--bg-secondary)] text-xs">
          {step.toolName && (
            <div className="flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-brand-400" />
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {step.toolName}{step.toolVersion ? ` (${step.toolVersion})` : ''}
              </span>
            </div>
          )}
          {step.targetAsset && (
            <div className="flex items-center gap-1.5 font-mono text-[var(--text-muted)]">
              <span>Target:</span>
              <span className="text-[var(--text-primary)]">{step.targetAsset}</span>
            </div>
          )}
        </div>
      )}

      {/* Inline Editing Form */}
      {isEditing ? (
        <div className="p-5 space-y-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] text-xs">
          {/* Step Title */}
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase mb-1">Step Title / Action Description *</label>
            <textarea
              className="input-base text-sm font-semibold w-full resize-y min-h-[44px]"
              rows={1}
              value={draftTitle}
              onChange={e => setDraftTitle(e.target.value)}
              placeholder="Step Title (e.g. Port Scan on Management Interface) *"
              {...inputProps}
            />
          </div>

          {/* Tool & Target Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tool Used</label>
              <div className="relative">
                <select
                  className="input-base appearance-none pr-8 text-xs w-full"
                  value={draftToolName}
                  onChange={e => setDraftToolName(e.target.value)}
                >
                  <option value="">Select tool...</option>
                  <option value="custom">+ Custom (Type name)...</option>
                  {tools.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                  <option value="custom">+ Custom (Type name)...</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
              </div>
              {draftToolName === 'custom' && (
                <input
                  className="input-base text-xs mt-2 w-full"
                  value={draftCustomTool}
                  onChange={e => setDraftCustomTool(e.target.value)}
                  placeholder="Custom tool name"
                  {...inputProps}
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tool Version</label>
              <input
                className="input-mono text-xs w-full"
                value={draftToolVersion}
                onChange={e => setDraftToolVersion(e.target.value)}
                placeholder="e.g. v7.94"
                {...inputProps}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Target Asset</label>
              <textarea
                className="input-mono text-xs w-full resize-y min-h-[40px]"
                rows={1}
                value={draftTargetAsset}
                onChange={e => setDraftTargetAsset(e.target.value)}
                placeholder="10.10.11.20, domain, or URL"
                {...inputProps}
              />
            </div>
          </div>

          {/* Command */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Command Executed</label>
            <textarea
              className="input-mono text-xs resize-y min-h-[60px] w-full"
              value={draftCommand}
              onChange={e => setDraftCommand(e.target.value)}
              placeholder="Enter exact command with all arguments and flags..."
              {...inputProps}
            />
          </div>

          {/* Status Selection (Pill Buttons) */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Execution Status</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(STATUS_CONFIG) as StepStatus[]).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDraftStatus(s)}
                  className={`px-3 py-1 rounded text-xs font-semibold border transition-all ${
                    draftStatus === s
                      ? 'bg-brand-600 text-white border-brand-500 shadow-sm'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-brand-500'
                  }`}
                >
                  {STATUS_CONFIG[s].label}
                </button>
              ))}
            </div>
          </div>

          {/* Severity Selector */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
              Severity <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'none', label: 'None', dot: '⚪' },
                { value: 'info', label: 'Info', dot: '🔵' },
                { value: 'low', label: 'Low', dot: '🟡' },
                { value: 'medium', label: 'Medium', dot: '🟠' },
                { value: 'high', label: 'High', dot: '🔴' },
                { value: 'critical', label: 'Critical', dot: '🔴' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setDraftSeverity(opt.value);
                    if (opt.value !== 'none' && draftIsFinding) {
                      setDraftFindingSeverity(opt.value as any);
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                    draftSeverity === opt.value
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

          {/* Obstacles & Remediation Workflow */}
          <div className="space-y-1.5 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                Obstacles &amp; Remediation Workflow:
              </span>
              {(draftError.trim() || draftFix.trim()) && (
                <button
                  type="button"
                  onClick={handleForwardToPlaybook}
                  className="text-[11px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1.5 bg-brand-500/15 hover:bg-brand-500/25 px-2.5 py-1 rounded border border-brand-500/30 transition-all shadow-sm"
                  title="Forward error and solution to Troubleshooting Playbook"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Forward to Troubleshooting Playbook
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-orange-400 mb-1">Error / Obstacle Faced</label>
                <textarea
                  className="input-mono text-xs resize-y min-h-[60px] w-full"
                  value={draftError}
                  onChange={e => setDraftError(e.target.value)}
                  placeholder="Error message, firewall block, permission denied..."
                  {...inputProps}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-green-400 mb-1">Fix / Solution Applied</label>
                <textarea
                  className="input-mono text-xs resize-y min-h-[60px] w-full"
                  value={draftFix}
                  onChange={e => setDraftFix(e.target.value)}
                  placeholder="How you bypassed or resolved it..."
                  {...inputProps}
                />
              </div>
            </div>
          </div>

          {/* Outcome / Result */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Result / Outcome</label>
            <textarea
              className="input-base text-xs w-full resize-y min-h-[55px]"
              rows={2}
              value={draftResult}
              onChange={e => setDraftResult(e.target.value)}
              placeholder="What was discovered or achieved? (e.g. Discovered 3 open ports: 22, 80, 8080)"
              {...inputProps}
            />
          </div>

          {/* Raw Terminal Output */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Raw Terminal Output (Optional)</label>
            <textarea
              className="input-mono text-xs resize-y min-h-[60px] w-full"
              value={draftRawOutput}
              onChange={e => setDraftRawOutput(e.target.value)}
              placeholder="Paste terminal banner, HTTP response headers, JSON payload..."
              {...inputProps}
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Additional Observations / Notes</label>
            <textarea
              className="input-base text-xs w-full resize-y min-h-[55px]"
              rows={2}
              value={draftNotes}
              onChange={e => setDraftNotes(e.target.value)}
              placeholder="Follow-up notes or investigative context..."
              {...inputProps}
            />
          </div>

          {/* Finding Flag */}
          <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={draftIsFinding}
                onChange={e => setDraftIsFinding(e.target.checked)}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-0"
              />
              <Shield className="w-4 h-4 text-orange-400" />
              <span>Flag this step as a Security Finding (FID)</span>
            </label>

            {draftIsFinding && (
              <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <textarea
                    className="input-base text-xs md:col-span-2 resize-y min-h-[44px]"
                    rows={1}
                    value={draftFindingTitle}
                    onChange={e => setDraftFindingTitle(e.target.value)}
                    placeholder="Finding Title (e.g. Unauthenticated Remote Command Execution)"
                    {...inputProps}
                  />
                  <select
                    className="input-base text-xs"
                    value={draftFindingSeverity}
                    onChange={e => setDraftFindingSeverity(e.target.value as any)}
                  >
                    <option value="critical">CRITICAL</option>
                    <option value="high">HIGH</option>
                    <option value="medium">MEDIUM</option>
                    <option value="low">LOW</option>
                    <option value="info">INFO</option>
                  </select>
                </div>
                <textarea
                  className="input-base text-xs resize-y min-h-[70px] w-full"
                  rows={3}
                  value={draftFindingDesc}
                  onChange={e => setDraftFindingDesc(e.target.value)}
                  placeholder="Finding description and impact summary..."
                  {...inputProps}
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              className="btn-primary text-xs px-4 py-2"
              onClick={handleSaveEdit}
              disabled={!draftTitle.trim()}
            >
              <Check className="w-3.5 h-3.5" /> Save Changes
            </button>
            <button
              type="button"
              className="btn-secondary text-xs px-4 py-2"
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        /* Regular Card Body */
        <div className="p-5 space-y-3.5">
          {/* Forward toast alert */}
          {forwardSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-semibold flex items-center justify-between animate-fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{forwardSuccess}</span>
              </div>
              <button type="button" onClick={() => setForwardSuccess(null)} className="text-xs opacity-60 hover:opacity-100">✕</button>
            </div>
          )}

          {/* Command display */}
          {step.command && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Executed Command:</span>
                <CopyBtn text={step.command} />
              </div>
              <pre className="font-mono text-xs text-green-400 bg-[var(--bg-secondary)] rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all border border-[var(--border)]">
                {step.command}
              </pre>
            </div>
          )}

          {/* Obstacles & Remediation display with Forward to Playbook action */}
          {(step.errorFaced || step.fixApplied) && (
            <div className="p-3.5 rounded-lg border border-red-500/30 bg-red-950/20 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Obstacles &amp; Remediation:
                </p>
                <button
                  type="button"
                  onClick={handleForwardToPlaybook}
                  className="text-[11px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1.5 bg-brand-500/15 hover:bg-brand-500/25 px-2.5 py-1 rounded border border-brand-500/30 transition-all shadow-sm"
                  title="Forward error and solution to Troubleshooting Playbook"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Forward to Troubleshooting Playbook
                </button>
              </div>
              {step.errorFaced && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-red-400 block mb-1">Error / Obstacle:</span>
                  <pre className="font-mono text-xs text-red-200 whitespace-pre-wrap break-all bg-black/30 p-2.5 rounded border border-red-500/20">
                    {step.errorFaced}
                  </pre>
                </div>
              )}
              {step.fixApplied && (
                <div className={step.errorFaced ? "pt-2 border-t border-red-900/30 space-y-1" : "space-y-1"}>
                  <p className="text-xs font-bold text-green-400 uppercase flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Fix / Solution Applied:
                  </p>
                  <pre className="font-mono text-xs text-green-300 whitespace-pre-wrap break-all bg-black/30 p-2.5 rounded border border-green-500/20">
                    {step.fixApplied}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Result */}
          {step.result && (
            <div>
              <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                Outcome / Result:
              </span>
              <p className="text-xs text-[var(--text-primary)] bg-[var(--bg-secondary)] rounded-lg p-2.5 border border-[var(--border)]">
                {step.result}
              </p>
            </div>
          )}

          {/* Raw Terminal Output */}
          {step.rawOutput && (
            <div>
              <button
                type="button"
                className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1 hover:text-[var(--text-secondary)]"
                onClick={() => setOutputOpen(v => !v)}
              >
                {outputOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                Raw Terminal Output ({outputOpen ? 'Hide' : 'Show'})
              </button>
              {outputOpen && (
                <div className="relative group mt-1">
                  <pre className="font-mono text-xs text-[var(--text-secondary)] bg-[var(--bg-secondary)] rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all max-h-60 overflow-y-auto border border-[var(--border)]">
                    {step.rawOutput}
                  </pre>
                  <div className="absolute top-2 right-2">
                    <CopyBtn text={step.rawOutput} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notes */}
          {step.notes && (
            <div className="text-xs text-[var(--text-secondary)] italic bg-[var(--bg-card)] p-2 rounded border border-[var(--border)]">
              <span className="font-bold not-italic text-[var(--text-muted)] uppercase text-[10px] mr-2">Note:</span>
              {step.notes}
            </div>
          )}

          {/* Finding Flag */}
          {step.isFinding && (
            <div className="flex items-center gap-1.5 text-xs text-orange-400 font-semibold pt-1">
              <Shield className="w-4 h-4 text-orange-400" />
              <span>Flagged as Security Finding</span>
              {step.findingId && <span className="font-mono font-bold text-brand-400">({step.findingId})</span>}
            </div>
          )}

          {/* If step only had a title and no extra fields, show helpful prompt */}
          {!hasContent && (
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] py-1 italic">
              <span>Step logged with title only.</span>
              <button
                type="button"
                className="text-brand-400 hover:underline not-italic text-[11px]"
                onClick={() => setIsEditing(true)}
              >
                + Add command, output, or error notes
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TOOL SESSION DIVIDER (Clean timeline separator)
// ─────────────────────────────────────────────────────────────────────────────
function ToolSessionDivider({ ts }: { ts: ToolSession }) {
  return (
    <div className="flex items-center gap-3 py-2 my-1">
      <div className="flex-1 h-px bg-brand-500/20" />
      <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-brand-500/40 bg-brand-900/20 text-xs shadow-sm">
        <ArrowRightLeft className="w-3.5 h-3.5 text-brand-400" />
        <span className="font-mono font-bold text-brand-400">{ts.tsid}</span>
        <span className="text-[var(--text-primary)] font-semibold">{ts.toolName}</span>
        {ts.toolVersion && <span className="font-mono text-[var(--text-muted)]">({ts.toolVersion})</span>}
        {ts.reason && <span className="text-[var(--text-muted)] italic">— {ts.reason}</span>}
      </div>
      <div className="flex-1 h-px bg-brand-500/20" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TOOL SWITCH FORM
// ─────────────────────────────────────────────────────────────────────────────
function ToolSwitchForm({
  project,
  toolSessions,
  tools,
  onSaved,
  onCancel
}: {
  project: Project;
  toolSessions: ToolSession[];
  tools: Tool[];
  onSaved: (ts: ToolSession) => void;
  onCancel: () => void;
}) {
  const [toolName, setToolName] = useState('');
  const [customTool, setCustomTool] = useState('');
  const [toolVersion, setToolVersion] = useState('');
  const [reason, setReason] = useState('');

  async function handleSave() {
    if (!toolName && !customTool) return;
    const tsid = getNextTsid(toolSessions);
    const resolvedTool = toolName === 'custom' ? customTool : toolName;
    const tempId = `temp-${Date.now()}`;
    const newSession = {
      id: tempId,
      tsid,
      projectId: project.id!,
      toolName: resolvedTool,
      toolVersion,
      reason,
      order: toolSessions.length + 1
    };

    onSaved(newSession);
    onCancel();

    try {
      await createToolSession({
        tsid,
        projectId: project.id!,
        toolName: resolvedTool,
        toolVersion,
        reason,
        order: toolSessions.length + 1
      });
    } catch (err) {
      console.error('Async tool session error:', err);
    }
  }

  return (
    <div className="card p-4 border border-brand-500/50 bg-brand-900/10 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-brand-400 flex items-center gap-1.5 uppercase">
          <ArrowRightLeft className="w-3.5 h-3.5" /> Log Tool Switch Session (TSID)
        </p>
        <button type="button" className="btn-ghost p-1" onClick={onCancel}>✕</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <select
            className="input-base appearance-none pr-8 text-xs"
            value={toolName}
            onChange={e => setToolName(e.target.value)}
          >
            <option value="">Select tool...</option>
            <option value="custom">+ Custom (Type name)...</option>
            {tools.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
            <option value="custom">+ Custom (Type name)...</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
        </div>
        {toolName === 'custom' && (
          <input
            className="input-base text-xs"
            value={customTool}
            onChange={e => setCustomTool(e.target.value)}
            placeholder="Custom tool name"
            {...inputProps}
          />
        )}
        <input
          className="input-mono text-xs"
          value={toolVersion}
          onChange={e => setToolVersion(e.target.value)}
          placeholder="Version (optional)"
          {...inputProps}
        />
        <input
          className="input-base text-xs"
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="Reason for switching tool..."
          {...inputProps}
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className="btn-primary text-xs px-3 py-1.5"
          onClick={handleSave}
          disabled={!toolName && !customTool}
        >
          Insert Tool Switch
        </button>
        <button type="button" className="btn-secondary text-xs px-3 py-1.5" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ADD STEP FORM
// ─────────────────────────────────────────────────────────────────────────────
function AddStepForm({
  project,
  steps,
  findings = [],
  tools,
  onSaved,
  onFindingSaved,
  onOpenTs
}: {
  project: Project;
  steps: Step[];
  findings?: Finding[];
  tools: Tool[];
  onSaved: (step: Step) => void;
  onFindingSaved?: (finding: Finding) => void;
  onOpenTs: () => void;
}) {
  const [title, setTitle] = useState('');
  const [toolName, setToolName] = useState('');
  const [customTool, setCustomTool] = useState('');
  const [toolVersion, setToolVersion] = useState('');
  const [targetAsset, setTargetAsset] = useState(project.targetIp || '');
  const [command, setCommand] = useState('');
  const [errorFaced, setErrorFaced] = useState('');
  const [fixApplied, setFixApplied] = useState('');
  const [result, setResult] = useState('');
  const [rawOutput, setRawOutput] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<StepStatus>('pending');
  const [stepSeverity, setStepSeverity] = useState<string>('none');
  const [stepForwardMsg, setStepForwardMsg] = useState<string | null>(null);
  const [isFinding, setIsFinding] = useState(false);
  const [findingTitle, setFindingTitle] = useState('');
  const [findingSeverity, setFindingSeverity] = useState<'critical'|'high'|'medium'|'low'|'info'>('medium');
  const [findingDesc, setFindingDesc] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  const draftKey = `mcybtech_step_draft_${project.id}`;

  // Restore draft on mount or project change
  useEffect(() => {
    try {
      const saved = vaultGetItem(draftKey);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.title !== undefined) setTitle(d.title);
        if (d.toolName !== undefined) setToolName(d.toolName);
        if (d.customTool !== undefined) setCustomTool(d.customTool);
        if (d.toolVersion !== undefined) setToolVersion(d.toolVersion);
        if (d.targetAsset !== undefined) setTargetAsset(d.targetAsset);
        if (d.command !== undefined) setCommand(d.command);
        if (d.errorFaced !== undefined) setErrorFaced(d.errorFaced);
        if (d.fixApplied !== undefined) setFixApplied(d.fixApplied);
        if (d.result !== undefined) setResult(d.result);
        if (d.rawOutput !== undefined) setRawOutput(d.rawOutput);
        if (d.notes !== undefined) setNotes(d.notes);
        if (d.status !== undefined) setStatus(d.status);
        if (d.stepSeverity !== undefined) setStepSeverity(d.stepSeverity);
        if (d.isFinding !== undefined) setIsFinding(d.isFinding);
        if (d.findingTitle !== undefined) setFindingTitle(d.findingTitle);
        if (d.findingSeverity !== undefined) setFindingSeverity(d.findingSeverity);
        if (d.findingDesc !== undefined) setFindingDesc(d.findingDesc);
      }
    } catch {
      // ignore parse failure
    }
  }, [project.id, draftKey]);

  // Persist draft
  useEffect(() => {
    const hasAny = title || command || errorFaced || fixApplied || result || rawOutput || notes || (isFinding && findingTitle);
    if (hasAny) {
      vaultSetItem(draftKey, JSON.stringify({
        title, toolName, customTool, toolVersion, targetAsset,
        command, errorFaced, fixApplied, result, rawOutput, notes,
        status, stepSeverity, isFinding, findingTitle, findingSeverity, findingDesc
      }));
    } else {
      vaultRemoveItem(draftKey);
    }
  }, [draftKey, title, toolName, customTool, toolVersion, targetAsset, command, errorFaced, fixApplied, result, rawOutput, notes, status, stepSeverity, isFinding, findingTitle, findingSeverity, findingDesc]);

  useEffect(() => {
    if (toolName && toolName !== 'custom') {
      const t = tools.find(t => t.name === toolName);
      if (t?.version) setToolVersion(t.version);
    }
  }, [toolName, tools]);

  async function handleForwardStepFormToPlaybook() {
    if (!errorFaced.trim() && !fixApplied.trim()) return;
    try {
      await createPlaybookEntry({
        name: title.trim() || (toolName ? `${toolName} Troubleshooting` : 'Step Error Solution'),
        category: toolName || 'General',
        issue: errorFaced.trim() || 'Execution Obstacle Faced',
        fixSolution: fixApplied.trim() || 'Executed workaround commands',
        commands: command.trim() || '',
        importedFromSid: nextSid,
        tags: [project.currentPhase || 'Workspace'].filter(Boolean),
      });
      setStepForwardMsg(`Imported from Step ${nextSid} to Troubleshooting Playbook!`);
      setTimeout(() => setStepForwardMsg(null), 3500);
    } catch (err: any) {
      console.error('Failed to forward to playbook:', err);
    }
  }

  async function handleSave() {
    if (!title.trim()) return;
    const sid = getNextSid(steps);
    const resolvedTool = toolName === 'custom' ? customTool : toolName;
    const tempId = `temp-${Date.now()}`;
    const stepOrder = steps.length + 1;

    let localFindingId: string | undefined;
    if (isFinding && findingTitle.trim()) {
      localFindingId = getNextFid(findings, steps);
    }

    const optimisticStep: Step = {
      id: tempId,
      sid,
      projectId: project.id!,
      title,
      toolName: resolvedTool,
      toolVersion,
      targetAsset,
      command,
      errorFaced,
      fixApplied,
      result,
      rawOutput,
      notes,
      status,
      severity: stepSeverity === 'none' ? undefined : stepSeverity,
      isFinding,
      findingId: localFindingId,
      order: stepOrder,
    };

    onSaved(optimisticStep);

    const payload = { ...optimisticStep };
    delete payload.id;
    const fTitle = findingTitle;
    const fSev = findingSeverity;
    const fDesc = findingDesc;
    const hasFinding = isFinding && fTitle.trim();

    // Reset fields and remove saved draft
    localStorage.removeItem(draftKey);
    setTitle('');
    setCommand('');
    setErrorFaced('');
    setFixApplied('');
    setResult('');
    setRawOutput('');
    setNotes('');
    setStatus('pending');
    setStepSeverity('none');
    setIsFinding(false);
    setFindingTitle('');
    setFindingDesc('');
    titleRef.current?.focus();

    // Background persistence
    (async () => {
      try {
        if (hasFinding && localFindingId) {
          const createdF = await createFinding({
            fid: localFindingId,
            projectId: project.id!,
            stepId: sid,
            title: fTitle,
            severity: fSev,
            description: fDesc,
            impact: '',
            remediation: '',
            status: 'open',
          });
          if (onFindingSaved) {
            onFindingSaved({
              id: createdF.id,
              fid: localFindingId,
              projectId: project.id!,
              stepId: sid,
              title: fTitle,
              severity: fSev,
              description: fDesc,
              impact: '',
              remediation: '',
              status: 'open',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        }
        await createStep(payload);
      } catch (err) {
        console.error('Async step save error:', err);
      }
    })();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    }
  }

  const nextSid = getNextSid(steps);

  return (
    <div className="card p-5 border-t-4 border-t-brand-600 shadow-sm" onKeyDown={handleKeyDown}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="sid-badge font-mono">{nextSid}</span>
          <span className="text-xs font-bold text-[var(--text-primary)]">Add Execution Step</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="text-xs text-brand-400 hover:underline flex items-center gap-1"
            onClick={onOpenTs}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" /> Tool Switch (TSID)
          </button>
          <span className="text-xs text-[var(--text-muted)] font-mono hidden sm:inline">Ctrl+Enter to save</span>
        </div>
      </div>

      <div className="space-y-4">
        {/* Step Title */}
        <div>
          <textarea
            ref={titleRef as any}
            className="input-base text-sm font-semibold w-full resize-y min-h-[44px]"
            rows={1}
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Step Title / Action Description (e.g. Port Scan on Management Interface) *"
            {...inputProps}
          />
        </div>

        {/* Tool & Target Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tool Used</label>
            <div className="relative">
              <select
                className="input-base appearance-none pr-8 text-xs w-full"
                value={toolName}
                onChange={e => setToolName(e.target.value)}
              >
                <option value="">Select tool...</option>
                <option value="custom">+ Custom (Type name)...</option>
                {tools.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                <option value="custom">+ Custom (Type name)...</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
            </div>
            {toolName === 'custom' && (
              <input
                className="input-base text-xs mt-2 w-full"
                value={customTool}
                onChange={e => setCustomTool(e.target.value)}
                placeholder="Custom tool name"
                {...inputProps}
              />
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Tool Version</label>
            <input
              className="input-mono text-xs w-full"
              value={toolVersion}
              onChange={e => setToolVersion(e.target.value)}
              placeholder="e.g. v7.94"
              {...inputProps}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Target Asset</label>
            <textarea
              className="input-mono text-xs w-full resize-y min-h-[40px]"
              rows={1}
              value={targetAsset}
              onChange={e => setTargetAsset(e.target.value)}
              placeholder="10.10.11.20, domain, or URL"
              {...inputProps}
            />
          </div>
        </div>

        {/* Command Executed */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Command Executed</label>
          <textarea
            className="input-mono text-xs resize-y min-h-[60px] w-full"
            value={command}
            onChange={e => setCommand(e.target.value)}
            placeholder="Enter exact command with all arguments and flags..."
            {...inputProps}
          />
        </div>

        {/* Status Selection */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">Execution Status</label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(STATUS_CONFIG) as StepStatus[]).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`px-3 py-1 rounded text-xs font-semibold border transition-all ${
                  status === s
                    ? 'bg-brand-600 text-white border-brand-500 shadow-sm'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-brand-500'
                }`}
              >
                {STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>
        </div>

        {/* Severity Selector */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
            Severity <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'none', label: 'None', dot: '⚪' },
              { value: 'info', label: 'Info', dot: '🔵' },
              { value: 'low', label: 'Low', dot: '🟡' },
              { value: 'medium', label: 'Medium', dot: '🟠' },
              { value: 'high', label: 'High', dot: '🔴' },
              { value: 'critical', label: 'Critical', dot: '🔴' },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStepSeverity(opt.value);
                  if (opt.value !== 'none') {
                    setFindingSeverity(opt.value as any);
                  }
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                  stepSeverity === opt.value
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

        {/* Forward toast alert in Add Step */}
        {stepForwardMsg && (
          <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-semibold flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{stepForwardMsg}</span>
            </div>
            <button type="button" onClick={() => setStepForwardMsg(null)} className="text-xs opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Obstacles & Remediation Workflow */}
        <div className="space-y-1.5 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Obstacles &amp; Remediation Workflow:
            </span>
            {(errorFaced.trim() || fixApplied.trim()) && (
              <button
                type="button"
                onClick={handleForwardStepFormToPlaybook}
                className="text-[11px] font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1.5 bg-brand-500/15 hover:bg-brand-500/25 px-2.5 py-1 rounded border border-brand-500/30 transition-all shadow-sm"
                title="Forward error and solution to Troubleshooting Playbook"
              >
                <BookOpen className="w-3.5 h-3.5" /> Forward to Troubleshooting Playbook
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-orange-400 mb-1">Error / Obstacle Faced</label>
              <textarea
                className="input-mono text-xs resize-y min-h-[60px] w-full"
                value={errorFaced}
                onChange={e => setErrorFaced(e.target.value)}
                placeholder="Error message, firewall block, permission denied..."
                {...inputProps}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-green-400 mb-1">Fix / Solution Applied</label>
              <textarea
                className="input-mono text-xs resize-y min-h-[60px] w-full"
                value={fixApplied}
                onChange={e => setFixApplied(e.target.value)}
                placeholder="How you bypassed or resolved it..."
                {...inputProps}
              />
            </div>
          </div>
        </div>

        {/* Outcome / Result */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Result / Outcome</label>
          <textarea
            className="input-base text-xs w-full resize-y min-h-[55px]"
            rows={2}
            value={result}
            onChange={e => setResult(e.target.value)}
            placeholder="What was discovered or achieved? (e.g. Discovered 3 open ports: 22, 80, 8080)"
            {...inputProps}
          />
        </div>

        {/* Raw Output */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Raw Terminal Output (Optional)</label>
          <textarea
            className="input-mono text-xs resize-y min-h-[60px] w-full"
            value={rawOutput}
            onChange={e => setRawOutput(e.target.value)}
            placeholder="Paste terminal banner, HTTP response headers, JSON payload..."
            {...inputProps}
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Additional Observations / Notes</label>
          <textarea
            className="input-base text-xs w-full resize-y min-h-[55px]"
            rows={2}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Follow-up notes or investigative context..."
            {...inputProps}
          />
        </div>

        {/* Finding Flag */}
        <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] space-y-3">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={isFinding}
              onChange={e => {
                const checked = e.target.checked;
                setIsFinding(checked);
                if (checked && stepSeverity !== 'none') {
                  setFindingSeverity(stepSeverity as any);
                }
              }}
              className="rounded border-[var(--border)] text-brand-600 focus:ring-0"
            />
            <Shield className="w-4 h-4 text-orange-400" />
            <span>Flag this step as a Security Finding (FID)</span>
          </label>

          {isFinding && (
            <div className="space-y-3 pt-2 border-t border-[var(--border)]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <textarea
                  className="input-base text-xs md:col-span-2 resize-y min-h-[44px]"
                  rows={1}
                  value={findingTitle}
                  onChange={e => setFindingTitle(e.target.value)}
                  placeholder="Finding Title (e.g. Unauthenticated Remote Command Execution)"
                  {...inputProps}
                />
                <select
                  className="input-base text-xs"
                  value={findingSeverity}
                  onChange={e => setFindingSeverity(e.target.value as any)}
                >
                  <option value="critical">CRITICAL</option>
                  <option value="high">HIGH</option>
                  <option value="medium">MEDIUM</option>
                  <option value="low">LOW</option>
                  <option value="info">INFO</option>
                </select>
              </div>
              <textarea
                className="input-base text-xs resize-y min-h-[70px] w-full"
                rows={3}
                value={findingDesc}
                onChange={e => setFindingDesc(e.target.value)}
                placeholder="Finding description and impact summary..."
                {...inputProps}
              />
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="button"
            className="btn-primary"
            onClick={handleSave}
            disabled={!title.trim()}
          >
            <Plus className="w-4 h-4" /> Add Step to Ledger
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EMERGENCY NOTES
// ─────────────────────────────────────────────────────────────────────────────
function EmergencyNotes({ projectId }: { projectId: string }) {
  const [notes, setNotes] = useState<EmergencyNote[]>([]);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    getNotes(projectId).then(setNotes);
  }, [projectId]);

  async function handleAdd() {
    if (!name.trim()) return;
    const tempId = `temp-${Date.now()}`;
    const newNote = { id: tempId, projectId, name, content };
    setNotes(n => [newNote, ...n]);
    setName('');
    setContent('');

    try {
      const ref = await createNote({ projectId, name: newNote.name, content: newNote.content });
      setNotes(n => n.map(x => x.id === tempId ? { ...x, id: ref.id } : x));
    } catch (err) {
      console.error('Async note error:', err);
    }
  }

  async function handleDelete(id: string) {
    setNotes(n => n.filter(x => x.id !== id));
    try {
      await deleteNote(id);
    } catch (err) {
      console.error('Delete note error:', err);
    }
  }

  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-[var(--border)] flex items-center gap-2">
        <StickyNote className="w-4 h-4 text-brand-400" />
        <p className="section-header mb-0">Emergency Scratchpad &amp; Quick Notes</p>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex gap-2">
          <input
            className="input-base text-xs flex-1"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Note name (e.g. Staging credentials, backdoor payload notes)"
            {...inputProps}
          />
          <button
            type="button"
            className="btn-primary text-xs px-3 py-2 flex items-center gap-1"
            onClick={handleAdd}
            disabled={!name.trim()}
          >
            <Plus className="w-3.5 h-3.5" /> Add Note
          </button>
        </div>
        {name && (
          <textarea
            className="input-mono text-xs resize-y min-h-[90px] w-full"
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Type notes or paste raw text here..."
            {...inputProps}
          />
        )}
        <div className="space-y-2">
          {notes.map(n => (
            <div key={n.id} className="border border-[var(--border)] rounded-lg overflow-hidden">
              <div
                className="flex items-center justify-between px-4 py-2 bg-[var(--bg-secondary)] cursor-pointer"
                onClick={() => setOpenId(openId === n.id ? null : n.id!)}
              >
                <span className="text-xs font-semibold text-[var(--text-primary)]">{n.name}</span>
                <div className="flex items-center gap-2">
                  {openId === n.id ? <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" /> : <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                  <button
                    type="button"
                    className="text-red-400 hover:text-red-300 p-1"
                    onClick={e => { e.stopPropagation(); handleDelete(n.id!); }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {openId === n.id && n.content && (
                <pre className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)] whitespace-pre-wrap break-all bg-[var(--bg-card)]">
                  {n.content}
                </pre>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LOOT VAULT
// ─────────────────────────────────────────────────────────────────────────────
function LootVault({ projectId }: { projectId: string }) {
  const [entries, setEntries] = useState<LootEntry[]>([]);
  const [host, setHost] = useState('');
  const [service, setService] = useState('');
  const [username, setUsername] = useState('');
  const [secret, setSecret] = useState('');
  const [privilege, setPrivilege] = useState<LootEntry['privilege']>('user');
  const [lootNotes, setLootNotes] = useState('');

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHost, setEditHost] = useState('');
  const [editService, setEditService] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editSecret, setEditSecret] = useState('');
  const [editPrivilege, setEditPrivilege] = useState<LootEntry['privilege']>('user');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    getLoot(projectId).then(setEntries);
  }, [projectId]);

  function startEdit(e: LootEntry) {
    setEditingId(e.id!);
    setEditHost(e.host || '');
    setEditService(e.service || '');
    setEditUsername(e.username || '');
    setEditSecret(e.secret || '');
    setEditPrivilege(e.privilege || 'user');
    setEditNotes(e.notes || '');
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(id: string) {
    const updated: Partial<LootEntry> = {
      host: editHost,
      service: editService,
      username: editUsername,
      secret: editSecret,
      privilege: editPrivilege,
      notes: editNotes,
    };
    setEntries(prev => prev.map(x => x.id === id ? { ...x, ...updated } : x));
    setEditingId(null);
    try {
      await updateLoot(id, updated);
    } catch (err) {
      console.error('Error updating loot:', err);
    }
  }

  async function handleAdd() {
    if (!host && !service && !username && !secret) return;
    const tempId = `temp-${Date.now()}`;
    const newLoot: LootEntry = { id: tempId, projectId, host, service, username, secret, privilege, notes: lootNotes };
    setEntries(e => [newLoot, ...e]);
    setHost(''); setService(''); setUsername(''); setSecret(''); setLootNotes('');

    try {
      const ref = await createLoot({
        projectId,
        host: newLoot.host,
        service: newLoot.service,
        username: newLoot.username,
        secret: newLoot.secret,
        privilege: newLoot.privilege,
        notes: newLoot.notes
      });
      setEntries(e => e.map(x => x.id === tempId ? { ...x, id: ref.id } : x));
    } catch (err) {
      console.error('Async loot error:', err);
    }
  }

  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-[var(--border)] flex items-center gap-2">
        <Shield className="w-4 h-4 text-brand-400" />
        <p className="section-header mb-0">Recovered Credentials &amp; Captured Proofs Vault</p>
      </div>
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <input className="input-mono text-xs" value={host} onChange={e => setHost(e.target.value)} placeholder="Host / IP" {...inputProps} />
          <input className="input-base text-xs" value={service} onChange={e => setService(e.target.value)} placeholder="Service (SSH, MySQL...)" {...inputProps} />
          <input className="input-mono text-xs" value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" {...inputProps} />
          <input className="input-mono text-xs" value={secret} onChange={e => setSecret(e.target.value)} placeholder="Password / Hash / Private Key" {...inputProps} />
          <div className="relative">
            <select className="input-base appearance-none pr-8 text-xs" value={privilege} onChange={e => setPrivilege(e.target.value as any)}>
              <option value="user">User</option>
              <option value="admin">Admin</option>
              <option value="root">Root</option>
              <option value="system">SYSTEM</option>
              <option value="other">Other</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
          </div>
          <input className="input-base text-xs" value={lootNotes} onChange={e => setLootNotes(e.target.value)} placeholder="Context / Hash type..." {...inputProps} />
        </div>
        <button type="button" className="btn-primary text-xs px-3 py-2 flex items-center gap-1.5" onClick={handleAdd}>
          <Plus className="w-3.5 h-3.5" /> Add Credential Entry
        </button>
        {entries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)] font-semibold uppercase">
                  <th className="px-3 py-2 text-left">Host</th>
                  <th className="px-3 py-2 text-left">Service</th>
                  <th className="px-3 py-2 text-left">Username</th>
                  <th className="px-3 py-2 text-left">Secret</th>
                  <th className="px-3 py-2 text-left">Privilege</th>
                  <th className="px-3 py-2 text-left">Notes</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(e => {
                  const isEditing = editingId === e.id;
                  if (isEditing) {
                    return (
                      <tr key={e.id} className="border-b border-brand-500/40 bg-brand-500/10">
                        <td className="px-2 py-2">
                          <input
                            className="input-mono text-xs w-full py-1 px-1.5 border border-brand-500"
                            value={editHost}
                            onChange={ev => setEditHost(ev.target.value)}
                            placeholder="Host"
                            {...inputProps}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className="input-base text-xs w-full py-1 px-1.5 border border-brand-500"
                            value={editService}
                            onChange={ev => setEditService(ev.target.value)}
                            placeholder="Service"
                            {...inputProps}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className="input-mono text-xs w-full py-1 px-1.5 border border-brand-500 font-semibold text-cyan-400"
                            value={editUsername}
                            onChange={ev => setEditUsername(ev.target.value)}
                            placeholder="Username"
                            {...inputProps}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className="input-mono text-xs w-full py-1 px-1.5 border border-brand-500 text-orange-400"
                            value={editSecret}
                            onChange={ev => setEditSecret(ev.target.value)}
                            placeholder="Secret"
                            {...inputProps}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            className="input-base text-xs py-1 px-1 border border-brand-500"
                            value={editPrivilege}
                            onChange={ev => setEditPrivilege(ev.target.value as any)}
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                            <option value="root">Root</option>
                            <option value="system">SYSTEM</option>
                            <option value="other">Other</option>
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            className="input-base text-xs w-full py-1 px-1.5 border border-brand-500"
                            value={editNotes}
                            onChange={ev => setEditNotes(ev.target.value)}
                            placeholder="Notes"
                            {...inputProps}
                          />
                        </td>
                        <td className="px-2 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              className="btn-ghost p-1 text-green-400 hover:text-green-300"
                              onClick={() => handleSaveEdit(e.id!)}
                              title="Save credential changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              className="btn-ghost p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              onClick={cancelEdit}
                              title="Cancel edit"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={e.id} className="border-b border-[var(--border)] hover:bg-[var(--bg-input)]">
                      <td className="px-3 py-2 font-mono text-[var(--text-secondary)]">{e.host || '—'}</td>
                      <td className="px-3 py-2 text-[var(--text-secondary)]">{e.service || '—'}</td>
                      <td className="px-3 py-2 font-mono text-cyan-400 font-semibold">{e.username || '—'}</td>
                      <td className="px-3 py-2 font-mono text-orange-400 max-w-[160px] truncate">{e.secret || '—'}</td>
                      <td className="px-3 py-2">
                        <span className={e.privilege === 'root' || e.privilege === 'system' ? 'badge-critical' : 'badge-info'}>
                          {(e.privilege || 'user').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[var(--text-muted)] max-w-[120px] truncate">{e.notes || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            className="btn-ghost p-1 text-brand-400 hover:text-brand-300"
                            onClick={() => startEdit(e)}
                            title="Edit credential entry"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="text-red-400 hover:text-red-300 p-1"
                            onClick={() => { deleteLoot(e.id!); setEntries(en => en.filter(x => x.id !== e.id)); }}
                            title="Delete credential"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EVIDENCE ARTIFACTS & PROOF VAULT (EID)
// ─────────────────────────────────────────────────────────────────────────────
interface EvidenceVaultProps {
  projectId: string;
  steps: Step[];
  findings: Finding[];
}

const ALLOWED_IMAGE_EXTS = ['.png', '.jpg', '.jpeg'];
const ALLOWED_IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/pjpeg'];

function EvidenceVault({ projectId, steps, findings }: EvidenceVaultProps) {
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Add Form states
  const [title, setTitle] = useState('');
  const [evidenceType, setEvidenceType] = useState<EvidenceItem['evidenceType']>('terminal_output');
  const [content, setContent] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [linkedStepId, setLinkedStepId] = useState('');
  const [linkedFindingId, setLinkedFindingId] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit State
  const [editingItem, setEditingItem] = useState<EvidenceItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editEvidenceType, setEditEvidenceType] = useState<EvidenceItem['evidenceType']>('terminal_output');
  const [editContent, setEditContent] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editLinkedStepId, setEditLinkedStepId] = useState('');
  const [editLinkedFindingId, setEditLinkedFindingId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    getEvidence(projectId)
      .then(list => { if (mounted) setEvidence(list); })
      .catch(console.error);
    return () => { mounted = false; };
  }, [projectId]);

  const nextEid = getNextEid(evidence);

  function validateAndReadImages(files: FileList | File[], onSuccess: (dataUrls: string[]) => void) {
    setUploadError(null);
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const name = f.name.toLowerCase();
      const hasValidExt = ALLOWED_IMAGE_EXTS.some(ext => name.endsWith(ext));
      const hasValidMime = ALLOWED_IMAGE_MIMES.includes(f.type.toLowerCase()) || f.type.startsWith('image/png') || f.type.startsWith('image/jpeg');
      if (!hasValidExt || !hasValidMime) {
        setUploadError(`Security Warning: "${f.name}" was rejected. Strict security whitelist only permits PNG (.png) and JPEG (.jpg, .jpeg) images. Scripts, executables, PDFs, and folders are hard-blocked.`);
        return;
      }
      validFiles.push(f);
    }
    if (validFiles.length === 0) return;
    const promises = validFiles.map(f => new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = ev => resolve(ev.target?.result as string);
      reader.readAsDataURL(f);
    }));
    Promise.all(promises).then(onSuccess);
  }

  function handleAddFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    validateAndReadImages(files, (dataUrls) => {
      setUploadedImages(prev => [...prev, ...dataUrls]);
      if (!title && files[0]) {
        setTitle(files[0].name.replace(/\.[^/.]+$/, ''));
      }
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleEditFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    validateAndReadImages(files, (dataUrls) => {
      setEditImages(prev => [...prev, ...dataUrls]);
    });
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  }

  function startEdit(item: EvidenceItem) {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditEvidenceType(item.evidenceType);
    setEditContent(item.content.startsWith('data:image/') ? '' : item.content);
    setEditImages(item.images || (item.content.startsWith('data:image/') ? [item.content] : []));
    setEditLinkedStepId(item.stepId || '');
    setEditLinkedFindingId(item.findingId || '');
    setEditNotes(item.notes || '');
    setUploadError(null);
  }

  function cancelEdit() {
    setEditingItem(null);
    setUploadError(null);
  }

  async function handleSaveEvidenceEdit() {
    if (!editingItem || !editTitle.trim()) return;
    setEditSaving(true);
    const resolvedContent = editContent.trim();
    const updatedData: Partial<EvidenceItem> = {
      title: editTitle.trim(),
      evidenceType: editEvidenceType,
      content: resolvedContent,
      images: editImages.length > 0 ? editImages : undefined,
      stepId: editLinkedStepId || undefined,
      findingId: editLinkedFindingId || undefined,
      notes: editNotes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    setEvidence(prev => prev.map(x => x.id === editingItem.id ? { ...x, ...updatedData } : x));
    setEditingItem(null);

    try {
      await updateEvidence(editingItem.id!, updatedData);
    } catch (err) {
      console.error('Failed to update evidence artifact:', err);
    } finally {
      setEditSaving(false);
    }
  }

  async function handleAddEvidence() {
    const finalContent = content.trim();
    if (!title.trim()) return;
    if (!finalContent && uploadedImages.length === 0) return;
    setSaving(true);
    const eid = nextEid;
    const tempId = `temp_${Date.now()}`;
    const newEv: EvidenceItem = {
      id: tempId,
      eid,
      projectId,
      stepId: linkedStepId || undefined,
      findingId: linkedFindingId || undefined,
      title: title.trim(),
      evidenceType,
      content: finalContent,
      images: uploadedImages.length > 0 ? uploadedImages : undefined,
      notes: notes.trim() || undefined,
      order: evidence.length,
      createdAt: new Date().toISOString(),
    };

    setEvidence(prev => [...prev, newEv]);
    setTitle('');
    setContent('');
    setUploadedImages([]);
    setNotes('');
    setLinkedStepId('');
    setLinkedFindingId('');
    setShowAddForm(false);
    setUploadError(null);

    try {
      const ref = await createEvidence({
        eid: newEv.eid,
        projectId: newEv.projectId,
        stepId: newEv.stepId,
        findingId: newEv.findingId,
        title: newEv.title,
        evidenceType: newEv.evidenceType,
        content: newEv.content,
        images: newEv.images,
        notes: newEv.notes,
        order: newEv.order,
      });
      setEvidence(prev => prev.map(x => x.id === tempId ? { ...x, id: ref.id } : x));
    } catch (err) {
      console.error('Failed to create evidence artifact:', err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvidence(id: string) {
    if (!window.confirm('Delete this evidence artifact from ledger?')) return;
    setEvidence(prev => prev.filter(x => x.id !== id));
    try {
      await deleteEvidence(id);
    } catch (err) {
      console.error('Failed to delete evidence artifact:', err);
    }
  }

  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-purple-400" />
          <p className="section-header mb-0">Evidence Artifacts &amp; Proof Vault (EID)</p>
          <span className="text-xs text-[var(--text-muted)] font-mono">({evidence.length} Artifacts)</span>
        </div>
        <button
          type="button"
          className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 border-purple-500 font-bold shadow-sm"
          onClick={() => { setShowAddForm(v => !v); setUploadError(null); }}
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAddForm ? 'Cancel' : 'Attach Evidence (EID)'}
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Upload error banner */}
        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs flex items-center justify-between gap-2 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{uploadError}</span>
            </div>
            <button type="button" onClick={() => setUploadError(null)} className="opacity-60 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Edit Evidence Modal / Panel */}
        {editingItem && (
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border-2 border-brand-500/50 space-y-3.5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-purple-400 px-2.5 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                  {editingItem.eid}
                </span>
                <span className="text-xs font-bold text-[var(--text-primary)]">Edit Assessment Evidence Record</span>
              </div>
              <button type="button" onClick={cancelEdit} className="text-xs text-[var(--text-muted)] hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Evidence Title *</label>
                <textarea
                  className="input-base text-xs w-full resize-y min-h-[44px]"
                  rows={1}
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  placeholder="e.g. Domain Controller NTLMv2 Hash Dump, Root Shell Proof"
                  {...inputProps}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Evidence Artifact Type</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full"
                    value={editEvidenceType}
                    onChange={e => setEditEvidenceType(e.target.value as any)}
                  >
                    <option value="terminal_output">Terminal Output / Banner Grab</option>
                    <option value="screenshot">Screenshot / Proof Image</option>
                    <option value="http_traffic">HTTP Request / Response Dump</option>
                    <option value="hash_proof">Password Hash / Key Proof</option>
                    <option value="code_snippet">Exploit Script / Payload</option>
                    <option value="log_file">Log File / Audit Trail</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Link to Execution Step (Optional)</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full font-mono"
                    value={editLinkedStepId}
                    onChange={e => setEditLinkedStepId(e.target.value)}
                  >
                    <option value="">General Project Evidence (No Step)</option>
                    {steps.map(s => (
                      <option key={s.id} value={s.sid}>
                        {s.sid} &mdash; {s.title.substring(0, 45)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Link to Security Finding (Optional)</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full font-mono"
                    value={editLinkedFindingId}
                    onChange={e => setEditLinkedFindingId(e.target.value)}
                  >
                    <option value="">No Vulnerability Finding Linked</option>
                    {findings.map(f => (
                      <option key={f.id} value={f.fid}>
                        {f.fid} &mdash; {f.title.substring(0, 45)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Images and Content in Edit */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[var(--text-muted)]">
                  Attached Proof Images ({editImages.length})
                </label>
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Camera className="w-3.5 h-3.5" /> Add Images (.png, .jpg)
                </button>
              </div>

              <input
                ref={editFileInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={handleEditFileSelect}
              />

              {editImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  {editImages.map((img, i) => (
                    <div key={i} className="relative rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--bg-card)] group">
                      <img src={img} alt={`Proof ${i + 1}`} className="w-full h-24 object-cover" />
                      <button
                        type="button"
                        onClick={() => setEditImages(prev => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 hover:bg-rose-600 text-white text-[10px] transition-colors"
                        title="Remove image"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                Raw Content / Command Log
              </label>
              <textarea
                className="input-mono text-xs w-full resize-y min-h-[80px]"
                rows={3}
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                placeholder="Paste command logs, output, or forensic proof..."
                {...inputProps}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Contextual Notes</label>
              <textarea
                className="input-base text-xs w-full resize-y min-h-[50px]"
                rows={2}
                value={editNotes}
                onChange={e => setEditNotes(e.target.value)}
                placeholder="Additional notes or hashes..."
                {...inputProps}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button type="button" className="btn-secondary text-xs px-3 py-1.5" onClick={cancelEdit}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary text-xs px-4 py-1.5 font-bold flex items-center gap-1.5"
                onClick={handleSaveEvidenceEdit}
                disabled={!editTitle.trim() || editSaving}
              >
                <Check className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Add Evidence Form */}
        {showAddForm && (
          <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border border-purple-500/40 space-y-3.5 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-purple-400 px-2.5 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                  {nextEid}
                </span>
                <span className="text-xs font-bold text-[var(--text-primary)]">New Supporting Evidence Artifact</span>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">Assessment Evidence Record</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Evidence Title / Artifact Name *</label>
                <textarea
                  className="input-base text-xs w-full resize-y min-h-[44px]"
                  rows={1}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Domain Controller NTLMv2 Hash Dump, Root Shell Proof"
                  {...inputProps}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Evidence Artifact Type</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full"
                    value={evidenceType}
                    onChange={e => setEvidenceType(e.target.value as any)}
                  >
                    <option value="terminal_output">Terminal Output / Banner Grab</option>
                    <option value="screenshot">Screenshot / Proof Image</option>
                    <option value="http_traffic">HTTP Request / Response Dump</option>
                    <option value="hash_proof">Password Hash / Key Proof</option>
                    <option value="code_snippet">Exploit Script / Payload</option>
                    <option value="log_file">Log File / Audit Trail</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Link to Execution Step (Optional)</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full font-mono"
                    value={linkedStepId}
                    onChange={e => setLinkedStepId(e.target.value)}
                  >
                    <option value="">General Project Evidence (No Step)</option>
                    {steps.map(s => (
                      <option key={s.id} value={s.sid}>
                        {s.sid} &mdash; {s.title.substring(0, 45)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Link to Security Finding (Optional)</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs w-full font-mono"
                    value={linkedFindingId}
                    onChange={e => setLinkedFindingId(e.target.value)}
                  >
                    <option value="">No Vulnerability Finding Linked</option>
                    {findings.map(f => (
                      <option key={f.id} value={f.fid}>
                        {f.fid} &mdash; {f.title.substring(0, 45)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Content & Multi-Image Upload */}
            <div>
              <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                <label className="text-xs font-semibold text-[var(--text-muted)]">
                  {evidenceType === 'screenshot' || uploadedImages.length > 0 ? 'Proof Images & Supporting Log' : 'Raw Evidence Text / Command Log *'}
                </label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm border border-purple-400 transition-all"
                >
                  <Camera className="w-3.5 h-3.5" /> Upload Image (.png, .jpg)
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={handleAddFileSelect}
              />

              {uploadedImages.length > 0 && (
                <div className="space-y-2 mb-3">
                  <span className="text-[11px] font-semibold text-purple-400">Attached Images ({uploadedImages.length}):</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {uploadedImages.map((img, i) => (
                      <div key={i} className="relative rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--bg-card)] group">
                        <img src={img} alt={`Proof ${i + 1}`} className="w-full h-24 object-cover" />
                        <button
                          type="button"
                          onClick={() => setUploadedImages(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-black/70 hover:bg-rose-600 text-white text-[10px] transition-colors"
                          title="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <textarea
                className="input-mono text-xs w-full resize-y min-h-[90px]"
                rows={3}
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={
                  uploadedImages.length > 0
                    ? 'Optional log notes or details accompanying uploaded images...'
                    : 'Paste raw terminal text, HTTP request/response headers, memory dump, or exploit code...'
                }
                {...inputProps}
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Observations / Contextual Notes</label>
              <textarea
                className="input-base text-xs w-full resize-y min-h-[55px]"
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Additional notes, reproduction steps, or forensic hashes..."
                {...inputProps}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-secondary text-xs px-3 py-1.5"
                onClick={() => { setShowAddForm(false); setUploadedImages([]); setUploadError(null); }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary text-xs px-3.5 py-1.5 flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 border-purple-500 font-bold"
                onClick={handleAddEvidence}
                disabled={!title.trim() || (!content.trim() && uploadedImages.length === 0) || saving}
              >
                <Check className="w-3.5 h-3.5" /> Save Evidence Artifact ({nextEid})
              </button>
            </div>
          </div>
        )}

        {evidence.length === 0 ? (
          <div className="text-center py-8 text-xs text-[var(--text-muted)] italic">
            No evidence artifacts recorded yet for this project. Attach terminal proofs, screenshots, or hash dumps to verify your testing methodology.
          </div>
        ) : (
          <div className="space-y-3">
            {evidence.map(ev => {
              const allImages = ev.images && ev.images.length > 0
                ? ev.images
                : (ev.content && ev.content.startsWith('data:image/') ? [ev.content] : []);
              return (
                <div key={ev.id} className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-purple-400 px-2 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                        {ev.eid}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">{ev.title}</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)]">
                        {ev.evidenceType.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {ev.stepId && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          Step: {ev.stepId}
                        </span>
                      )}
                      {ev.findingId && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                          Finding: {ev.findingId}
                        </span>
                      )}
                      {ev.content && !ev.content.startsWith('data:image/') && (
                        <CopyBtn text={ev.content} />
                      )}
                      <button
                        type="button"
                        className="btn-ghost p-1 text-brand-400 hover:text-brand-300"
                        onClick={() => startEdit(ev)}
                        title="Edit evidence record"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost p-1 text-red-400 hover:text-red-300"
                        onClick={() => handleDeleteEvidence(ev.id!)}
                        title="Delete evidence artifact"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Image gallery display */}
                  {allImages.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1">
                      {allImages.map((imgUrl, idx) => (
                        <div key={idx} className="rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--bg-card)]">
                          <img src={imgUrl} alt={`${ev.title} #${idx + 1}`} className="w-full h-auto object-contain max-h-60" />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Text log display */}
                  {ev.content && !ev.content.startsWith('data:image/') && (
                    <pre className="font-mono text-xs text-green-400 bg-[var(--bg-card)] p-2.5 rounded whitespace-pre-wrap break-all border border-[var(--border)] max-h-48 overflow-y-auto">
                      {ev.content}
                    </pre>
                  )}

                  {ev.notes && (
                    <p className="text-xs text-[var(--text-muted)] italic">
                      <strong className="not-italic text-[10px] uppercase text-[var(--text-secondary)]">Notes: </strong>{ev.notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ASSESSMENT COMPLETION & EXECUTIVE SUMMARY
// ─────────────────────────────────────────────────────────────────────────────
function AssessmentCompletionCard({
  project,
  onProjectUpdated
}: {
  project: Project;
  onProjectUpdated: (updated: Partial<Project>) => void;
}) {
  const [summary, setSummary] = useState(project.objectives || '');
  const [status, setStatus] = useState<'active' | 'completed' | 'on-hold' | 'archived'>(project.status || 'active');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setSummary(project.objectives || '');
    setStatus(project.status || 'active');
  }, [project.id, project.objectives, project.status]);

  async function handleSave(newStatus?: 'active' | 'completed') {
    const finalStatus = newStatus || status;
    setSaving(true);
    try {
      await updateProject(project.id!, {
        objectives: summary,
        status: finalStatus,
      });
      setStatus(finalStatus);
      onProjectUpdated({ objectives: summary, status: finalStatus });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      console.error('Save completion error:', err);
    } finally {
      setSaving(false);
    }
  }

  const isCompleted = status === 'completed';

  return (
    <div className={`card p-5 border-2 transition-all ${isCompleted ? 'border-green-600/50 bg-green-950/10' : 'border-[var(--border)]'}`}>
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <CheckCircle className={`w-5 h-5 ${isCompleted ? 'text-green-400' : 'text-brand-400'}`} />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Assessment Completion &amp; Executive Summary
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Finalize engagement conclusions, summarize findings, and manage assessment completion status
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded text-xs font-mono font-bold uppercase ${
            isCompleted ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-brand-500/15 text-brand-400 border border-brand-500/30'
          }`}>
            Status: {status}
          </span>
        </div>
      </div>

      <div className="space-y-4 pt-4">
        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Engagement Summary &amp; Key Findings Wrap-Up
          </label>
          <textarea
            className="input-base text-xs leading-relaxed resize-y min-h-[110px] w-full"
            value={summary}
            onChange={e => setSummary(e.target.value)}
            placeholder="Write executive summary, overall assessment results, compromised vectors, key remediation advice..."
            {...inputProps}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <div className="text-[11px] text-[var(--text-muted)]">
            {isCompleted ? (
              <span className="text-green-400 font-medium">
                ✓ Assessment marked as Finished. You maintain full freedom to continue adding, editing, or cloning steps at any time.
              </span>
            ) : (
              <span>Marking completed finalizes this engagement while retaining complete freedom to edit or add steps later.</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {isCompleted ? (
              <button
                type="button"
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                onClick={() => handleSave('active')}
                disabled={saving}
              >
                Re-open Assessment (Set Active)
              </button>
            ) : (
              <button
                type="button"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-green-600 hover:bg-green-500 text-white flex items-center gap-1.5 transition-all shadow-sm"
                onClick={() => handleSave('completed')}
                disabled={saving}
              >
                <CheckCircle className="w-3.5 h-3.5" /> Mark Assessment as Finished
              </button>
            )}

            <button
              type="button"
              className="btn-primary text-xs px-3.5 py-1.5 flex items-center gap-1.5"
              onClick={() => handleSave()}
              disabled={saving}
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : savedSuccess ? 'Saved Successfully!' : 'Save Summary'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN WORKSPACE PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function Workspace() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return vaultGetItem(getUserStorageKey('active_project_id')) || '';
  });
  const [steps, setSteps] = useState<Step[]>([]);
  const [toolSessions, setToolSessions] = useState<ToolSession[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [tools, setTools] = useState<Tool[]>([]);
  const [phases, setPhases] = useState<PhasePreset[]>([]);
  const [moduleName, setModuleName] = useState('');
  const [phase, setPhase] = useState('');
  const [customPhase, setCustomPhase] = useState('');
  const [showTsForm, setShowTsForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showFullScope, setShowFullScope] = useState(true);

  useEffect(() => {
    getProjects().then(ps => {
      setProjects(ps);
      const saved = vaultGetItem(getUserStorageKey('active_project_id'));
      if (saved && ps.some(p => p.id === saved)) {
        setSelectedProjectId(saved);
      } else if (ps.length > 0) {
        const active = ps.find(p => p.status === 'active') || ps[0];
        setSelectedProjectId(active.id!);
        vaultSetItem(getUserStorageKey('active_project_id'), active.id!);
      }
    });
    getTools().then(setTools);
    getPhases().then(async ph => ph.length === 0 ? await seedPhasesIfEmpty() : ph).then(setPhases);
  }, []);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Sync module name and phase when selected project changes
  useEffect(() => {
    if (selectedProject) {
      setModuleName(selectedProject.moduleName || '');
      const ph = selectedProject.currentPhase || '';
      setPhase(ph);
      if (ph && !phases.some(p => p.name === ph)) {
        setPhase('Custom');
        setCustomPhase(ph);
      }
    }
  }, [selectedProject?.id, selectedProject?.moduleName, selectedProject?.currentPhase]);

  function handleModuleNameChange(val: string) {
    setModuleName(val);
    if (selectedProject?.id) {
      updateProject(selectedProject.id, { moduleName: val }).catch(console.error);
      setProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, moduleName: val } : p));
    }
  }

  function handlePhaseChange(val: string) {
    setPhase(val);
    const resolved = val === 'Custom' ? customPhase : val;
    if (selectedProject?.id && resolved) {
      updateProject(selectedProject.id, { currentPhase: resolved }).catch(console.error);
      setProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, currentPhase: resolved } : p));
    }
  }

  function handleCustomPhaseChange(val: string) {
    setCustomPhase(val);
    if (selectedProject?.id) {
      updateProject(selectedProject.id, { currentPhase: val }).catch(console.error);
      setProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, currentPhase: val } : p));
    }
  }

  useEffect(() => {
    if (!selectedProjectId) { setSteps([]); setToolSessions([]); setFindings([]); return; }
    setLoading(true);
    Promise.all([
      getSteps(selectedProjectId),
      getToolSessions(selectedProjectId),
      getFindings(selectedProjectId),
    ]).then(([s, ts, f]) => {
      setSteps(s);
      setToolSessions(ts);
      setFindings(f);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [selectedProjectId]);

  // Merge and sort steps + tool sessions by order
  type StreamItem = { type: 'step'; data: Step } | { type: 'ts'; data: ToolSession };
  const stream: StreamItem[] = [
    ...steps.map(s => ({ type: 'step' as const, data: s })),
    ...toolSessions.map(t => ({ type: 'ts' as const, data: t })),
  ].sort((a, b) => a.data.order - b.data.order);

  function handleStepSaved(step: Step) {
    setSteps(s => [...s, step]);
  }

  function handleStepUpdated(stepId: string, updatedFields: Partial<Step>) {
    setSteps(prev => prev.map(s => s.id === stepId ? { ...s, ...updatedFields } : s));
    updateStep(stepId, updatedFields).catch(console.error);
  }

  function handleTsSaved(ts: ToolSession) {
    setToolSessions(s => [...s, ts]);
    setShowTsForm(false);
  }

  async function handleDeleteStep(step: Step) {
    if (!window.confirm(`Delete step ${step.sid}?`)) return;
    setSteps(s => s.filter(x => x.id !== step.id));
    try {
      await deleteStep(step.id!);
    } catch (err) {
      console.error('Delete step error:', err);
    }
  }

  async function handleCloneStep(stepToClone: Step) {
    if (!selectedProject) return;
    const nextSid = getNextSid(steps);
    const clonedData: Omit<Step, 'id' | 'createdAt' | 'updatedAt'> = {
      sid: nextSid,
      projectId: selectedProject.id!,
      title: `${stepToClone.title} (Copy)`,
      toolName: stepToClone.toolName || '',
      toolVersion: stepToClone.toolVersion || '',
      targetAsset: stepToClone.targetAsset || '',
      command: stepToClone.command || '',
      errorFaced: stepToClone.errorFaced || '',
      fixApplied: stepToClone.fixApplied || '',
      result: stepToClone.result || '',
      rawOutput: stepToClone.rawOutput || '',
      notes: stepToClone.notes || '',
      status: 'pending',
      isFinding: false,
      order: steps.length + 1,
    };
    try {
      const docRef = await createStep(clonedData);
      const newStep: Step = { ...clonedData, id: docRef.id };
      setSteps(prev => [...prev, newStep]);
    } catch (err) {
      console.error('Clone step error:', err);
    }
  }

  function handleProjectUpdated(updated: Partial<Project>) {
    setProjects(prev => prev.map(p => p.id === selectedProjectId ? { ...p, ...updated } : p));
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Project selector */}
      <div className="card p-5 border border-[var(--border)]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Active Project</label>
            <div className="relative">
              <select
                className="input-base appearance-none pr-8 text-xs font-semibold"
                value={selectedProjectId}
                onChange={e => {
                  setSelectedProjectId(e.target.value);
                  vaultSetItem(getUserStorageKey('active_project_id'), e.target.value);
                }}
              >
                <option value="">Choose an assessment project...</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id!}>{p.pid} — {p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            </div>
          </div>
          {selectedProject && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Test / Module Focus</label>
                <input
                  className="input-base text-xs"
                  value={moduleName}
                  onChange={e => handleModuleNameChange(e.target.value)}
                  placeholder="e.g. Web App Auth, Internal DC Recon"
                  {...inputProps}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">Assessment Phase</label>
                <div className="relative">
                  <select
                    className="input-base appearance-none pr-8 text-xs font-semibold"
                    value={phase}
                    onChange={e => handlePhaseChange(e.target.value)}
                  >
                    <option value="">Select assessment phase...</option>
                    <option value="Custom">+ Custom Phase (Type below)...</option>
                    {phases.map(p => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                    <option value="Custom">+ Custom Phase (Type below)...</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                </div>
                {phase === 'Custom' && (
                  <input
                    className="input-base text-xs mt-2"
                    value={customPhase}
                    onChange={e => handleCustomPhaseChange(e.target.value)}
                    placeholder="Enter custom phase name..."
                    {...inputProps}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {!selectedProjectId && projects.length > 0 && (
          <div className="mt-4 p-4 rounded-xl border border-brand-500/30 bg-brand-500/10 flex items-center justify-between gap-4 animate-fade-in">
            <div>
              <h3 className="text-xs font-bold text-[var(--text-primary)]">Ready to resume your engagement?</h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Quickly resume your most recent assessment workspace to continue logging steps and artifacts.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const recent = projects.find(p => p.status === 'active') || projects[0];
                if (recent) {
                  setSelectedProjectId(recent.id!);
                  vaultSetItem(getUserStorageKey('active_project_id'), recent.id!);
                }
              }}
              className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 shrink-0 shadow-md"
            >
              <Terminal className="w-3.5 h-3.5" />
              Resume Workspace
            </button>
          </div>
        )}
        {selectedProject && (
          <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-brand-500/15 text-brand-400 border border-brand-500/30">
                  {selectedProject.pid}
                </span>
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {selectedProject.name}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                  selectedProject.status === 'completed'
                    ? 'bg-green-500/15 text-green-400 border border-green-500/30'
                    : 'bg-brand-500/15 text-brand-400 border border-brand-500/30'
                }`}>
                  {selectedProject.status.toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 font-semibold"
                onClick={() => setShowFullScope(v => !v)}
              >
                {showFullScope ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                {showFullScope ? 'Collapse Scope Dossier' : 'View Full Engagement Details'}
              </button>
            </div>

            {showFullScope && (
              <div className="p-3.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] space-y-3 text-xs animate-fade-in">
                {/* 4-col Quick Specs */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Target Scope:</span>
                    <span className="text-[var(--text-primary)] font-semibold">{selectedProject.targetIp || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Platform / Lab:</span>
                    <span className="text-[var(--text-primary)]">{selectedProject.platform || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Environment:</span>
                    <span className="text-[var(--text-primary)]">{selectedProject.targetEnvironment || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Assessment Timeline:</span>
                    <span className="text-[var(--text-primary)]">
                      {selectedProject.startDate || selectedProject.endDate
                        ? `${selectedProject.startDate || 'Started'} → ${selectedProject.endDate || 'Ongoing'}`
                        : 'Flexible'}
                    </span>
                  </div>
                </div>

                {/* Scope boundaries */}
                {(selectedProject.scope || selectedProject.outOfScope) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
                    {selectedProject.scope && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-green-400 block mb-0.5">
                          ✓ Authorized In-Scope Assets:
                        </span>
                        <p className="font-mono text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap bg-[var(--bg-card)] p-2 rounded border border-[var(--border)]">
                          {selectedProject.scope}
                        </p>
                      </div>
                    )}
                    {selectedProject.outOfScope && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-red-400 block mb-0.5">
                          ⚠ Out-Of-Scope Restrictions:
                        </span>
                        <p className="font-mono text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap bg-[var(--bg-card)] p-2 rounded border border-[var(--border)]">
                          {selectedProject.outOfScope}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Engagement Objectives */}
                {selectedProject.objectives && (
                  <div className="pt-2 border-t border-[var(--border)]">
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block mb-0.5">
                      Assessment Objectives &amp; Rules of Engagement:
                    </span>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap bg-[var(--bg-card)] p-2 rounded border border-[var(--border)]">
                      {selectedProject.objectives}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedProject && (
        <>
          {/* Step stream ledger */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Execution Timeline Ledger ({steps.length} Steps)
              </span>
              <button
                type="button"
                className="btn-secondary text-xs px-2.5 py-1 flex items-center gap-1.5"
                onClick={() => setShowTsForm(v => !v)}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {showTsForm ? 'Cancel Tool Switch' : 'Log Tool Switch (TSID)'}
              </button>
            </div>

            {loading ? (
              <div className="text-center py-8 text-[var(--text-muted)] text-xs">Loading ledger steps...</div>
            ) : stream.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border)] rounded-lg">
                No execution steps logged yet. Fill out the step form below to record your activities.
              </div>
            ) : (
              <div className="space-y-3">
                {stream.map(item =>
                  item.type === 'step' ? (
                    <StepCard
                      key={item.data.id}
                      step={item.data as Step}
                      tools={tools}
                      findings={findings}
                      steps={steps}
                      onDelete={() => handleDeleteStep(item.data as Step)}
                      onUpdate={(fields) => handleStepUpdated((item.data as Step).id!, fields)}
                      onClone={() => handleCloneStep(item.data as Step)}
                    />
                  ) : (
                    <ToolSessionDivider key={item.data.id} ts={item.data as ToolSession} />
                  )
                )}
              </div>
            )}
          </div>

          {/* Tool switch inline form */}
          {showTsForm && (
            <ToolSwitchForm
              project={selectedProject}
              toolSessions={toolSessions}
              tools={tools}
              onSaved={handleTsSaved}
              onCancel={() => setShowTsForm(false)}
            />
          )}

          {/* Add step form */}
          <AddStepForm
            project={selectedProject}
            steps={steps}
            findings={findings}
            tools={tools}
            onSaved={handleStepSaved}
            onFindingSaved={(newFinding) => setFindings(prev => [...prev, newFinding])}
            onOpenTs={() => setShowTsForm(true)}
          />

          {/* Emergency Notes Scratchpad */}
          <EmergencyNotes projectId={selectedProject.id!} />

          {/* Loot Vault */}
          <LootVault projectId={selectedProject.id!} />

          {/* Evidence Artifacts & Proof Vault (EID) */}
          <EvidenceVault
            projectId={selectedProject.id!}
            steps={steps}
            findings={findings}
          />

          {/* Assessment Completion & Executive Summary */}
          <AssessmentCompletionCard
            project={selectedProject}
            onProjectUpdated={handleProjectUpdated}
          />
        </>
      )}

      {!selectedProject && (
        <div className="text-center py-16 text-[var(--text-muted)]">
          <Terminal className="w-10 h-10 mx-auto mb-3 opacity-30 text-brand-400" />
          <p className="text-sm font-semibold">Select or create an assessment project to open the workspace ledger.</p>
        </div>
      )}
    </div>
  );
}
