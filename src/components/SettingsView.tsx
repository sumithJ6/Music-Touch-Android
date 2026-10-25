import React from 'react';
import { Compass, Shield, Database, Trash2, ShieldCheck, PieChart, Settings, Repeat, Clock, Sparkles, Plus, Play, Info, Layers, CheckCircle2, History, ListMusic, BrainCircuit, User, Smartphone, Sliders, RefreshCw } from 'lucide-react';
import { PlayActivityInfo, YTSong } from '../types';
import { getArtistName } from '../utils';

function formatActivitySeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}

interface SettingsViewProps {
 exploreConfig?: { isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean };
 setExploreConfig?: (config: any) => void;
 aiEnabled: boolean;
 setAiEnabled: (enabled: boolean) => void;
 sleepSecondsLeft: number | null;
 sleepTimerOption: number;
 handleSetSleepTimer: (mins: number) => void;
 onClearHistory: () => void;
 onClearPlaylists: () => void;
 onClearCache?: () => void;
 showToast: (msg: string) => void;
 activityLog: PlayActivityInfo[];
 currentTrack?: YTSong | null;
 isPlaying?: boolean;
 privacyMode?: boolean;
 setPrivacyMode?: (enabled: boolean) => void;
 userProfile?: any | null;
 onSaveProfile?: (profile: any) => void;
 onOpenAuthModal?: () => void;
 onOpenSyncModal?: () => void;
  activeDevices?: string[];
  handedness?: 'right' | 'left';
  onSetHandedness?: (mode: 'right' | 'left') => void;
}

