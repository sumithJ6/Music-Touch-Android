import React, { useState, useEffect } from 'react';
import { 
  Server, Activity, Globe, Send, RefreshCw, CheckCircle2, 
  AlertCircle, ShieldCheck, Terminal, Cpu, HardDrive, Key, 
  ArrowRight, Radio, Sparkles, Layers, Zap, User, Clock, Check, XCircle, Save
} from 'lucide-react';

interface ServerRequestLog {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  ip: string;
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

export interface RegisteredAccountItem {
  username: string;
  pin: string;
  createdAt: number;
}

interface AdminViewProps {
  showToast: (msg: string) => void;
  onOpenPrivateServer?: () => void;
}

export function AdminView({ showToast, onOpenPrivateServer }: AdminViewProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [serverAddress, setServerAddress] = useState('http://localhost:3000');
  const [inputAddress, setInputAddress] = useState('http://localhost:3000');
  const [autoNote, setAutoNote] = useState<string | null>(null);
  const [logs, setLogs] = useState<ServerRequestLog[]>([]);
  const [userServerRequests, setUserServerRequests] = useState<UserServerRequestItem[]>([]);
  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredAccountItem[]>([]);
  const [uptime, setUptime] = useState<number>(0);
  const [accountsCount, setAccountsCount] = useState<number>(0);
  const [syncCount, setSyncCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [testingPing, setTestingPing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Form edit state for individual user requests
  const [editForms, setEditForms] = useState<Record<string, {
    status: 'Pending' | 'In Progress' | 'Completed' | 'Rejected';
    adminNotes: string;
    assignedAddress: string;
    saving: boolean;
  }>>({});

  const handlePinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pinInput.trim() === '6902') {
      setIsAuthenticated(true);
      setPinError(false);
      showToast('Admin Access Granted!');
    } else {
      setPinError(true);
      showToast('Incorrect PIN Code');
      setPinInput('');
    }
  };

  // Fetch admin requests & server info
  const fetchAdminData = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch('/api/admin/requests');
      if (res.ok) {
        const data = await res.json();
        if (data.currentServerAddress) {
          setServerAddress(data.currentServerAddress);
        }
        if (data.requests) {
          setLogs(data.requests);
        }
        if (data.userServerRequests) {
          setUserServerRequests(data.userServerRequests);
          // Initialize local edit forms
          const newForms: Record<string, any> = {};
          data.userServerRequests.forEach((reqItem: UserServerRequestItem) => {
            newForms[reqItem.username.toLowerCase()] = {
              status: reqItem.status,
              adminNotes: reqItem.adminNotes || '',
              assignedAddress: reqItem.assignedAddress || '',
              saving: false,
            };
          });
          setEditForms(prev => ({ ...newForms, ...prev }));
        }
        if (data.registeredAccounts) {
          if (Array.isArray(data.registeredAccounts)) {
            setRegisteredAccounts(data.registeredAccounts);
            setAccountsCount(data.registeredAccounts.length);
          } else if (typeof data.registeredAccounts === 'number') {
            setAccountsCount(data.registeredAccounts);
          }
        }
        if (data.uptimeSeconds !== undefined) setUptime(data.uptimeSeconds);
        if (data.activeSyncSessions !== undefined) setSyncCount(data.activeSyncSessions);
      }
    } catch (err) {
      console.error('Failed to fetch admin server data:', err);
    }
  };

  const handleSaveUserRequest = async (username: string) => {
    const key = username.toLowerCase();
    const form = editForms[key];
    if (!form) return;

    setEditForms(prev => ({ ...prev, [key]: { ...prev[key], saving: true } }));
    try {
      const res = await fetch('/api/admin/update-user-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          status: form.status,
          adminNotes: form.adminNotes,
          assignedAddress: form.assignedAddress,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update user server request');
      }

      showToast(data.message || `Updated request for @${username}`);
      fetchAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update user request.');
    } finally {
      setEditForms(prev => ({ ...prev, [key]: { ...prev[key], saving: false } }));
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAdminData();
    }
  }, [isAuthenticated]);

  // Auto-refresh interval
  useEffect(() => {
    if (!autoRefresh || !isAuthenticated) return;
    const interval = setInterval(() => {
      fetchAdminData();
    }, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, isAuthenticated]);

  // When input address changes, update automatic note preview
  const handleInputChange = (val: string) => {
    setInputAddress(val);
    if (val.trim() && val.trim() !== serverAddress) {
      setAutoNote(`⚡ AUTOMATIC NOTE: Ready to route all proxy requests and music streams via custom server address "${val.trim()}". Click "Save & Update Server Address" below to commit changes.`);
    } else if (val.trim() === serverAddress) {
      setAutoNote(`⚡ AUTOMATIC NOTE: Server address is active at "${serverAddress}". Proxy pipeline operational.`);
    }
  };

  // Save new server address
  const handleSaveServerAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputAddress.trim()) {
      showToast('Please enter a valid server address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/server-address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newAddress: inputAddress.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update server address');
      }

      setServerAddress(data.currentServerAddress);
      setAutoNote(data.autoNote || `⚡ AUTOMATIC NOTE: Server endpoint updated to "${data.currentServerAddress}".`);
      showToast('Server address updated!');
      fetchAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update server address.');
    } finally {
      setLoading(false);
    }
  };

  // Test Ping / Send Test Request
  const handleTestPing = async () => {
    setTestingPing(true);
    try {
      const start = Date.now();
      const res = await fetch(`/api/search?q=test_ping_${Date.now()}`);
      const duration = Date.now() - start;

      if (res.ok) {
        showToast(`Server Ping OK (${duration}ms)`);
        setAutoNote(`⚡ AUTOMATIC NOTE: Verified server connection to "${serverAddress}". Response latency: ${duration}ms. Status: 200 OK.`);
      } else {
        showToast(`Server returned status ${res.status}`);
      }
      fetchAdminData();
    } catch (err) {
      showToast('Failed to reach server endpoint.');
    } finally {
      setTestingPing(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex-1 flex items-center justify-center p-4 py-12 animate-in fade-in zoom-in-95 duration-200">
        <div className="max-w-md w-full bg-zinc-950 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-2 relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">Admin & Server Gateway</h2>
            <p className="text-xs text-zinc-400">
              Enter security PIN code to access server options and request logs.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4 relative z-10">
            <div className="relative">
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinError(false);
                  setPinInput(e.target.value);
                }}
                placeholder="Enter PIN..."
                autoFocus
                className={`w-full bg-zinc-900/90 border ${pinError ? 'border-red-500 ring-2 ring-red-500/20' : 'border-zinc-800 focus:border-indigo-500'} rounded-2xl px-4 py-3.5 text-center text-xl font-mono font-bold tracking-[0.5em] text-white outline-none transition placeholder:tracking-normal placeholder:text-sm placeholder:font-sans placeholder:text-zinc-600`}
              />
            </div>

            {pinError && (
              <p className="text-xs text-red-400 font-semibold flex items-center justify-center gap-1.5 animate-bounce">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Incorrect PIN Code. Access Denied.</span>
              </p>
            )}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto pt-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setPinError(false);
                    if (pinInput.length < 6) {
                      const newPin = pinInput + num;
                      setPinInput(newPin);
                      if (newPin === '6902') {
                        setIsAuthenticated(true);
                        setPinError(false);
                        showToast('Admin Access Granted!');
                      }
                    }
                  }}
                  className="py-3 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 rounded-xl text-lg font-bold font-mono text-zinc-200 hover:text-white transition active:scale-95 cursor-pointer"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinInput('')}
                className="py-3 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition cursor-pointer"
              >
                CLR
              </button>
              <button
                type="button"
                onClick={() => {
                  setPinError(false);
                  if (pinInput.length < 6) {
                    const newPin = pinInput + '0';
                    setPinInput(newPin);
                    if (newPin === '6902') {
                      setIsAuthenticated(true);
                      setPinError(false);
                      showToast('Admin Access Granted!');
                    }
                  }
                }}
                className="py-3 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 rounded-xl text-lg font-bold font-mono text-zinc-200 hover:text-white transition active:scale-95 cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPinInput(prev => prev.slice(0, -1))}
                className="py-3 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/80 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition cursor-pointer"
              >
                DEL
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-sm transition shadow-lg shadow-indigo-500/25 cursor-pointer active:scale-98 flex items-center justify-center gap-2"
            >
              <Key className="w-4 h-4" />
              <span>Unlock Admin Access</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-8 pb-32 max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-200 text-left">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-zinc-900 via-indigo-950/40 to-zinc-900 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
              <Terminal className="w-3.5 h-3.5" />
              <span>Admin & Gateway Control Panel</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Server Requests & Address Manager
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
              Inspect live server requests, update your custom proxy server address, and manage gateway endpoints.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenPrivateServer && (
              <button
                onClick={onOpenPrivateServer}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-2xl transition shadow-lg shadow-indigo-500/20 flex items-center gap-2 cursor-pointer"
              >
                <Key className="w-4 h-4" />
                <span>Private AI Server</span>
              </button>
            )}
            <button
              onClick={fetchAdminData}
              className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-2xl transition cursor-pointer"
              title="Refresh logs"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Server Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-zinc-800/80 text-xs">
          <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800/60">
            <p className="text-zinc-500 font-bold uppercase text-[10px]">Current Host</p>
            <p className="text-white font-mono font-bold truncate mt-1">{serverAddress}</p>
          </div>
          <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800/60">
            <p className="text-zinc-500 font-bold uppercase text-[10px]">Server Status</p>
            <p className="text-emerald-400 font-bold flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              200 OK • Active
            </p>
          </div>
          <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800/60">
            <p className="text-zinc-500 font-bold uppercase text-[10px]">Uptime</p>
            <p className="text-zinc-200 font-mono font-bold mt-1">{Math.floor(uptime / 60)}m {uptime % 60}s</p>
          </div>
          <div className="bg-zinc-950/60 p-3 rounded-2xl border border-zinc-800/60">
            <p className="text-zinc-500 font-bold uppercase text-[10px]">Accounts & Sync</p>
            <p className="text-zinc-200 font-bold mt-1">{accountsCount} Users • {syncCount} Syncs</p>
          </div>
        </div>
      </div>

      {/* SECTION 1: NEW SERVER ADDRESS & AUTOMATIC NOTE */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Configure New Server Address</h2>
            <p className="text-xs text-zinc-400">Set a custom proxy host, internal IP, or backend address for all app requests</p>
          </div>
        </div>

        <form onSubmit={handleSaveServerAddress} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-300 flex items-center justify-between">
              <span>Server Endpoint Address (URL or IP:Port)</span>
              <span className="text-[11px] text-zinc-500 font-mono">e.g. http://192.168.1.100:3000 or https://music-server.internal</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={inputAddress}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Type in new server address (e.g. http://localhost:3000)..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3 text-sm text-white font-mono placeholder-zinc-600 outline-none focus:border-blue-500 transition"
              />
              <button
                type="submit"
                disabled={loading || !inputAddress.trim()}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-xs rounded-2xl transition shadow-lg shadow-blue-500/20 shrink-0 cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <SaveIcon className="w-4 h-4" />}
                <span>Save & Update Address</span>
              </button>
            </div>
          </div>
        </form>

        {/* AUTOMATIC NOTE BOX */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 sm:p-5 text-xs text-amber-200 leading-relaxed space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-400 text-sm">
            <Zap className="w-4 h-4 shrink-0" />
            <span>AUTOMATIC NOTE & STATUS</span>
          </div>
          <p className="font-mono text-zinc-200">
            {autoNote || `⚡ AUTOMATIC NOTE: Active server routing target is "${serverAddress}". All music queries, audio proxy streams, AI playlists, and LRCLib lyrics lookups route directly through this server.`}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={handleTestPing}
              disabled={testingPing}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
            >
              {testingPing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
              <span>Test Ping Connection</span>
            </button>
            <button
              onClick={() => {
                setInputAddress('http://localhost:3000');
                handleInputChange('http://localhost:3000');
              }}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-xl transition cursor-pointer"
            >
              Reset to Default Address
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1.5: USER PRIVATE SERVER / WEB ADDRESS REQUESTS & PROGRESS MANAGEMENT */}
      <div className="bg-zinc-950 border border-indigo-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                User Server Requests & Progress Manager
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono">
                  {userServerRequests.length} Requests
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Update web addresses, progress statuses (Pending, In Progress, Completed), and user notes saved in database
              </p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-xl transition"
            title="Refresh User Requests"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {userServerRequests.length === 0 ? (
          <div className="bg-zinc-900/60 border border-zinc-800 p-8 rounded-2xl text-center space-y-2 text-zinc-400 text-xs">
            <Server className="w-8 h-8 mx-auto opacity-40 text-indigo-400" />
            <p className="font-bold text-white">No user server requests submitted yet</p>
            <p className="max-w-md mx-auto text-zinc-500">
              When users submit a private server or web address request from their Private Server tab, it will appear here for you to manage, assign addresses, and provide notes.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {userServerRequests.map((reqItem) => {
              const key = reqItem.username.toLowerCase();
              const form = editForms[key] || {
                status: reqItem.status,
                adminNotes: reqItem.adminNotes || '',
                assignedAddress: reqItem.assignedAddress || '',
                saving: false,
              };

              return (
                <div key={reqItem.id} className="bg-zinc-900/90 border border-zinc-800/90 p-5 rounded-2xl space-y-4 text-xs">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-white text-sm">@{reqItem.username}</span>
                        <p className="text-[10px] text-zinc-500 font-mono">Submitted: {new Date(reqItem.createdAt).toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold text-zinc-500">Change Progress:</span>
                      <select
                        value={form.status}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setEditForms(prev => ({
                            ...prev,
                            [key]: { ...form, status: val }
                          }));
                        }}
                        className={`bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs font-bold outline-none cursor-pointer ${
                          form.status === 'Completed' ? 'text-emerald-400 border-emerald-500/50' :
                          form.status === 'In Progress' ? 'text-blue-400 border-blue-500/50' :
                          form.status === 'Rejected' ? 'text-red-400 border-red-500/50' :
                          'text-amber-300 border-amber-500/50'
                        }`}
                      >
                        <option value="Pending" className="bg-zinc-900 text-amber-300">Pending</option>
                        <option value="In Progress" className="bg-zinc-900 text-blue-400">In Progress</option>
                        <option value="Completed" className="bg-zinc-900 text-emerald-400">Completed</option>
                        <option value="Rejected" className="bg-zinc-900 text-red-400">Rejected</option>
                      </select>
                    </div>
                  </div>

                  {/* Requested Address & User Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/80">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-500">Requested Address / Host</span>
                      <p className="font-mono font-bold text-indigo-300 mt-0.5">{reqItem.requestedAddress}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-500">User Notes</span>
                      <p className="text-zinc-300 mt-0.5 italic">{reqItem.userNotes || 'No additional user notes provided.'}</p>
                    </div>
                  </div>

                  {/* Admin Editable Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-zinc-400">Assigned Web / Server Address</label>
                      <input
                        type="text"
                        value={form.assignedAddress}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditForms(prev => ({
                            ...prev,
                            [key]: { ...form, assignedAddress: val }
                          }));
                        }}
                        placeholder="e.g. http://192.168.1.100:3000 or https://user-custom.net"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-700 outline-none focus:border-indigo-500 transition"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-zinc-400">Admin Notes / Progress Response for User</label>
                      <input
                        type="text"
                        value={form.adminNotes}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditForms(prev => ({
                            ...prev,
                            [key]: { ...form, adminNotes: val }
                          }));
                        }}
                        placeholder="e.g. Setting up your custom server routing now. Ready in 5 minutes."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-700 outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                  </div>

                  {/* Save button */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={form.saving}
                      onClick={() => handleSaveUserRequest(reqItem.username)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5 cursor-pointer"
                    >
                      {form.saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>Save Changes for @{reqItem.username}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 1.6: REGISTERED ACCOUNTS DATABASE DIRECTORY */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Database Registered User Accounts
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                  {registeredAccounts.length} Total Users
                </span>
              </h2>
              <p className="text-xs text-zinc-400">All registered account usernames and PINs stored securely in database</p>
            </div>
          </div>
        </div>

        {registeredAccounts.length === 0 ? (
          <p className="text-xs text-zinc-500 p-4 text-center bg-zinc-900/50 rounded-xl border border-zinc-800">
            No registered accounts in database yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
            {registeredAccounts.map((acc, i) => (
              <div key={i} className="bg-zinc-900/80 border border-zinc-800 p-3 rounded-xl text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-white">@{acc.username}</span>
                  <p className="text-[10px] text-zinc-500 font-mono">PIN: •••• ({acc.pin})</p>
                </div>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Saved
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Live Server Requests</h2>
              <p className="text-xs text-zinc-400">Incoming API traffic, status codes, and latency</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-blue-600 rounded"
              />
              <span>Auto-Refresh (3s)</span>
            </label>
            <button
              onClick={fetchAdminData}
              className="p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-xl transition"
              title="Manual Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Requests Table / List */}
        <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-2xl overflow-hidden font-mono text-xs">
          <div className="grid grid-cols-12 bg-zinc-950 px-4 py-3 text-zinc-500 font-bold uppercase text-[10px] border-b border-zinc-800">
            <span className="col-span-2">Time</span>
            <span className="col-span-2">Method</span>
            <span className="col-span-5">Path / Endpoint</span>
            <span className="col-span-2 text-right">Status</span>
            <span className="col-span-1 text-right">MS</span>
          </div>

          <div className="divide-y divide-zinc-800/50 max-h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 space-y-2">
                <Server className="w-8 h-8 mx-auto opacity-40" />
                <p>No server requests recorded yet. Try searching for a song or clicking "Test Ping Connection".</p>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-zinc-800/40 transition">
                  <span className="col-span-2 text-zinc-400">{log.timestamp}</span>
                  <span className="col-span-2 font-bold text-indigo-400">{log.method}</span>
                  <span className="col-span-5 text-zinc-200 truncate pr-2" title={log.path}>
                    {log.path}
                  </span>
                  <span className="col-span-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      log.status >= 200 && log.status < 300
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : log.status >= 400
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}>
                      {log.status} {log.status === 200 ? 'OK' : ''}
                    </span>
                  </span>
                  <span className="col-span-1 text-right text-zinc-400">{log.durationMs}ms</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

function SaveIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
      <polyline points="17 21 17 13 7 13 7 21"/>
      <polyline points="7 3 7 8 15 8"/>
    </svg>
  );
}
