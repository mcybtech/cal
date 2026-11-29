/**
 * MCybTech CAL — Assessment Reports & Deliverables
 *
 * Provides executive report generation and data backup capabilities:
 * - Aggregates project scope, executive summary, findings, steps, loot, and evidence
 * - Inline narrative editing with bi-directional sync back to project workspace
 * - Clean multi-page PDF generation via styled print dialog (Download PDF)
 * - JSON assessment archive backup with optional secret redaction
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  Download, Upload, FileText, Edit3, Trash2, Plus,
  Check, X, Shield
} from 'lucide-react';
import PaginationControls from '../components/PaginationControls';
import {
  getProjects, updateProject, getSteps, getFindings, getLoot, getEvidence, exportFullBackup,
  createFinding, updateFinding, deleteFinding,
  createStep, updateStep, deleteStep,
  updateLoot, deleteLoot, getUserStorageKey,
  type Project, type Step, type Finding, type LootEntry, type EvidenceItem,
} from '../database/db';
import { vaultGetItem, vaultSetItem } from '../utils/storageVault';

const inputProps = {
  autoComplete: 'off' as const,
  autoCorrect: 'off' as const,
  autoCapitalize: 'off' as const,
  spellCheck: false as const,
};

function SeverityBadge({ severity }: { severity: string }) {
  const cls: Record<string, string> = {
    critical: 'badge-critical',
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
    info: 'badge-info',
  };
  return (
    <span className={cls[severity] || 'badge-info'}>
      {severity.toUpperCase()}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXECUTIVE REPORT VIEWER & DOCUMENT EDITOR (PDF DOWNLOAD)
// ─────────────────────────────────────────────────────────────────────────────
interface ReportData {
  project: Project;
  steps: Step[];
  findings: Finding[];
  loot: LootEntry[];
  evidence?: EvidenceItem[];
}

function ReportViewer({ data, onClose }: { data: ReportData; onClose: () => void }) {
  const [project, setProject] = useState<Project>(data.project);
  const [steps, setSteps] = useState<Step[]>(data.steps);
  const [findings, setFindings] = useState<Finding[]>(data.findings);
  const [loot, setLoot] = useState<LootEntry[]>(data.loot);
  const [evidence] = useState<EvidenceItem[]>(data.evidence || []);

  // Document customisation state
  const [isEditMode, setIsEditMode] = useState(false);
  const [reportDocTitle, setReportDocTitle] = useState('CYBERSECURITY LAB ASSESSMENT REPORT');
  const [organizationName, setOrganizationName] = useState('');
  const [reportTargetName, setReportTargetName] = useState(data.project.name || 'Assessment Target');
  const [reportDate, setReportDate] = useState(
    new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [execSummary, setExecSummary] = useState(
    data.project.objectives ||
    'During this lab exercise, technical assessment and security evaluation procedures were performed against the authorized target scope. Documented steps, observed vulnerabilities, and reproduction procedures are recorded in this report for evaluation and training purposes.'
  );

  // Bidirectional sync: save report executive summary and scope edits back to project workspace
  async function handleToggleEditMode() {
    if (isEditMode) {
      try {
        await updateProject(project.id!, {
          objectives: execSummary,
          scope: project.scope,
          outOfScope: project.outOfScope,
        });
      } catch (err) {
        console.error('Failed to sync report edits to workspace:', err);
      }
    }
    setIsEditMode(v => !v);
  }
  const [footerTitle, setFooterTitle] = useState('CYBERSECURITY LAB ASSESSMENT REPORT — FOR EVALUATION & TRAINING USE ONLY');
  const [footerDisclaimer, setFooterDisclaimer] = useState('CONFIDENTIAL — PREPARED FOR AUTHORIZED LAB EVALUATION ONLY');

  // New Finding inline modal
  const [showAddFinding, setShowAddFinding] = useState(false);
  const [newFindingTitle, setNewFindingTitle] = useState('');
  const [newFindingSev, setNewFindingSev] = useState<'critical' | 'high' | 'medium' | 'low' | 'info'>('high');
  const [newFindingDesc, setNewFindingDesc] = useState('');
  const [newFindingImpact, setNewFindingImpact] = useState('');
  const [newFindingRem, setNewFindingRem] = useState('');

  // Finding counts
  const criticalCount = findings.filter(f => f.severity === 'critical').length;
  const highCount = findings.filter(f => f.severity === 'high').length;
  const medCount = findings.filter(f => f.severity === 'medium').length;
  const lowCount = findings.filter(f => f.severity === 'low').length;

  function handlePrint() {
    window.print();
  }

  function updateFindingField(id: string, field: keyof Finding, val: string) {
    setFindings(prev => prev.map(f => f.id === id ? { ...f, [field]: val } : f));
    updateFinding(id, { [field]: val }).catch(console.error);
  }

  function handleDeleteFinding(id: string) {
    if (!window.confirm('Delete this finding from report?')) return;
    setFindings(prev => prev.filter(f => f.id !== id));
    deleteFinding(id).catch(console.error);
  }

  async function handleAddFindingSubmit() {
    if (!newFindingTitle.trim()) return;
    const fid = `FID-${String(Date.now()).slice(-4).padStart(3, '0')}`;
    const tempId = `temp-${Date.now()}`;
    const newF: Finding = {
      id: tempId,
      fid,
      projectId: project.id!,
      title: newFindingTitle,
      severity: newFindingSev,
      description: newFindingDesc,
      impact: newFindingImpact,
      remediation: newFindingRem,
      status: 'open',
    };

    setFindings(prev => [newF, ...prev]);
    setShowAddFinding(false);
    setNewFindingTitle('');
    setNewFindingDesc('');
    setNewFindingImpact('');
    setNewFindingRem('');

    try {
      const ref = await createFinding({
        fid,
        projectId: project.id!,
        title: newF.title,
        severity: newF.severity,
        description: newF.description,
        impact: newF.impact,
        remediation: newF.remediation,
        status: 'open',
      });
      setFindings(prev => prev.map(f => f.id === tempId ? { ...f, id: ref.id } : f));
    } catch (err) {
      console.error('Error adding finding:', err);
    }
  }

  function updateStepField(id: string, field: keyof Step, val: string) {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, [field]: val } : s));
    updateStep(id, { [field]: val }).catch(console.error);
  }

  function handleDeleteStep(id: string) {
    if (!window.confirm('Remove this step from report?')) return;
    setSteps(prev => prev.filter(s => s.id !== id));
    deleteStep(id).catch(console.error);
  }

  function updateLootField(id: string, field: keyof LootEntry, val: string) {
    setLoot(prev => prev.map(l => l.id === id ? { ...l, [field]: val } : l));
    updateLoot(id, { [field]: val }).catch(console.error);
  }

  function handleDeleteLoot(id: string) {
    if (!window.confirm('Remove this credential entry from report?')) return;
    setLoot(prev => prev.filter(l => l.id !== id));
    deleteLoot(id).catch(console.error);
  }

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-primary)] overflow-y-auto report-modal print:static print:inset-auto print:overflow-visible print:bg-white print:p-0 print:m-0">
      {/* ── CLEAN EXECUTIVE TOOLBAR ─────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-[var(--bg-card)] border-b border-[var(--border)] px-6 py-2.5 flex items-center justify-between shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <FileText className="w-4 h-4 text-brand-400" />
          <span className="text-sm font-bold text-[var(--text-primary)]">
            {project.pid} &mdash; {reportTargetName}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Edit Mode Toggle with Auto-Sync */}
          <button
            type="button"
            className={`btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5 ${
              isEditMode ? 'bg-brand-600/20 text-brand-400 border-brand-500 font-bold' : ''
            }`}
            onClick={handleToggleEditMode}
            title={isEditMode ? 'Save and sync narrative back to project workspace' : 'Edit report executive summary and remediation'}
          >
            {isEditMode ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Edit3 className="w-3.5 h-3.5" />}
            {isEditMode ? 'Save & Sync Report' : 'Edit Report'}
          </button>

          {/* Download Report as PDF */}
          <button
            type="button"
            className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
            onClick={handlePrint}
            title="Download Report as PDF"
          >
            <Download className="w-3.5 h-3.5" /> Download PDF
          </button>

          {/* Close */}
          <button
            type="button"
            className="btn-ghost text-xs px-2.5 py-1.5"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>

      {/* Print Page-Break & Layout Optimization */}
      <style>{`
        @media print {
          @page {
            margin: 12mm;
            size: A4 portrait;
          }
          body {
            background: white !important;
            color: #0f172a !important;
          }
          .report-modal {
            position: static !important;
            overflow: visible !important;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .report-paper {
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
          }
          .report-section, .report-item, .report-finding-card, .report-step-card, .report-evidence-card {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* ── REPORT DOCUMENT CANVAS (A4 MULTI-PAGE PRINTABLE) ─────────────────── */}
      <div className="max-w-4xl mx-auto my-8 bg-[var(--bg-card)] border border-[var(--border)] shadow-xl p-10 md:p-14 space-y-9 report-paper print:shadow-none print:border-none print:my-0 print:p-0 print:max-w-none print:w-full print:bg-white">

        {/* Document Header */}
        <div className="border-b-2 border-[var(--border)] pb-8 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              {isEditMode ? (
                <input
                  className="input-base text-sm font-bold w-72 py-0.5 px-1 border border-brand-500"
                  value={organizationName}
                  onChange={e => setOrganizationName(e.target.value)}
                  placeholder="Organization name (optional)"
                  {...inputProps}
                />
              ) : (
                organizationName && <span className="text-sm font-bold text-[var(--text-primary)] tracking-tight block">
                  {organizationName}
                </span>
              )}
              <p className="text-[11px] text-[var(--text-muted)] tracking-wider uppercase font-semibold">
                Cybersecurity Assessment Ledger
              </p>
            </div>

            <div className="text-right">
              <span className="font-mono text-xs font-bold text-brand-400 px-2 py-0.5 rounded bg-brand-900/20 border border-brand-800/40">
                {project.pid}
              </span>
              <div className="mt-1.5 text-xs text-[var(--text-muted)]">
                {isEditMode ? (
                  <input
                    className="input-base text-xs text-right py-0.5 px-1 w-36 border border-brand-500"
                    value={reportDate}
                    onChange={e => setReportDate(e.target.value)}
                    {...inputProps}
                  />
                ) : (
                  <span>{reportDate}</span>
                )}
              </div>
            </div>
          </div>

          {/* Report Title */}
          <div className="pt-3">
            {isEditMode ? (
              <div className="space-y-1">
                <input
                  className="input-base text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider w-full py-0.5 px-1 border border-brand-500"
                  value={reportDocTitle}
                  onChange={e => setReportDocTitle(e.target.value)}
                  {...inputProps}
                />
                <input
                  className="input-base text-2xl font-bold text-[var(--text-primary)] w-full py-1 px-1 border-b-2 border-brand-500"
                  value={reportTargetName}
                  onChange={e => setReportTargetName(e.target.value)}
                  {...inputProps}
                />
              </div>
            ) : (
              <div>
                <p className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">{reportDocTitle}</p>
                <h1 className="text-2xl font-bold text-[var(--text-primary)]">{reportTargetName}</h1>
              </div>
            )}
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 text-xs">
            <div>
              <p className="text-[var(--text-muted)] font-bold uppercase tracking-wider">Lab / Exercise</p>
              {isEditMode ? (
                <input
                  className="input-base text-xs py-0.5 px-1 w-full mt-1 border border-brand-500"
                  value={project.platform || ''}
                  onChange={e => setProject(p => ({ ...p, platform: e.target.value }))}
                  {...inputProps}
                />
              ) : (
                <p className="text-[var(--text-primary)] mt-1 font-semibold">{project.platform || '—'}</p>
              )}
            </div>
            <div>
              <p className="text-[var(--text-muted)] font-bold uppercase tracking-wider">Target Host / Range</p>
              {isEditMode ? (
                <input
                  className="input-mono text-xs py-0.5 px-1 w-full mt-1 border border-brand-500"
                  value={project.targetIp || ''}
                  onChange={e => setProject(p => ({ ...p, targetIp: e.target.value }))}
                  {...inputProps}
                />
              ) : (
                <p className="font-mono text-[var(--text-primary)] mt-1 font-semibold">{project.targetIp || '—'}</p>
              )}
            </div>
            <div>
              <p className="text-[var(--text-muted)] font-bold uppercase tracking-wider">Environment / Lab Type</p>
              {isEditMode ? (
                <input
                  className="input-base text-xs py-0.5 px-1 w-full mt-1 border border-brand-500"
                  value={project.targetEnvironment || ''}
                  onChange={e => setProject(p => ({ ...p, targetEnvironment: e.target.value }))}
                  {...inputProps}
                />
              ) : (
                <p className="text-[var(--text-primary)] mt-1 font-semibold">{project.targetEnvironment || '—'}</p>
              )}
            </div>
            <div>
              <p className="text-[var(--text-muted)] font-bold uppercase tracking-wider">Status</p>
              <p className="mt-1">
                <span className={project.status === 'active' ? 'badge-success' : 'badge-info'}>
                  {project.status.toUpperCase()}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Engagement Boundaries & Rules of Engagement */}
        {(project.scope || project.outOfScope || isEditMode) && (
          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-xs space-y-2">
            <p className="font-bold text-[var(--text-primary)] uppercase tracking-wider text-[11px]">
              Engagement Scope &amp; Rules of Engagement
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div>
                <span className="font-bold text-green-400 text-[10px] uppercase">In-Scope Assets &amp; Endpoints:</span>
                {isEditMode ? (
                  <textarea
                    className="input-mono text-xs w-full mt-1 p-1 border border-brand-500 h-16"
                    value={project.scope || ''}
                    onChange={e => setProject(p => ({ ...p, scope: e.target.value }))}
                    {...inputProps}
                  />
                ) : (
                  <p className="font-mono text-[var(--text-secondary)] mt-0.5 whitespace-pre-wrap">{project.scope || 'All designated target hosts and endpoints within authorized engagement.'}</p>
                )}
              </div>
              <div>
                <span className="font-bold text-red-400 text-[10px] uppercase">Out-Of-Scope Restrictions:</span>
                {isEditMode ? (
                  <textarea
                    className="input-mono text-xs w-full mt-1 p-1 border border-brand-500 h-16"
                    value={project.outOfScope || ''}
                    onChange={e => setProject(p => ({ ...p, outOfScope: e.target.value }))}
                    {...inputProps}
                  />
                ) : (
                  <p className="font-mono text-[var(--text-secondary)] mt-0.5 whitespace-pre-wrap">{project.outOfScope || 'Production networks, physical facilities, social engineering, destructive denial of service.'}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Section 1: Executive Summary */}
        <div className="space-y-3 report-section">
          <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider border-b border-[var(--border)] pb-2">
            1. Executive Summary &amp; Engagement Objectives
          </h2>
          {isEditMode ? (
            <textarea
              className="input-base text-xs leading-relaxed w-full resize-y min-h-[90px] p-2 border border-brand-500"
              value={execSummary}
              onChange={e => setExecSummary(e.target.value)}
              {...inputProps}
            />
          ) : (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
              {execSummary}
            </p>
          )}

          {/* Metric Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div className="card p-3 text-center border border-red-500/30 bg-red-950/10">
              <span className="text-xl font-bold text-red-500">{criticalCount}</span>
              <p className="text-[11px] text-[var(--text-muted)] uppercase font-semibold">Critical Findings</p>
            </div>
            <div className="card p-3 text-center border border-orange-500/30 bg-orange-950/10">
              <span className="text-xl font-bold text-orange-500">{highCount}</span>
              <p className="text-[11px] text-[var(--text-muted)] uppercase font-semibold">High Severity</p>
            </div>
            <div className="card p-3 text-center border border-amber-500/30 bg-amber-950/10">
              <span className="text-xl font-bold text-amber-500">{medCount + lowCount}</span>
              <p className="text-[11px] text-[var(--text-muted)] uppercase font-semibold">Med / Low / Info</p>
            </div>
            <div className="card p-3 text-center border border-brand-500/30 bg-brand-950/10">
              <span className="text-xl font-bold text-brand-500">{steps.length}</span>
              <p className="text-[11px] text-[var(--text-muted)] uppercase font-semibold">Documented Steps</p>
            </div>
          </div>
        </div>

        {/* Section 2: Security Findings */}
        <div className="space-y-4 report-section">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
              2. Identified Vulnerabilities &amp; Technical Findings ({findings.length})
            </h2>
            {isEditMode && (
              <button
                type="button"
                className="btn-primary text-xs px-2.5 py-1 flex items-center gap-1 print:hidden"
                onClick={() => setShowAddFinding(true)}
              >
                <Plus className="w-3.5 h-3.5" /> Add Finding
              </button>
            )}
          </div>

          {showAddFinding && (
            <div className="p-4 rounded-lg border border-brand-500/50 bg-[var(--bg-secondary)] space-y-3 print:hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-400">Add New Finding</span>
                <button type="button" className="btn-ghost p-1" onClick={() => setShowAddFinding(false)}>✕</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  className="input-base text-xs md:col-span-2"
                  placeholder="Finding Title *"
                  value={newFindingTitle}
                  onChange={e => setNewFindingTitle(e.target.value)}
                  {...inputProps}
                />
                <select
                  className="input-base text-xs"
                  value={newFindingSev}
                  onChange={e => setNewFindingSev(e.target.value as any)}
                >
                  <option value="critical">CRITICAL</option>
                  <option value="high">HIGH</option>
                  <option value="medium">MEDIUM</option>
                  <option value="low">LOW</option>
                  <option value="info">INFO</option>
                </select>
              </div>
              <textarea
                className="input-base text-xs resize-none h-16 w-full"
                placeholder="Vulnerability description..."
                value={newFindingDesc}
                onChange={e => setNewFindingDesc(e.target.value)}
                {...inputProps}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  className="input-base text-xs"
                  placeholder="Business Impact"
                  value={newFindingImpact}
                  onChange={e => setNewFindingImpact(e.target.value)}
                  {...inputProps}
                />
                <input
                  className="input-base text-xs"
                  placeholder="Remediation Strategy"
                  value={newFindingRem}
                  onChange={e => setNewFindingRem(e.target.value)}
                  {...inputProps}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-primary text-xs px-3 py-1.5"
                  onClick={handleAddFindingSubmit}
                  disabled={!newFindingTitle.trim()}
                >
                  Save Finding
                </button>
                <button
                  type="button"
                  className="btn-secondary text-xs px-3 py-1.5"
                  onClick={() => setShowAddFinding(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {findings.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] italic">No security findings recorded for this engagement.</p>
          ) : (
            <div className="space-y-4">
              {findings.map(f => (
                <div key={f.id} className="report-finding-card report-item p-4 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-3" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="font-mono text-xs font-bold text-brand-400">{f.fid}</span>
                      {isEditMode ? (
                        <input
                          className="input-base text-xs font-bold flex-1 py-0.5 px-1 border border-brand-500"
                          value={f.title}
                          onChange={e => updateFindingField(f.id!, 'title', e.target.value)}
                          {...inputProps}
                        />
                      ) : (
                        <span className="text-xs font-bold text-[var(--text-primary)]">{f.title}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isEditMode ? (
                        <select
                          className="input-base text-xs py-0.5 px-2"
                          value={f.severity}
                          onChange={e => updateFindingField(f.id!, 'severity', e.target.value)}
                        >
                          <option value="critical">CRITICAL</option>
                          <option value="high">HIGH</option>
                          <option value="medium">MEDIUM</option>
                          <option value="low">LOW</option>
                          <option value="info">INFO</option>
                        </select>
                      ) : (
                        <SeverityBadge severity={f.severity} />
                      )}

                      {isEditMode && (
                        <button
                          type="button"
                          className="btn-ghost p-1 text-red-400 hover:text-red-300 print:hidden"
                          onClick={() => handleDeleteFinding(f.id!)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Description:</p>
                      {isEditMode ? (
                        <textarea
                          className="input-base text-xs w-full resize-none h-14 mt-1 p-1.5 border border-brand-500"
                          value={f.description || ''}
                          onChange={e => updateFindingField(f.id!, 'description', e.target.value)}
                          {...inputProps}
                        />
                      ) : (
                        <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">{f.description || '—'}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div>
                        <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Risk &amp; Impact:</p>
                        {isEditMode ? (
                          <input
                            className="input-base text-xs w-full mt-1 py-0.5 px-1 border border-brand-500"
                            value={f.impact || ''}
                            onChange={e => updateFindingField(f.id!, 'impact', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          <p className="text-[var(--text-secondary)] mt-0.5">{f.impact || '—'}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Remediation Guidance:</p>
                        {isEditMode ? (
                          <input
                            className="input-base text-xs w-full mt-1 py-0.5 px-1 border border-brand-500"
                            value={f.remediation || ''}
                            onChange={e => updateFindingField(f.id!, 'remediation', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          <p className="text-[var(--text-secondary)] mt-0.5">{f.remediation || '—'}</p>
                        )}
                      </div>
                    </div>

                    {/* Linked Evidence Artifacts for Finding */}
                    {evidence && evidence.some(ev => ev.findingId === f.fid) && (
                      <div className="pt-2 border-t border-[var(--border)]/70 space-y-2">
                        <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                          Linked Evidence Artifacts:
                        </span>
                        <div className="space-y-2">
                          {evidence.filter(ev => ev.findingId === f.fid).map(ev => (
                            <div key={ev.id} className="p-2.5 rounded bg-[var(--bg-secondary)] border border-[var(--border)] space-y-1.5 break-inside-avoid">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] font-bold text-purple-400 px-1.5 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                                  {ev.eid}
                                </span>
                                <span className="text-xs font-semibold text-[var(--text-primary)]">{ev.title}</span>
                                <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)]">
                                  {ev.evidenceType.replace(/_/g, ' ')}
                                </span>
                              </div>
                              {ev.evidenceType === 'screenshot' && ev.content && ev.content.startsWith('data:image/') ? (
                                <div className="rounded border border-[var(--border)] overflow-hidden max-w-md mt-1">
                                  <img src={ev.content} alt={ev.title} className="w-full h-auto object-contain max-h-56" />
                                </div>
                              ) : (
                                ev.content && !ev.content.startsWith('data:image/') && (
                                  <pre className="font-mono text-[11px] text-green-400 bg-[var(--bg-card)] p-2 rounded whitespace-pre-wrap break-all border border-[var(--border)] max-h-36 overflow-y-auto mt-1">
                                    {ev.content}
                                  </pre>
                                )
                              )}
                              {ev.images && ev.images.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {ev.images.map((img, idx) => (
                                    <div key={idx} className="rounded border border-[var(--border)] overflow-hidden max-w-xs">
                                      <img src={img} alt={`${ev.eid} screenshot ${idx + 1}`} className="w-full h-auto object-contain max-h-48" />
                                    </div>
                                  ))}
                                </div>
                              )}
                              {ev.notes && (
                                <p className="text-[11px] text-[var(--text-muted)] italic">
                                  <strong className="not-italic text-[10px] uppercase text-[var(--text-secondary)]">Notes: </strong>{ev.notes}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Technical Execution Steps */}
        <div className="space-y-4 report-section">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 flex-wrap gap-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
              3. Technical Execution Ledger ({steps.length} Steps)
            </h2>
            {isEditMode && (
              <span className="text-[11px] text-brand-400 font-semibold flex items-center gap-1.5 print:hidden">
                <Shield className="w-3.5 h-3.5 text-brand-400" />
                Audit Logs Locked (Edit Steps in Workspace)
              </span>
            )}
          </div>

          {isEditMode && (
            <div className="p-3 rounded-lg bg-brand-500/10 border border-brand-500/30 text-xs text-brand-300 flex items-center gap-2 print:hidden">
              <Shield className="w-4 h-4 text-brand-400 flex-shrink-0" />
              <span>
                <strong>Audit Integrity Guard:</strong> Technical execution steps and commands are locked in Reports to preserve evidence integrity. To modify commands or steps, update them directly in the <strong>Pentest Workspace</strong>.
              </span>
            </div>
          )}

          {steps.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] italic">No execution steps logged for this project.</p>
          ) : (
            <div className="space-y-3">
              {steps.map(s => (
                <div key={s.id} className="report-step-card p-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-2" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="font-mono text-xs font-bold text-brand-400">{s.sid}</span>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">{s.title}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {s.severity && s.severity !== 'none' && (
                        <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold border ${
                          s.severity === 'critical' ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
                          s.severity === 'high' ? 'bg-red-500/15 text-red-400 border-red-500/30' :
                          s.severity === 'medium' ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' :
                          s.severity === 'low' ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' :
                          'bg-blue-500/15 text-blue-400 border-blue-500/30'
                        }`}>
                          {s.severity}
                        </span>
                      )}
                      {s.status && (
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border)] font-bold text-brand-300">
                          {s.status}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tool Used & Target Asset Row */}
                  {(s.toolName || s.targetAsset) && (
                    <div className="flex items-center gap-4 text-xs font-mono text-[var(--text-muted)] bg-[var(--bg-secondary)] px-2.5 py-1 rounded border border-[var(--border)] flex-wrap">
                      {s.toolName && (
                        <span>
                          <strong className="text-[var(--text-primary)]">Tool:</strong> {s.toolName} {s.toolVersion ? `(${s.toolVersion})` : ''}
                        </span>
                      )}
                      {s.targetAsset && (
                        <span>
                          <strong className="text-[var(--text-primary)]">Target:</strong> {s.targetAsset}
                        </span>
                      )}
                    </div>
                  )}

                  {s.command && (
                    <div>
                      <p className="text-[10px] text-[var(--text-muted)] font-mono uppercase font-bold">Command Executed:</p>
                      <pre className="font-mono text-xs text-green-400 bg-[var(--bg-secondary)] p-2 rounded mt-0.5 whitespace-pre-wrap break-all border border-[var(--border)]" style={{ wordBreak: 'break-word', overflowWrap: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {s.command}
                      </pre>
                    </div>
                  )}

                  {/* Error & Fix */}
                  {(s.errorFaced || s.fixApplied) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {s.errorFaced && (
                        <div className="p-2.5 rounded bg-red-950/15 border border-red-500/30">
                          <p className="text-[10px] font-bold text-red-400 uppercase">Error / Obstacle Faced:</p>
                          <p className="text-red-300 font-mono text-[11px] mt-0.5 whitespace-pre-wrap">{s.errorFaced}</p>
                        </div>
                      )}
                      {s.fixApplied && (
                        <div className="p-2.5 rounded bg-green-950/15 border border-green-500/30">
                          <p className="text-[10px] font-bold text-green-400 uppercase">Fix / Solution Applied:</p>
                          <p className="text-green-300 font-mono text-[11px] mt-0.5 whitespace-pre-wrap">{s.fixApplied}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {s.result && (
                    <div className="text-xs">
                      <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase">Outcome / Result: </span>
                      <span className="text-[var(--text-secondary)] font-medium">{s.result}</span>
                    </div>
                  )}

                  {/* Raw Terminal Output Evidence */}
                  {s.rawOutput && (
                    <div className="text-xs">
                      <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase">Raw Output Evidence:</span>
                      <pre className="font-mono text-[11px] text-[var(--text-secondary)] bg-[var(--bg-secondary)] p-2.5 rounded mt-0.5 whitespace-pre-wrap break-all border border-[var(--border)] max-h-56 overflow-y-auto">
                        {s.rawOutput}
                      </pre>
                    </div>
                  )}

                  {/* Attached Step Screenshots */}
                  {s.images && s.images.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                        Attached Screenshots ({s.images.length}):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {s.images.map((img, idx) => (
                          <div key={idx} className="rounded border border-[var(--border)] overflow-hidden max-w-sm">
                            <img src={img} alt={`Step ${s.sid} Screenshot ${idx + 1}`} className="w-full h-auto object-contain max-h-60" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linked Evidence Records for Step */}
                  {evidence && evidence.some(ev => ev.stepId === s.sid) && (
                    <div className="pt-2 border-t border-[var(--border)]/70 space-y-2">
                      <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                        Linked Evidence Artifacts:
                      </span>
                      <div className="space-y-2">
                        {evidence.filter(ev => ev.stepId === s.sid).map(ev => (
                          <div key={ev.id} className="p-2.5 rounded bg-[var(--bg-secondary)] border border-[var(--border)] space-y-1.5 break-inside-avoid">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-purple-400 px-1.5 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                                {ev.eid}
                              </span>
                              <span className="text-xs font-semibold text-[var(--text-primary)]">{ev.title}</span>
                              <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border)]">
                                {ev.evidenceType.replace(/_/g, ' ')}
                              </span>
                            </div>
                            {ev.evidenceType === 'screenshot' && ev.content && ev.content.startsWith('data:image/') ? (
                              <div className="rounded border border-[var(--border)] overflow-hidden max-w-md mt-1">
                                <img src={ev.content} alt={ev.title} className="w-full h-auto object-contain max-h-56" />
                              </div>
                            ) : (
                              ev.content && !ev.content.startsWith('data:image/') && (
                                <pre className="font-mono text-[11px] text-green-400 bg-[var(--bg-card)] p-2 rounded whitespace-pre-wrap break-all border border-[var(--border)] max-h-36 overflow-y-auto mt-1">
                                  {ev.content}
                                </pre>
                              )
                            )}
                            {ev.images && ev.images.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {ev.images.map((img, idx) => (
                                  <div key={idx} className="rounded border border-[var(--border)] overflow-hidden max-w-xs">
                                    <img src={img} alt={`${ev.eid} screenshot ${idx + 1}`} className="w-full h-auto object-contain max-h-48" />
                                  </div>
                                ))}
                              </div>
                            )}
                            {ev.notes && (
                              <p className="text-[11px] text-[var(--text-muted)] italic">
                                <strong className="not-italic text-[10px] uppercase text-[var(--text-secondary)]">Notes: </strong>{ev.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {s.notes && (
                    <div className="text-xs text-[var(--text-muted)] italic bg-[var(--bg-secondary)]/60 p-2 rounded border border-[var(--border)]">
                      <strong className="not-italic text-[10px] uppercase text-[var(--text-secondary)]">Notes: </strong> {s.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 4: Credentials Table */}
        {loot.length > 0 && (
          <div className="space-y-3 report-section">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                4. Recovered Credentials &amp; Proof of Access ({loot.length})
              </h2>
              {isEditMode && (
                <span className="text-[11px] text-brand-400 font-semibold">
                  (Editable: Click any cell to update)
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-muted)] font-bold uppercase">
                    <th className="text-left py-2 px-3">Target Host</th>
                    <th className="text-left py-2 px-3">Service</th>
                    <th className="text-left py-2 px-3">Username</th>
                    <th className="text-left py-2 px-3">Secret</th>
                    <th className="text-left py-2 px-3">Privilege</th>
                    <th className="text-left py-2 px-3">Notes / Context</th>
                    {isEditMode && <th className="text-right py-2 px-3 print:hidden">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {loot.map(l => (
                    <tr key={l.id} className="border-b border-[var(--border)] font-mono" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                      <td className="py-2 px-3 text-[var(--text-primary)]">
                        {isEditMode ? (
                          <input
                            className="input-base text-xs font-mono py-0.5 px-1 border border-brand-500 w-full"
                            value={l.host || ''}
                            onChange={e => updateLootField(l.id!, 'host', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          l.host || '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-[var(--text-secondary)]">
                        {isEditMode ? (
                          <input
                            className="input-base text-xs py-0.5 px-1 border border-brand-500 w-full"
                            value={l.service || ''}
                            onChange={e => updateLootField(l.id!, 'service', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          l.service || '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-cyan-500 font-semibold">
                        {isEditMode ? (
                          <input
                            className="input-base text-xs font-mono py-0.5 px-1 border border-brand-500 w-full text-cyan-500 font-semibold"
                            value={l.username || ''}
                            onChange={e => updateLootField(l.id!, 'username', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          l.username || '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-red-500">
                        {isEditMode ? (
                          <input
                            className="input-base text-xs font-mono py-0.5 px-1 border border-brand-500 w-full text-red-500"
                            value={l.secret || ''}
                            onChange={e => updateLootField(l.id!, 'secret', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          l.secret || '—'
                        )}
                      </td>
                      <td className="py-2 px-3 text-amber-500 uppercase">
                        {isEditMode ? (
                          <select
                            className="input-base text-xs py-0.5 px-1 border border-brand-500"
                            value={l.privilege || 'user'}
                            onChange={e => updateLootField(l.id!, 'privilege', e.target.value)}
                          >
                            <option value="user">USER</option>
                            <option value="admin">ADMIN</option>
                            <option value="root">ROOT</option>
                            <option value="system">SYSTEM</option>
                            <option value="other">OTHER</option>
                          </select>
                        ) : (
                          l.privilege || 'user'
                        )}
                      </td>
                      <td className="py-2 px-3 text-[var(--text-muted)] text-[11px]">
                        {isEditMode ? (
                          <input
                            className="input-base text-xs py-0.5 px-1 border border-brand-500 w-full"
                            value={l.notes || ''}
                            onChange={e => updateLootField(l.id!, 'notes', e.target.value)}
                            {...inputProps}
                          />
                        ) : (
                          l.notes || '—'
                        )}
                      </td>
                      {isEditMode && (
                        <td className="py-2 px-3 text-right print:hidden">
                          <button
                            type="button"
                            className="btn-ghost p-1 text-red-400 hover:text-red-300"
                            onClick={() => handleDeleteLoot(l.id!)}
                            title="Remove credential entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 5: Supporting Evidence Artifacts (EID) */}
        {evidence.length > 0 && (
          <div className="space-y-4 report-section">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                {loot.length > 0 ? '5' : '4'}. Supporting Evidence Artifacts ({evidence.length} Items)
              </h2>
            </div>
            <div className="space-y-3">
              {evidence.map(ev => (
                <div key={ev.id} className="report-evidence-card p-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-purple-400 px-2 py-0.5 rounded bg-purple-900/20 border border-purple-800/40">
                        {ev.eid}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">{ev.title}</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border)]">
                        {ev.evidenceType.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {(ev.stepId || ev.findingId) && (
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                        {ev.stepId && <span className="text-emerald-400">Step: {ev.stepId}</span>}
                        {ev.findingId && <span className="text-rose-400">Finding: {ev.findingId}</span>}
                      </div>
                    )}
                  </div>

                  {ev.evidenceType === 'screenshot' && ev.content && ev.content.startsWith('data:image/') ? (
                    <div className="mt-2 rounded border border-[var(--border)] overflow-hidden max-w-xl">
                      <img src={ev.content} alt={ev.title} className="w-full h-auto object-contain max-h-96" />
                    </div>
                  ) : (
                    ev.content && !ev.content.startsWith('data:image/') && (
                      <pre className="font-mono text-xs text-green-400 bg-[var(--bg-secondary)] p-2.5 rounded whitespace-pre-wrap break-all border border-[var(--border)] max-h-60 overflow-y-auto">
                        {ev.content}
                      </pre>
                    )
                  )}

                  {ev.images && ev.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ev.images.map((img, idx) => (
                        <div key={idx} className="rounded border border-[var(--border)] overflow-hidden max-w-sm">
                          <img src={img} alt={`${ev.eid} screenshot ${idx + 1}`} className="w-full h-auto object-contain max-h-60" />
                        </div>
                      ))}
                    </div>
                  )}

                  {ev.notes && (
                    <p className="text-xs text-[var(--text-muted)] italic">
                      <strong className="not-italic text-[10px] uppercase text-[var(--text-secondary)]">Notes: </strong>{ev.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document Footer */}
        <div className="pt-8 border-t border-[var(--border)] text-center text-xs text-[var(--text-muted)] space-y-2">
          {isEditMode ? (
            <div className="space-y-2.5 max-w-xl mx-auto p-4 rounded-lg border border-brand-500/40 bg-brand-500/5 print:hidden">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-400">
                Edit Report Footer &amp; Confidentiality Notice:
              </label>
              <input
                className="input-base text-xs font-semibold text-center w-full py-1 border border-brand-500"
                value={footerTitle}
                onChange={e => setFooterTitle(e.target.value)}
                placeholder="Footer Organization / Title"
                {...inputProps}
              />
              <input
                className="input-base text-[11px] font-mono text-center w-full py-1 border border-brand-500"
                value={footerDisclaimer}
                onChange={e => setFooterDisclaimer(e.target.value)}
                placeholder="Confidentiality / Disclaimer Note"
                {...inputProps}
              />
            </div>
          ) : (
            <>
              <p className="font-semibold text-[var(--text-primary)]">{footerTitle}</p>
              <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                {footerDisclaimer}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN REPORTS PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function Reports() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState<ReportData | null>(null);
  const [exporting, setExporting] = useState(false);
  const [redactBackupSecrets, setRedactBackupSecrets] = useState<boolean>(() => {
    try {
      const s = vaultGetItem(getUserStorageKey('redact_backup_secrets'));
      return s !== null ? s === 'true' : true;
    } catch {
      return true;
    }
  });

  const handleToggleRedact = (val: boolean) => {
    setRedactBackupSecrets(val);
    try {
      vaultSetItem(getUserStorageKey('redact_backup_secrets'), String(val));
    } catch {}
  };
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getProjects()
      .then(ps => { setProjects(ps); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function handleViewReport(p: Project) {
    try {
      const [steps, findings, loot, evidence] = await Promise.all([
        getSteps(p.id!),
        getFindings(p.id!),
        getLoot(p.id!),
        getEvidence(p.id!),
      ]);
      setActiveReport({ project: p, steps, findings, loot, evidence });
    } catch (err) {
      console.error('Error opening report:', err);
    }
  }

  async function handleExportBackup() {
    setExporting(true);
    try {
      const backup = await exportFullBackup({ redactSecrets: redactBackupSecrets });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MCybTech_CAL_Backup_${new Date().toISOString().slice(0, 10)}${redactBackupSecrets ? '_Safe' : '_Full'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Backup export failed:', err);
    } finally {
      setExporting(false);
    }
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.data?.projects) {
          setImportStatus(`Backup file validated: ${parsed.data.projects.length} project(s) ready.`);
        } else {
          setImportStatus('JSON backup parsed successfully.');
        }
      } catch {
        setImportStatus('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
  }

  if (activeReport) {
    return (
      <ReportViewer
        data={activeReport}
        onClose={() => setActiveReport(null)}
      />
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Assessment Reports &amp; Archives</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Executive assessment reports, PDF downloads &amp; JSON backups
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileImport}
          />
          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] cursor-pointer select-none bg-[var(--bg-secondary)] px-2.5 py-1.5 rounded-lg border border-[var(--border)]">
            <input
              type="checkbox"
              checked={redactBackupSecrets}
              onChange={e => handleToggleRedact(e.target.checked)}
              className="rounded accent-brand-500"
            />
            <span>Redact Secrets in Backup</span>
          </label>
          <button
            type="button"
            className="btn-primary text-xs"
            onClick={handleExportBackup}
            disabled={exporting}
          >
            <Download className="w-3.5 h-3.5" /> {exporting ? 'Generating...' : 'Backup All Data (JSON)'}
          </button>
        </div>
      </div>

      {importStatus && (
        <div className="p-3 rounded-lg border border-brand-500/40 bg-brand-900/10 text-xs text-brand-700 dark:text-brand-300 flex items-center justify-between">
          <span>{importStatus}</span>
          <button type="button" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" onClick={() => setImportStatus(null)}>✕</button>
        </div>
      )}

      {/* Reports Table */}
      <div className="card">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <p className="section-header mb-0">Available Assessment Reports ({projects.length})</p>
          <span className="text-xs text-[var(--text-muted)]">Open to view, edit, or download PDF report</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading reports...</div>
        ) : projects.length === 0 ? (
          <div className="p-10 text-center text-xs text-[var(--text-muted)]">
            No projects found. Create an assessment project in "Project Entry" to generate reports.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)] font-semibold uppercase">
                  <th className="px-5 py-3 text-left">PID</th>
                  <th className="px-5 py-3 text-left">Project Name</th>
                  <th className="px-5 py-3 text-left">Platform</th>
                  <th className="px-5 py-3 text-left">Target</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {projects.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((p, i, arr) => (
                  <tr
                    key={p.id}
                    className={`border-b border-[var(--border)] hover:bg-[var(--bg-input)] ${
                      i === arr.length - 1 ? 'border-0' : ''
                    }`}
                  >
                    <td className="px-5 py-3 font-mono text-xs font-bold text-brand-400">{p.pid}</td>
                    <td className="px-5 py-3 font-medium text-[var(--text-primary)]">{p.name}</td>
                    <td className="px-5 py-3 text-xs text-[var(--text-secondary)]">{p.platform || '—'}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[var(--text-muted)]">{p.targetIp || '—'}</td>
                    <td className="px-5 py-3">
                      <span className={p.status === 'active' ? 'badge-success' : 'badge-info'}>
                        {p.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        className="btn-primary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                        onClick={() => handleViewReport(p)}
                      >
                        <FileText className="w-3.5 h-3.5" /> View / Edit Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {projects.length > 0 && (
          <PaginationControls
            totalItems={projects.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </div>
    </div>
  );
}
