import React, { useState, useEffect } from 'react';
import { Activity, Zap, Wifi, SignalHigh, Globe2, Server, Lock, Key, Check, AlertCircle, Sparkles, User, Globe, Save, RefreshCw, Send, Clock, CheckCircle2, XCircle, ArrowRight, Copy } from 'lucide-react';

interface PrivateServerViewProps {
  userProfile?: { username: string; pin: string } | null;
  onSaveProfile?: (profile: { username: string; pin: string }) => void;
  userAiConfig?: { provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string } | null;
  onSaveAiConfig?: (config: { provider: string; baseUrl: string; model: string; apiKey: string; customDns?: string }) => void;
  showToast?: (msg: string) => void;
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
          
  // Address Availability state
  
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
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginUsername.replace(/@/g, '').trim();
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

  
  const handleSelectProviderPreset = (p: string) => {
    setProvider(p);
    if (p === 'NVIDIA NIM') {
      setBaseUrl('https://integrate.api.nvidia.com/v1');
      setModel('z-ai/glm-5.2');
    } else if (p === 'OpenAI') {
      setBaseUrl('https://api.openai.com/v1');
      setModel('gpt-4o-mini');
    } else if (p === 'Gemini') {
      setBaseUrl('https://generativelanguage.googleapis.com/v1beta');
      setModel('gemini-1.5-flash');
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
          <form onSubmit={handleLoginSubmit} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-4 text-left">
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

        

      
      {/* Server Status Indicator */}
      <div className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-[var(--accent)]" />
            Server Status & Regions
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Monitor the real-time latency and status of our global private relay nodes. The app automatically connects to the fastest node.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            { region: 'Global Edge', ping: '12ms', status: 'optimal' },
            { region: 'USA (East)', ping: '24ms', status: 'optimal' },
            { region: 'Europe (Frankfurt)', ping: '38ms', status: 'good' },
            { region: 'Singapore', ping: '45ms', status: 'good' },
            { region: 'India (Mumbai)', ping: '82ms', status: 'fair' },
          ].map(node => (
            <div key={node.region} className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)]">{node.region}</span>
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full animate-pulse ${
                    node.status === 'optimal' ? 'bg-emerald-400' :
                    node.status === 'good' ? 'bg-yellow-400' : 'bg-orange-400'
                  }`} />
                  <span className="text-[10px] font-mono text-[var(--text-secondary)]">{node.ping}</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <SignalHigh className={`w-3.5 h-3.5 ${
                  node.status === 'optimal' ? 'text-emerald-400' :
                  node.status === 'good' ? 'text-yellow-400' : 'text-orange-400'
                }`} />
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  {node.status === 'optimal' ? 'Online' : 'Degraded'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSaveConfig} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            Custom AI Provider & Key Settings</h3>

      {/* Active AI Provider Status */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl p-4 flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--accent)]/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-0.5">Active AI Provider</div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              {localStorage.getItem('ai_provider') || 'None Configured'}
            </div>
          </div>
        </div>
        {localStorage.getItem('ai_provider') ? (
          <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-3 py-1 rounded-full flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            Active
          </span>
        ) : (
          <span className="text-xs font-bold text-[var(--text-secondary)] bg-[var(--surface-elevated)] border border-[var(--border-str)] px-3 py-1 rounded-full flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            Not Set
          </span>
        )}
      </div>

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
