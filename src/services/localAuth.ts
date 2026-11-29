/**
 * MCybTech CAL — Local Authentication & Session Service
 *
 * Implements offline single-operator access control:
 * - Local password hashing using Web Crypto API (SHA-256 with random salt)
 * - Session state management and event dispatching
 * - Failed attempt tracking and progressive lockout timer ladder
 * - Emergency database wipe utility during active lockout
 */

import { vaultGetItem, vaultSetItem, vaultRemoveItem, vaultEncrypt, vaultDecrypt } from '../utils/storageVault';
import { invalidateUserStorageCache } from '../database/db';

const K_TERMS_ACCEPTED = 'mcybtech_terms_accepted';
const K_USER_ACCOUNT = 'mcybtech_user_account';
const K_ACTIVE_SESSION = 'mcybtech_active_session';
const K_LOCKOUT_STATE = '_mcyb_sec_state';
const K_LOCKOUT_SEQ = '_mcyb_sec_seq';

const MASK_BYTE = 0x5a;

export interface LocalAccount {
  userId: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface ActiveSession {
  userId: string;
  displayName: string;
  loggedInAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Local password hashing (Web Crypto API)
// ─────────────────────────────────────────────────────────────────────────────
async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}:mcybtech_v1`);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  window.crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ─────────────────────────────────────────────────────────────────────────────
// Terms & Agreement State
// ─────────────────────────────────────────────────────────────────────────────
export function hasAcceptedTerms(): boolean {
  try {
    return localStorage.getItem(K_TERMS_ACCEPTED) === 'true';
  } catch {
    return false;
  }
}

export function acceptTerms(): void {
  try {
    localStorage.setItem(K_TERMS_ACCEPTED, 'true');
  } catch {}
}

// ─────────────────────────────────────────────────────────────────────────────
// Account Existence & Creation
// ─────────────────────────────────────────────────────────────────────────────
export function hasLocalAccount(): boolean {
  try {
    const raw = vaultGetItem(K_USER_ACCOUNT);
    return raw !== null && raw.length > 0;
  } catch {
    return false;
  }
}

export function getLocalAccount(): LocalAccount | null {
  try {
    const raw = vaultGetItem(K_USER_ACCOUNT);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function createLocalAccount(userId: string, password: string): Promise<void> {
  const cleanId = userId.trim();
  if (!cleanId || cleanId.length < 2) {
    throw new Error('User ID must be at least 2 characters.');
  }
  if (!password || password.length < 7 || password.length > 12) {
    throw new Error('Password must be between 7 and 12 characters.');
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);

  const account: LocalAccount = {
    userId: cleanId,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  vaultSetItem(K_USER_ACCOUNT, JSON.stringify(account));
}

// ─────────────────────────────────────────────────────────────────────────────
// Credential Update (Settings)
// ─────────────────────────────────────────────────────────────────────────────
export async function updateLocalCredentials(
  currentPassword: string,
  newUserId?: string,
  newPassword?: string
): Promise<void> {
  const account = getLocalAccount();
  if (!account) {
    throw new Error('No local account found.');
  }

  const currentHash = await hashPassword(currentPassword, account.salt);
  if (currentHash !== account.passwordHash) {
    throw new Error('Current password incorrect. Verification failed.');
  }

  const updatedId = newUserId && newUserId.trim() ? newUserId.trim() : account.userId;
  let updatedSalt = account.salt;
  let updatedHash = account.passwordHash;

  if (newPassword) {
    if (newPassword.length < 7 || newPassword.length > 12) {
      throw new Error('New password must be between 7 and 12 characters.');
    }
    updatedSalt = generateSalt();
    updatedHash = await hashPassword(newPassword, updatedSalt);
  }

  const updatedAccount: LocalAccount = {
    userId: updatedId,
    passwordHash: updatedHash,
    salt: updatedSalt,
    createdAt: account.createdAt,
  };

  vaultSetItem(K_USER_ACCOUNT, JSON.stringify(updatedAccount));

  const currentSession = getActiveSession();
  if (currentSession) {
    currentSession.userId = updatedId;
    currentSession.displayName = updatedId;
    try {
      sessionStorage.setItem(K_ACTIVE_SESSION, vaultEncrypt(JSON.stringify(currentSession)));
    } catch {}
  }
  invalidateUserStorageCache();
}

// ─────────────────────────────────────────────────────────────────────────────
// 9-Stage Progressive Lockout Ladder
// Stage 0: 4 fails → 5 min    Stage 1: 3 fails → 10 min
// Stage 2: 3 fails → 15 min   Stage 3: 3 fails → 30 min
// Stage 4: 3 fails → 1 hour   Stage 5: 3 fails → 6 hours
// Stage 6: 3 fails → 12 hours Stage 7: 3 fails → 24 hours
// Stage 8+: 3 fails → 48 hours (max cap, never permanent)
// ─────────────────────────────────────────────────────────────────────────────
const LOCKOUT_LADDER = [
  { maxFails: 4, durationMs: 5 * 60 * 1000 },        // Stage 0: 5 min
  { maxFails: 3, durationMs: 10 * 60 * 1000 },       // Stage 1: 10 min
  { maxFails: 3, durationMs: 15 * 60 * 1000 },       // Stage 2: 15 min
  { maxFails: 3, durationMs: 30 * 60 * 1000 },       // Stage 3: 30 min
  { maxFails: 3, durationMs: 60 * 60 * 1000 },       // Stage 4: 1 hour
  { maxFails: 3, durationMs: 6 * 60 * 60 * 1000 },   // Stage 5: 6 hours
  { maxFails: 3, durationMs: 12 * 60 * 60 * 1000 },  // Stage 6: 12 hours
  { maxFails: 3, durationMs: 24 * 60 * 60 * 1000 },  // Stage 7: 24 hours
  { maxFails: 3, durationMs: 48 * 60 * 60 * 1000 },  // Stage 8: 48 hours (cap)
];

function _encLock(u: number, c: number): string {
  const raw = `${u}#${c}`;
  let res = '';
  for (let i = 0; i < raw.length; i++) {
    res += String.fromCharCode(raw.charCodeAt(i) ^ MASK_BYTE);
  }
  return btoa(res);
}

