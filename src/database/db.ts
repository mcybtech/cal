import { encryptSecret, decryptSecret } from '../utils/crypto';
import { vaultGetItem, vaultSetItem, vaultDecrypt } from '../utils/storageVault';
import { PRELOADED_SECURITY_TOOLS } from '../data/preloadedTools';

/**
 * MCybTech CAL — Database Persistence Layer
 *
 * This module manages all local data operations for the application:
 * - Local storage isolation per active user session (getUserStorageKey)
 * - Deterministic sequential entity IDs (PID, SID, FID, EID, TID)
 * - Secret encryption for captured loot credentials via Web Crypto
 * - In-memory JSON export and import with optional credential redaction
 * - ID resequencing and sequence repair functions
 */

let cachedActiveUid: string | null = null;

export function invalidateUserStorageCache(): void {
  cachedActiveUid = null;
}

export function getUserStorageKey(key: string): string {
  if (cachedActiveUid === null) {
    try {
      const raw = sessionStorage.getItem('mcybtech_active_session');
      if (raw) {
        const dec = vaultDecrypt(raw);
        if (dec) {
          const parsed = JSON.parse(dec);
          cachedActiveUid = parsed.userId || 'desktop_user';
        }
      } else {
        cachedActiveUid = 'desktop_user';
      }
    } catch {
      cachedActiveUid = 'desktop_user';
    }
  }
  return `mcybtech_desktop_${cachedActiveUid}_${key}`;
}

