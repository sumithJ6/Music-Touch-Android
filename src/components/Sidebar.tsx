import React from 'react';
import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc } from 'lucide-react';

interface SidebarProps {
  viewMode: 'search' | 'queue' | 'history' | 'downloads' | 'playlists';
  setViewMode: (mode: 'search' | 'queue' | 'history' | 'downloads' | 'playlists') => void;
  queueLength: number;
  onOpenSettings: () => void;
  sleepSecondsLeft: number | null;
  sleepTimerOption: number;
  handleSetSleepTimer: (minutes: number) => void;
  aiEnabled: boolean;
  setAiEnabled: (enabled: boolean) => void;
}

export function Sidebar({
  viewMode,
  setViewMode,
  queueLength,
  onOpenSettings,
  sleepSecondsLeft,
  sleepTimerOption,
  handleSetSleepTimer,
  aiEnabled,
  setAiEnabled
}: SidebarProps) {
  
  const navItems = [
    {
      id: 'search' as const,
      label: 'Search & Home',
      icon: Search,
    },
    {
      id: 'playlists' as const,
      label: 'My Playlists',
      icon: Library,
    },
    {
      id: 'queue' as const,
      label: 'Play Queue',
      icon: Disc,
      badge: queueLength > 0 ? queueLength : undefined
    },
    {
      id: 'history' as const,
      label: 'Listening History',
      icon: History,
    },
    {
      id: 'downloads' as const,
      label: 'Offline Downloads',
      icon: Download,
    }
  ];

  return (
    <aside className="w-64 bg-zinc-900 border-r border-zinc-800/80 flex flex-col h-full shrink-0 max-h-screen text-zinc-100 hidden md:flex select-none">
      
      {/* Brand Header: Decreased Logo Size (from w-10 to w-7) for an extremely compact, elegant layout */}
      <div className="p-4 border-b border-zinc-800/50 flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="Music Touch App Logo" className="w-7 h-7 rounded-full shadow-lg shadow-pink-500/20 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-base font-black text-white tracking-tight truncate leading-tight">Music Touch</h1>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider leading-none">Vibe Portal</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider px-2.5 mb-2">
          Discover
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all group cursor-pointer ${
                isActive
                  ? 'bg-pink-600/10 text-pink-400 border border-pink-500/15'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-105 ${isActive ? 'text-pink-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                  isActive ? 'bg-pink-500 text-white' : 'bg-zinc-800 text-zinc-400 border border-zinc-800/80'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Sidebar Bedtime Control Section */}
        <div className="pt-4 mt-4 border-t border-zinc-800/60 space-y-3">
          <div className="px-2.5 flex items-center justify-between">
            <span className="text-zinc-500 text-[9px] font-bold uppercase tracking-wider block">
              Bedtime controls
            </span>
            {sleepSecondsLeft !== null && (
              <span className="text-[9px] font-mono text-pink-400 bg-pink-500/10 border border-pink-500/20 px-1.5 py-0.5 rounded-full animate-pulse select-none">
                {Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}
              </span>
            )}
          </div>

          <div className="bg-zinc-950/40 border border-zinc-800/50 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-pink-500 shrink-0" />
              <span className="text-xs font-bold text-zinc-300">Sleep Timer</span>
            </div>
            
            <p className="text-[10px] text-zinc-400 leading-normal font-normal">
              Pauses your stream automatically once the countdown finishes.
            </p>

            <div className="grid grid-cols-4 gap-1 pt-0.5">
              {[0, 15, 30, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handleSetSleepTimer(mins)}
                  className={`py-1 text-[9px] rounded-lg font-extrabold border transition-all text-center cursor-pointer ${
                    (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
                      ? 'bg-pink-600/20 border-pink-500/30 text-pink-300'
                      : 'bg-zinc-850 border-zinc-800/60 text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {mins === 0 ? 'Off' : `${mins}m`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Radio AI integration section */}
        <div className="pt-3 space-y-2">
          <div className="bg-zinc-950/40 border border-zinc-800/50 rounded-xl p-3.5 flex items-center justify-between gap-2.5">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                <span className="text-xs font-bold text-zinc-300">Radio AI</span>
              </div>
              <p className="text-[9px] text-zinc-450 leading-snug font-normal">
                Auto-queues related tracks.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input 
                type="checkbox" 
                checked={aiEnabled} 
                onChange={(e) => setAiEnabled(e.target.checked)} 
                className="sr-only peer" 
              />
              <div className="w-8 h-4.5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-pink-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>
        </div>
      </nav>

      {/* Footer Settings Link */}
      <div className="p-3 border-t border-zinc-800/50 mt-auto flex flex-col gap-2.5 bg-zinc-900/40">
        
        {/* Google Play Store Banner */}
        <div 
          className="w-full flex items-center justify-center gap-1.5 bg-zinc-950/50 text-zinc-500 border border-zinc-850 py-1.5 px-2 rounded-lg text-[9px] select-none"
          title="Direct Google Play Store is presently unavailable"
        >
          <svg className="w-3 h-3 opacity-30 shrink-0" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 5.25v13.5c0 .73.54 1.34 1.25 1.46l9.64-9.64-9.64-9.64c-.71.12-1.25.73-1.25 1.32zm12.3 6.75l2.76-1.59-12.8-7.39 10.04 8.98zm3.62-2.09c.47.27.7.79.54 1.29-.16.5-.62.83-1.14.83h-.12l-1.92-1.11 2.64-1.01zm-3.62 1.34l-10.04 8.98 12.8-7.39-2.76-1.59z" />
          </svg>
          Google Play Store (Unavailable)
        </div>

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800/40 transition-colors group cursor-pointer"
        >
          <Settings className="w-4 h-4 group-hover:rotate-45 transition-transform text-zinc-500 group-hover:text-zinc-300" />
          <span>Control Panel</span>
        </button>
      </div>

    </aside>
  );
}