function _decLock(b64: string | null): { u: number; c: number } | null {
  if (!b64) return null;
  try {
    const raw = atob(b64);
    let str = '';
    for (let i = 0; i < raw.length; i++) {
      str += String.fromCharCode(raw.charCodeAt(i) ^ MASK_BYTE);
    }
    const [uStr, cStr] = str.split('#');
    const u = Number(uStr);
    const c = Number(cStr);
    if (!Number.isFinite(u) || !Number.isFinite(c)) return null;
    return { u, c };
  } catch {
    return null;
  }
}

export function isLockedOut(): boolean {
  try {
    const data = _decLock(localStorage.getItem(K_LOCKOUT_STATE));
    return data ? Date.now() < data.u : false;
  } catch {
    return false;
  }
}

export function getLockoutRemainingMs(): number {
  try {
    const data = _decLock(localStorage.getItem(K_LOCKOUT_STATE));
    if (!data) return 0;
    const remaining = data.u - Date.now();
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

export function getLockoutStage(): number {
  try {
    const data = _decLock(localStorage.getItem(K_LOCKOUT_STATE));
    return data ? data.c : 0;
  } catch {
    return 0;
  }
}

function recordFailedAttempt(): void {
  try {
    const seqRaw = localStorage.getItem(K_LOCKOUT_SEQ);
    const currentSeq = seqRaw ? Number(atob(seqRaw)) ^ MASK_BYTE : 0;
    const newSeq = currentSeq + 1;
    localStorage.setItem(K_LOCKOUT_SEQ, btoa(String(newSeq ^ MASK_BYTE)));

    const lockData = _decLock(localStorage.getItem(K_LOCKOUT_STATE)) || { u: 0, c: 0 };
    const stageIdx = Math.min(lockData.c, LOCKOUT_LADDER.length - 1);
    const stage = LOCKOUT_LADDER[stageIdx];

    if (newSeq >= stage.maxFails) {
      const lockedUntil = Date.now() + stage.durationMs;
      const nextStage = lockData.c + 1;

      localStorage.setItem(K_LOCKOUT_STATE, _encLock(lockedUntil, nextStage));
      localStorage.setItem(K_LOCKOUT_SEQ, btoa(String(0 ^ MASK_BYTE)));
    }
  } catch {}
}

function clearFailedAttempts(): void {
  try {
    localStorage.removeItem(K_LOCKOUT_SEQ);
    localStorage.removeItem(K_LOCKOUT_STATE);
  } catch {}
}

export function emergencyFactoryReset(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) keysToRemove.push(key);
    }
    for (const key of keysToRemove) {
      if (
        key.startsWith('mcybtech_') ||
        key.startsWith('_mcyb_') ||
        key.startsWith('mcybtech_desktop_')
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {}
}

// ─────────────────────────────────────────────────────────────────────────────
// Sign In & Sign Out
// ─────────────────────────────────────────────────────────────────────────────
const sessionListeners: ((session: ActiveSession | null) => void)[] = [];

export function getActiveSession(): ActiveSession | null {
  try {
    const raw = sessionStorage.getItem(K_ACTIVE_SESSION);
    if (!raw) return null;
    const dec = vaultDecrypt(raw);
    return dec ? JSON.parse(dec) : null;
  } catch {
    return null;
  }
}

export async function localSignIn(userId: string, password: string): Promise<ActiveSession> {
  if (isLockedOut()) {
    throw new Error('ACCESS_RESTRICTED');
  }

  const account = getLocalAccount();
  if (!account) {
    throw new Error('NO_ACCOUNT_FOUND');
  }

  const cleanInputId = userId.trim().toLowerCase();
  const storedId = account.userId.trim().toLowerCase();

  if (cleanInputId !== storedId) {
    recordFailedAttempt();
    throw new Error('INVALID_CREDENTIALS');
  }

  const computedHash = await hashPassword(password, account.salt);
  if (computedHash !== account.passwordHash) {
    recordFailedAttempt();
    throw new Error('INVALID_CREDENTIALS');
  }

  clearFailedAttempts();

  const session: ActiveSession = {
    userId: account.userId,
    displayName: account.userId,
    loggedInAt: new Date().toISOString(),
  };

  try {
    sessionStorage.setItem(K_ACTIVE_SESSION, vaultEncrypt(JSON.stringify(session)));
    localStorage.removeItem(K_ACTIVE_SESSION);
  } catch {}

  invalidateUserStorageCache();
  sessionListeners.forEach(cb => cb(session));
  return session;
}

export function localSignOut(): void {
  try {
    sessionStorage.removeItem(K_ACTIVE_SESSION);
    localStorage.removeItem(K_ACTIVE_SESSION);
  } catch {}
  invalidateUserStorageCache();
  sessionListeners.forEach(cb => cb(null));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    try {
      sessionStorage.removeItem(K_ACTIVE_SESSION);
      localStorage.removeItem(K_ACTIVE_SESSION);
    } catch {}
  });
}

export function onSessionChange(callback: (session: ActiveSession | null) => void) {
  sessionListeners.push(callback);
  callback(getActiveSession());
  return () => {
    const idx = sessionListeners.indexOf(callback);
    if (idx !== -1) sessionListeners.splice(idx, 1);
  };
}