export function sanitize<T extends Record<string, any>>(obj: T): T {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = sanitize(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

function getLocalList<T>(key: string): T[] {
  try {
    const raw = vaultGetItem(getUserStorageKey(key));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalList<T>(key: string, list: T[]) {
  try {
    vaultSetItem(getUserStorageKey(key), JSON.stringify(list));
  } catch (e) {
    console.warn('localStorage set error:', e);
  }
}

// Dedicated storage keys
const K_PLATFORMS = 'platforms';
const K_ENVIRONMENTS = 'environments';
const K_PHASES = 'phases';
const K_TOOLS = 'tools';
const K_PROJECTS = 'projects';
const K_STEPS = 'steps';
const K_FINDINGS = 'findings';
const K_TOOL_SESSIONS = 'tool_sessions';
const K_NOTES = 'notes';
const K_LOOT = 'loot';
const K_EVIDENCE = 'evidence';
const K_PROFILE = 'profile';
const K_PLAYBOOK = 'playbook';

// ─────────────────────────────────────────────────────────────────────────────
// 1. PLATFORMS
// ─────────────────────────────────────────────────────────────────────────────
export interface Platform {
  id?: string;
  name: string;
  description?: string;
  order: number;
  createdAt?: any;
}

export async function createPlatform(data: Omit<Platform, 'id' | 'createdAt'>): Promise<{ id: string }> {
  const id = `plat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: Platform = { id, ...data, createdAt: new Date().toISOString() };
  const list = getLocalList<Platform>(K_PLATFORMS);
  list.push(item);
  setLocalList(K_PLATFORMS, list);
  return { id };
}

export async function getPlatforms(): Promise<Platform[]> {
  let list = getLocalList<Platform>(K_PLATFORMS);
  if (list.length === 0) {
    list = await seedPlatformsIfEmpty();
  }
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function updatePlatform(id: string, data: Partial<Platform>): Promise<void> {
  const list = getLocalList<Platform>(K_PLATFORMS);
  const updated = list.map(p => p.id === id ? { ...p, ...data } : p);
  setLocalList(K_PLATFORMS, updated);
}

export async function deletePlatform(id: string): Promise<void> {
  const list = getLocalList<Platform>(K_PLATFORMS);
  setLocalList(K_PLATFORMS, list.filter(p => p.id !== id));
}

export async function seedPlatformsIfEmpty(): Promise<Platform[]> {
  const existing = getLocalList<Platform>(K_PLATFORMS);
  if (existing.length > 0) return existing;

  const defaults = [
    'Local VM Lab (VirtualBox / VMware)',
    'Authorized Lab Network',
    'Private Cloud Sandbox',
    'Staging / Evaluation Environment',
  ];
  const created: Platform[] = defaults.map((name, i) => ({
    id: `plat_default_${i}`,
    name,
    order: i,
    createdAt: new Date().toISOString(),
  }));
  setLocalList(K_PLATFORMS, created);
  return created;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ENVIRONMENTS
// ─────────────────────────────────────────────────────────────────────────────
export interface EnvironmentPreset {
  id?: string;
  name: string;
  order: number;
}

export async function createEnvironment(name: string): Promise<{ id: string }> {
  const id = `env_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: EnvironmentPreset = { id, name, order: Date.now() };
  const list = getLocalList<EnvironmentPreset>(K_ENVIRONMENTS);
  list.push(item);
  setLocalList(K_ENVIRONMENTS, list);
  return { id };
}

export async function getEnvironments(): Promise<EnvironmentPreset[]> {
  let list = getLocalList<EnvironmentPreset>(K_ENVIRONMENTS);
  if (list.length === 0) {
    list = await seedEnvironmentsIfEmpty();
  }
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function updateEnvironment(id: string, name: string): Promise<void> {
  const list = getLocalList<EnvironmentPreset>(K_ENVIRONMENTS);
  const updated = list.map(e => e.id === id ? { ...e, name } : e);
  setLocalList(K_ENVIRONMENTS, updated);
}

export async function deleteEnvironment(id: string): Promise<void> {
  const list = getLocalList<EnvironmentPreset>(K_ENVIRONMENTS);
  setLocalList(K_ENVIRONMENTS, list.filter(e => e.id !== id));
}

export async function seedEnvironmentsIfEmpty(): Promise<EnvironmentPreset[]> {
  const existing = getLocalList<EnvironmentPreset>(K_ENVIRONMENTS);
  if (existing.length > 0) return existing;

  const defaults = [
    'Windows System & Active Directory',
    'Linux Server / Workstation',
    'Local Virtual Machine (VM)',
    'Web Application & API',
  ];
  const created: EnvironmentPreset[] = defaults.map((name, i) => ({
    id: `env_default_${i}`,
    name,
    order: i,
  }));
  setLocalList(K_ENVIRONMENTS, created);
  return created;
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. ATTACK PHASES
// ─────────────────────────────────────────────────────────────────────────────
export interface PhasePreset {
  id?: string;
  name: string;
  order: number;
}

export async function createPhase(name: string): Promise<{ id: string }> {
  const id = `phase_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: PhasePreset = { id, name, order: Date.now() };
  const list = getLocalList<PhasePreset>(K_PHASES);
  list.push(item);
  setLocalList(K_PHASES, list);
  return { id };
}

export async function getPhases(): Promise<PhasePreset[]> {
  let list = getLocalList<PhasePreset>(K_PHASES);
  if (list.length === 0) {
    list = await seedPhasesIfEmpty();
  }
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function updatePhase(id: string, name: string): Promise<void> {
  const list = getLocalList<PhasePreset>(K_PHASES);
  const updated = list.map(p => p.id === id ? { ...p, name } : p);
  setLocalList(K_PHASES, updated);
}

export async function deletePhase(id: string): Promise<void> {
  const list = getLocalList<PhasePreset>(K_PHASES);
  setLocalList(K_PHASES, list.filter(p => p.id !== id));
}

export async function seedPhasesIfEmpty(): Promise<PhasePreset[]> {
  const existing = getLocalList<PhasePreset>(K_PHASES);
  if (existing.length > 0) return existing;

  const defaults = [
    'External Network Assessment',
    'Internal Network Assessment',
    'Footprinting & OSINT Reconnaissance',
    'Network Scanning & Host Discovery',
    'System Enumeration & Service Probing',
    'Vulnerability Assessment & Scanning',
    'System Exploitation & Privilege Escalation',
    'Network Sniffing & Traffic Analysis',
    'Web Application & API Security Testing',
    'Wireless Network Security Assessment',
    'Post-Exploitation & Reporting',
  ];
  const created: PhasePreset[] = defaults.map((name, i) => ({
    id: `phase_default_${i}`,
    name,
    order: i,
  }));
  setLocalList(K_PHASES, created);
  return created;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. PROJECTS (PID)
// ─────────────────────────────────────────────────────────────────────────────
export interface Project {
  id?: string;
  pid: string;
  name: string;
  platform?: string;
  targetEnvironment?: string;
  targetIp?: string;
  startDate?: string;
  endDate?: string;
  scope?: string;
  outOfScope?: string;
  objectives?: string;
  moduleName?: string;
  currentPhase?: string;
  assessmentType?: string;
  status: 'active' | 'completed' | 'on-hold' | 'archived';
  createdAt?: any;
  updatedAt?: any;
}

export async function createProject(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: Project = {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<Project>(K_PROJECTS);
  list.push(item);
  setLocalList(K_PROJECTS, list);
  return { id };
}

export async function getProjects(): Promise<Project[]> {
  const list = getLocalList<Project>(K_PROJECTS);
  return list.sort((a, b) => {
    const pidA = (a.pid || '').toString();
    const pidB = (b.pid || '').toString();
    if (pidA && pidB) return pidA.localeCompare(pidB, undefined, { numeric: true });
    return (a.name || '').localeCompare(b.name || '');
  });
}

export async function updateProject(id: string, data: Partial<Project>): Promise<void> {
  const list = getLocalList<Project>(K_PROJECTS);
  const updated = list.map(p => p.id === id ? { ...p, ...data, updatedAt: new Date().toISOString() } : p);
  setLocalList(K_PROJECTS, updated);
}

export async function deleteProject(id: string): Promise<void> {
  const list = getLocalList<Project>(K_PROJECTS);
  setLocalList(K_PROJECTS, list.filter(p => p.id !== id));
  // Clean up cascade
  setLocalList(K_STEPS, getLocalList<Step>(K_STEPS).filter(s => s.projectId !== id));
  setLocalList(K_FINDINGS, getLocalList<Finding>(K_FINDINGS).filter(f => f.projectId !== id));
  setLocalList(K_TOOL_SESSIONS, getLocalList<ToolSession>(K_TOOL_SESSIONS).filter(ts => ts.projectId !== id));
  setLocalList(K_LOOT, getLocalList<LootEntry>(K_LOOT).filter(l => l.projectId !== id));
  setLocalList(K_NOTES, getLocalList<EmergencyNote>(K_NOTES).filter(n => n.projectId !== id));
  setLocalList(K_EVIDENCE, getLocalList<EvidenceItem>(K_EVIDENCE).filter(e => e.projectId !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. STEPS (SID)
// ─────────────────────────────────────────────────────────────────────────────
export interface Step {
  id?: string;
  sid: string;
  projectId: string;
  toolSessionId?: string;
  title: string;
  phase?: string;
  moduleName?: string;
  toolName?: string;
  toolVersion?: string;
  targetAsset?: string;
  command?: string;
  errorFaced?: string;
  fixApplied?: string;
  result?: string;
  rawOutput?: string;
  notes?: string;
  status?: 'success' | 'failed' | 'vulnerable' | 'blocked' | 'pending';
  severity?: string;
  risk?: string;
  impact?: string;
  remediation?: string;
  images?: string[];
  isFinding?: boolean;
  findingId?: string;
  order: number;
  createdAt?: any;
  updatedAt?: any;
}

export async function createStep(data: Omit<Step, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `step_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: Step = {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<Step>(K_STEPS);
  list.push(item);
  setLocalList(K_STEPS, list);
  return { id };
}

export async function getSteps(projectId: string): Promise<Step[]> {
  const list = getLocalList<Step>(K_STEPS).filter(s => s.projectId === projectId);
  return list.sort((a, b) => {
    const sidA = (a.sid || '').toString();
    const sidB = (b.sid || '').toString();
    if (sidA && sidB) return sidA.localeCompare(sidB, undefined, { numeric: true });
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

export async function updateStep(id: string, data: Partial<Step>): Promise<void> {
  const list = getLocalList<Step>(K_STEPS);
  const updated = list.map(s => s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s);
  setLocalList(K_STEPS, updated);
}

// ─────────────────────────────────────────────────────────────────────────────
// TROUBLESHOOTING PLAYBOOK
// ─────────────────────────────────────────────────────────────────────────────
export interface PlaybookEntry {
  id?: string;
  name: string;
  category?: string;
  issue?: string;
  fixSolution?: string;
  procedures?: string[];
  commands?: string;
  result?: string;
  severity?: string;
  tags?: string[];
  importedFromSid?: string;
  importedFromPid?: string;
  importedFromTid?: string;
  isEdited?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export async function createPlaybookEntry(data: Omit<PlaybookEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `pb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: PlaybookEntry = { id, ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const list = getLocalList<PlaybookEntry>(K_PLAYBOOK);
  list.push(item);
  setLocalList(K_PLAYBOOK, list);
  return { id };
}

export async function getPlaybookEntries(): Promise<PlaybookEntry[]> {
  return getLocalList<PlaybookEntry>(K_PLAYBOOK).sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
  );
}

export async function updatePlaybookEntry(id: string, data: Partial<PlaybookEntry>): Promise<void> {
  const list = getLocalList<PlaybookEntry>(K_PLAYBOOK);
  const updated = list.map(p => p.id === id ? { ...p, ...data, updatedAt: new Date().toISOString() } : p);
  setLocalList(K_PLAYBOOK, updated);
}

export async function deletePlaybookEntry(id: string): Promise<void> {
  const list = getLocalList<PlaybookEntry>(K_PLAYBOOK);
  setLocalList(K_PLAYBOOK, list.filter(p => p.id !== id));
}

export async function deleteStep(id: string): Promise<void> {
  const list = getLocalList<Step>(K_STEPS);
  setLocalList(K_STEPS, list.filter(s => s.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOOL SESSIONS (TSID)
// ─────────────────────────────────────────────────────────────────────────────
export interface ToolSession {
  id?: string;
  tsid: string;
  projectId: string;
  toolName: string;
  toolVersion?: string;
  reason?: string;
  order: number;
  createdAt?: any;
}

export async function createToolSession(data: Omit<ToolSession, 'id' | 'createdAt'>): Promise<{ id: string }> {
  const id = `tsid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: ToolSession = { id, ...data, createdAt: new Date().toISOString() };
  const list = getLocalList<ToolSession>(K_TOOL_SESSIONS);
  list.push(item);
  setLocalList(K_TOOL_SESSIONS, list);
  return { id };
}

export async function getToolSessions(projectId: string): Promise<ToolSession[]> {
  const list = getLocalList<ToolSession>(K_TOOL_SESSIONS).filter(ts => ts.projectId === projectId);
  return list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function deleteToolSession(id: string): Promise<void> {
  const list = getLocalList<ToolSession>(K_TOOL_SESSIONS);
  setLocalList(K_TOOL_SESSIONS, list.filter(ts => ts.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. FINDINGS (FID)
// ─────────────────────────────────────────────────────────────────────────────
export interface Finding {
  id?: string;
  fid: string;
  projectId: string;
  stepId?: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  description?: string;
  impact?: string;
  remediation?: string;
  cvss?: string;
  cwe?: string;
  affectedAsset?: string;
  status: 'open' | 'remediated' | 'accepted' | 'in-review';
  createdAt?: any;
  updatedAt?: any;
}

export async function createFinding(data: Omit<Finding, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `find_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: Finding = {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<Finding>(K_FINDINGS);
  list.push(item);
  setLocalList(K_FINDINGS, list);
  return { id };
}

export async function getFindings(projectId: string): Promise<Finding[]> {
  const list = getLocalList<Finding>(K_FINDINGS).filter(f => f.projectId === projectId);
  return list.sort((a, b) => {
    const fidA = (a.fid || '').toString();
    const fidB = (b.fid || '').toString();
    if (fidA && fidB) return fidA.localeCompare(fidB, undefined, { numeric: true });
    return (a.title || '').localeCompare(b.title || '');
  });
}

export async function updateFinding(id: string, data: Partial<Finding>): Promise<void> {
  const list = getLocalList<Finding>(K_FINDINGS);
  const updated = list.map(f => f.id === id ? { ...f, ...data, updatedAt: new Date().toISOString() } : f);
  setLocalList(K_FINDINGS, updated);
}

export async function deleteFinding(id: string): Promise<void> {
  const list = getLocalList<Finding>(K_FINDINGS);
  setLocalList(K_FINDINGS, list.filter(f => f.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. TOOLS (TID) — Clean 1-Tool Default
// ─────────────────────────────────────────────────────────────────────────────
export interface ToolCommand {
  id: string;
  command: string;
  purpose: string;
  flags?: string;
}

export interface Tool {
  id?: string;
  tid: string;
  name: string;
  category: string;
  platform?: string;
  version?: string;
  defaultCommand?: string;
  keyFlags?: string;
  commands?: ToolCommand[];
  description?: string;
  referenceUrl?: string;
  createdAt?: any;
  updatedAt?: any;
}

export async function createTool(data: Omit<Tool, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `tool_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: Tool = {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<Tool>(K_TOOLS);
  list.push(item);
  setLocalList(K_TOOLS, list);
  return { id };
}

export async function getTools(): Promise<Tool[]> {
  let list = getLocalList<Tool>(K_TOOLS);
  if (list.length === 0) {
    list = await seedToolsIfEmpty();
  }
  return list.sort((a, b) => {
    const tidA = (a.tid || '').toString();
    const tidB = (b.tid || '').toString();
    if (tidA && tidB) return tidA.localeCompare(tidB, undefined, { numeric: true });
    return (a.name || '').localeCompare(b.name || '');
  });
}

export async function updateTool(id: string, data: Partial<Tool>): Promise<void> {
  const list = getLocalList<Tool>(K_TOOLS);
  const updated = list.map(t => t.id === id ? { ...t, ...data, updatedAt: new Date().toISOString() } : t);
  setLocalList(K_TOOLS, updated);
}

export async function deleteTool(id: string): Promise<void> {
  const list = getLocalList<Tool>(K_TOOLS);
  setLocalList(K_TOOLS, list.filter(t => t.id !== id));
}

export async function seedToolsIfEmpty(): Promise<Tool[]> {
  const existing = getLocalList<Tool>(K_TOOLS);
  if (existing.length > 0) return existing;

  const seeded: Tool[] = PRELOADED_SECURITY_TOOLS.map((item, idx) => ({
    id: `tool_seed_${idx + 1}`,
    ...item,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  setLocalList(K_TOOLS, seeded);
  return seeded;
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. EMERGENCY NOTES
// ─────────────────────────────────────────────────────────────────────────────
export interface EmergencyNote {
  id?: string;
  projectId: string;
  name: string;
  content: string;
  createdAt?: any;
  updatedAt?: any;
}

export async function createNote(data: Omit<EmergencyNote, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: EmergencyNote = { id, ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const list = getLocalList<EmergencyNote>(K_NOTES);
  list.push(item);
  setLocalList(K_NOTES, list);
  return { id };
}

export async function getNotes(projectId: string): Promise<EmergencyNote[]> {
  const list = getLocalList<EmergencyNote>(K_NOTES).filter(n => n.projectId === projectId);
  return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

export async function updateNote(id: string, data: Partial<EmergencyNote>): Promise<void> {
  const list = getLocalList<EmergencyNote>(K_NOTES);
  const updated = list.map(n => n.id === id ? { ...n, ...data, updatedAt: new Date().toISOString() } : n);
  setLocalList(K_NOTES, updated);
}

export async function deleteNote(id: string): Promise<void> {
  const list = getLocalList<EmergencyNote>(K_NOTES);
  setLocalList(K_NOTES, list.filter(n => n.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. LOOT / CREDENTIALS VAULT
// ─────────────────────────────────────────────────────────────────────────────
export interface LootEntry {
  id?: string;
  projectId: string;
  host?: string;
  service?: string;
  username?: string;
  secret?: string;
  privilege?: 'user' | 'admin' | 'root' | 'system' | 'other';
  notes?: string;
  createdAt?: any;
  updatedAt?: any;
}

export async function createLoot(data: Omit<LootEntry, 'id' | 'createdAt'>): Promise<{ id: string }> {
  const id = `loot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const userSeed = 'mcybtech-vault-desktop-2026';
  const encryptedSecret = data.secret ? await encryptSecret(data.secret, userSeed) : data.secret;
  const item: LootEntry = {
    id,
    ...data,
    secret: encryptedSecret,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<LootEntry>(K_LOOT);
  list.push(item);
  setLocalList(K_LOOT, list);
  return { id };
}

export async function getLoot(projectId: string): Promise<LootEntry[]> {
  const list = getLocalList<LootEntry>(K_LOOT).filter(l => l.projectId === projectId);
  const userSeed = 'mcybtech-vault-desktop-2026';
  const decrypted = await Promise.all(
    list.map(async item => {
      const copy = { ...item };
      if (copy.secret && (copy.secret.startsWith('enc:v1:') || copy.secret.startsWith('enc:v2:'))) {
        copy.secret = await decryptSecret(copy.secret, userSeed);
      }
      return copy;
    })
  );
  return decrypted.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

export async function updateLoot(id: string, data: Partial<LootEntry>): Promise<void> {
  const userSeed = 'mcybtech-vault-desktop-2026';
  const encryptedSecret = data.secret !== undefined && data.secret !== null
    ? await encryptSecret(data.secret, userSeed)
    : undefined;

  const list = getLocalList<LootEntry>(K_LOOT);
  const updated = list.map(l => l.id === id ? {
    ...l,
    ...data,
    ...(encryptedSecret !== undefined ? { secret: encryptedSecret } : {}),
    updatedAt: new Date().toISOString()
  } : l);
  setLocalList(K_LOOT, updated);
}

export async function deleteLoot(id: string): Promise<void> {
  const list = getLocalList<LootEntry>(K_LOOT);
  setLocalList(K_LOOT, list.filter(l => l.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 10B. EVIDENCE ARTIFACTS VAULT (EID)
// ─────────────────────────────────────────────────────────────────────────────
export interface EvidenceItem {
  id?: string;
  eid: string;
  projectId: string;
  stepId?: string; // Links to SID
  findingId?: string; // Links to FID
  title: string;
  evidenceType: 'terminal_output' | 'http_traffic' | 'code_snippet' | 'screenshot' | 'hash_proof' | 'log_file';
  content: string;
  images?: string[];
  notes?: string;
  order: number;
  createdAt?: any;
  updatedAt?: any;
}

export async function createEvidence(data: Omit<EvidenceItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }> {
  const id = `eid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const item: EvidenceItem = {
    id,
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  list.push(item);
  setLocalList(K_EVIDENCE, list);
  return { id };
}

export async function getEvidence(projectId: string): Promise<EvidenceItem[]> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE).filter(e => e.projectId === projectId);
  return list.sort((a, b) => {
    const eidA = (a.eid || '').toString();
    const eidB = (b.eid || '').toString();
    if (eidA && eidB) return eidA.localeCompare(eidB, undefined, { numeric: true });
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

export async function updateEvidence(id: string, data: Partial<EvidenceItem>): Promise<void> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  const updated = list.map(e => e.id === id ? { ...e, ...data, updatedAt: new Date().toISOString() } : e);
  setLocalList(K_EVIDENCE, updated);
}

export async function deleteEvidence(id: string): Promise<void> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  setLocalList(K_EVIDENCE, list.filter(e => e.id !== id));
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. BACKUP & RESTORE
// ─────────────────────────────────────────────────────────────────────────────
function redactSensitiveText(text?: string): string | undefined {
  if (!text) return text;
  return text
    .replace(/(password|passwd|pwd|secret|token|api_key|access_token|auth_token)\s*[:=]\s*['"]?([^\s'";]+)['"]?/gi, '$1=[REDACTED]')
    .replace(/(-p|--password)\s+([^\s]+)/gi, '$1 [REDACTED]')
    .replace(/(bearer\s+)[A-Za-z0-9_\-\.]{15,}/gi, '$1[REDACTED_TOKEN]');
}

export async function exportFullBackup(options: { redactSecrets?: boolean } = { redactSecrets: true }) {
  const shouldRedact = options.redactSecrets !== false;
  const [projects, tools, platforms, environments, phases, playbook] = await Promise.all([
    getProjects(),
    getTools(),
    getPlatforms(),
    getEnvironments(),
    getPhases(),
    getPlaybookEntries(),
  ]);

  const projectsWithData = await Promise.all(
    projects.map(async (p) => {
      const rawLoot = await getLoot(p.id!);
      const rawSteps = await getSteps(p.id!);
      const rawFindings = await getFindings(p.id!);
      const rawNotes = await getNotes(p.id!);
      const rawEvidence = await getEvidence(p.id!);

      const sanitizedLoot = shouldRedact
        ? rawLoot.map(l => ({
            ...l,
            secret: l.secret ? '[REDACTED_CREDENTIAL]' : l.secret,
            notes: redactSensitiveText(l.notes) || l.notes,
          }))
        : rawLoot;

      const sanitizedSteps = shouldRedact
        ? rawSteps.map(s => ({
            ...s,
            command: redactSensitiveText(s.command) || s.command,
            notes: redactSensitiveText(s.notes) || s.notes,
            rawOutput: redactSensitiveText(s.rawOutput) || s.rawOutput,
          }))
        : rawSteps;

      const sanitizedFindings = shouldRedact
        ? rawFindings.map(f => ({
            ...f,
            description: redactSensitiveText(f.description) || f.description,
          }))
        : rawFindings;

      const sanitizedNotes = shouldRedact
        ? rawNotes.map(n => ({
            ...n,
            content: redactSensitiveText(n.content) || n.content,
          }))
        : rawNotes;

      const sanitizedEvidence = shouldRedact
        ? rawEvidence.map(e => ({
            ...e,
            content: redactSensitiveText(e.content) || e.content,
            notes: redactSensitiveText(e.notes) || e.notes,
          }))
        : rawEvidence;

      return {
        ...p,
        steps: sanitizedSteps,
        toolSessions: await getToolSessions(p.id!),
        findings: sanitizedFindings,
        notes: sanitizedNotes,
        loot: sanitizedLoot,
        evidence: sanitizedEvidence,
      };
    })
  );

  return {
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    exportedBy: 'MCybTech Assessment Ledger',
    securityNotice: 'Notice: This backup contains assessment data and evidence logs. Store it safely.',
    data: {
      projects: projectsWithData,
      tools,
      platforms,
      environments,
      phases,
      playbook,
    },
  };
}

export async function restoreBackup(
  backupData: any,
  options: { mode: 'merge' | 'replace'; tagIpid: boolean }
): Promise<{ projectCount: number; toolCount: number }> {
  if (options.mode === 'replace') {
    await clearAllAccountData();
  }

  const projects = backupData?.data?.projects || backupData?.projects || [];
  const tools = backupData?.data?.tools || backupData?.tools || [];

  let projectCount = 0;
  let toolCount = 0;

  const existingProjects = await getProjects();
  let nextPidNum = existingProjects.length + 1;

  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    let assignedPid = p.pid;
    if (options.tagIpid) {
      assignedPid = 'IPID-' + String(i + 1).padStart(3, '0');
    } else if (options.mode === 'merge') {
      assignedPid = 'PID-' + String(nextPidNum++).padStart(3, '0');
    }

    const {
      steps = [],
      toolSessions = [],
      findings = [],
      notes = [],
      loot = [],
      evidence = [],
      id: _origId,
      ...projectData
    } = p;

    const res = await createProject({
      ...projectData,
      pid: assignedPid,
    });
    const newProjectId = res.id;
    projectCount++;

    for (const step of steps) {
      const { id: _sId, ...stepData } = step;
      await createStep({ ...stepData, projectId: newProjectId });
    }

    for (const finding of findings) {
      const { id: _fId, ...findingData } = finding;
      await createFinding({ ...findingData, projectId: newProjectId });
    }

    for (const item of loot) {
      const { id: _lId, ...lootData } = item;
      await createLoot({ ...lootData, projectId: newProjectId });
    }

    for (const note of notes) {
      const { id: _nId, ...noteData } = note;
      await createNote({ ...noteData, projectId: newProjectId });
    }

    for (const ev of evidence) {
      const { id: _eId, ...evData } = ev;
      await createEvidence({ ...evData, projectId: newProjectId });
    }
  }

  if (Array.isArray(tools) && tools.length > 0) {
    const existingTools = await getTools();
    const existingNames = new Set(existingTools.map(t => (t.name || '').toLowerCase()));
    let nextTidNum = existingTools.length + 1;

    for (const t of tools) {
      if (options.mode === 'merge' && existingNames.has((t.name || '').toLowerCase())) {
        continue;
      }
      const { id: _tId, ...toolData } = t;
      const tid = options.mode === 'merge' ? 'TID-' + String(nextTidNum++).padStart(3, '0') : t.tid;
      await createTool({ ...toolData, tid });
      toolCount++;
    }
  }

  const playbook = backupData?.data?.playbook || backupData?.playbook || [];
  if (Array.isArray(playbook) && playbook.length > 0) {
    const existingPlaybook = await getPlaybookEntries();
    const existingNames = new Set(existingPlaybook.map(p => (p.name || '').toLowerCase()));
    for (const pb of playbook) {
      if (options.mode === 'merge' && existingNames.has((pb.name || '').toLowerCase())) {
        continue;
      }
      const { id: _pId, ...pbData } = pb;
      await createPlaybookEntry(pbData);
    }
  }

  return { projectCount, toolCount };
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. USER PROFILE
// ─────────────────────────────────────────────────────────────────────────────
export type UserRoleTag = 'Student' | 'Practitioner' | 'Penetration Tester' | 'Bug Bounty Hunter' | 'Custom';

export interface UserProfile {
  displayName?: string;
  roleTag?: UserRoleTag;
  customRole?: string;
  bio?: string;
  updatedAt?: any;
}

export async function getUserProfile(): Promise<UserProfile> {
  try {
    const raw = vaultGetItem(getUserStorageKey(K_PROFILE));
    if (raw) return JSON.parse(raw);
    return {
      displayName: 'Trainee Analyst',
      roleTag: 'Student',
      bio: 'Authorized Lab Assessment Ledger Workspace',
    };
  } catch {
    return {
      displayName: 'Trainee Analyst',
      roleTag: 'Student',
    };
  }
}

export async function updateUserProfile(data: UserProfile): Promise<void> {
  vaultSetItem(getUserStorageKey(K_PROFILE), JSON.stringify(data));
}

export async function clearAllAccountData(): Promise<void> {
  setLocalList(K_PROJECTS, []);
  setLocalList(K_STEPS, []);
  setLocalList(K_FINDINGS, []);
  setLocalList(K_TOOL_SESSIONS, []);
  setLocalList(K_LOOT, []);
  setLocalList(K_NOTES, []);
  setLocalList(K_EVIDENCE, []);
  setLocalList(K_TOOLS, []);
  setLocalList(K_PLATFORMS, []);
  setLocalList(K_ENVIRONMENTS, []);
  setLocalList(K_PHASES, []);
  localStorage.removeItem('mcybtech_active_project_id');
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. ID SEQUENCE MANAGER FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────
export async function resequenceProjects(): Promise<void> {
  const projects = await getProjects();
  const updated = projects.map((p, i) => ({
    ...p,
    pid: 'PID-' + String(i + 1).padStart(3, '0'),
  }));
  setLocalList(K_PROJECTS, updated);
}

export async function updateProjectPid(id: string, newPid: string): Promise<void> {
  const projects = await getProjects();
  const updated = projects.map(p => p.id === id ? { ...p, pid: newPid.trim().toUpperCase() } : p);
  setLocalList(K_PROJECTS, updated);
}

export async function swapProjectIds(idA: string, pidA: string, idB: string, pidB: string): Promise<void> {
  const projects = await getProjects();
  const updated = projects.map(p => {
    if (p.id === idA) return { ...p, pid: pidB };
    if (p.id === idB) return { ...p, pid: pidA };
    return p;
  });
  setLocalList(K_PROJECTS, updated);
}

export async function resequenceTools(): Promise<void> {
  const tools = await getTools();
  const updated = tools.map((t, i) => ({
    ...t,
    tid: 'TID-' + String(i + 1).padStart(3, '0'),
  }));
  setLocalList(K_TOOLS, updated);
}

export async function updateToolTid(id: string, newTid: string): Promise<void> {
  const tools = await getTools();
  const updated = tools.map(t => t.id === id ? { ...t, tid: newTid.trim().toUpperCase() } : t);
  setLocalList(K_TOOLS, updated);
}

export async function swapToolTids(idA: string, tidA: string, idB: string, tidB: string): Promise<void> {
  const tools = await getTools();
  const updated = tools.map(t => {
    if (t.id === idA) return { ...t, tid: tidB };
    if (t.id === idB) return { ...t, tid: tidA };
    return t;
  });
  setLocalList(K_TOOLS, updated);
}

export async function resequenceSteps(projectId: string): Promise<void> {
  const allSteps = getLocalList<Step>(K_STEPS);
  const projSteps = allSteps.filter(s => s.projectId === projectId);
  const otherSteps = allSteps.filter(s => s.projectId !== projectId);

  const resequenced = projSteps.map((s, i) => ({
    ...s,
    sid: 'SID-' + String(i + 1).padStart(3, '0'),
    order: i + 1,
  }));

  setLocalList(K_STEPS, [...otherSteps, ...resequenced]);
}

export async function updateStepSid(stepId: string, newSid: string, newStepNumber?: number): Promise<void> {
  const list = getLocalList<Step>(K_STEPS);
  const updated = list.map(s => s.id === stepId ? {
    ...s,
    sid: newSid.trim().toUpperCase(),
    ...(newStepNumber !== undefined ? { order: newStepNumber } : {}),
  } : s);
  setLocalList(K_STEPS, updated);
}

export async function swapStepSids(idA: string, sidA: string, idB: string, sidB: string): Promise<void> {
  const list = getLocalList<Step>(K_STEPS);
  const stepA = list.find(s => s.id === idA);
  const stepB = list.find(s => s.id === idB);
  if (!stepA || !stepB) return;

  const updated = list.map(s => {
    if (s.id === idA) return { ...s, sid: sidB };
    if (s.id === idB) return { ...s, sid: sidA };
    return s;
  });
  setLocalList(K_STEPS, updated);
}

export async function getAllEvidence(): Promise<EvidenceItem[]> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  return list.sort((a, b) => {
    const eidA = (a.eid || '').toString();
    const eidB = (b.eid || '').toString();
    if (eidA && eidB) return eidA.localeCompare(eidB, undefined, { numeric: true });
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

export async function updateEvidenceEid(id: string, newEid: string, newOrder?: number): Promise<void> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  const updated = list.map(e => e.id === id ? {
    ...e,
    eid: newEid.trim().toUpperCase(),
    ...(newOrder !== undefined ? { order: newOrder } : {}),
    updatedAt: new Date().toISOString(),
  } : e);
  setLocalList(K_EVIDENCE, updated);
}

export async function swapEvidenceEids(idA: string, eidA: string, idB: string, eidB: string): Promise<void> {
  const list = getLocalList<EvidenceItem>(K_EVIDENCE);
  const updated = list.map(e => {
    if (e.id === idA) return { ...e, eid: eidB, updatedAt: new Date().toISOString() };
    if (e.id === idB) return { ...e, eid: eidA, updatedAt: new Date().toISOString() };
    return e;
  });
  setLocalList(K_EVIDENCE, updated);
}

export async function resequenceEvidence(projectId?: string): Promise<void> {
  const allEvidence = getLocalList<EvidenceItem>(K_EVIDENCE);
  const targetEvidence = projectId ? allEvidence.filter(e => e.projectId === projectId) : allEvidence;
  const remaining = projectId ? allEvidence.filter(e => e.projectId !== projectId) : [];

  const resequenced = targetEvidence.map((e, i) => ({
    ...e,
    eid: 'EID-' + String(i + 1).padStart(3, '0'),
    order: i + 1,
    updatedAt: new Date().toISOString(),
  }));

  setLocalList(K_EVIDENCE, [...remaining, ...resequenced]);
}

export async function generateSafePid(): Promise<string> {
  const projects = await getProjects();
  const existingNums = new Set<number>();
  for (const p of projects) {
    if (p.pid) {
      const match = p.pid.match(/PID-(\d+)/i);
      if (match) {
        existingNums.add(parseInt(match[1], 10));
      }
    }
  }
  let nextNum = 1;
  while (existingNums.has(nextNum)) {
    nextNum++;
  }
  return `PID-${String(nextNum).padStart(3, '0')}`;
}

export async function generateSafeEid(projectId: string): Promise<string> {
  const evList = await getEvidence(projectId);
  const existingNums = new Set<number>();
  for (const e of evList) {
    if (e.eid) {
      const match = e.eid.match(/EID-(\d+)/i);
      if (match) {
        existingNums.add(parseInt(match[1], 10));
      }
    }
  }
  let nextNum = 1;
  while (existingNums.has(nextNum)) {
    nextNum++;
  }
  return `EID-${String(nextNum).padStart(3, '0')}`;
}

export async function generateSafeSid(projectId: string): Promise<string> {
  const steps = await getSteps(projectId);
  const existingNums = new Set<number>();
  for (const s of steps) {
    if (s.sid) {
      const match = s.sid.match(/SID-(\d+)/i);
      if (match) {
        existingNums.add(parseInt(match[1], 10));
      }
    }
  }
  let nextNum = 1;
  while (existingNums.has(nextNum)) {
    nextNum++;
  }
  return `SID-${String(nextNum).padStart(3, '0')}`;
}

export async function generateSafeTid(): Promise<string> {
  const tools = await getTools();
  const existingNums = new Set<number>();
  for (const t of tools) {
    if (t.tid) {
      const match = t.tid.match(/TID-(\d+)/i);
      if (match) {
        existingNums.add(parseInt(match[1], 10));
      }
    }
  }
  let nextNum = 1;
  while (existingNums.has(nextNum)) {
    nextNum++;
  }
  return `TID-${String(nextNum).padStart(3, '0')}`;
}