export function SettingsView({ exploreConfig, setExploreConfig, aiEnabled, setAiEnabled, sleepSecondsLeft, sleepTimerOption, handleSetSleepTimer, onClearHistory, onClearPlaylists, onClearCache, showToast, activityLog, currentTrack, isPlaying, privacyMode, setPrivacyMode, userProfile, onSaveProfile, onOpenAuthModal, onOpenSyncModal, activeDevices, handedness = 'right', onSetHandedness }: SettingsViewProps) {
  const [showCustomTimerInput, setShowCustomTimerInput] = React.useState(false);
  const [customTimerValue, setCustomTimerValue] = React.useState('');
 
  const [cacheSize, setCacheSize] = React.useState<string>('0 MB');
  const [cachedTracks, setCachedTracks] = React.useState<number>(0);
  const [syncedDevices, setSyncedDevices] = React.useState<number>(1);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState<boolean>(
    localStorage.getItem('analytics_enabled') !== 'false'
  );

    const fetchStorageData = () => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(estimate => {
        if (estimate.usage !== undefined) {
          setCacheSize((estimate.usage / (1024 * 1024)).toFixed(1) + ' MB');
        }
      });
    }
    if ('caches' in window) {
      caches.open('audio-cache').then(cache => {
        cache.keys().then(keys => {
          setCachedTracks(keys.length);
        });
      });
    }
    setSyncedDevices(activeDevices && activeDevices.length > 0 ? activeDevices.length : 1);
  };

  React.useEffect(() => {
    fetchStorageData();
  }, [activeDevices]);

  const toggleAnalytics = () => {
    const newState = !analyticsEnabled;
    setAnalyticsEnabled(newState);
    localStorage.setItem('analytics_enabled', newState.toString());
    showToast(newState ? "Anonymous usage analytics enabled" : "Anonymous usage analytics disabled");
  };

  const [streamingQuality, setStreamingQuality] = React.useState(localStorage.getItem('streamingQuality') || 'hd1080');

  const [aiProvider, setAiProvider] = React.useState<'gemini' | 'openai' | 'openrouter'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userAiConfig') || '{}');
      return saved.provider || 'gemini';
    } catch {
      return 'gemini';
    }
  });
  const [aiApiKey, setAiApiKey] = React.useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userAiConfig') || '{}');
      return saved.apiKey || '';
    } catch {
      return '';
    }
  });
  const [aiModel, setAiModel] = React.useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userAiConfig') || '{}');
      return saved.model || '';
    } catch {
      return '';
    }
  });

  const handleSaveAiConfig = () => {
    const cleanKey = aiApiKey.trim();
    if (!cleanKey) {
      localStorage.removeItem('userAiConfig');
      showToast('User AI API key removed. Using standard iTunes catalog discovery.');
      return;
    }
    localStorage.setItem('userAiConfig', JSON.stringify({
      provider: aiProvider,
      apiKey: cleanKey,
      model: aiModel.trim()
    }));
    showToast('Your personal AI API key has been saved locally on this device.');
  };
  const [isEditingProfile, setIsEditingProfile] = React.useState(false);
 const [editName, setEditName] = React.useState('');
 const [editUsername, setEditUsername] = React.useState('');
 const [editOldPin, setEditOldPin] = React.useState('');
 const [editNewPin, setEditNewPin] = React.useState('');
 const [isUpdating, setIsUpdating] = React.useState(false);
  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [deletePinInput, setDeletePinInput] = React.useState("");
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

 React.useEffect(() => {
   if (userProfile && isEditingProfile) {
     setEditName(userProfile.fullName || '');
     setEditUsername(userProfile.username || '');
     setEditOldPin('');
     setEditNewPin('');
   }
 }, [userProfile, isEditingProfile]);

 const handleUpdateProfile = async (e: React.FormEvent) => {
   e.preventDefault();
   if (!userProfile) return;
   setIsUpdating(true);
   try {
     const payload: any = {
       username: userProfile.username,
       pin: userProfile.pin,
       sessionToken: userProfile.sessionToken
     };
     if (editName.trim() !== (userProfile.fullName || '')) {
       payload.newFullName = editName.trim();
       payload.newName = editName.trim();
     }
     if (editUsername.trim() !== userProfile.username) {
       payload.newUsername = editUsername.trim();
     }
     if (editOldPin && editNewPin) {
       payload.oldPin = editOldPin;
       payload.newPin = editNewPin;
     }
     const res = await fetch('/api/auth/update', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(payload)
     });
     const data = await res.json();
     if (res.ok) {
       showToast(data.message);
       if (onSaveProfile) {
         onSaveProfile(data.userProfile);
       }
       setIsEditingProfile(false);
     } else {
       showToast(data.error || 'Failed to update profile');
     }
   } catch (err) {
     showToast('Network error');
   } finally {
     setIsUpdating(false);
   }
 };

 const openDeleteModal = () => {
    setDeletePinInput("");
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    if (!deletePinInput || deletePinInput.length !== 4) {
      setDeleteError("Please enter your 4-digit security PIN to confirm.");
      return;
    }
    if (userProfile.pin && deletePinInput !== userProfile.pin) {
      setDeleteError("Incorrect 4-digit PIN. Please enter your account PIN to confirm.");
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/auth/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: userProfile.username, pin: deletePinInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error || "Incorrect 4-digit PIN.");
        setIsDeleting(false);
        return;
      }
    } catch (err) {
      console.warn("Delete account network warning", err);
    }
    // Wipe local user state
    localStorage.removeItem("userProfile");
    localStorage.removeItem("followedArtists");
    localStorage.removeItem("user_activity_log");
    window.dispatchEvent(new Event("followedArtistsUpdated"));
    if (onSaveProfile) onSaveProfile(null);
    setShowDeleteModal(false);
    setIsDeleting(false);
    showToast("Account deleted successfully.");
  };

  const handleQualityChange = (quality: string) => {
   setStreamingQuality(quality);
   localStorage.setItem('streamingQuality', quality);
   showToast(`Streaming quality set to ${quality === 'hd1080' ? 'Highest' : quality === 'large' ? 'Medium' : 'Data Saver'}. Will apply on next track.`);
 };

 return (
 <div className="flex-1 overflow-y-auto px-4 py-8 pb-32">
 <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-300">
 <h2 className="text-2xl font-black text-[var(--text-primary)] flex items-center gap-3 select-none border-b border-[var(--border-subtle)] pb-4">
 <Settings className="w-6 h-6 text-[var(--accent)]" />
            Arena Configuration
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-6 mt-[-1.5rem] select-none">Your Personal Music Arena. Your rules, your privacy.</p>

          {/* Account & On-Device Auth Section */}
 <div className="bg-[var(--accent)]/10 border border-[var(--accent)]/20 rounded-2xl p-5 space-y-4">
   <div className="flex items-start justify-between gap-4 bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
     <div className="space-y-1">
       <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2">
         <User className="w-5 h-5 text-[var(--accent)]" />
         On-Device Account Profile
       </h3>
       <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
         {userProfile ? `Logged in as @${userProfile.username}` : 'No account created yet on this device.'}
       </p>
     </div>
     {onOpenAuthModal && (
       <button
         onClick={onOpenAuthModal}
         className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] text-xs font-bold rounded-xl transition shadow-md shadow-[var(--accent)]/20 cursor-pointer shrink-0"
       >
         {userProfile ? 'Manage Account' : 'Sign Up / Sign In'}
       </button>
     )}
   </div>

   {onOpenSyncModal && (
     <div className="pt-3 border-t border-[var(--accent)]/10 flex items-center justify-between">
       <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
         <Smartphone className="w-4 h-4 text-[var(--accent)]" />
         <span>Direct P2P Device-to-Device Sync</span>
       </div>
       <button
         onClick={onOpenSyncModal}
         className="px-3 py-1.5 bg-[var(--surface-raised)] hover:bg-[var(--border-str)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold rounded-lg transition cursor-pointer"
       >
         Open Sync Tool
       </button>
     </div>
   )}
 </div>
 
 <div className="space-y-8">
 
        {/* Explore Page Customization */}
        {exploreConfig && setExploreConfig && (
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 mb-8">
            <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 mb-4">
              <Compass className="w-5 h-5 text-[var(--accent)]" />
              Explore Page Customization
            </h3>
            
            <div className="flex items-start justify-between gap-4 py-2 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Keep Completely Blank</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Hide all default content on the explore page</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input type="checkbox" checked={Boolean(exploreConfig.isBlank)} onChange={(e) => setExploreConfig({ ...exploreConfig, isBlank: e.target.checked })} className="sr-only peer" />
                <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
              </label>
            </div>
            
            <div className="flex items-start justify-between gap-4 py-2 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Show Activity Recommendations</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Display recommendations based on your listening history</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input type="checkbox" checked={Boolean(exploreConfig.showRecommendations)} onChange={(e) => setExploreConfig({ ...exploreConfig, showRecommendations: e.target.checked })} className="sr-only peer" />
                <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
              </label>
            </div>

            <div className="py-3 space-y-2">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Custom Background URL</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Set a background image for the explore page</p>
              </div>
              <input 
                type="text" 
                value={exploreConfig.bgUrl || ''} 
                onChange={(e) => setExploreConfig({ ...exploreConfig, bgUrl: e.target.value })} 
                placeholder="https://example.com/image.jpg"
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            
            <div className="py-3 space-y-2">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">Custom Background Color</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Set a color code (e.g. #ff0000 or rgba(0,0,0,0.5))</p>
              </div>
              <input 
                type="text" 
                value={exploreConfig.bgColor || ''} 
                onChange={(e) => setExploreConfig({ ...exploreConfig, bgColor: e.target.value })} 
                placeholder="#000000"
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}

        {/* Account Profile Management */}
        {userProfile && (
          <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 mb-8">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-[var(--accent)]" />
              Manage Account
            </h3>
            
            {!isEditingProfile ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Username</p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">@{userProfile.username}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">Full Name</p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{userProfile.fullName || 'Anonymous User'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button onClick={() => setIsEditingProfile(true)} className="px-4 py-2 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] transition">
                    Edit Profile & PIN
                  </button>
                  <button onClick={openDeleteModal} className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold hover:bg-red-500/20 transition ml-auto">
                    Delete Account
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdateProfile} className="space-y-4 border-t border-[var(--border-str)] pt-4 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)]">Username</label>
                    <input type="text" value={editUsername} onChange={e => setEditUsername(e.target.value.replace(/\s/g, ''))} placeholder="Username" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[var(--text-primary)]">Full Name</label>
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Anonymous User" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-primary)]">Change PIN (Optional)</label>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="password" maxLength={4} inputMode="numeric" value={editOldPin} onChange={e => setEditOldPin(e.target.value.replace(/\D/g, ''))} placeholder="Old PIN" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-center font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    <input type="password" maxLength={4} inputMode="numeric" value={editNewPin} onChange={e => setEditNewPin(e.target.value.replace(/\D/g, ''))} placeholder="New PIN" className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-center font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button type="button" onClick={() => setIsEditingProfile(false)} className="px-4 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl text-xs font-bold text-[var(--text-primary)] transition">Cancel</button>
                  <button type="submit" disabled={isUpdating || ((editOldPin || editNewPin) && (editOldPin.length !== 4 || editNewPin.length !== 4)) || editUsername.length < 2} className="flex-1 py-2.5 bg-[var(--accent)] rounded-xl text-xs font-bold text-[var(--text-on-accent)] disabled:opacity-50 transition">
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

 {/* Privacy Mode */}
 <div className="flex items-start justify-between gap-4 bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
 <div className="min-w-0 pr-4">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none"><CheckCircle2 className="w-5 h-5 text-[var(--accent)]" /> Privacy Mode</h3>
 <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">Turn off all tracking and just listen to songs without taking any phone storage. No history, no queues, no playlists saved.</p>
 </div>
 <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
 <input type="checkbox" checked={privacyMode} onChange={(e) => {
 setPrivacyMode(e.target.checked);
 showToast(e.target.checked ?"Privacy Mode enabled" :"Privacy Mode disabled");
 }} className="sr-only peer" />
 <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
 </label>
 </div>

 {/* Auto play state checkable */}
 <div className="flex items-start justify-between gap-4 bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
 <div className="min-w-0 pr-4">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none"><Repeat className="w-5 h-5 text-[var(--accent)]" /> Auto-Play</h3>
 <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">Automatically maintains at least 10 upcoming songs in your play queue.</p>
 </div>
 <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
 <input type="checkbox" checked={aiEnabled} onChange={(e) => {
 setAiEnabled(e.target.checked);
 showToast(e.target.checked ?"Auto-Play enabled" :"Auto-Play disabled");
 }} className="sr-only peer" />
 <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
 </label>
 </div>

 {/* User-Provided AI API Key (BYOK) */}
 <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl space-y-4">
   <div className="flex items-center justify-between">
     <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none">
       <BrainCircuit className="w-5 h-5 text-[var(--accent)]" /> Bring Your Own AI Key (Optional)
     </h3>
     <span className="text-xs bg-[var(--surface-elevated)] text-[var(--accent)] font-bold px-2.5 py-1 rounded-md border border-[var(--border-subtle)]">
       {aiApiKey.trim() ? 'Custom Key Active' : 'No Key Set'}
     </span>
   </div>
   <p className="text-xs text-[var(--text-muted)] leading-relaxed">
     No server-side AI API keys are used. Enter your own API key (stored only in your browser) to unlock AI-curated recommendations and playlist generation, or leave blank to use fast iTunes catalog discovery.
   </p>
   <div className="grid grid-cols-3 gap-2">
     {[
       { id: 'gemini' as const, label: 'Gemini' },
       { id: 'openai' as const, label: 'OpenAI' },
       { id: 'openrouter' as const, label: 'OpenRouter' }
     ].map(p => (
       <button
         key={p.id}
         type="button"
         onClick={() => setAiProvider(p.id)}
         className={`py-2 text-xs rounded-xl font-bold border transition cursor-pointer ${
           aiProvider === p.id
             ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)]'
             : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
         }`}
       >
         {p.label}
       </button>
     ))}
   </div>
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
     <input
       type="password"
       value={aiApiKey}
       onChange={e => setAiApiKey(e.target.value)}
       placeholder="Paste your API key..."
       className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
     />
     <input
       type="text"
       value={aiModel}
       onChange={e => setAiModel(e.target.value)}
       placeholder={aiProvider === 'gemini' ? 'Model (optional, e.g. gemini-3.8-flash)' : 'Model (optional, e.g. gpt-4o-mini)'}
       className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-3 py-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
     />
   </div>
   <div className="flex items-center justify-end gap-2">
     {aiApiKey.trim() && (
       <button
         type="button"
         onClick={() => {
           setAiApiKey('');
           setAiModel('');
           localStorage.removeItem('userAiConfig');
           showToast('Removed custom AI API key.');
         }}
         className="px-3 py-2 rounded-xl text-xs font-bold bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
       >
         Clear Key
       </button>
     )}
     <button
       type="button"
       onClick={handleSaveAiConfig}
       className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
     >
       Save AI Key
     </button>
   </div>
 </div>

 {/* Bedtime Sleep countdown trigger */}
 <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
 <div className="flex items-center justify-between mb-3">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none">
 <Clock className="w-5 h-5 text-[var(--accent)]" /> Sleep Timer
 </h3>
 {sleepSecondsLeft !== null && (
 <span className="text-sm bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 font-medium font-mono py-1 px-3 rounded-md select-none">
 {Math.floor(sleepSecondsLeft / 60)}m left
 </span>
 )}
 </div>
 <p className="text-sm text-[var(--text-muted)] mb-5">Set a countdown timer to shut off audio stream automatically for bedtime listening.</p>
 
 <div className="grid grid-cols-5 gap-3"> {[0, 15, 30, 60, -1].map((mins) => ( <button key={mins} onClick={() => { if (mins === -1) { setShowCustomTimerInput(true); return; } setShowCustomTimerInput(false); handleSetSleepTimer(mins); if (mins === 0) showToast("Sleep timer turned off"); else showToast(`Sleep timer set for ${mins} minutes`); }} className={`py-3 text-sm rounded-xl font-bold border transition text-center cursor-pointer ${ (mins === 0 && sleepSecondsLeft === null && !showCustomTimerInput) || (mins > 0 && sleepTimerOption === mins && !showCustomTimerInput) || (mins === -1 && (showCustomTimerInput || (sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption)))) ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone' : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring' }`} > {mins === 0 ? 'Off' : mins === -1 ? (sleepTimerOption !== 0 && ![15,30,60].includes(sleepTimerOption) && !showCustomTimerInput ? `${sleepTimerOption}m` : 'Custom') : `${mins}m`} </button> ))} </div> {showCustomTimerInput && <div className="mt-4 flex gap-2 items-center"> <input type="number" min="1" max="1440" placeholder="Minutes" value={customTimerValue} onChange={(e) => setCustomTimerValue(e.target.value)} className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] flex-1" /> <button onClick={() => { const val = parseInt(customTimerValue); if (!isNaN(val) && val > 0) { handleSetSleepTimer(val); showToast(`Sleep timer set for ${val} minutes`); setShowCustomTimerInput(false); } else { showToast("Enter a valid number"); } }} className="px-4 py-2 bg-[var(--accent)] text-[var(--text-primary)] rounded-xl text-sm font-bold">Set</button> </div>} </div> {/* Streaming Quality */}
 <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
 <div className="flex items-center justify-between mb-2">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none">
 <Sliders className="w-5 h-5 text-[var(--accent)]" /> Audio & Video Quality
 </h3>
 </div>
 <p className="text-sm text-[var(--text-muted)] mb-5">Select the streaming quality for playback. Highest quality prioritizes best audio and 1080p video (if video mode is used).</p>
 
 <div className="grid grid-cols-3 gap-3">
 {[
   { id: 'hd1080', label: 'Highest' },
   { id: 'large', label: 'Medium' },
   { id: 'tiny', label: 'Data Saver' }
 ].map((q) => (
 <button
 key={q.id}
 onClick={() => handleQualityChange(q.id)}
 className={`py-3 text-sm rounded-xl font-bold border transition text-center cursor-pointer ${
 streamingQuality === q.id
 ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone'
 : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring'
 }`}
 >
 {q.label}
 </button>
 ))}
 </div>
 </div>

 {/* Mobile & Tablet Ergonomics (Handedness) */}
 <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] p-5 rounded-2xl">
   <div className="flex items-center justify-between mb-2">
     <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none">
       <Smartphone className="w-5 h-5 text-[var(--accent)]" /> Mobile & Tablet Ergonomics
     </h3>
     <span className="text-xs bg-[var(--surface-elevated)] text-[var(--accent)] font-bold px-2.5 py-1 rounded-md border border-[var(--border-subtle)]">
       {handedness === 'left' ? 'Left-Handed' : 'Right-Handed'}
     </span>
   </div>
   <p className="text-sm text-[var(--text-muted)] mb-5 leading-relaxed">
     Optimize one-handed touch ergonomics for mobile and tablet devices. Dynamically flips player controls and the floating video PIP to align directly with your active thumb.
   </p>
   
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
     {[
       { id: 'right' as const, label: 'Right-Handed (Default)', desc: 'Controls on right side • PIP pinned bottom-right' },
       { id: 'left' as const, label: 'Left-Handed', desc: 'Controls on left side • PIP pinned bottom-left' }
     ].map((item) => (
       <button
         key={item.id}
         type="button"
         onClick={() => {
           if (onSetHandedness) {
             onSetHandedness(item.id);
           }
         }}
         className={`p-4 rounded-xl font-bold border transition text-left cursor-pointer flex flex-col gap-1 ${
           handedness === item.id
             ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone'
             : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)]'
         }`}
       >
         <div className="text-sm font-bold flex items-center justify-between">
           {item.label}
           {handedness === item.id && <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />}
         </div>
         <div className={`text-xs ${handedness === item.id ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
           {item.desc}
         </div>
       </button>
     ))}
   </div>
 </div>

 <div className="pt-8 mt-8 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[var(--text-primary)] font-bold text-xl flex items-center gap-2 select-none tracking-tight">
              <Shield className="w-6 h-6 text-[var(--accent)]" /> 
              Privacy & Data Dashboard
            </h3>
            <button onClick={() => { fetchStorageData(); showToast("Data refreshed"); }} className="flex items-center gap-2 text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-raised)] px-3 py-1.5 rounded-full border border-[var(--border-subtle)] hover:border-[var(--border-str)] transition">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <p className="text-sm text-[var(--text-muted)] mb-6 leading-relaxed">
            Monitor what is stored on this device and control what data leaves your browser.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <Database className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Local Storage</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{cacheSize}</div>
              <div className="text-xs text-[var(--text-muted)]">IndexedDB & Cache used</div>
            </div>

            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <PieChart className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Cached Tracks</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{cachedTracks}</div>
              <div className="text-xs text-[var(--text-muted)]">Saved for offline playback</div>
            </div>

            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <Smartphone className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Synced Devices</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{syncedDevices}</div>
              <div className="text-xs text-[var(--text-muted)]">Linked via PIN Sync</div>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between bg-[var(--surface-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
              <div>
                <h4 className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                  Share Anonymous Analytics
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1">Help improve the app by sending basic crash reports.</p>
              </div>
              <button 
                onClick={toggleAnalytics}
                className={`w-12 h-6 rounded-full transition-colors relative ${analyticsEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-raised)] border border-[var(--border-str)]'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${analyticsEnabled ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>

          {/* Utility deletion shortcut integrated into Privacy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button 
              onClick={onClearHistory}
              className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center gap-3"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[var(--color-red-500)]/10 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              Clear Listening History
            </button>

            {onClearCache && (
              <button 
                onClick={onClearCache}
                className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center gap-3"
                type="button"
              >
                <div className="w-8 h-8 rounded-full bg-[var(--color-red-500)]/10 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                Clear Offline Audio Cache
              </button>
            )}
            <button 
              onClick={onClearPlaylists}
              className="w-full sm:col-span-2 text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center justify-center gap-3"
              type="button"
            >
               Clear All Local Playlists
            </button>
          </div>
        </div>


{/* MY ACTIVITY SECTION */}
 <div className="pt-8 mt-8 border-t border-[var(--border-subtle)]">
 <div className="flex items-center justify-between mb-2">
   <h3 className="text-[var(--text-primary)] font-bold text-xl flex items-center gap-2 select-none tracking-tight">
     <History className="w-6 h-6 text-[var(--accent)]" /> My Activity
   </h3>
   {activityLog && activityLog.length > 0 && (
     <span className="text-xs font-mono text-[var(--text-secondary)] bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-2.5 py-1 rounded-lg">
       {activityLog.length} {activityLog.length === 1 ? 'session' : 'sessions'}
     </span>
   )}
 </div>
 <p className="text-sm text-[var(--text-muted)] mb-5 leading-relaxed">
 Every detail used to power your recommendations. We track real playback duration, completion rate, and skips in real time.
 </p>

 {activityLog && activityLog.length > 0 && (() => {
   const totalSecondsListened = activityLog.reduce((sum, item) => sum + Math.max(0, Math.round(item.playedDuration || 0)), 0);
   const completedCount = activityLog.filter(item => !item.skipped).length;
   const completionRate = Math.round((completedCount / activityLog.length) * 100);
   return (
     <div className="grid grid-cols-3 gap-3 mb-5">
       <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3.5 rounded-xl">
         <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Tracks Logged</div>
         <div className="text-xl font-black text-[var(--text-primary)] mt-1">{activityLog.length}</div>
       </div>
       <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3.5 rounded-xl">
         <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Time Listened</div>
         <div className="text-xl font-black text-[var(--text-primary)] mt-1">{formatActivitySeconds(totalSecondsListened)}</div>
       </div>
       <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3.5 rounded-xl">
         <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Completion Rate</div>
         <div className="text-xl font-black text-[var(--text-primary)] mt-1">{completionRate}%</div>
       </div>
     </div>
   );
 })()}
 
 <div className="bg-[var(--surface-elevated)]/50 rounded-2xl border border-[var(--border-subtle)] p-2 overflow-hidden">
 {activityLog && activityLog.length > 0 ? (
 <div className="max-h-[500px] overflow-y-auto space-y-2 pr-1">
 {activityLog.map((log, i) => {
   const isCurrentTrack = Boolean(
     i === 0 &&
     currentTrack &&
     log.song &&
     ((currentTrack.videoId && log.song.videoId && String(currentTrack.videoId).trim() === String(log.song.videoId).trim()) ||
       (currentTrack.name && log.song.name && currentTrack.name.toLowerCase() === log.song.name.toLowerCase()))
   );
   const rawTotal = log.totalDuration && log.totalDuration > 0
     ? Math.round(log.totalDuration)
     : (log.song?.duration && log.song.duration > 0 ? Math.round(log.song.duration) : 180);
   const rawPlayed = Math.min(Math.max(0, Math.round(log.playedDuration || 0)), rawTotal);
   const listenedPct = rawTotal > 0 ? Math.min(100, Math.round((rawPlayed / rawTotal) * 100)) : 0;
   const artistDisplay = getArtistName(log.song?.artist);
   const thumbUrl = log.song?.thumbnails?.[0]?.url || log.song?.thumbnails?.[1]?.url;

   return (
     <div
       key={`${log.song?.videoId || log.song?.name || 'item'}-${log.timestamp || i}`}
       className={`flex items-center gap-3.5 p-3.5 rounded-xl transition-all duration-200 border ${
         isCurrentTrack
           ? 'bg-[var(--surface-raised)] border-[var(--accent)]/40'
           : 'bg-[var(--surface-base)] border-[var(--border-subtle)] hover:bg-[var(--surface-raised)]'
       }`}
     >
       <div className="relative shrink-0">
         {thumbUrl ? (
           <img
             src={thumbUrl}
             alt={log.song?.name || 'Track'}
             className="w-11 h-11 rounded-lg object-cover border border-[var(--border-subtle)]"
           />
         ) : (
           <div className="w-11 h-11 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center">
             <Play className="w-4 h-4 text-[var(--text-muted)]" />
           </div>
         )}
         <div className="absolute -bottom-1 -right-1">
           {isCurrentTrack && isPlaying ? (
             <div className="w-5 h-5 rounded-full bg-[var(--accent)] text-[var(--text-on-accent)] flex items-center justify-center shadow" title="Playing Now">
               <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
             </div>
           ) : log.skipped ? (
             <div className="px-1.5 py-0.5 rounded bg-[var(--color-red-500)] text-white text-[8px] font-black tracking-wider shadow" title="Skipped">
               SKIP
             </div>
           ) : (
             <div className="w-5 h-5 rounded-full bg-[var(--accent)] text-[var(--text-on-accent)] flex items-center justify-center shadow" title="Listened">
               <CheckCircle2 className="w-3 h-3" />
             </div>
           )}
         </div>
       </div>

       <div className="min-w-0 flex-1 flex flex-col gap-1">
         <div className="flex items-start justify-between gap-3">
           <div className="font-bold text-[var(--text-primary)] text-sm truncate flex-1">
             {log.song?.name || 'Unknown Track'}
           </div>
           <div className="text-[10px] text-[var(--text-muted)] font-mono shrink-0 whitespace-nowrap">
             {log.timestamp
               ? new Date(log.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
               : 'Just now'}
           </div>
         </div>
         <div className="text-xs text-[var(--text-secondary)] font-medium truncate">
           {artistDisplay}
         </div>
         <div className="text-[10px] flex flex-wrap items-center gap-2 mt-1">
           <span className="bg-[var(--surface-elevated)] border border-[var(--border-str)] px-2 py-0.5 rounded text-[var(--text-secondary)] font-mono">
             Listened: {formatActivitySeconds(rawPlayed)} / {formatActivitySeconds(rawTotal)}
           </span>
           <span
             className={`px-2 py-0.5 rounded font-mono font-bold border ${
               isCurrentTrack && isPlaying
                 ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                 : log.skipped
                 ? 'bg-[var(--color-red-500)]/10 border-[var(--color-red-500)]/30 text-[var(--color-red-400)]'
                 : 'bg-[var(--surface-elevated)] border border-[var(--border-str)] text-[var(--text-secondary)]'
             }`}
           >
             {isCurrentTrack && isPlaying
               ? `Playing • ${listenedPct}%`
               : log.skipped
               ? `Skipped • ${listenedPct}%`
               : `${listenedPct}% Listened`}
           </span>
         </div>
       </div>
     </div>
   );
 })}
 </div>
 ) : (
 <div className="p-8 text-center text-sm text-[var(--text-muted)] font-medium">
 No activity tracked yet. Play some songs to generate your profile!
 </div>
 )}
 </div>
 </div>

 </div>
 </div>
 
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[var(--surface-base)] border border-red-500/30 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Account Permanently</h3>
                <p className="text-xs text-[var(--text-secondary)]">This action is irreversible.</p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Are you sure you want to delete <strong className="text-[var(--text-primary)]">@{userProfile?.username}</strong>? All your account details, sync settings, and profile history will be permanently erased.
            </p>
            <form onSubmit={handleConfirmDeleteAccount} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[var(--text-primary)]">
                  Enter 4-Digit Security PIN to Confirm
                </label>
                <input
                  type="password"
                  maxLength={4}
                  inputMode="numeric"
                  value={deletePinInput}
                  onChange={e => {
                    setDeletePinInput(e.target.value.replace(/\D/g, ""));
                    setDeleteError(null);
                  }}
                  placeholder="••••"
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-center font-mono tracking-widest text-lg text-[var(--text-primary)] outline-none focus:border-red-500 transition"
                  autoFocus
                />
              </div>
              {deleteError && (
                <p className="text-xs text-red-400 font-medium">{deleteError}</p>
              )}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  className="px-4 py-2.5 bg-[var(--surface-elevated)] border border-[var(--border-str)] hover:bg-[var(--surface-raised)] rounded-xl text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeleting || deletePinInput.length !== 4}
                  className="px-5 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer shadow-md shadow-red-500/20"
                >
                  {isDeleting ? "Deleting..." : "Delete Permanently"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
</div>
 );
}
