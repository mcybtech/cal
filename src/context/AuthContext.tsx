import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onSessionChange,
  localSignIn,
  localSignOut,
  isLockedOut,
  getLockoutRemainingMs,
  emergencyFactoryReset,
  type ActiveSession,
} from '../services/localAuth';
import { getUserProfile, type UserProfile } from '../database/db';

export interface AppUser {
  uid: string;
  email?: string;
  displayName: string;
}

interface AuthContextType {
  user: AppUser | null;
  profile: UserProfile | null;
  loading: boolean;
  lockedOut: boolean;
  lockoutRemainingMs: number;
  signIn: (userId: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  emergencyReset: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lockedOut, setLockedOut] = useState(false);
  const [lockoutRemainingMs, setLockoutRemainingMs] = useState(0);

  const loadUserProfile = useCallback(async () => {
    try {
      const p = await getUserProfile();
      setProfile(p);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onSessionChange((session: ActiveSession | null) => {
      if (session) {
        setUser({
          uid: session.userId,
          displayName: session.displayName || session.userId,
        });
        loadUserProfile();
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    setLockedOut(isLockedOut());
    setLockoutRemainingMs(getLockoutRemainingMs());

    return unsubscribe;
  }, [loadUserProfile]);

  // Poll lockout state every second for smooth countdown
  useEffect(() => {
    if (!lockedOut) return;
    const interval = setInterval(() => {
      const remaining = getLockoutRemainingMs();
      setLockoutRemainingMs(remaining);
      if (remaining <= 0) {
        setLockedOut(false);
        setLockoutRemainingMs(0);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lockedOut]);

  const signIn = useCallback(async (userId: string, password: string) => {
    if (isLockedOut()) {
      setLockedOut(true);
      setLockoutRemainingMs(getLockoutRemainingMs());
      throw new Error('ACCESS_RESTRICTED');
    }
    try {
      await localSignIn(userId, password);
      await loadUserProfile();
    } catch (err: any) {
      if (isLockedOut()) {
        setLockedOut(true);
        setLockoutRemainingMs(getLockoutRemainingMs());
      }
      throw err;
    }
  }, [loadUserProfile]);

  const signOut = useCallback(async () => {
    localSignOut();
    setUser(null);
    setProfile(null);
    try {
      sessionStorage.clear();
    } catch {}
  }, []);

  const emergencyReset = useCallback(() => {
    emergencyFactoryReset();
    window.location.reload();
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, lockedOut, lockoutRemainingMs, signIn, signOut, refreshProfile: loadUserProfile, emergencyReset }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
