import React from 'react';
import {
  Compass,
  Shield,
  Database,
  Trash2,
  ShieldCheck,
  PieChart,
  Settings,
  Repeat,
  Clock,
  Play,
  CheckCircle2,
  History,
  BrainCircuit,
  User,
  Smartphone,
  Sliders,
  RefreshCw,
  Server,
  Key,
  Download,
} from 'lucide-react';
import { PlayActivityInfo, YTSong } from '../types';
import { getArtistName, cleanSongTitle } from '../utils';
import { StorageService } from '../services/storage';

const ANDROID_APK_DOWNLOAD_URL = 'https://docs.google.com/uc?export=download&id=1H0XnBG7upkyXYVvAo0lSi2gimftIK_RI';

function formatClockDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatTotalListened(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatRelativeTime(timestamp?: number): string {
  if (!timestamp || isNaN(timestamp)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface SettingsViewProps {
  exploreConfig?: { isBlank: boolean; bgUrl: string; bgColor: string; showRecommendations: boolean };
  setExploreConfig?: (config: any) => void;
  aiEnabled: boolean;
  setAiEnabled: (enabled: boolean) => void;
  autoQueueEnabled?: boolean;
  setAutoQueueEnabled?: (enabled: boolean) => void;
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
  onPlayTrack?: (track: YTSong) => void;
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

export function SettingsView({
  exploreConfig,
  setExploreConfig,
  aiEnabled,
  setAiEnabled,
  autoQueueEnabled = true,
  setAutoQueueEnabled,
  sleepSecondsLeft,
  sleepTimerOption,
  handleSetSleepTimer,
  onClearHistory,
  onClearPlaylists,
  onClearCache,
  showToast,
  activityLog,
  currentTrack,
  isPlaying,
  onPlayTrack,
  privacyMode,
  setPrivacyMode,
  userProfile,
  onSaveProfile,
  onOpenAuthModal,
  onOpenSyncModal,
  activeDevices,
  handedness = 'right',
  onSetHandedness,
}: SettingsViewProps) {
  const [showCustomTimerInput, setShowCustomTimerInput] = React.useState(false);
  const [customTimerValue, setCustomTimerValue] = React.useState('');

  const [cacheSize, setCacheSize] = React.useState<string>('0.0 MB');
  const [cachedTracks, setCachedTracks] = React.useState<number>(0);
  const [syncedDevices, setSyncedDevices] = React.useState<number>(1);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState<boolean>(
    localStorage.getItem('analytics_enabled') !== 'false'
  );

  // BYOK (Bring Your Own Keys) state for YouTube Data API, Invidious Instance, and Custom Server Endpoint
  const initialByok = React.useMemo(() => StorageService.getByokConfigSync(), []);
  const [youtubeApiKey, setYoutubeApiKey] = React.useState<string>(initialByok.youtubeApiKey || '');
  const [invidiousUrl, setInvidiousUrl] = React.useState<string>(initialByok.invidiousUrl || '');
  const [customServerUrl, setCustomServerUrl] = React.useState<string>(initialByok.customServerUrl || '');

  const handleSaveByokInfrastructure = async () => {
    const cfg = {
      youtubeApiKey: youtubeApiKey.trim(),
      invidiousUrl: invidiousUrl.trim(),
      customServerUrl: customServerUrl.trim(),
    };
    await StorageService.setByokConfig(cfg);
    showToast('On-device BYOK endpoints & keys saved to IndexedDB.');
  };

  const handleClearByokInfrastructure = async () => {
    setYoutubeApiKey('');
    setInvidiousUrl('');
    setCustomServerUrl('');
    await StorageService.setByokConfig({});
    showToast('Cleared custom BYOK infrastructure keys.');
  };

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
  }, [activeDevices, activityLog?.length]);

  const toggleAnalytics = () => {
    const newState = !analyticsEnabled;
    setAnalyticsEnabled(newState);
    localStorage.setItem('analytics_enabled', newState.toString());
    showToast(newState ? 'Anonymous usage analytics enabled' : 'Anonymous usage analytics disabled');
  };

  const [streamingQuality, setStreamingQuality] = React.useState(
    localStorage.getItem('streamingQuality') || 'hd1080'
  );

  const [aiProvider, setAiProvider] = React.useState<'nvidia' | 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom'>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userAiConfig') || '{}');
      return saved.provider || 'nvidia';
    } catch {
      return 'nvidia';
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
  const [aiCustomEndpoint, setAiCustomEndpoint] = React.useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userAiConfig') || '{}');
      return saved.customEndpoint || '';
    } catch {
      return '';
    }
  });

  React.useEffect(() => {
    let mounted = true;
    StorageService.getUserAiConfig().then(cfg => {
      if (!mounted || !cfg) return;
      if (cfg.provider) setAiProvider(cfg.provider);
      if (cfg.apiKey) setAiApiKey(cfg.apiKey);
      if (cfg.model) setAiModel(cfg.model);
      if (cfg.customEndpoint) setAiCustomEndpoint(cfg.customEndpoint);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveAiConfig = async () => {
    const cleanKey = aiApiKey.trim();
    if (!cleanKey) {
      await StorageService.setUserAiConfig(null);
      showToast('User AI API key removed. Using autonomous 3-tier AI cascade (NVIDIA NIM → DeepSeek-V3 → iTunes).');
      return;
    }
    await StorageService.setUserAiConfig({
      provider: aiProvider,
      apiKey: cleanKey,
      model: aiModel.trim(),
      customEndpoint: aiCustomEndpoint.trim(),
    });
    showToast(`Saved ${aiProvider.toUpperCase()} BYOK key to localStorage & IndexedDB.`);
  };

  const [isEditingProfile, setIsEditingProfile] = React.useState(false);
  const [editName, setEditName] = React.useState('');
  const [editUsername, setEditUsername] = React.useState('');
  const [editOldPin, setEditOldPin] = React.useState('');
  const [editNewPin, setEditNewPin] = React.useState('');
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [deletePinInput, setDeletePinInput] = React.useState('');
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
        sessionToken: userProfile.sessionToken,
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
        body: JSON.stringify(payload),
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
    } catch {
      showToast('Profile update failed');
    } finally {
      setIsUpdating(false);
    }
  };

  const openDeleteModal = () => {
    setDeletePinInput('');
    setDeleteError(null);
    setShowDeleteModal(true);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    if (!deletePinInput || deletePinInput.length !== 4) {
      setDeleteError('Please enter your 4-digit security PIN to confirm.');
      return;
    }
    if (userProfile.pin && deletePinInput !== userProfile.pin) {
      setDeleteError('Incorrect 4-digit PIN.');
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/auth/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userProfile.username, pin: deletePinInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error || 'Incorrect 4-digit PIN.');
        setIsDeleting(false);
        return;
      }
    } catch {}
    localStorage.removeItem('userProfile');
    localStorage.removeItem('followedArtists');
    localStorage.removeItem('user_activity_log');
    window.dispatchEvent(new Event('followedArtistsUpdated'));
    if (onSaveProfile) onSaveProfile(null);
    setShowDeleteModal(false);
    setIsDeleting(false);
    showToast('Account deleted successfully.');
  };

  const handleQualityChange = (quality: string) => {
    setStreamingQuality(quality);
    localStorage.setItem('streamingQuality', quality);
    showToast(
      `Streaming quality set to ${
        quality === 'hd1080' ? 'Highest' : quality === 'large' ? 'Medium' : 'Data Saver'
      }.`
    );
  };

  const effectiveAutoQueue = setAutoQueueEnabled ? autoQueueEnabled : aiEnabled;
  const handleToggleAutoQueue = (checked: boolean) => {
    if (setAutoQueueEnabled) {
      setAutoQueueEnabled(checked);
    }
    setAiEnabled(checked);
    showToast(checked ? 'Auto-Queue / Continuous Play enabled' : 'Auto-Queue / Continuous Play disabled');
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-6 pb-32">
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-150">
        <div className="border-b border-white/[0.08] pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2.5 select-none">
              <Settings className="w-5 h-5 text-[var(--accent)]" />
              System & Engine Configuration
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Autonomous on-device playback engine, BYOK endpoints, IndexedDB storage, and activity telemetry.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-sm bg-[#18181b] border border-white/[0.08] text-[11px] font-mono text-[var(--accent)] tabular-nums">
            ON-DEVICE v5.0
          </span>
        </div>

        {/* MOBILE APPLICATIONS DOWNLOAD & ROADMAP */}
        <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-sm bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-[var(--text-primary)] font-bold text-sm sm:text-base tracking-tight">
                  Mobile Applications (Android &amp; iOS)
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  Download the Android application directly below. The Google Play Store ready version is currently in progress, and the iOS application is in active development.
                </p>
              </div>
            </div>
            <a
              href={ANDROID_APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition duration-150 shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download Android App</span>
            </a>
          </div>
          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
            <span>Android Direct APK: Available Now</span>
            <span aria-hidden="true">·</span>
            <span>Google Play Store Version: In Progress</span>
            <span aria-hidden="true">·</span>
            <span>iOS App: In Development</span>
          </div>
        </div>

        {/* ACCOUNT PROFILE & P2P DEVICE SYNC */}
        <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="text-[var(--text-primary)] font-bold text-sm sm:text-base flex items-center gap-2">
                <User className="w-4 h-4 text-[var(--accent)]" />
                Account Profile &amp; P2P Device Sync
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {userProfile ? `Signed in locally as @${userProfile.username}` : 'Optional local profile for P2P state transfer.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenSyncModal && (
                <button
                  onClick={onOpenSyncModal}
                  className="px-3 py-1.5 bg-[#121214] hover:bg-[#222226] border border-white/[0.08] text-[var(--text-primary)] text-xs font-bold rounded-sm transition duration-150 cursor-pointer"
                >
                  P2P Sync
                </button>
              )}
              {onOpenAuthModal && (
                <button
                  onClick={onOpenAuthModal}
                  className="px-3.5 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold rounded-sm transition duration-150 cursor-pointer"
                >
                  {userProfile ? 'Switch Account' : 'Create Local PIN'}
                </button>
              )}
            </div>
          </div>

          {userProfile && (
            <div className="pt-3 border-t border-white/[0.08]">
              {!isEditingProfile ? (
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs text-[var(--text-secondary)]">
                    Name: <strong className="text-[var(--text-primary)]">{userProfile.fullName || 'Anonymous'}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="px-3 py-1 bg-[#121214] border border-white/[0.08] rounded-sm text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)] transition duration-150 cursor-pointer"
                    >
                      Edit Profile
                    </button>
                    <button
                      onClick={openDeleteModal}
                      className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-sm text-xs font-bold hover:bg-red-500/20 transition duration-150 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUpdateProfile} className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={editUsername}
                      onChange={e => setEditUsername(e.target.value.replace(/\s/g, ''))}
                      placeholder="Username"
                      className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      placeholder="Display Name"
                      className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      value={editOldPin}
                      onChange={e => setEditOldPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="Current 4-digit PIN"
                      className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs font-mono text-[var(--text-primary)]"
                    />
                    <input
                      type="password"
                      maxLength={4}
                      inputMode="numeric"
                      value={editNewPin}
                      onChange={e => setEditNewPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="New 4-digit PIN"
                      className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs font-mono text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-3 py-1.5 bg-[#121214] border border-white/[0.08] rounded-sm text-xs font-bold text-[var(--text-secondary)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdating}
                      className="px-4 py-1.5 bg-[var(--accent)] rounded-sm text-xs font-bold text-white"
                    >
                      {isUpdating ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* MY ACTIVITY SECTION (Prominent, Real-Time Tracked, Right Below Account Profile) */}
        <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="text-[var(--text-primary)] font-bold text-base select-none tracking-tight">
                My Activity
              </h3>
              {activityLog && activityLog.length > 0 && (
                <span className="text-[11px] font-mono text-[var(--text-secondary)] bg-[#222226] border border-white/[0.08] px-2 py-0.5 rounded-sm tabular-nums">
                  {activityLog.length} {activityLog.length === 1 ? 'track' : 'tracks'}
                </span>
              )}
            </div>

            {activityLog && activityLog.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="px-3 py-1.5 rounded-sm bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-400 text-xs font-bold flex items-center gap-1.5 transition duration-150 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Activity
              </button>
            )}
          </div>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Real-time listened seconds, total track duration, and skip detection (&lt;30s or &lt;40% completion). Tap any artwork to replay immediately.
          </p>

          {activityLog && activityLog.length > 0 && (() => {
            const totalSecondsListened = activityLog.reduce(
              (sum, item) => sum + Math.max(0, Math.round(item.playedDuration || 0)),
              0
            );
            const completedCount = activityLog.filter(item => !item.skipped).length;
            const completionRate = Math.round((completedCount / activityLog.length) * 100);
            return (
              <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Tracks Logged
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-0.5 font-mono tabular-nums">
                    {activityLog.length}
                  </div>
                </div>
                <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Time Listened
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-0.5 font-mono tabular-nums">
                    {formatTotalListened(totalSecondsListened)}
                  </div>
                </div>
                <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Completion Rate
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-0.5 font-mono tabular-nums">
                    {completionRate}%
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="bg-[#121214] rounded-md border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
            {activityLog && activityLog.length > 0 ? (
              <div className="max-h-[420px] overflow-y-auto divide-y divide-white/[0.06] scrollbar-thin">
                {activityLog.map((log, i) => {
                  const isCurrentTrack = Boolean(
                    i === 0 &&
                      currentTrack &&
                      log.song &&
                      ((currentTrack.videoId &&
                        log.song.videoId &&
                        String(currentTrack.videoId).trim() === String(log.song.videoId).trim()) ||
                        (currentTrack.name &&
                          log.song.name &&
                          currentTrack.name.toLowerCase() === log.song.name.toLowerCase()))
                  );
                  const rawTotal =
                    log.totalDuration && log.totalDuration > 0
                      ? Math.round(log.totalDuration)
                      : log.song?.duration && log.song.duration > 0
                      ? Math.round(log.song.duration)
                      : 180;
                  const rawPlayed = Math.min(Math.max(0, Math.round(log.playedDuration || 0)), rawTotal);
                  const listenedPct = rawTotal > 0 ? Math.min(100, Math.round((rawPlayed / rawTotal) * 100)) : 0;
                  const artistDisplay = getArtistName(log.song?.artist);
                  const thumbUrl = log.song?.thumbnails?.[0]?.url || log.song?.thumbnails?.[1]?.url;

                  return (
                    <div
                      key={`${log.song?.videoId || log.song?.name || 'item'}-${log.timestamp || i}`}
                      onClick={() => {
                        if (onPlayTrack && log.song) {
                          onPlayTrack(log.song);
                        }
                      }}
                      className={`group flex items-center gap-3 p-3 transition duration-150 ${
                        onPlayTrack ? 'cursor-pointer' : ''
                      } ${
                        isCurrentTrack
                          ? 'bg-[#222226]/70'
                          : 'hover:bg-[#18181b]'
                      }`}
                    >
                      {/* Album Art Thumbnail with Quick-Play Hover/Tap Button */}
                      <div className="relative w-11 h-11 rounded-sm overflow-hidden bg-[#18181b] border border-white/[0.08] shrink-0">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={log.song?.name || 'Track'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Play className="w-4 h-4 text-[var(--text-muted)]" />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            if (onPlayTrack && log.song) onPlayTrack(log.song);
                          }}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-150 cursor-pointer"
                          title={`Play ${log.song?.name || 'track'}`}
                        >
                          <Play className="w-4 h-4 text-white fill-white" />
                        </button>
                      </div>

                      {/* Title, Artist, Formatted Duration, Relative Timestamp & Status Badge */}
                      <div className="min-w-0 flex-1 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-[var(--text-primary)] text-xs sm:text-sm truncate">
                            {cleanSongTitle(log.song?.name || 'Unknown Track')}
                          </div>
                          <span className="text-[11px] text-[var(--text-muted)] font-mono shrink-0 tabular-nums">
                            {formatRelativeTime(log.timestamp)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-[var(--text-secondary)] truncate">{artistDisplay}</div>

                          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                            <span className="text-[11px] font-mono text-[var(--text-secondary)] bg-[#18181b] border border-white/[0.08] px-1.5 py-0.5 rounded-sm tabular-nums">
                              {formatClockDuration(rawPlayed)} / {formatClockDuration(rawTotal)}
                            </span>

                            <span
                              className={`px-1.5 py-0.5 rounded-sm text-[10px] font-mono font-bold uppercase tracking-wider border tabular-nums ${
                                isCurrentTrack && isPlaying
                                  ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                                  : log.skipped
                                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              }`}
                            >
                              {isCurrentTrack && isPlaying
                                ? `PLAYING • ${listenedPct}%`
                                : log.skipped
                                ? `SKIPPED • ${listenedPct}%`
                                : listenedPct >= 85
                                ? 'COMPLETED'
                                : `${listenedPct}% PLAYED`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] font-mono">
                No activity recorded yet. Play any track to see real-time telemetry.
              </div>
            )}
          </div>
        </div>

        {/* Auto-Queue / Continuous Play & Privacy Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-start justify-between gap-4 bg-[#18181b] border border-white/[0.08] p-4 rounded-md">
            <div className="min-w-0">
              <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2 select-none">
                <Repeat className="w-4 h-4 text-[var(--accent)]" /> Auto-Queue / Continuous Play
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Automatically replenishes your queue with at least 10 related tracks so music never stops.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
              <input
                type="checkbox"
                checked={Boolean(effectiveAutoQueue)}
                onChange={e => handleToggleAutoQueue(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[#222226] border border-white/[0.12] rounded-sm peer peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-sm after:h-4 after:w-4 peer-checked:after:translate-x-5 transition duration-150" />
            </label>
          </div>

          <div className="flex items-start justify-between gap-4 bg-[#18181b] border border-white/[0.08] p-4 rounded-md">
            <div className="min-w-0">
              <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2 select-none">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" /> Privacy Mode
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Pause history and queue persistence for an ephemeral listening session.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
              <input
                type="checkbox"
                checked={Boolean(privacyMode)}
                onChange={e => {
                  setPrivacyMode?.(e.target.checked);
                  showToast(e.target.checked ? 'Privacy Mode enabled' : 'Privacy Mode disabled');
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[#222226] border border-white/[0.12] rounded-sm peer peer-checked:bg-[var(--accent)] peer-checked:border-[var(--accent)] after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-sm after:h-4 after:w-4 peer-checked:after:translate-x-5 transition duration-150" />
            </label>
          </div>
        </div>

        {/* BYOK (Bring Your Own Keys & Custom Endpoints) */}
        <div className="bg-[#18181b] border border-white/[0.08] p-4 sm:p-5 rounded-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[var(--text-primary)] font-bold text-sm sm:text-base flex items-center gap-2 select-none">
              <Server className="w-4 h-4 text-[var(--accent)]" /> Autonomous Engine &amp; BYOK Endpoints
            </h3>
            <span className="text-[11px] font-mono bg-[#121214] text-[var(--accent)] px-2 py-0.5 rounded-sm border border-white/[0.08]">
              {youtubeApiKey.trim() || invidiousUrl.trim() || customServerUrl.trim()
                ? 'Custom BYOK Active'
                : 'Built-In Autonomous Engine'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            MusicTouch runs 100% autonomously on-device using Apple iTunes Search/RSS, LRCLIB lyrics, and YouTube IFrame resolution. Advanced users can optionally supply custom keys or endpoints below.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-mono text-[var(--text-secondary)] flex items-center gap-1">
                <Key className="w-3 h-3 text-[var(--accent)]" /> YouTube Data API v3 Key
              </label>
              <input
                type="password"
                value={youtubeApiKey}
                onChange={e => setYoutubeApiKey(e.target.value)}
                placeholder="AIzaSy... (Optional)"
                className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-mono text-[var(--text-secondary)]">
                Invidious Instance URL
              </label>
              <input
                type="text"
                value={invidiousUrl}
                onChange={e => setInvidiousUrl(e.target.value)}
                placeholder="https://inv.nadeko.net"
                className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-mono text-[var(--text-secondary)]">
                Custom API Server URL
              </label>
              <input
                type="text"
                value={customServerUrl}
                onChange={e => setCustomServerUrl(e.target.value)}
                placeholder="https://my-server.example.com"
                className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            {(youtubeApiKey.trim() || invidiousUrl.trim() || customServerUrl.trim()) && (
              <button
                type="button"
                onClick={handleClearByokInfrastructure}
                className="px-3 py-1.5 rounded-sm text-xs font-bold bg-[#121214] border border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
              >
                Reset to Defaults
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveByokInfrastructure}
              className="px-4 py-1.5 rounded-sm text-xs font-bold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition duration-150 cursor-pointer"
            >
              Save Engine Settings
            </button>
          </div>
        </div>

        {/* Multi-Tier AI Recommendation Engine & User BYOK Override */}
        <div className="bg-[#18181b] border border-white/[0.08] p-4 sm:p-5 rounded-md space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-[var(--text-primary)] font-bold text-sm sm:text-base flex items-center gap-2 select-none">
              <BrainCircuit className="w-4 h-4 text-[var(--accent)]" /> Multi-Tier AI Engine &amp; BYOK Key
            </h3>
            <span className="text-[11px] font-mono bg-[#121214] text-[var(--accent)] px-2 py-0.5 rounded-sm border border-white/[0.08]">
              {aiApiKey.trim() ? `BYOK (${aiProvider.toUpperCase()}) Active` : '3-Tier Cascade (NVIDIA NIM → DeepSeek-V3 → iTunes)'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Built-in 3-tier AI cascade automatically uses NVIDIA NIM (Nemotron-3.5-120B) with Airforce DeepSeek-V3 and Apple iTunes zero-key fallbacks. Optionally override with your personal key in localStorage / IndexedDB:
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[
              { id: 'nvidia' as const, label: 'NVIDIA' },
              { id: 'openai' as const, label: 'OpenAI' },
              { id: 'gemini' as const, label: 'Gemini' },
              { id: 'groq' as const, label: 'Groq' },
              { id: 'openrouter' as const, label: 'OpenRouter' },
              { id: 'custom' as const, label: 'Custom' },
            ].map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setAiProvider(p.id)}
                className={`py-2 text-xs rounded-sm font-bold border transition duration-150 cursor-pointer ${
                  aiProvider === p.id
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[#121214] border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              placeholder={`Paste your ${aiProvider.toUpperCase()} API key...`}
              className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
            />
            <input
              type="text"
              value={aiModel}
              onChange={e => setAiModel(e.target.value)}
              placeholder={
                aiProvider === 'nvidia'
                  ? 'Model (default: nvidia/nemotron-3.5-super-vl-120b-a12b)'
                  : aiProvider === 'gemini'
                  ? 'Model (default: gemini-2.5-flash)'
                  : aiProvider === 'groq'
                  ? 'Model (default: llama-3.3-70b-versatile)'
                  : 'Model (default: gpt-4o-mini)'
              }
              className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
            />
          </div>
          {aiProvider === 'custom' && (
            <input
              type="text"
              value={aiCustomEndpoint}
              onChange={e => setAiCustomEndpoint(e.target.value)}
              placeholder="Custom Chat Completions URL (e.g. https://api.airforce/v1/chat/completions)"
              className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-2 text-xs text-[var(--text-primary)] font-mono"
            />
          )}
          <div className="flex items-center justify-end gap-2">
            {aiApiKey.trim() && (
              <button
                type="button"
                onClick={async () => {
                  setAiApiKey('');
                  setAiModel('');
                  setAiCustomEndpoint('');
                  await StorageService.setUserAiConfig(null);
                  showToast('Removed custom AI API key. Using built-in 3-tier AI cascade.');
                }}
                className="px-3 py-1.5 rounded-sm text-xs font-bold bg-[#121214] border border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
              >
                Clear Key
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveAiConfig}
              className="px-4 py-1.5 rounded-sm text-xs font-bold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition duration-150 cursor-pointer"
            >
              Save AI Key
            </button>
          </div>
        </div>

        {/* Sleep Timer & Audio Quality & Ergonomics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#18181b] border border-white/[0.08] p-4 rounded-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--accent)]" /> Sleep Timer
              </h3>
              {sleepSecondsLeft !== null && (
                <span className="text-xs font-mono text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/30 px-2 py-0.5 rounded-sm tabular-nums">
                  {Math.floor(sleepSecondsLeft / 60)}m left
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5 tabular-nums">
              {[0, 15, 30, 60, -1].map(mins => (
                <button
                  key={mins}
                  onClick={() => {
                    if (mins === -1) {
                      setShowCustomTimerInput(true);
                      return;
                    }
                    setShowCustomTimerInput(false);
                    handleSetSleepTimer(mins);
                    showToast(mins === 0 ? 'Sleep timer off' : `Sleep timer: ${mins}m`);
                  }}
                  className={`py-2 text-xs rounded-sm font-mono font-bold border transition duration-150 cursor-pointer ${
                    (mins === 0 && sleepSecondsLeft === null && !showCustomTimerInput) ||
                    (mins > 0 && sleepTimerOption === mins && !showCustomTimerInput) ||
                    (mins === -1 && showCustomTimerInput)
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[#121214] border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mins === 0 ? 'Off' : mins === -1 ? 'Custom' : `${mins}m`}
                </button>
              ))}
            </div>
            {showCustomTimerInput && (
              <div className="flex gap-2 items-center pt-1">
                <input
                  type="number"
                  min="1"
                  max="1440"
                  placeholder="Minutes"
                  value={customTimerValue}
                  onChange={e => setCustomTimerValue(e.target.value)}
                  className="bg-[#121214] border border-white/[0.08] rounded-sm px-3 py-1.5 text-xs text-[var(--text-primary)] flex-1 font-mono"
                />
                <button
                  onClick={() => {
                    const val = parseInt(customTimerValue, 10);
                    if (!isNaN(val) && val > 0) {
                      handleSetSleepTimer(val);
                      showToast(`Sleep timer set for ${val}m`);
                      setShowCustomTimerInput(false);
                    }
                  }}
                  className="px-3 py-1.5 bg-[var(--accent)] text-white rounded-sm text-xs font-bold"
                >
                  Set
                </button>
              </div>
            )}
          </div>

          <div className="bg-[#18181b] border border-white/[0.08] p-4 rounded-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[var(--accent)]" /> Stream Quality &amp; Handedness
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'hd1080', label: 'Highest' },
                { id: 'large', label: 'Balanced' },
                { id: 'tiny', label: 'Saver' },
              ].map(q => (
                <button
                  key={q.id}
                  onClick={() => handleQualityChange(q.id)}
                  className={`py-2 text-xs rounded-sm font-bold border transition duration-150 cursor-pointer ${
                    streamingQuality === q.id
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[#121214] border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {[
                { id: 'right' as const, label: 'Right-Handed Dock' },
                { id: 'left' as const, label: 'Left-Handed Dock' },
              ].map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSetHandedness?.(item.id)}
                  className={`py-1.5 px-2.5 rounded-sm text-xs font-bold border transition duration-150 cursor-pointer ${
                    handedness === item.id
                      ? 'bg-[#222226] border-[var(--accent)] text-[var(--text-primary)]'
                      : 'bg-[#121214] border-white/[0.08] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Explore Customization */}
        {exploreConfig && setExploreConfig && (
          <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 sm:p-5 space-y-3">
            <h3 className="text-[var(--text-primary)] font-bold text-sm flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--accent)]" /> Explore Canvas Preferences
            </h3>
            <div className="flex items-center justify-between py-1.5 border-b border-white/[0.06]">
              <span className="text-xs text-[var(--text-secondary)]">Show Activity Recommendations</span>
              <input
                type="checkbox"
                checked={Boolean(exploreConfig.showRecommendations)}
                onChange={e => setExploreConfig({ ...exploreConfig, showRecommendations: e.target.checked })}
                className="accent-[var(--accent)]"
              />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-xs text-[var(--text-secondary)]">Minimalist Blank Canvas</span>
              <input
                type="checkbox"
                checked={Boolean(exploreConfig.isBlank)}
                onChange={e => setExploreConfig({ ...exploreConfig, isBlank: e.target.checked })}
                className="accent-[var(--accent)]"
              />
            </div>
          </div>
        )}

        {/* IndexedDB Storage & Data Controls */}
        <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[var(--text-primary)] font-bold text-sm sm:text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--accent)]" /> IndexedDB Storage &amp; Data
            </h3>
            <button
              onClick={() => {
                fetchStorageData();
                showToast('Storage telemetry refreshed');
              }}
              className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[#121214] px-2.5 py-1 rounded-sm border border-white/[0.08] transition duration-150 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 tabular-nums">
            <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
              <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-[10px] font-bold uppercase">
                <Database className="w-3.5 h-3.5" /> IndexedDB
              </div>
              <div className="text-base sm:text-lg font-bold font-mono text-[var(--text-primary)] mt-1 tabular-nums">
                {cacheSize}
              </div>
            </div>
            <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
              <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-[10px] font-bold uppercase">
                <PieChart className="w-3.5 h-3.5" /> Cached
              </div>
              <div className="text-base sm:text-lg font-bold font-mono text-[var(--text-primary)] mt-1 tabular-nums">
                {cachedTracks}
              </div>
            </div>
            <div className="bg-[#121214] border border-white/[0.08] p-3 rounded-md">
              <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-[10px] font-bold uppercase">
                <Smartphone className="w-3.5 h-3.5" /> Devices
              </div>
              <div className="text-base sm:text-lg font-bold font-mono text-[var(--text-primary)] mt-1 tabular-nums">
                {syncedDevices}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between bg-[#121214] p-3 rounded-md border border-white/[0.08]">
            <div>
              <h4 className="font-bold text-xs text-[var(--text-primary)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" /> Anonymous Crash Telemetry
              </h4>
            </div>
            <button
              onClick={toggleAnalytics}
              className={`w-10 h-5 rounded-sm transition-colors duration-150 relative cursor-pointer ${
                analyticsEnabled ? 'bg-[var(--accent)]' : 'bg-[#222226] border border-white/[0.08]'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-sm bg-white absolute top-0.5 transition-transform duration-150 ${
                  analyticsEnabled ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={onClearHistory}
              type="button"
              className="text-left text-red-400 hover:text-red-300 text-xs font-bold p-3 rounded-md bg-[#121214] border border-white/[0.08] hover:border-red-500/30 flex items-center gap-2.5 transition duration-150 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              Clear Listening Activity (IndexedDB)
            </button>
            <button
              onClick={onClearPlaylists}
              type="button"
              className="text-left text-red-400 hover:text-red-300 text-xs font-bold p-3 rounded-md bg-[#121214] border border-white/[0.08] hover:border-red-500/30 flex items-center gap-2.5 transition duration-150 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              Clear Local Playlists
            </button>
            {onClearCache && (
              <button
                onClick={onClearCache}
                type="button"
                className="sm:col-span-2 text-left text-red-400 hover:text-red-300 text-xs font-bold p-3 rounded-md bg-[#121214] border border-white/[0.08] hover:border-red-500/30 flex items-center gap-2.5 transition duration-150 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                Clear Offline Audio Cache
              </button>
            )}
          </div>
        </div>
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-red-500/30 w-full max-w-md rounded-md p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-sm bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Delete Local Account</h3>
                <p className="text-xs text-[var(--text-secondary)]">Confirm with your 4-digit PIN.</p>
              </div>
            </div>
            <form onSubmit={handleConfirmDeleteAccount} className="space-y-3">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                value={deletePinInput}
                onChange={e => {
                  setDeletePinInput(e.target.value.replace(/\D/g, ''));
                  setDeleteError(null);
                }}
                placeholder="••••"
                className="w-full bg-[#121214] border border-white/[0.08] rounded-sm px-4 py-2 text-center font-mono tracking-widest text-base text-[var(--text-primary)]"
                autoFocus
              />
              {deleteError && <p className="text-xs text-red-400">{deleteError}</p>}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-3 py-1.5 bg-[#121214] border border-white/[0.08] rounded-sm text-xs font-bold text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeleting || deletePinInput.length !== 4}
                  className="px-4 py-1.5 bg-red-500 text-white font-bold text-xs rounded-sm disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
