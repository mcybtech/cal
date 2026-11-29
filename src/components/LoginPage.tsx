import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Eye, EyeOff, LogIn, UserPlus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  hasAcceptedTerms,
  acceptTerms,
  hasLocalAccount,
  getLocalAccount,
  createLocalAccount,
} from '../services/localAuth';
import TermsAgreementModal from './TermsAgreementModal';
import MCybTechLogo from './MCybTechLogo';

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function LoginPage() {
  const { signIn, lockedOut, lockoutRemainingMs, emergencyReset } = useAuth();

  const [termsAccepted, setTermsAccepted] = useState(hasAcceptedTerms);
  const [accountExists, setAccountExists] = useState(hasLocalAccount);
  const [mode, setMode] = useState<'signin' | 'create'>(() => hasLocalAccount() ? 'signin' : 'create');

  // Form State — always start completely blank on mount and sign out
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Reset modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode, termsAccepted]);

  const handleTermsAccept = () => {
    acceptTerms();
    setTermsAccepted(true);
    setMode('create');
    setUserId('');
    setPassword('');
    setConfirmPassword('');
  };

  if (!termsAccepted) {
    return <TermsAgreementModal onAccept={handleTermsAccept} />;
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanId = userId.trim();
    if (!cleanId || cleanId.length < 2) {
      setError('User ID must be at least 2 characters long.');
      return;
    }

    if (password.length < 7 || password.length > 12) {
      setError('Password must be between 7 and 12 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Verify and re-enter.');
      return;
    }

    setLoading(true);
    try {
      await createLocalAccount(cleanId, password);
      setAccountExists(true);
      setSuccessMsg('Account created successfully. Sign in to continue.');
      setMode('signin');
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to create local account.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (lockedOut || loading) return;
    setError('');
    setSuccessMsg('');

    const cleanId = userId.trim();
    if (!cleanId) {
      setError('User ID is required.');
      return;
    }

    if (!password) {
      setError('Password is required.');
      return;
    }

    setLoading(true);
    try {
      await signIn(cleanId, password);
    } catch (err: any) {
      if (err.message === 'ACCESS_RESTRICTED') {
        setError('ACCESS_RESTRICTED');
      } else {
        setError('Invalid User ID or password.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleResetConfirm() {
    if (resetConfirmText === 'RESET ALL DATA') {
      emergencyReset();
    }
  }

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6 relative overflow-hidden select-none"
      style={{ background: '#0b101b' }}
    >
      <div className="relative z-10 w-full max-w-[420px] mx-auto flex flex-col items-center">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <MCybTechLogo size={48} variant="full" forceTheme="dark" />

          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-3 whitespace-nowrap">
            Cybersecurity Assessment Ledger
          </h1>

          <p className="text-xs font-mono text-slate-400 mt-1">
            Version 1.0
          </p>
        </div>

        {/* Success Message */}
        {successMsg && (
          <div className="w-full max-w-[340px] mb-4 p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Lockout Display — Compact Professional Badge */}
        {(lockedOut || error === 'ACCESS_RESTRICTED') && (
          <div className="w-full max-w-[340px] mb-3.5 p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-center justify-between text-xs animate-fade-in">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-medium">Access locked</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 font-mono font-bold text-xs border border-rose-500/30">
                ⏱ {formatCountdown(lockoutRemainingMs)}
              </span>
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="text-[10px] text-slate-400 hover:text-rose-300 underline transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && error !== 'ACCESS_RESTRICTED' && (
          <div className="w-full max-w-[340px] mb-4 p-2.5 rounded-xl border border-red-500/40 bg-red-950/60 text-center">
            <p className="text-red-400 text-xs font-medium">{error}</p>
          </div>
        )}

        {/* Form Container */}
        <div className="w-full max-w-[340px]">
          {mode === 'create' ? (
            <form onSubmit={handleCreateAccount} noValidate className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  User ID
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                    placeholder="Enter User ID"
                    maxLength={32}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm text-white placeholder-slate-500
                               border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent
                               transition-all duration-150"
                    style={{ background: '#121826' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Password <span className="text-[11px] text-slate-400">(7 to 12 chars)</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    maxLength={12}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl text-sm text-white placeholder-slate-500
                               border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent
                               transition-all duration-150"
                    style={{ background: '#121826' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    maxLength={12}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm text-white placeholder-slate-500
                               border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent
                               transition-all duration-150"
                    style={{ background: '#121826' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl font-bold text-sm text-white bg-[#0066FF] hover:bg-blue-600 
                           transition-all shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'Creating...' : 'Create Account'}</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setError(''); setPassword(''); setConfirmPassword(''); }}
                  className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
                >
                  Already have an account? Sign In
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignIn} noValidate className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  User ID
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                    placeholder="Enter your User ID"
                    disabled={lockedOut || loading}
                    maxLength={32}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm text-white placeholder-slate-500
                               border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent
                               transition-all duration-150 disabled:opacity-50"
                    style={{ background: '#121826' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={lockedOut || loading}
                    maxLength={12}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl text-sm text-white placeholder-slate-500
                               border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent
                               transition-all duration-150 disabled:opacity-50"
                    style={{ background: '#121826' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={lockedOut || loading}
                className="w-full py-2.5 rounded-xl font-bold text-sm text-white bg-[#0066FF] hover:bg-blue-600 
                           transition-all shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              </button>

              {!accountExists && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setMode('create'); setError(''); setPassword(''); setConfirmPassword(''); }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
                  >
                    New user? Create account
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Bottom-right brand watermark */}
      <div className="fixed bottom-5 right-6 opacity-35 hover:opacity-75 transition-opacity duration-200 pointer-events-none select-none z-20">
        <MCybTechLogo size={26} variant="full" forceTheme="dark" />
      </div>

      {/* Reset Application Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#0e1422] border border-[#1e2638] rounded-xl shadow-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Reset Application Data</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently erase all local assessment records and accounts.
            </p>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1.5">
                Type <span className="font-mono font-bold text-white">RESET ALL DATA</span> to confirm:
              </label>
              <input
                type="text"
                value={resetConfirmText}
                onChange={e => setResetConfirmText(e.target.value)}
                placeholder="RESET ALL DATA"
                autoComplete="off"
                spellCheck={false}
                className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-slate-600
                           border border-slate-700/80 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                style={{ background: '#121826' }}
              />
            </div>
            <div className="flex items-center gap-2 justify-end pt-1">
              <button
                type="button"
                onClick={() => { setShowResetModal(false); setResetConfirmText(''); }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white border border-slate-700 hover:border-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                disabled={resetConfirmText !== 'RESET ALL DATA'}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Erase &amp; Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
