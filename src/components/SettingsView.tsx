import React from 'react';
import { Shield, Database, Trash2, ShieldCheck, PieChart, Settings, Repeat, Clock, Sparkles, Plus, Play, Info, Layers, CheckCircle2, History, ListMusic, BrainCircuit, User, Smartphone, Sliders } from 'lucide-react';
import { PlayActivityInfo } from '../types';

interface SettingsViewProps {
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
 privacyMode?: boolean;
 setPrivacyMode?: (enabled: boolean) => void;
 userProfile?: any | null;
 onSaveProfile?: (profile: any) => void;
 onOpenAuthModal?: () => void;
 onOpenSyncModal?: () => void;
  activeDevices?: string[];
  onOpenPrivateServer?: () => void;
}

export function SettingsView({
 aiEnabled,
 setAiEnabled,
 sleepSecondsLeft,
 sleepTimerOption,
 handleSetSleepTimer,
 onClearHistory,
 onClearPlaylists,
 onClearCache,
 showToast,
 activityLog,
 privacyMode = false,
 setPrivacyMode = () => {},
 userProfile,
 onOpenAuthModal,
 onOpenSyncModal,
  activeDevices = [],
 onSaveProfile,
  onOpenPrivateServer,
}: SettingsViewProps) {
 
  const [cacheSize, setCacheSize] = React.useState<string>('0 MB');
  const [cachedTracks, setCachedTracks] = React.useState<number>(0);
  const [syncedDevices, setSyncedDevices] = React.useState<number>(1);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState<boolean>(
    localStorage.getItem('analytics_enabled') !== 'false'
  );

  React.useEffect(() => {
    // Estimate cache usage
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(estimate => {
        if (estimate.usage) {
          setCacheSize((estimate.usage / (1024 * 1024)).toFixed(1) + ' MB');
        }
      });
    }
    
    // Count cached tracks
    if ('caches' in window) {
      caches.open('audio-cache').then(cache => {
        cache.keys().then(keys => {
          setCachedTracks(keys.length);
        });
      });
    }

    // Estimate synced devices based on localStorage
    setSyncedDevices(activeDevices && activeDevices.length > 0 ? activeDevices.length : 1);
  }, [activeDevices]);

  const toggleAnalytics = () => {
    const newState = !analyticsEnabled;
    setAnalyticsEnabled(newState);
    localStorage.setItem('analytics_enabled', newState.toString());
    showToast(newState ? "Anonymous usage analytics enabled" : "Anonymous usage analytics disabled");
  };

  const [streamingQuality, setStreamingQuality] = React.useState(localStorage.getItem('streamingQuality') || 'hd1080');

 
  const [isEditingProfile, setIsEditingProfile] = React.useState(false);
 const [editName, setEditName] = React.useState('');
 const [editUsername, setEditUsername] = React.useState('');
 const [editOldPin, setEditOldPin] = React.useState('');
 const [editNewPin, setEditNewPin] = React.useState('');
 const [isUpdating, setIsUpdating] = React.useState(false);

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
     const payload: any = { username: userProfile.username, pin: userProfile.pin };
     if (editName.trim() !== (userProfile.fullName || '')) {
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

 const handleDeleteAccount = async () => {
   if (!userProfile) return;
   const p = prompt("Are you sure you want to delete your account? This action cannot be undone. Enter your 4-digit PIN to confirm:");
   if (!p) return;
   if (p !== userProfile.pin) {
     showToast("Incorrect PIN. Account deletion cancelled.");
     return;
   }
   if (!confirm("FINAL WARNING: All your data will be permanently deleted. Continue?")) return;
   
   setIsUpdating(true);
   try {
     const res = await fetch('/api/auth/delete', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ username: userProfile.username, pin: userProfile.pin })
     });
     if (res.ok) {
       showToast("Account deleted successfully.");
       if (onSaveProfile) onSaveProfile(null);
     } else {
       const data = await res.json();
       showToast(data.error || 'Failed to delete account');
     }
   } catch (err) {
     showToast('Network error');
   } finally {
     setIsUpdating(false);
   }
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
   <div className="flex items-start justify-between gap-4">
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
                  <button onClick={handleDeleteAccount} className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs font-bold hover:bg-red-500/20 transition ml-auto">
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
 <div className="flex items-start justify-between gap-4">
 <div className="min-w-0 pr-4">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none"><CheckCircle2 className="w-5 h-5 text-[var(--accent)]" /> Privacy Mode</h3>
 <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">When active, no listening history will be sent to any server or saved locally on your device.</p>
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
 <div className="flex items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-6">
 <div className="min-w-0 pr-4">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none"><Repeat className="w-5 h-5 text-[var(--accent)]" /> Auto-Play</h3>
 <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">Automatically appends tailored recommended songs to your play queue after finishing.</p>
 </div>
 <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
 <input type="checkbox" checked={aiEnabled} onChange={(e) => {
 setAiEnabled(e.target.checked);
 showToast(e.target.checked ?"Auto-Play enabled" :"Auto-Play disabled");
 }} className="sr-only peer" />
 <div className="w-12 h-7 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full peer peer-checked:border-[var(--accent)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-5.5 after:w-5.5 after:shadow-sm-tone peer-checked:bg-[var(--accent)] transition duration-200"></div>
 </label>
 </div>

 {/* Bedtime Sleep countdown trigger */}
 <div className="pt-6 border-t border-[var(--border-subtle)]">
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
 
 <div className="grid grid-cols-4 gap-3">
 {[0, 15, 30, 60].map((mins) => (
 <button
 key={mins}
 onClick={() => {
 handleSetSleepTimer(mins);
 if (mins === 0) showToast("Sleep timer turned off");
 else showToast(`Sleep timer set for ${mins} minutes`);
 }}
 className={`py-3 text-sm rounded-xl font-bold border transition text-center cursor-pointer ${
 (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
 ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--text-primary)] shadow-md-tone'
 : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] focus-ring'
 }`}
 >
 {mins === 0 ? 'Off' :`${mins}m`}
 </button>
 ))}
 </div>
 </div>

 {/* Streaming Quality */}
 <div className="pt-6 border-t border-[var(--border-subtle)]">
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

 {/* YouTube Sign In / Cookie sync */}
 <div className="pt-6 border-t border-[var(--border-subtle)]">
 <div className="flex items-center justify-between mb-2">
 <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 select-none">
 <Sparkles className="w-5 h-5 text-[var(--accent)]" /> Sync YouTube Music
 </h3>
 </div>
 <p className="text-sm text-[var(--text-muted)] mb-4 leading-relaxed">
 Authenticate your personal account to unlock exclusive personalized playlists and sync your real YouTube data. Paste your generated OAuth cookie string below:
 </p>
 <div className="flex gap-2">
 <input
 type="password"
 placeholder="x-yt-cookie string..."
 className="flex-1 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring transition shadow-sm"
 onKeyDown={(e) => {
 if (e.key === 'Enter') {
 const val = (e.currentTarget as HTMLInputElement).value;
 if (val) {
 localStorage.setItem('ytm_cookie', val);
 (e.currentTarget as HTMLInputElement).value = '';
 showToast("YouTube Music Authenticated");
 }
 }
 }}
 />
 <button 
 onClick={() => showToast("Please paste cookie into the input and press Enter.")}
 className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] text-[var(--text-primary)] text-sm px-6 font-bold rounded-xl border border-[var(--border-subtle)] transition shadow-sm-tone focus-ring"
 >
 Save
 </button>
 </div>
 </div>

 
        {/* Mobile Private Server Link */}
        {onOpenPrivateServer && (
          <div className="pt-6 border-t border-[var(--border-subtle)] md:hidden">
            <h3 className="text-[var(--text-primary)] font-bold text-base flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-[var(--accent)]" />
              Private Server Access
            </h3>
            <button
              onClick={onOpenPrivateServer}
              className="w-full flex items-center justify-between bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-primary)] p-4 rounded-xl transition cursor-pointer border border-[var(--border-str)] hover:border-[var(--accent)]"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent)]/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-sm">Manage Private Server</p>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Stream without restrictions</p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-[var(--surface-base)] flex items-center justify-center">
                <span className="text-[var(--text-secondary)]">→</span>
              </div>
            </button>
          </div>
        )}


 
        {/* Privacy & Local Data Dashboard */}
        <div className="pt-8 mt-8 border-t border-[var(--border-subtle)]">
          <h3 className="text-[var(--text-primary)] font-bold text-xl flex items-center gap-2 select-none mb-2 tracking-tight">
            <Shield className="w-6 h-6 text-[var(--accent)]" /> 
            Privacy & Data Dashboard
          </h3>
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
 <h3 className="text-[var(--text-primary)] font-bold text-xl flex items-center gap-2 select-none mb-2 tracking-tight">
 <History className="w-6 h-6 text-[var(--accent)]" /> My Activity
 </h3>
 <p className="text-sm text-[var(--text-muted)] mb-6 leading-relaxed">
 Every detail used to power your recommendations. We track sessions to understand your engagement level with tracks.
 </p>
 
 <div className="bg-[var(--surface-elevated)]/50 rounded-2xl border border-[var(--border-subtle)] p-1 overflow-hidden">
 {activityLog && activityLog.length > 0 ? (
 <div className="max-h-[500px] overflow-y-auto">
 {activityLog.map((log, i) => (
 <div key={i} className="flex items-center gap-4 py-1.5 px-3 rounded-xl transition-all duration-200 border bg-[var(--surface-base)] border-transparent hover:bg-[var(--surface-raised)] mb-1">
 <div className="shrink-0 mt-1">
 {log.skipped ? (
 <div className="w-8 h-8 rounded-full bg-[var(--color-red-500)]/10 text-[var(--color-red-400)] flex items-center justify-center border border-[var(--color-red-500)]/20" title="Skipped">
 <span className="text-[10px] font-black">SKIP</span>
 </div>
 ) : (
 <div className="w-8 h-8 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center border border-[var(--accent)]/20" title="Completed">
 <CheckCircle2 className="w-4 h-4" />
 </div>
 )}
 </div>
 <div className="min-w-0 flex-1 flex flex-col gap-1">
 <div className="flex items-start justify-between gap-4"><div className="font-bold text-[var(--text-primary)] text-sm truncate flex-1">{log.song.name}</div><div className="text-[10px] text-[var(--text-muted)] font-mono shrink-0 whitespace-nowrap">{new Date(log.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div></div><div className="text-xs text-[var(--text-secondary)] font-medium truncate">{log.song.artist?.name || 'Unknown Artist'}</div>
 <div className="text-[10px] flex items-center gap-2 mt-1">
 <span className="bg-[var(--surface-elevated)] border border-[var(--border-str)] px-2 py-0.5 rounded text-[var(--text-secondary)] font-mono">
 Duration: {Math.round(log.playedDuration)}s / {Math.round(log.totalDuration)}s
 </span>
 <span className="bg-[var(--surface-elevated)] border border-[var(--border-str)] px-2 py-0.5 rounded text-[var(--text-secondary)] font-mono">
 {Math.round((log.playedDuration / Math.max(log.totalDuration, 1)) * 100)}% Match
 </span>
 </div>
 </div>
 </div>
 ))}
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
 </div>
 );
}
