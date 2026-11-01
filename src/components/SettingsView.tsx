import React, { useState } from 'react';
import {
  X,
  User,
  Shield,
  Activity,
  Trash2,
  Play,
  Sliders,
  Key,
  HelpCircle,
  Mail,
  Check,
  Smartphone,
  Clock,
  SkipForward,
  CheckCircle2,
  Database,
  Sparkles,
  Download,
  Sun,
  Moon
} from 'lucide-react';
import { getCustomConfig, saveCustomConfig } from '../config';
import { ActivityEntry } from '../App';

interface SettingsViewProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onOpenAuth: () => void;
  onOpenSync: () => void;
  onLogout: () => void;
  activityHistory: ActivityEntry[];
  onClearActivity: () => void;
  onPlayTrack: (track: any) => void;
  currentTrack?: any;
  isPlaying?: boolean;
  privacyMode: boolean;
  onTogglePrivacyMode: (enabled: boolean) => void;
  onClearAllStorage: () => void;
  likedSongsCount: number;
  playlistsCount: number;
  onShowToast: (msg: string) => void;
  themeMode: 'light' | 'dark';
  onSetThemeMode: (mode: 'light' | 'dark') => void;
}

export default function SettingsView({
  isOpen,
  onClose,
  user,
  onOpenAuth,
  onOpenSync,
  onLogout,
  activityHistory,
  onClearActivity,
  onPlayTrack,
  currentTrack,
  isPlaying,
  privacyMode,
  onTogglePrivacyMode,
  onClearAllStorage,
  likedSongsCount,
  playlistsCount,
  onShowToast,
  themeMode,
  onSetThemeMode
}: SettingsViewProps) {
  const initialConfig = getCustomConfig();

  const [audioQuality, setAudioQuality] = useState<'high' | 'normal' | 'data-saver'>(
    initialConfig.audioQuality || 'high'
  );
  const [crossfadeSeconds, setCrossfadeSeconds] = useState<number>(
    initialConfig.crossfadeSeconds ?? 3
  );
  const [crashLogs, setCrashLogs] = useState<boolean>(initialConfig.crashLogs ?? false);

  const [youtubeApiKey, setYoutubeApiKey] = useState(initialConfig.youtubeApiKey || '');
  const [invidiousInstance, setInvidiousInstance] = useState(initialConfig.invidiousInstance || '');
  const [customApiUrl, setCustomApiUrl] = useState(initialConfig.customApiUrl || '');
  const [aiProvider, setAiProvider] = useState<
    'nvidia' | 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom'
  >(initialConfig.aiProvider || 'nvidia');
  const [aiApiKey, setAiApiKey] = useState(initialConfig.aiApiKey || '');
  const [aiModel, setAiModel] = useState(initialConfig.aiModel || '');
  const [aiEndpoint, setAiEndpoint] = useState(initialConfig.aiEndpoint || '');

  const [activeHelpModal, setActiveHelpModal] = useState<'faq' | 'Shortcuts' | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  if (!isOpen) return null;

  const handleSaveEngineConfig = () => {
    saveCustomConfig({
      youtubeApiKey,
      invidiousInstance,
      customApiUrl,
      aiProvider,
      aiApiKey,
      aiModel,
      aiEndpoint,
      audioQuality,
      crossfadeSeconds,
      crashLogs
    });
    onShowToast('Saved! Even if you barely touched anything.');
  };

  const handleResetEngineConfig = () => {
    setYoutubeApiKey('');
    setInvidiousInstance('');
    setCustomApiUrl('');
    setAiProvider('nvidia');
    setAiApiKey('');
    setAiModel('');
    setAiEndpoint('');
    saveCustomConfig({
      youtubeApiKey: '',
      invidiousInstance: '',
      customApiUrl: '',
      aiProvider: 'nvidia',
      aiApiKey: '',
      aiModel: '',
      aiEndpoint: '',
      audioQuality,
      crossfadeSeconds,
      crashLogs
    });
    onShowToast('Back to factory defaults. Crisis averted.');
  };

  const formatDuration = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatRelativeTime = (ts: number) => {
    if (!ts) return 'Recently';
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const totalListenedSeconds = activityHistory.reduce(
    (acc, item) => acc + (item.playedDuration || 0),
    0
  );
  const completedCount = activityHistory.filter(item => !item.skipped).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-3 sm:p-6">
      <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[var(--text-primary)]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--surface-base)]">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Knobs, Switches & Evidence
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 rounded font-semibold">
                v5.0
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Change the vibe, inspect your questionable listening habits, or tweak the nerd knobs
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* 0. Appearance / Theme Switcher */}
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Look & Feel (Pick Your Aesthetic)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => {
                  onSetThemeMode('light');
                  onShowToast('Switched to Almost White & Emerald Green');
                }}
                className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between ${
                  themeMode === 'light'
                    ? 'bg-[var(--accent)]/10 border-[var(--accent)] shadow-sm'
                    : 'bg-[var(--surface-base)] border-[var(--border-subtle)] hover:border-[var(--border-str)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#f6faf7] border border-[#10b981]/40 flex items-center justify-center shrink-0">
                    <Sun className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Almost White & Green</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Crisp daylight mint for people who touch grass
                    </p>
                  </div>
                </div>
                {themeMode === 'light' && (
                  <span className="px-2 py-0.5 rounded bg-[var(--accent)] text-white text-[10px] font-mono uppercase font-semibold">
                    Active
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  onSetThemeMode('dark');
                  onShowToast('Switched to Dark Black & Orange');
                }}
                className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between ${
                  themeMode === 'dark'
                    ? 'bg-[var(--accent)]/10 border-[var(--accent)] shadow-sm'
                    : 'bg-[var(--surface-base)] border-[var(--border-subtle)] hover:border-[var(--border-str)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#121214] border border-[#e56b38]/50 flex items-center justify-center shrink-0">
                    <Moon className="w-5 h-5 text-[#e56b38]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">Dark Mode (Black & Orange)</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      3 AM studio cave mode for nocturnal creatures
                    </p>
                  </div>
                </div>
                {themeMode === 'dark' && (
                  <span className="px-2 py-0.5 rounded bg-[var(--accent)] text-white text-[10px] font-mono uppercase font-semibold">
                    Active
                  </span>
                )}
              </button>
            </div>
          </section>

          {/* 1. Account & Device Handoff */}
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              <User className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Who Are You & Where Are Your Songs</span>
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] font-bold text-lg">
                  {user ? user.username[0].toUpperCase() : 'G'}
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)] text-sm">
                    {user ? user.username : 'Mystery Listener (No Account Needed)'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {user
                      ? 'Locked with your 4-digit secret code'
                      : `${likedSongsCount} liked songs • ${playlistsCount} playlists saved right here`}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={onOpenSync}
                  className="px-3 py-2 rounded-lg bg-[var(--surface-elevated)] hover:opacity-90 text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] flex items-center space-x-1.5 transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Beam to Another Device</span>
                </button>
                {user ? (
                  <button
                    onClick={onLogout}
                    className="px-3 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-500 border border-red-500/20 transition-colors"
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    onClick={onOpenAuth}
                    className="px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:opacity-90 text-xs font-semibold text-white transition-colors"
                  >
                    Lock With a PIN
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 2. Prominent My Activity Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Your Listening Receipt ({activityHistory.length})</span>
              </div>
              {activityHistory.length > 0 && (
                <button
                  onClick={onClearActivity}
                  className="text-xs font-mono text-red-500 hover:opacity-80 flex items-center space-x-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Shred the Evidence</span>
                </button>
              )}
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-4">
              {/* Summary Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-3">
                  <p className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">Songs Played</p>
                  <p className="text-lg font-bold font-mono text-[var(--text-primary)] mt-0.5">
                    {activityHistory.length}
                  </p>
                </div>
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-3">
                  <p className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">Time Spent Vibing</p>
                  <p className="text-lg font-bold font-mono text-[var(--accent)] mt-0.5">
                    {Math.floor(totalListenedSeconds / 60)}m {totalListenedSeconds % 60}s
                  </p>
                </div>
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-3">
                  <p className="text-[10px] font-mono uppercase text-[var(--text-secondary)]">Attention Span</p>
                  <p className="text-lg font-bold font-mono text-emerald-500 mt-0.5">
                    {activityHistory.length > 0
                      ? `${Math.round((completedCount / activityHistory.length) * 100)}%`
                      : '—'}
                  </p>
                </div>
              </div>

              {/* Activity Track List */}
              {activityHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-[var(--text-secondary)] font-mono">
                  {privacyMode
                    ? 'Guilty Pleasure Mode is on. Your secrets are safe with nobody.'
                    : 'Suspiciously quiet in here. Go play a song so we have something to judge.'}
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {activityHistory.slice(0, 25).map((item, idx) => {
                    const isCurrentlyPlaying = currentTrack?.id === item.id && isPlaying;
                    const playedSec = item.playedDuration || 0;
                    const totalSec = item.totalDuration || 180;
                    const completionPct = Math.min(100, Math.round((playedSec / totalSec) * 100));

                    return (
                      <div
                        key={`${item.id}-${idx}`}
                        onClick={() => onPlayTrack(item)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors cursor-pointer group ${
                          isCurrentlyPlaying
                            ? 'bg-[var(--accent)]/10 border-[var(--accent)]/40'
                            : 'bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0 flex-1">
                          <div className="relative w-10 h-10 rounded-md overflow-hidden bg-[var(--surface-elevated)] shrink-0">
                            {item.artworkUrl && (
                              <img
                                src={item.artworkUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                            <div
                              className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${
                                isCurrentlyPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              <Play className="w-4 h-4 text-white fill-current" />
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold truncate ${
                                isCurrentlyPlaying ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <div className="flex items-center space-x-2 text-[11px] text-[var(--text-secondary)]">
                              <span className="truncate max-w-[140px]">{item.artist}</span>
                              <span>•</span>
                              <span className="font-mono">{formatRelativeTime(item.timestamp)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 shrink-0 ml-2">
                          <div className="text-right hidden sm:block">
                            <span className="text-[11px] font-mono text-[var(--text-secondary)] block">
                              {formatDuration(playedSec)} / {formatDuration(totalSec)}
                            </span>
                          </div>

                          {isCurrentlyPlaying ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30">
                              <Clock className="w-2.5 h-2.5 animate-spin" />
                              <span>VIBING • {completionPct}%</span>
                            </span>
                          ) : item.skipped ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono bg-red-500/10 text-red-500 border border-red-500/20">
                              <SkipForward className="w-2.5 h-2.5" />
                              <span>RAGE-SKIPPED • {completionPct}%</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>
                                {completionPct >= 85 ? 'FINISHED IT' : `${completionPct}% HEARD`}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 3. Playback & Audio Preferences */}
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>How Fancy Should It Sound</span>
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)]">
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Sound Quality</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Pick between ear-candy crispness or saving your mobile data plan
                  </p>
                </div>
                <select
                  value={audioQuality}
                  onChange={e => {
                    const val = e.target.value as any;
                    setAudioQuality(val);
                    saveCustomConfig({ ...getCustomConfig(), audioQuality: val });
                    onShowToast('Sound quality updated');
                  }}
                  className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="high">Crispy Studio (Best)</option>
                  <option value="normal">Normal Human Ears</option>
                  <option value="data-saver">Broke Data Plan Mode</option>
                </select>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Smooth Song Overlap</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Blend tracks together so awkward silence doesn't ruin the mood
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={crossfadeSeconds}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setCrossfadeSeconds(val);
                      saveCustomConfig({ ...getCustomConfig(), crossfadeSeconds: val });
                    }}
                    className="w-24 accent-[var(--accent)] cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[var(--accent)] w-8 text-right">
                    {crossfadeSeconds === 0 ? 'Off' : `${crossfadeSeconds}s`}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 4. Advanced Nerd Knobs (Optional Custom Connections) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Nerd Knobs (Totally Optional Secret Keys)</span>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-secondary)]">
                Already works out of the box—don't touch unless you're feeling fancy
              </span>
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                    Personal Video Pass (Optional)
                  </label>
                  <input
                    type="password"
                    value={youtubeApiKey}
                    onChange={e => setYoutubeApiKey(e.target.value)}
                    placeholder="AIzaSy... (Leave blank, we got you)"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                    Alternate Video Mirror (Optional)
                  </label>
                  <input
                    type="text"
                    value={invidiousInstance}
                    onChange={e => setInvidiousInstance(e.target.value)}
                    placeholder="https://inv.nadeko.net"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  Custom Music Vault Address (Optional)
                </label>
                <input
                  type="text"
                  value={customApiUrl}
                  onChange={e => setCustomApiUrl(e.target.value)}
                  placeholder="Leave empty — everything already runs right here"
                  className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              {/* Taste Brain Selector */}
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Music Taste DJ Brain
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Triple Safety Net Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                      Brain Flavor
                    </label>
                    <select
                      value={aiProvider}
                      onChange={e => setAiProvider(e.target.value as any)}
                      className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="nvidia">Built-In Super DJ (Default)</option>
                      <option value="openai">OpenAI</option>
                      <option value="gemini">Google Gemini</option>
                      <option value="groq">Groq</option>
                      <option value="openrouter">OpenRouter</option>
                      <option value="custom">Custom Brain</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                      Personal Brain Passkey (Optional)
                    </label>
                    <input
                      type="password"
                      value={aiApiKey}
                      onChange={e => setAiApiKey(e.target.value)}
                      placeholder="Already pre-loaded — only paste if you want to use your own"
                      className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  onClick={handleResetEngineConfig}
                  className="px-3 py-1.5 rounded-lg bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Reset to Default
                </button>
                <button
                  onClick={handleSaveEngineConfig}
                  className="px-4 py-1.5 rounded-lg bg-[var(--accent)] hover:opacity-90 text-xs font-mono font-semibold text-white flex items-center space-x-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </section>

          {/* 5. Privacy & Stash */}
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              <Shield className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Privacy & Secret Stash</span>
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)]">
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Guilty Pleasure Mode (Incognito Listening)
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Stop recording what you play so nobody finds out about your boy-band phase
                  </p>
                </div>
                <button
                  onClick={() => onTogglePrivacyMode(!privacyMode)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    privacyMode ? 'bg-[var(--accent)]' : 'bg-[var(--surface-elevated)] border border-[var(--border-str)]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      privacyMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Tattle When Something Breaks
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Keep quiet notes if a song hiccups so we can scold it later
                  </p>
                </div>
                <button
                  onClick={() => {
                    const next = !crashLogs;
                    setCrashLogs(next);
                    saveCustomConfig({ ...getCustomConfig(), crashLogs: next });
                  }}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    crashLogs ? 'bg-[var(--accent)]' : 'bg-[var(--surface-elevated)] border border-[var(--border-str)]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      crashLogs ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <Database className="w-4 h-4 text-[var(--text-secondary)]" />
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Your Saved Music Stash
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {likedSongsCount} liked songs • {playlistsCount} playlists • {activityHistory.length} recent plays
                    </p>
                  </div>
                </div>

                {!confirmClearAll ? (
                  <button
                    onClick={() => setConfirmClearAll(true)}
                    className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-mono text-red-500 border border-red-500/20 transition-colors"
                  >
                    Wipe Everything
                  </button>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        onClearAllStorage();
                        setConfirmClearAll(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-mono font-bold"
                    >
                      Yep, Burn It All
                    </button>
                    <button
                      onClick={() => setConfirmClearAll(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-elevated)] text-xs font-mono text-[var(--text-secondary)]"
                    >
                      Wait, No
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 6. Mobile Apps & Quick Help */}
          <section className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              <HelpCircle className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Pocket Version & Cheat Codes</span>
            </div>

            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">Android App Download</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-mono">
                    Play Store Version In Progress
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 text-[10px] font-mono">
                    iOS In Development
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Install the Android app directly right now. Play Store approval is in progress, and our iOS app is currently in the oven.
                </p>
              </div>
              <a
                href="https://docs.google.com/uc?export=download&id=1H0XnBG7upkyXYVvAo0lSi2gimftIK_RI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs font-semibold shrink-0 transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download APK</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => setActiveHelpModal(activeHelpModal === 'faq' ? null : 'faq')}
                className="p-3.5 rounded-xl bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-left transition-colors"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">How Stuff Works</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Answers without boring corporate jargon
                </p>
              </button>

              <button
                onClick={() =>
                  setActiveHelpModal(activeHelpModal === 'Shortcuts' ? null : 'Shortcuts')
                }
                className="p-3.5 rounded-xl bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-left transition-colors"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">Pro Moves</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Drag-to-scrub, tap lyrics, & back button tricks
                </p>
              </button>

              <a
                href="mailto:support@musictouch.app?subject=MusicTouch%20Feedback"
                className="p-3.5 rounded-xl bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-left transition-colors flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Complain or Praise Us</p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Send us a note</p>
                </div>
                <Mail className="w-4 h-4 text-[var(--accent)]" />
              </a>
            </div>

            {activeHelpModal === 'faq' && (
              <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">Quick Answers:</p>
                <p className="text-[var(--text-secondary)]">
                  • <strong className="text-[var(--text-primary)]">Remembers Where You Left Off:</strong> Close the tab mid-chorus and come back tomorrow—your song will be waiting at that exact second.
                </p>
                <p className="text-[var(--text-secondary)]">
                  • <strong className="text-[var(--text-primary)]">5-Minute Fresh Picks:</strong> Your Explore page updates every 5 minutes around your vibe, and reloading the page keeps your exact same session going.
                </p>
                <p className="text-[var(--text-secondary)]">
                  • <strong className="text-[var(--text-primary)]">Skip Detection:</strong> Bail on a song before 30 seconds and we'll call you out with a "RAGE-SKIPPED" badge in your receipt above.
                </p>
              </div>
            )}

            {activeHelpModal === 'Shortcuts' && (
              <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Slide the bottom mini-player bar</span>
                  <span className="text-[var(--accent)]">Jump to any second</span>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Tap any line in the lyrics</span>
                  <span className="text-[var(--accent)]">Skip straight to that verse</span>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Android Back Button</span>
                  <span className="text-[var(--accent)]">Close Popup → Shrink Player → Home</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
