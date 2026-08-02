import React, { useState, useEffect } from 'react';
import { Server, Lock, Key, Check, AlertCircle, Sparkles, User, Globe, Save, RefreshCw, Send, Clock, CheckCircle2, XCircle, ArrowRight, Copy } from 'lucide-react';

interface PrivateServerViewProps {
  userProfile?: { username: string; pin: string } | null;
  onSaveProfile?: (profile: { username: string; pin: string }) => void;
  userAiConfig?: { provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string } | null;
  onSaveAiConfig?: (config: { provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string }) => void;
  showToast?: (msg: string) => void;
}

export interface UserServerRequestItem {
  id: string;
  username: string;
  requestedAddress: string;
  userNotes?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Rejected';
  adminNotes?: string;
  assignedAddress?: string;
  createdAt: number;
  updatedAt: number;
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

export function PrivateServerView({
  userProfile = null,
  onSaveProfile = () => {},
  userAiConfig = null,
  onSaveAiConfig = () => {},
  showToast = () => {},
}: PrivateServerViewProps) {
  // Session unlock state - automatically unlock if userProfile is present
  const [isUnlocked, setIsUnlocked] = useState(() => !!userProfile);
  const [authPinInput, setAuthPinInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile?.username) {
      setIsUnlocked(true);
    }
  }, [userProfile?.username]);

  // New account & login state
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [showSwitchAuth, setShowSwitchAuth] = useState(false);

  const [regUsername, setRegUsername] = useState('');
  const [regPin, setRegPin] = useState('');

  // AI Config form state
  const [provider, setProvider] = useState(userAiConfig?.provider || 'NVIDIA NIM');
  const [baseUrl, setBaseUrl] = useState(userAiConfig?.baseUrl || 'https://integrate.api.nvidia.com/v1');
  const [model, setModel] = useState(userAiConfig?.model || 'z-ai/glm-5.2');
  const [apiKey, setApiKey] = useState(userAiConfig?.apiKey || '');
  const [customDns, setCustomDns] = useState(userAiConfig?.customDns || '');

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // User Server / Web Address Request State
  const [namePref, setNamePref] = useState('');
  const [reqNotesInput, setReqNotesInput] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [userRequestStatus, setUserRequestStatus] = useState<UserServerRequestItem | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Address Availability state
  const [availability, setAvailability] = useState<{
    checking: boolean;
    available?: boolean;
    message?: string;
    formattedAddress?: string;
  } | null>(null);

  // Dynamic pricing
  const [localPrice, setLocalPrice] = useState('₹150');
  const [localFuturePrice, setLocalFuturePrice] = useState('₹300');
  
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') {
        setLocalPrice('₹150');
        setLocalFuturePrice('₹300');
      } else if (tz.startsWith('Europe/')) {
        setLocalPrice('€1.70');
        setLocalFuturePrice('€3.40');
      } else if (tz.startsWith('America/')) {
        setLocalPrice('$1.80');
        setLocalFuturePrice('$3.60');
      } else {
        setLocalPrice('₹150 (~$1.80 USD)');
        setLocalFuturePrice('₹300 (~$3.60 USD)');
      }
    } catch(e) {}
  }, []);

  // Clean slug helper
  const cleanSlug = namePref
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^musictouch\./, '')
    .replace(/\.onrender\.com$/, '')
    .replace(/[^a-z0-9-]/g, '');

  const liveFormattedAddress = cleanSlug ? `musictouch.${cleanSlug}.onrender.com` : 'musictouch.<yourname>.onrender.com';

  // Fetch status on mount or userProfile change + auto polling every 4s
  const fetchUserStatus = async () => {
    if (!userProfile?.username) return;
    setLoadingStatus(true);
    try {
      const res = await fetch(`/api/user/status?username=${encodeURIComponent(userProfile.username)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.request) {
          setUserRequestStatus(data.request);
          // If user already requested an address, prefill input if empty
          if (data.request.requestedAddress && !namePref) {
            const extracted = data.request.requestedAddress
              .replace(/^musictouch\./, '')
              .replace(/\.onrender\.com$/, '');
            setNamePref(extracted);
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch user status:", err);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchUserStatus();
    if (!userProfile?.username) return;

    const timer = setInterval(() => {
      fetchUserStatus();
    }, 4000);

    return () => clearInterval(timer);
  }, [userProfile?.username]);

  // Check name preference availability in real-time
  useEffect(() => {
    if (!cleanSlug) {
      setAvailability(null);
      return;
    }

    setAvailability({ checking: true });
    const delayTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/user/check-address-availability?namePreference=${encodeURIComponent(cleanSlug)}&username=${encodeURIComponent(userProfile?.username || '')}`);
        if (res.ok) {
          const data = await res.json();
          setAvailability({
            checking: false,
            available: data.available,
            message: data.message,
            formattedAddress: data.formattedAddress,
          });
        }
      } catch (err) {
        setAvailability(null);
      }
    }, 350);

    return () => clearTimeout(delayTimer);
  }, [cleanSlug, userProfile?.username]);

  const handleSubmitServerRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.username) {
      showToast('Please sign in or create an account first.');
      return;
    }
    if (!cleanSlug) {
      showToast('Please enter a valid name preference (e.g. shadow, chill, myapp).');
      return;
    }
    if (availability && availability.available === false) {
      showToast(availability.message || 'This web address is already taken or applied for.');
      return;
    }

    setSubmittingReq(true);
    try {
      const res = await fetch('/api/user/server-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userProfile.username,
          namePreference: cleanSlug,
          userNotes: reqNotesInput.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit request');
      }

      setUserRequestStatus(data.request);
      showToast(data.message || `Web address request "${liveFormattedAddress}" submitted!`);
      setReqNotesInput('');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  // Handle Provider preset selection
  const handleSelectProviderPreset = (selectedProvider: string) => {
    setProvider(selectedProvider);
    if (selectedProvider === 'NVIDIA NIM') {
      setBaseUrl('https://integrate.api.nvidia.com/v1');
      setModel('z-ai/glm-5.2');
    } else if (selectedProvider === 'OpenAI') {
      setBaseUrl('https://api.openai.com/v1');
      setModel('gpt-4o-mini');
    } else if (selectedProvider === 'Gemini') {
      setBaseUrl('https://generativelanguage.googleapis.com/v1beta');
      setModel('gemini-2.5-flash');
    } else {
      setBaseUrl('');
      setModel('');
    }
  };

  const handleLoginAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginUsername.trim();
    if (!cleanName) {
      showToast('Username is required.');
      return;
    }
    if (loginPin.length !== 4) {
      showToast('PIN must be exactly 4 digits.');
      return;
    }

    setLoginSubmitting(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin: loginPin, deviceName: getDeviceName() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed.');
      }
      const profile = data.userProfile || { username: cleanName, pin: loginPin };
      onSaveProfile(profile);
      setIsUnlocked(true);
      setShowSwitchAuth(false);
      showToast(data.message || `Welcome back, @${profile.username}!`);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check your username and PIN.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegisterAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = regUsername.trim();
    if (!cleanName) {
      showToast('Username is required.');
      return;
    }
    if (cleanName.length > 18) {
      showToast('Username must be 18 characters or less.');
      return;
    }
    if (regPin.length !== 4) {
      showToast('PIN must be exactly 4 digits.');
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanName, pin: regPin }),
      });
      let data: any = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      const newProfile = data.userProfile || { username: cleanName, pin: regPin };
      onSaveProfile(newProfile);
      setIsUnlocked(true);
      showToast(data.message || `Account created! Welcome @${newProfile.username}`);
    } catch (err: any) {
      if (err.message && err.message.includes('taken')) {
        showToast(err.message);
        return;
      }
      const newProfile = { username: cleanName, pin: regPin };
      onSaveProfile(newProfile);
      setIsUnlocked(true);
      showToast(`Account created! Welcome @${newProfile.username}`);
    }
  };

  const handleUnlockPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;

    if (authPinInput === userProfile.pin) {
      setIsUnlocked(true);
      setAuthError(null);
      showToast('Private AI Server unlocked.');
    } else {
      setAuthError('Incorrect 4-digit Account PIN. Please try again.');
    }
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      showToast('Please enter your API Key.');
      return;
    }

    const config = {
      provider,
      baseUrl,
      model,
      apiKey: apiKey.trim(),
      customDns: customDns.trim(),
    };

    onSaveAiConfig(config);
    showToast('Private AI Server configuration saved to your account!');
  };

  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      setTestResult({ success: false, message: 'Please enter an API Key first.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/ytmusic/ai-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'test connection upbeat acoustic music',
          customAi: { provider, baseUrl, model, apiKey: apiKey.trim() },
        }),
      });

      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Connection test failed (Invalid response from server).');
      }
      const data = await res.json();

      setTestResult({
        success: true,
        message: `Successfully connected to ${provider} (${model})! Returned ${data.songs?.length || 0} test recommendations.`,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection failed. Please check your Base URL and API Key.',
      });
    } finally {
      setTesting(false);
    }
  };

  // 1. NO ACCOUNT or USER CLICKED SWITCH ACCOUNT: Show Login / Register Tabs
  if (!userProfile || showSwitchAuth) {
    return (
      <div className="flex-1 overflow-y-auto pb-32 w-full p-4 sm:p-8 max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
              <User className="w-6 h-6" />
            </div>
            <div className="text-left">
              <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">Account Access</h2>
              <p className="text-xs text-[var(--text-secondary)]">Your Personal Music Arena. Log in to claim your private instance.</p>
            </div>
          </div>

          {userProfile && (
            <button
              onClick={() => setShowSwitchAuth(false)}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-1.5 bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex p-1 bg-[var(--surface-base)] border border-[var(--border-str)] rounded-xl">
          <button
            type="button"
            onClick={() => setAuthTab('login')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              authTab === 'login'
                ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('register')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              authTab === 'register'
                ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-md'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Create Account
          </button>
        </div>

        {authTab === 'login' ? (
          <form onSubmit={handleLoginAccount} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                Username
              </label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Enter your username"
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                Account PIN (4 Digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono tracking-widest outline-none focus:border-[var(--accent)] transition"
                required
              />
            </div>

            {loginError && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--text-on-accent)] font-bold text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {loginSubmitting ? 'Logging in...' : 'Log In & Access Private Server'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterAccount} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[var(--accent)]" />
                Username (Max 18 Characters)
              </label>
              <input
                type="text"
                maxLength={18}
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="e.g. SonicMaster18"
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                Account PIN (Exactly 4 Digits)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={regPin}
                onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono tracking-widest outline-none focus:border-[var(--accent)] transition"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer"
            >
              Create Account & Access Private Server
            </button>
          </form>
        )}
      </div>
    );
  }

  // 2. HAS ACCOUNT, NOT UNLOCKED IN SESSION: Require PIN verification
  if (!isUnlocked) {
    return (
      <div className="flex-1 overflow-y-auto pb-32 w-full p-4 sm:p-8 max-w-md mx-auto space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
            <Key className="w-6 h-6" />
          </div>
          <div className="text-left">
            <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">PIN Login Required</h2>
            <p className="text-xs text-[var(--text-secondary)]">Verify account PIN for @{userProfile.username}</p>
          </div>
        </div>

        <form onSubmit={handleUnlockPin} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-4 text-left">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[var(--text-primary)]">Enter Your 4-Digit Account PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={authPinInput}
              onChange={(e) => {
                setAuthPinInput(e.target.value.replace(/\D/g, ''));
                setAuthError(null);
              }}
              placeholder="••••"
              className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-widest text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition"
              autoFocus
            />
          </div>

          {authError && (
            <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={authPinInput.length !== 4}
            className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-sm rounded-xl transition shadow-lg shadow-[var(--accent)]/20 cursor-pointer"
          >
            Unlock Private AI Server
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowSwitchAuth(true)}
              className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] underline cursor-pointer"
            >
              Sign in with a different account
            </button>
          </div>
        </form>
      </div>
    );
  }

  // 3. UNLOCKED: Private Server & Custom AI Provider Setup
  return (
    <div className="flex-1 overflow-y-auto pb-32 w-full p-4 sm:p-8 max-w-3xl mx-auto space-y-8 animate-in fade-in duration-300 text-left">
      <div className="flex items-center justify-between border-b border-[var(--border-str)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-2">
              Private AI Server
              <span className="text-[10px] font-bold bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30 px-2 py-0.5 rounded-full uppercase font-mono">
                Active & Unlocked
              </span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">Your Personal Music Arena. Linked to @{userProfile.username}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSwitchAuth(true)}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-1.5 bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl transition cursor-pointer"
          >
            Switch Account
          </button>
          <button
            onClick={() => setIsUnlocked(false)}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-1.5 bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl transition cursor-pointer"
          >
            Lock Server
          </button>
        </div>
      </div>

      {/* SECTION A: SERVER / WEB ADDRESS REQUEST PROGRESS TRACKER */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-3xl p-6 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent)]/20 border border-[var(--accent)]/30 text-[var(--accent)] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Server & Web Address Request Progress
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Track status of your requested custom web address or server instance
              </p>
            </div>
          </div>

          <button
            onClick={fetchUserStatus}
            disabled={loadingStatus}
            className="p-2 bg-[var(--surface-raised)] hover:bg-[var(--border-str)] border border-[var(--border-str)] text-[var(--text-primary)] hover:text-[var(--text-primary)] rounded-xl transition cursor-pointer"
            title="Refresh Progress"
          >
            <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Live Status Banner */}
        {userRequestStatus ? (
          <div className="space-y-5 bg-[var(--surface-base)]/80 border border-[var(--border-str)] p-5 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-str)]/80 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[var(--text-muted)] tracking-wider">Requested Address</span>
                <p className="text-sm font-mono font-bold text-[var(--accent)] mt-0.5">{userRequestStatus.requestedAddress}</p>
              </div>

              {/* Status Pill */}
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  userRequestStatus.status === 'Completed'
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30'
                    : userRequestStatus.status === 'In Progress'
                    ? 'bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30 animate-pulse'
                    : userRequestStatus.status === 'Rejected'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-[var(--accent)]/20 text-[var(--text-primary)] border border-[var(--accent)]/30'
                }`}>
                  {userRequestStatus.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {userRequestStatus.status === 'In Progress' && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  {userRequestStatus.status === 'Pending' && <Clock className="w-3.5 h-3.5" />}
                  {userRequestStatus.status === 'Rejected' && <XCircle className="w-3.5 h-3.5" />}
                  <span>{userRequestStatus.status}</span>
                </span>
              </div>
            </div>

            {/* Step Progress Tracker Bar */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)]">
                <span className={userRequestStatus.status !== 'Rejected' ? 'text-[var(--accent)]' : ''}>1. Request Submitted</span>
                <span className={userRequestStatus.status === 'In Progress' || userRequestStatus.status === 'Completed' ? 'text-[var(--accent)]' : ''}>2. Admin Review & Progress</span>
                <span className={userRequestStatus.status === 'Completed' ? 'text-[var(--accent)]' : ''}>3. Completed & Online</span>
              </div>
              <div className="h-2 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden border border-[var(--border-str)] relative">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${
                    userRequestStatus.status === 'Completed'
                      ? 'w-full bg-[var(--accent)]'
                      : userRequestStatus.status === 'In Progress'
                      ? 'w-2/3 bg-[var(--accent)]'
                      : userRequestStatus.status === 'Rejected'
                      ? 'w-full bg-red-500'
                      : 'w-1/3 bg-[var(--accent)]'
                  }`}
                />
              </div>
            </div>

            {/* Admin Notes & Assigned Address */}
            {userRequestStatus.adminNotes && (
              <div className="bg-[var(--surface-raised)]/40 border border-[var(--accent)]/20 p-3.5 rounded-xl text-xs space-y-1">
                <p className="font-bold text-[var(--accent)] text-[11px] uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Admin Notes for @{userProfile.username}</span>
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed font-mono">{userRequestStatus.adminNotes}</p>
              </div>
            )}

            {userRequestStatus.assignedAddress && (
              <div className="bg-emerald-950/40 border border-[var(--accent)]/30 p-3.5 rounded-xl text-xs flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-[var(--accent)]">Assigned Web / Gateway Address</span>
                  <p className="font-mono font-bold text-[var(--text-primary)] text-sm">{userRequestStatus.assignedAddress}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(userRequestStatus.assignedAddress || '');
                    showToast('Assigned web address copied!');
                  }}
                  className="px-3 py-1.5 bg-[var(--accent)]/30 hover:bg-[var(--accent-hover)]/50 border border-[var(--accent)]/40 text-emerald-200 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[var(--surface-base)]/50 border border-[var(--border-str)]/80 p-4 rounded-2xl text-xs text-[var(--text-secondary)] text-center space-y-1">
            <p className="font-bold text-[var(--text-primary)]">No active server request found for @{userProfile.username}</p>
            <p>Use the form below to request a new web address or private server instance from Admin.</p>
          </div>
        )}

                {/* Private Server Pricing Banner */}
        <div className="mb-6 bg-[var(--accent)]/10 border border-[var(--accent)]/20 p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-[var(--accent)]/20 blur-[50px] rounded-full pointer-events-none" />
          
          <h4 className="text-base font-black text-[var(--accent)] mb-2 flex items-center gap-2 relative z-10">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            Get Your Fully Custom Private Server
          </h4>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4 relative z-10 text-balance max-w-xl">
            Want your own dedicated instance? We offer fully customized private deployment servers where you can choose your own <strong>theme</strong>, <strong>app name</strong>, and <strong>server location</strong> for maximum speed.
          </p>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between bg-[var(--surface-base)]/60 p-4 rounded-xl border border-[var(--accent)]/20 relative z-10">
             <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
                  <CheckCircle2 className="w-3 h-3" /> Early Bird Pricing
                </span>
                <p className="text-2xl font-black text-[var(--text-primary)]">
                  {localPrice}
                </p>
                <p className="text-[11px] text-red-300/90 font-medium">As we just released, prices will increase to {localFuturePrice} soon!</p>
             </div>
             
             <a 
               href="mailto:shadowfighter6480@gmail.com?subject=Private Server Request" 
               className="px-5 py-3.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-95 text-[var(--text-on-accent)] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[var(--accent)]/20"
             >
               <Send className="w-4 h-4" />
               Contact shadowfighter6480@gmail.com
             </a>
          </div>
        </div>

        {/* Submit New Request Form */}
        <form onSubmit={handleSubmitServerRequest} className="space-y-4 pt-3 border-t border-[var(--border-str)]/80">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{userRequestStatus ? 'Update Web Address Preference' : 'Apply For Custom Web Address'}</span>
            </h4>
            <span className="text-[10px] text-[var(--text-muted)] font-mono">Format: musictouch.[preference].onrender.com</span>
          </div>

          <div className="space-y-3">
            {/* Custom Web Address Input Group */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[var(--text-primary)]">Name Preference for Web Address</label>
              
              <div className="flex items-center bg-[var(--surface-base)] border border-[var(--border-str)] focus-within:border-[var(--accent)]/80 rounded-2xl overflow-hidden transition shadow-inner">
                {/* Prefix */}
                <span className="px-3 py-2.5 bg-[var(--surface-raised)]/90 text-[var(--accent)] font-mono font-bold text-xs select-none border-r border-[var(--border-str)]/80 shrink-0">
                  musictouch.
                </span>

                {/* Input */}
                <input
                  type="text"
                  value={namePref}
                  onChange={(e) => setNamePref(e.target.value)}
                  placeholder="e.g. shadow, chill, myapp, rockstar"
                  className="w-full bg-transparent px-3 py-2.5 text-xs text-[var(--text-primary)] font-mono placeholder-[var(--text-muted)] outline-none"
                  required
                />

                {/* Suffix */}
                <span className="px-3 py-2.5 bg-[var(--surface-raised)]/90 text-[var(--text-secondary)] font-mono text-xs select-none border-l border-[var(--border-str)]/80 shrink-0">
                  .onrender.com
                </span>
              </div>
            </div>

            {/* Live Address Preview & Availability Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[var(--surface-base)]/80 border border-[var(--border-str)]/80 rounded-xl text-xs">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-[var(--text-muted)]">Live Preview:</span>
                <span className="text-[var(--accent)] font-bold">{`https://${liveFormattedAddress}`}</span>
              </div>

              {/* Availability Indicator */}
              {cleanSlug && (
                <div>
                  {availability?.checking ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)]">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Checking availability...</span>
                    </span>
                  ) : availability?.available === true ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)] bg-[var(--accent)]/10 px-2.5 py-0.5 rounded-full border border-[var(--accent)]/20">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Address Available!</span>
                    </span>
                  ) : availability?.available === false ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
                      <XCircle className="w-3 h-3" />
                      <span>Already taken or applied for!</span>
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            {/* User Notes */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)]">Additional User Requirements / Notes (Optional)</label>
              <textarea
                value={reqNotesInput}
                onChange={(e) => setReqNotesInput(e.target.value)}
                placeholder="Specify extra port, SSL, or hosting preferences for Admin..."
                rows={2}
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingReq || !cleanSlug || (availability?.available === false)}
            className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold text-xs rounded-xl transition shadow-lg shadow-[var(--accent)]/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submittingReq ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Apply For Address ({liveFormattedAddress})</span>
          </button>
        </form>
      </div>

      <form onSubmit={handleSaveConfig} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            Custom AI Provider & Key Settings
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            No API keys are automatically hardcoded. Input your own provider info and API key below to power smart recommendations and playlist generation.
          </p>
        </div>

        {/* Provider Presets */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[var(--text-primary)]">Select AI Provider Preset</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {['NVIDIA NIM', 'OpenAI', 'Gemini', 'Custom / Other'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSelectProviderPreset(p)}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition cursor-pointer text-center ${
                  provider === p
                    ? 'bg-[var(--accent)]/20 border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--surface-raised)] border-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--text-primary)]">Base API URL</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="e.g. https://integrate.api.nvidia.com/v1"
              className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--border-subtle)] outline-none focus:border-[var(--accent)] transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[var(--text-primary)]">Model Name / ID</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. z-ai/glm-5.2 or gpt-4o-mini"
              className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--border-subtle)] outline-none focus:border-[var(--accent)] transition"
              required
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
            Your Private API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your API key here (e.g. nvapi-... or sk-...)"
            className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--border-subtle)] outline-none focus:border-[var(--accent)] transition"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
            Custom Server Subdomain / DNS Address (Optional)
          </label>
          <input
            type="text"
            value={customDns}
            onChange={(e) => setCustomDns(e.target.value)}
            placeholder="e.g. my-private-music-node.internal.net"
            className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--border-subtle)] outline-none focus:border-[var(--accent)] transition"
          />
        </div>

        {testResult && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              testResult.success
                ? 'bg-[var(--accent)]/10 border-[var(--accent)]/20 text-emerald-300'
                : 'bg-red-500/10 border-red-500/20 text-red-300'
            }`}
          >
            {testResult.success ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{testResult.message}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing}
            className="flex-1 py-3 bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-primary)] font-bold text-xs rounded-xl border border-[var(--border-str)] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[var(--accent)]" />}
            Test AI Connection
          </button>

          <button
            type="submit"
            className="flex-1 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold text-xs rounded-xl transition shadow-lg shadow-[var(--accent)]/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save & Link Server to Account
          </button>
        </div>
      </form>
    </div>
  );
}
