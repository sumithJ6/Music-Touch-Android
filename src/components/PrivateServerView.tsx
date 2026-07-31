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

export function PrivateServerView({
  userProfile = null,
  onSaveProfile = () => {},
  userAiConfig = null,
  onSaveAiConfig = () => {},
  showToast = () => {},
}: PrivateServerViewProps) {
  // Session unlock state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authPinInput, setAuthPinInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // New account state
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

  // 1. NO ACCOUNT: Prompt to create signed-in account
  if (!userProfile) {
    return (
      <div className="p-4 sm:p-8 max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight">Signed-In Account Required</h2>
            <p className="text-xs text-zinc-400">Private Server access is strictly restricted to registered users</p>
          </div>
        </div>

        <form onSubmit={handleRegisterAccount} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4 text-left">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              Username (Max 18 Characters)
            </label>
            <input
              type="text"
              maxLength={18}
              value={regUsername}
              onChange={(e) => setRegUsername(e.target.value)}
              placeholder="e.g. SonicMaster18"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-blue-500 transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-blue-400" />
              Account PIN (Exactly 4 Digits)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={regPin}
              onChange={(e) => setRegPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 font-mono tracking-widest outline-none focus:border-blue-500 transition"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition shadow-lg shadow-blue-500/20 cursor-pointer"
          >
            Create Account & Access Private Server
          </button>
        </form>
      </div>
    );
  }

  // 2. HAS ACCOUNT, NOT UNLOCKED IN SESSION: Require PIN verification
  if (!isUnlocked) {
    return (
      <div className="p-4 sm:p-8 max-w-md mx-auto space-y-6 animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Key className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight">PIN Login Required</h2>
            <p className="text-xs text-zinc-400">Verify account PIN for @{userProfile.username}</p>
          </div>
        </div>

        <form onSubmit={handleUnlockPin} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4 text-left">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-300">Enter Your 4-Digit Account PIN</label>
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
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-widest text-white outline-none focus:border-blue-500 transition"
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
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-sm rounded-xl transition shadow-lg shadow-blue-500/20 cursor-pointer"
          >
            Unlock Private AI Server
          </button>
        </form>
      </div>
    );
  }

  // 3. UNLOCKED: Private Server & Custom AI Provider Setup
  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto space-y-8 animate-in fade-in duration-300 text-left">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              Private AI Server
              <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase font-mono">
                Active & Unlocked
              </span>
            </h2>
            <p className="text-xs text-zinc-400">Linked to account @{userProfile.username}</p>
          </div>
        </div>

        <button
          onClick={() => setIsUnlocked(false)}
          className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl transition cursor-pointer"
        >
          Lock Server
        </button>
      </div>

      {/* SECTION A: SERVER / WEB ADDRESS REQUEST PROGRESS TRACKER */}
      <div className="bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950/30 border border-indigo-500/30 rounded-3xl p-6 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Server & Web Address Request Progress
              </h3>
              <p className="text-xs text-zinc-400">
                Track status of your requested custom web address or server instance
              </p>
            </div>
          </div>

          <button
            onClick={fetchUserStatus}
            disabled={loadingStatus}
            className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl transition cursor-pointer"
            title="Refresh Progress"
          >
            <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Live Status Banner */}
        {userRequestStatus ? (
          <div className="space-y-5 bg-zinc-950/80 border border-zinc-800 p-5 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-zinc-500 tracking-wider">Requested Address</span>
                <p className="text-sm font-mono font-bold text-indigo-300 mt-0.5">{userRequestStatus.requestedAddress}</p>
              </div>

              {/* Status Pill */}
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  userRequestStatus.status === 'Completed'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : userRequestStatus.status === 'In Progress'
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 animate-pulse'
                    : userRequestStatus.status === 'Rejected'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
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
              <div className="flex items-center justify-between text-[11px] font-bold text-zinc-400">
                <span className={userRequestStatus.status !== 'Rejected' ? 'text-indigo-400' : ''}>1. Request Submitted</span>
                <span className={userRequestStatus.status === 'In Progress' || userRequestStatus.status === 'Completed' ? 'text-blue-400' : ''}>2. Admin Review & Progress</span>
                <span className={userRequestStatus.status === 'Completed' ? 'text-emerald-400' : ''}>3. Completed & Online</span>
              </div>
              <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-800 relative">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${
                    userRequestStatus.status === 'Completed'
                      ? 'w-full bg-emerald-500'
                      : userRequestStatus.status === 'In Progress'
                      ? 'w-2/3 bg-blue-500'
                      : userRequestStatus.status === 'Rejected'
                      ? 'w-full bg-red-500'
                      : 'w-1/3 bg-amber-500'
                  }`}
                />
              </div>
            </div>

            {/* Admin Notes & Assigned Address */}
            {userRequestStatus.adminNotes && (
              <div className="bg-indigo-950/40 border border-indigo-500/20 p-3.5 rounded-xl text-xs space-y-1">
                <p className="font-bold text-indigo-300 text-[11px] uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Admin Notes for @{userProfile.username}</span>
                </p>
                <p className="text-zinc-300 leading-relaxed font-mono">{userRequestStatus.adminNotes}</p>
              </div>
            )}

            {userRequestStatus.assignedAddress && (
              <div className="bg-emerald-950/40 border border-emerald-500/30 p-3.5 rounded-xl text-xs flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-emerald-400">Assigned Web / Gateway Address</span>
                  <p className="font-mono font-bold text-white text-sm">{userRequestStatus.assignedAddress}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(userRequestStatus.assignedAddress || '');
                    showToast('Assigned web address copied!');
                  }}
                  className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-200 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-zinc-950/50 border border-zinc-800/80 p-4 rounded-2xl text-xs text-zinc-400 text-center space-y-1">
            <p className="font-bold text-zinc-300">No active server request found for @{userProfile.username}</p>
            <p>Use the form below to request a new web address or private server instance from Admin.</p>
          </div>
        )}

        {/* Submit New Request Form */}
        <form onSubmit={handleSubmitServerRequest} className="space-y-4 pt-3 border-t border-zinc-800/80">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>{userRequestStatus ? 'Update Web Address Preference' : 'Apply For Custom Web Address'}</span>
            </h4>
            <span className="text-[10px] text-zinc-500 font-mono">Format: musictouch.[preference].onrender.com</span>
          </div>

          <div className="space-y-3">
            {/* Custom Web Address Input Group */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-300">Name Preference for Web Address</label>
              
              <div className="flex items-center bg-zinc-950 border border-zinc-800 focus-within:border-indigo-500/80 rounded-2xl overflow-hidden transition shadow-inner">
                {/* Prefix */}
                <span className="px-3 py-2.5 bg-zinc-900/90 text-indigo-400 font-mono font-bold text-xs select-none border-r border-zinc-800/80 shrink-0">
                  musictouch.
                </span>

                {/* Input */}
                <input
                  type="text"
                  value={namePref}
                  onChange={(e) => setNamePref(e.target.value)}
                  placeholder="e.g. shadow, chill, myapp, rockstar"
                  className="w-full bg-transparent px-3 py-2.5 text-xs text-white font-mono placeholder-zinc-600 outline-none"
                  required
                />

                {/* Suffix */}
                <span className="px-3 py-2.5 bg-zinc-900/90 text-zinc-400 font-mono text-xs select-none border-l border-zinc-800/80 shrink-0">
                  .onrender.com
                </span>
              </div>
            </div>

            {/* Live Address Preview & Availability Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-zinc-950/80 border border-zinc-800/80 rounded-xl text-xs">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-zinc-500">Live Preview:</span>
                <span className="text-indigo-300 font-bold">{`https://${liveFormattedAddress}`}</span>
              </div>

              {/* Availability Indicator */}
              {cleanSlug && (
                <div>
                  {availability?.checking ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Checking availability...</span>
                    </span>
                  ) : availability?.available === true ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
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
              <label className="text-[11px] font-bold text-zinc-400">Additional User Requirements / Notes (Optional)</label>
              <textarea
                value={reqNotesInput}
                onChange={(e) => setReqNotesInput(e.target.value)}
                placeholder="Specify extra port, SSL, or hosting preferences for Admin..."
                rows={2}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-white placeholder-zinc-600 outline-none focus:border-indigo-500 transition resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingReq || !cleanSlug || (availability?.available === false)}
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            {submittingReq ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Apply For Address ({liveFormattedAddress})</span>
          </button>
        </form>
      </div>

      <form onSubmit={handleSaveConfig} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Custom AI Provider & Key Settings
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            No API keys are automatically hardcoded. Input your own provider info and API key below to power smart recommendations and playlist generation.
          </p>
        </div>

        {/* Provider Presets */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-300">Select AI Provider Preset</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {['NVIDIA NIM', 'OpenAI', 'Gemini', 'Custom / Other'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSelectProviderPreset(p)}
                className={`py-2 px-3 text-xs font-bold rounded-xl border transition cursor-pointer text-center ${
                  provider === p
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">Base API URL</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="e.g. https://integrate.api.nvidia.com/v1"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-700 outline-none focus:border-blue-500 transition"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">Model Name / ID</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. z-ai/glm-5.2 or gpt-4o-mini"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-700 outline-none focus:border-blue-500 transition"
              required
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-blue-400" />
            Your Private API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste your API key here (e.g. nvapi-... or sk-...)"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-700 outline-none focus:border-blue-500 transition"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            Custom Server Subdomain / DNS Address (Optional)
          </label>
          <input
            type="text"
            value={customDns}
            onChange={(e) => setCustomDns(e.target.value)}
            placeholder="e.g. my-private-music-node.internal.net"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-white placeholder-zinc-700 outline-none focus:border-blue-500 transition"
          />
        </div>

        {testResult && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              testResult.success
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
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
            className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs rounded-xl border border-zinc-800 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {testing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
            Test AI Connection
          </button>

          <button
            type="submit"
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save & Link Server to Account
          </button>
        </div>
      </form>
    </div>
  );
}
