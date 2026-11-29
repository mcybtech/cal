import React from 'react';
import {
  Terminal, FolderPlus, Wrench, FileText,
  Layers, Lock, ArrowRight,
  BookOpen, Camera, Key, AlertTriangle, Settings as SettingsIcon,
  HelpCircle, CheckCircle2, ChevronRight
} from 'lucide-react';

interface Props {
  onNavigate?: (section: string) => void;
}

interface GuideSection {
  id: string;
  title: string;
  icon: React.ElementType;
  badge: string;
  color: string;
  bgColor: string;
  borderColor: string;
  target?: string;
  buttonLabel?: string;
  whatItIs: string;
  howItWorks: string[];
  practicalBenefit: string;
}

/**
 * UserGuide Component
 * 
 * Provides comprehensive operator guidance for all ledger modules:
 * - What each feature is
 * - Step-by-step operational instructions
 * - Practical benefits and lab/assessment use cases
 * - Explicit clarity on optional features (such as Playbook Forwarding)
 */
export default function UserGuide({ onNavigate }: Props) {
  const guideSections: GuideSection[] = [
    {
      id: 'auth',
      title: '1. Local Authentication & Operator Access',
      icon: Lock,
      badge: 'Access Control',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      target: 'settings',
      buttonLabel: 'Account Settings',
      whatItIs:
        'A single-operator local authentication system designed to keep assessment records, sensitive notes, and discovered credentials private on your local computer.',
      howItWorks: [
        'Initial Setup: On first launch, create your local operator ID and password (7 to 12 characters).',
        'Local Verification: Credentials are encrypted into a local password hash inside your browser sandbox and verified entirely on your device with zero network calls.',
        'Lockout Ladder: Successive incorrect password attempts trigger progressive temporary lockouts (5 minutes up to 48 hours) to prevent unauthorized tampering.',
        'Emergency Data Reset: If you forget your password during an active lockout, entering the verification phrase "RESET ALL DATA" purges all local databases so you can reinitialize fresh.',
        'Offline Stewardship: Because CAL runs as a local offline utility, there is no online password recovery or cloud reset service. Store your local password in a safe place.'
      ],
      practicalBenefit:
        'Ensures your proprietary assessment notes, penetration test findings, and lab exercises remain strictly private on shared work laptops or personal workstations without relying on cloud services.'
    },
    {
      id: 'scoping',
      title: '2. Project Scope & Assessment Registration (PID)',
      icon: FolderPlus,
      badge: 'Engagement Scoping',
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      target: 'project-entry',
      buttonLabel: 'Project Entry',
      whatItIs:
        'The scoping and rules-of-engagement register that initializes each assessment with a unique sequential Project ID (e.g., PID-001, PID-002).',
      howItWorks: [
        'Registration: Navigate to Project Entry and enter the Project Name, Target Scope (IP / CIDR / Domain), Lab Platform, and Environment Type.',
        'Testing Model: Select your assessment approach: Black Box (zero knowledge), Grey Box (partial architecture details), or White Box (full source/config review).',
        'Explicit Boundary Definition: Record exact in-scope target hosts in the "In-Scope Assets" field and restricted IP ranges/services in "Out-of-Scope Restrictions".',
        'Lifecycle Management: Track projects through Active, Paused, or Completed states to keep ongoing engagements organized.'
      ],
      practicalBenefit:
        'Prevents scope creep and accidental testing of unauthorized systems. Anchors all downstream execution steps, findings, loot, and reports to a definitive legal and operational boundary.'
    },
    {
      id: 'workspace',
      title: '3. Technical Execution Ledger (Pentest Workspace)',
      icon: Terminal,
      badge: 'Live Execution',
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
      target: 'workspace',
      buttonLabel: 'Pentest Workspace',
      whatItIs:
        'The primary workbench for logging technical procedures, commands, tool execution parameters, and raw terminal outcomes chronologically during live testing.',
      howItWorks: [
        'Select Active Project: Choose your current project from the project selector at the top of the workspace.',
        'Record Step (SID): Click "Add Execution Step" (or press Enter). The step receives an auto-assigned sequential identifier (e.g., SID-001, SID-002).',
        'Log Command Syntax: Record the testing phase, tool used, target asset, and exact CLI syntax executed.',
        'Set Outcome & Status: Document the technical outcome and mark the status flag (Success, Failed, Vulnerable, Blocked, or Pending).',
        'Store Raw Output: Paste relevant terminal responses, banner grabs, or port scan summaries for evidence.'
      ],
      practicalBenefit:
        'Eliminates lost commands and forgotten testing steps during multi-hour labs or certification exams (such as OSCP or PNPT). Guarantees an exact, repeatable audit trail.'
    },
    {
      id: 'playbook',
      title: '4. Obstacles, Remediation & Troubleshooting Playbook Forwarding',
      icon: BookOpen,
      badge: 'Troubleshooting & Fixes',
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/30',
      target: 'tools',
      buttonLabel: 'Tool & Playbook Library',
      whatItIs:
        'A dedicated error-logging workflow built directly into every execution step, paired with an automated forwarding bridge to the Custom Tool Library.',
      howItWorks: [
        'Documenting Obstacles: When encountering an error, WAF block, segmentation fault, or permission denial, document the issue in "Error / Obstacle Faced".',
        'Documenting Fixes: Record the specific solution, parameter change, bypass technique, or dependency install in "Fix / Solution Applied".',
        'Optional Playbook Forwarding: Beside the Obstacles & Remediation header, click the "Forward to Troubleshooting Playbook" button.',
        'Completely Optional Feature: Clicking this button is completely optional. You can leave errors and fixes saved strictly inside your step without forwarding them.',
        'Automated Transfer: If you do click forward, CAL automatically creates a permanent troubleshooting card in your Tool Library populated with the Step Title, Project ID (PID), Step ID (SID), Tool Reference (TID), exact command syntax, error encountered, and fix applied.'
      ],
      practicalBenefit:
        'Turns painful real-world debugging sessions and workarounds into a permanent, reusable troubleshooting library so you never have to solve the same tricky error twice.'
    },
    {
      id: 'evidence',
      title: '5. Evidence Artifact Vault & Visual Proof (EID)',
      icon: Camera,
      badge: 'Proof & Artifacts',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
      target: 'workspace',
      buttonLabel: 'Workspace Evidence Vault',
      whatItIs:
        'A structured repository for storing visual screenshot proof, forensic hash dumps, HTTP request/response transcripts, and terminal logs.',
      howItWorks: [
        'Create Evidence Item: In the Evidence tab, click "Add Evidence Item" to allocate an Evidence ID (e.g., EID-001).',
        'Link to Step or Finding: Associate the evidence item with a specific Step (SID) or Vulnerability Finding (FID).',
        'Image Upload (.png / .jpg): Upload proof screenshots via the upload button. The app verifies image headers and displays a clean visual preview thumbnail.',
        'No Raw Code Exposure: Screenshots render exclusively in the visual gallery. Raw base64 data strings are never dumped into textareas, form logs, or clipboard buttons.',
        'Terminal Text Evidence: For non-image proof (e.g., /etc/shadow dumps, nmap logs, SQL query outputs), paste text directly into the Evidence Data box.'
      ],
      practicalBenefit:
        'Substantiates security observations with visual and textual evidence required for executive verification and audit reports.'
    },
    {
      id: 'loot',
      title: '6. Discovered Credentials & Access Loot Vault',
      icon: Key,
      badge: 'Credential Tracking',
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/30',
      target: 'workspace',
      buttonLabel: 'Workspace Loot Vault',
      whatItIs:
        'A tabular register for cataloging discovered user credentials, password hashes, plaintext secrets, private keys, and session tokens.',
      howItWorks: [
        'Add Credential: In the Loot tab, click "Add Credential" to record an extracted account secret.',
        'Define Parameters: Enter the target host, listening service, username, extracted secret/hash, and privilege tier (User, Admin, Domain Admin, Root).',
        'Contextual Notes: Note the extraction method (e.g. Kerberoasting, Mimikatz, configuration file leakage).',
        'Search & Copy: Instantly search and filter captured credentials, and copy passwords/hashes with one click during privilege escalation and pivoting.'
      ],
      practicalBenefit:
        'Prevents lost credentials during complex lateral movement exercises and incorporates proof-of-access records directly into assessment reports.'
    },
    {
      id: 'findings',
      title: '7. Vulnerability Findings & Risk Register (FID)',
      icon: AlertTriangle,
      badge: 'Risk Analysis',
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/30',
      target: 'workspace',
      buttonLabel: 'Workspace Findings',
      whatItIs:
        'The formal vulnerability register where observed security weaknesses are documented with industry-standard severity ratings (FID-001, FID-002, etc.).',
      howItWorks: [
        'Create Finding: Add a finding from the Findings tab, or elevate an execution step directly into a finding.',
        'Assign Severity: Select from Critical, High, Medium, Low, or Informational severity ratings.',
        'Technical Narrative: Document the vulnerability title, detailed technical description, observed operational impact, and remediation steps.',
        'Link Proof: Attach supporting Evidence IDs (EID) to substantiate the finding for report reviewers.'
      ],
      practicalBenefit:
        'Translates technical exploitation steps into structured, risk-prioritized findings suitable for technical managers and security leads.'
    },
    {
      id: 'tools',
      title: '8. Custom Tool Library & Command Presets (TID)',
      icon: Wrench,
      badge: 'Tool Inventory',
      color: 'text-teal-400',
      bgColor: 'bg-teal-500/10',
      borderColor: 'border-teal-500/30',
      target: 'tools',
      buttonLabel: 'Custom Tool Library',
      whatItIs:
        'An offline personal inventory of assessment tools, CLI command templates, and reusable syntax cheat sheets.',
      howItWorks: [
        'Catalog Tools: Register tools with tool name, version, category (Recon, Web, Exploitation, Active Directory, Post-Exploitation), and description.',
        'Add Command Presets: Add command syntax templates with placeholder arguments (e.g. `nmap -sC -sV -p- <TARGET>`).',
        'One-Click Clipboard: Click the copy icon next to any command template to quickly paste it into your live terminal.',
        'Plain Monospace URLs: External reference links are displayed as safe monospace plain text with copy buttons, avoiding unwanted external browser spawns.'
      ],
      practicalBenefit:
        'Keeps your favorite tools and command syntax readily accessible offline, eliminating the need to search online documentation during assessments.'
    },
    {
      id: 'presets',
      title: '9. Platforms, Environments & Testing Phases Configuration',
      icon: Layers,
      badge: 'System Presets',
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/30',
      target: 'tools',
      buttonLabel: 'Platform & Environment Presets',
      whatItIs:
        'A centralized preset manager for configuring custom lab platforms, target architecture types, and assessment methodology phases.',
      howItWorks: [
        'Platforms & Labs: In Tools > Platforms tab, add custom lab environments (e.g. Local Virtual Lab, TryHackMe, Proving Grounds, Client Staging).',
        'Target Environments: In Tools > Environments tab, configure target architecture categories (e.g. Web Applications, Active Directory, REST APIs, Cloud Infrastructure).',
        'Methodology Phases: Customize assessment phases (e.g. Reconnaissance, Enumeration, Exploitation, Privilege Escalation, Post-Exploitation).',
        'Automatic Dropdown Sync: All customized presets immediately appear in dropdown selectors across Project Entry and Pentest Workspace.'
      ],
      practicalBenefit:
        'Allows the ledger to adapt to any lab curriculum, certification exam syllabus, or corporate assessment methodology.'
    },
    {
      id: 'reports',
      title: '10. Executive Assessment Reports & PDF Generation',
      icon: FileText,
      badge: 'Deliverables',
      color: 'text-fuchsia-400',
      bgColor: 'bg-fuchsia-500/10',
      borderColor: 'border-fuchsia-500/30',
      target: 'reports',
      buttonLabel: 'Reports & History',
      whatItIs:
        'An automated document compilation engine that synthesizes project scope, executive summary, findings, steps, credentials, and evidence into a unified assessment deliverable.',
      howItWorks: [
        'Open Report: Navigate to Reports & History and click "View Report" on any registered assessment project.',
        'Inline Narrative Editing: Click "Edit Report" to customize the Executive Summary, Organization Name, or Document Title directly in the preview.',
        'Bidirectional Workspace Sync: Click "Save & Sync Report" to automatically update the project workspace objectives with your narrative changes.',
        'Download PDF: Click the "Download PDF" button in the toolbar. This opens your system/browser print dialog configured for clean, multi-page PDF output with automatic page-break handling.',
        'Client-Side Rendering: All document assembly happens entirely in memory on your computer — no assessment data is ever transmitted to remote rendering servers.'
      ],
      practicalBenefit:
        'Eliminates hours of manual reporting. Produces a polished, professional PDF report ready for lab instructors, technical leads, or client debriefs.'
    },
    {
      id: 'maintenance',
      title: '11. System Integrity, ID Alignment & Safe JSON Backups',
      icon: SettingsIcon,
      badge: 'Maintenance & Backups',
      color: 'text-sky-400',
      bgColor: 'bg-sky-500/10',
      borderColor: 'border-sky-500/30',
      target: 'settings',
      buttonLabel: 'Settings & Backups',
      whatItIs:
        'System utilities for exporting full assessment archives, sanitizing sensitive passwords before backup, and re-sequencing ledger identifiers.',
      howItWorks: [
        'Safe JSON Backups: In Settings > Data & Backups (or Reports), toggle "Redact Secrets in Backup" to automatically mask plaintext passwords and tokens with `[REDACTED]`.',
        'Export Backup: Click "Backup All Data (JSON)" to save a full offline archive of your projects, steps, findings, tools, and presets.',
        'Restore Backup: Use "Import JSON" to restore projects and tools. You can choose to merge into existing data or start fresh.',
        'ID Resequencing: In Settings > Advanced Tools, use "Resequence All Project IDs" or "Resequence Tool IDs" to eliminate any numbering gaps or ordering discrepancies.'
      ],
      practicalBenefit:
        'Helps export assessment data to JSON format, allows moving files between computers, and supports redacting sensitive credentials before sharing.'
    }
  ];

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-8 animate-fade-in pb-16">
      {/* Header Banner */}
      <div className="card p-6 md:p-8 border-l-4 border-l-brand-600 bg-gradient-to-r from-[var(--bg-card)] via-[var(--bg-card)] to-brand-900/15 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-600 text-white tracking-wider">
                OPERATOR USER MANUAL
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)]">MCybTech CAL v1.0</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Operational User Manual &amp; Feature Guide
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-3xl leading-relaxed">
              Complete operational guidance for each feature: what it is, how it works step-by-step, and its practical benefit during cybersecurity lab exercises and authorized assessment engagements.
            </p>
          </div>
        </div>
      </div>

      {/* Structured Guide Sections */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-400" />
            Core Ledger Modules &amp; Feature Workflows ({guideSections.length})
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            PID &bull; SID &bull; FID &bull; EID &bull; TID
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {guideSections.map(sec => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.id}
                className="card p-6 border border-[var(--border)] space-y-4 hover:border-brand-500/40 transition-colors shadow-sm"
              >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${sec.bgColor} ${sec.borderColor} border flex items-center justify-center ${sec.color} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {sec.title}
                      </h3>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-muted)] border border-[var(--border)]">
                        {sec.badge}
                      </span>
                    </div>
                  </div>

                  {onNavigate && sec.target && (
                    <button
                      type="button"
                      className="btn-secondary text-xs px-3.5 py-1.5 flex items-center gap-1.5 self-start sm:self-auto font-semibold hover:border-brand-500 cursor-pointer"
                      onClick={() => onNavigate(sec.target!)}
                    >
                      <span>{sec.buttonLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-brand-400" />
                    </button>
                  )}
                </div>

                {/* 1. What It Is */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400">
                    What It Is:
                  </span>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {sec.whatItIs}
                  </p>
                </div>

                {/* 2. How It Works (Step-by-Step) */}
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400">
                    How It Works (Step-by-Step):
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {sec.howItWorks.map((stepText, idx) => {
                      const colonIdx = stepText.indexOf(':');
                      const heading = colonIdx !== -1 ? stepText.substring(0, colonIdx) : `Step ${idx + 1}`;
                      const body = colonIdx !== -1 ? stepText.substring(colonIdx + 1).trim() : stepText;
                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-xs space-y-1"
                        >
                          <p className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{heading}</span>
                          </p>
                          <p className="text-[var(--text-secondary)] leading-relaxed pl-5 font-normal">
                            {body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Practical Benefit */}
                <div className="p-3.5 rounded-lg bg-brand-500/5 border border-brand-500/20 text-xs space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
                    Practical Benefit &amp; Assessment Value:
                  </span>
                  <p className="text-[var(--text-secondary)] leading-relaxed font-normal">
                    {sec.practicalBenefit}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
