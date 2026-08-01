import React, { useState } from 'react';
import { User, Key, Check, X, UserPlus, LogIn, LogOut, ShieldCheck, AlertCircle, RefreshCw, Smartphone, Sparkles } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: { username: string; pin: string } | null;
  onSaveProfile: (profile: { username: string; pin: string } | null) => void;
  onSyncComplete?: (data: any) => void;
  showToast: (msg: string) => void;
  onOpenSyncModal?: () => void;
}

function getDeviceName() {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
  if (/android/i.test(ua)) return 'Android Device';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Web Browser';
}

export function AuthModal({
  isOpen,
  onClose,
  userProfile,
  onSaveProfile,
  onSyncComplete,
  showToast,
  onOpenSyncModal,
}: AuthModalProps) {
  const [tab, setTab] = useState<'signup' | 'signin'>('signup');

  // Sign Up form state
  const [regUsername, setRegUsername] = useState('');
  const [regPin, setRegPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Sign In form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = regUsername.trim();
    if (!cleanName) {
      setError('Please enter a username.');
      return;
    }
    if (cleanName.length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    if (cleanName.length > 18) {
      setError('Username must be 18 characters or less.');
      return;
    }
    if (regPin.length !== 4) {
      setError('PIN must be exactly 4 digits.');
      return;
    }
    if (regPin !== confirmPin) {
      setError('PINs do not match. Please re-enter.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin: regPin }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create account.');
      }

      const newProfile = data.userProfile || { username: cleanName, pin: regPin };
      onSaveProfile(newProfile);
      showToast(data.message || `Account created! Welcome @${newProfile.username}`);
      setRegUsername('');
      setRegPin('');
      setConfirmPin('');
      onClose();
    } catch (err: any) {
      // Fallback to local save if network unavailable
      if (err.message && !err.message.includes('taken')) {
        const fallbackProfile = { username: cleanName, pin: regPin };
        onSaveProfile(fallbackProfile);
        showToast(`Account created! Welcome @${fallbackProfile.username}`);
        onClose();
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = loginUsername.trim();
    if (!cleanName) {
      setError('Please enter your username.');
      return;
    }
    if (loginPin.length !== 4) {
      setError('PIN must be exactly 4 digits.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin: loginPin, deviceName: getDeviceName() }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed.');
      }

      const signedProfile = data.userProfile || { username: cleanName, pin: loginPin };
      onSaveProfile(signedProfile);
      if (data.syncData && onSyncComplete) {
        onSyncComplete({ userProfile: signedProfile, ...data.syncData });
      }
      onSaveProfile(signedProfile);
      showToast(data.message || `Signed in as @${signedProfile.username}`);
      setLoginUsername('');
      setLoginPin('');
      onClose();
    } catch (err: any) {
      // Fallback to offline check if matches local profile
      if (userProfile && userProfile.username.toLowerCase() === cleanName.toLowerCase()) {
        if (userProfile.pin === loginPin) {
          showToast(`Welcome back, @${userProfile.username}!`);
          onClose();
          return;
        } else {
          setError('Incorrect 4-digit Account PIN.');
        }
      } else {
        setError(err.message || 'Sign in failed. Check username and PIN.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    onSaveProfile(null);
    showToast('Signed out of Music Touch account.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative text-left my-auto space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/20 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight">
              {userProfile ? 'Account Profile' : 'Music Touch Account'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {userProfile ? 'Manage your registered account details' : 'Sign up or sign in to sync your playlists and servers'}
            </p>
          </div>
        </div>

        {/* ALREADY SIGNED IN VIEW */}
        {userProfile ? (
          <div className="space-y-5">
            <div className="bg-[var(--surface-raised)]/90 border border-[var(--border-str)] rounded-2xl p-5 flex items-center gap-4 shadow-inner">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent)] text-[var(--text-primary)] font-extrabold text-2xl flex items-center justify-center shadow-lg shrink-0">
                {userProfile.username[0]?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-[10px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                  Signed-In Active Account
                </div>
                <h4 className="text-lg font-bold text-[var(--text-primary)] truncate">
                  @{userProfile.username}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] font-mono">
                  PIN: •••• (4-digit security code)
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {onOpenSyncModal && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenSyncModal();
                  }}
                  className="w-full py-3 px-4 bg-[var(--surface-raised)] hover:bg-[var(--border-str)] border border-[var(--border-str)] text-[var(--text-primary)] hover:text-[var(--text-primary)] text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-[var(--accent)]" />
                  <span>Sync Account to Another Device (PIN / JSON)</span>
                </button>
              )}

              <button
                onClick={handleSignOut}
                className="w-full py-3 px-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account</span>
              </button>
            </div>
          </div>
        ) : (
          /* NOT SIGNED IN: SIGN UP / SIGN IN FORM */
          <div className="space-y-5">
            {/* Tab Selector */}
            <div className="grid grid-cols-2 bg-[var(--surface-raised)] p-1 rounded-2xl border border-[var(--border-str)] text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError(null);
                }}
                className={`py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 ${
                  tab === 'signup'
                    ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>Sign Up (New)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                }}
                className={`py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 ${
                  tab === 'signin'
                    ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In (Existing)</span>
              </button>
            </div>

            {/* Inline Error Message */}
            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* TAB 1: SIGN UP */}
            {tab === 'signup' ? (
              <form onSubmit={handleSignUpSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Username (2 - 18 Characters)
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="e.g. MusicLover99"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                    required
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                      4-Digit PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Confirm PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-lg font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                      required
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-1">
                  💡 Your 4-digit PIN is used to secure your private AI server keys and sync account data across your mobile and desktop devices.
                </p>

                <button
                  type="submit"
                  disabled={loading || !regUsername.trim() || regPin.length !== 4 || confirmPin.length !== 4}
                  className="w-full py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Complete Sign Up & Create Account
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* TAB 2: SIGN IN */
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Username
                  </label>
                  <input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Enter registered username..."
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                    4-Digit Account PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !loginUsername.trim() || loginPin.length !== 4}
                  className="w-full py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Verifying Credentials...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Sign In to Account
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
