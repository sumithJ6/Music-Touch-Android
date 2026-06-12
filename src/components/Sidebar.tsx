import React from 'react';
import { Search, ListMusic, History, Settings, Clock, Sparkles, Download } from 'lucide-react';

interface SidebarProps {
  viewMode: 'search' | 'queue' | 'history' | 'downloads';
  setViewMode: (mode: 'search' | 'queue' | 'history' | 'downloads') => void;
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
      id: 'queue' as const,
      label: 'Play Queue',
      icon: ListMusic,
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
    <aside className="w-72 bg-zinc-900 border-r border-zinc-800/80 flex flex-col h-full shrink-0 max-h-screen text-zinc-100 hidden md:flex">
      
      {/* Brand Header */}
      <div className="p-6 border-b border-zinc-800/50 flex flex-col gap-1 select-none">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="Music Touch App Logo" className="w-10 h-10 rounded-full shadow-lg shadow-pink-500/20" />
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">Music Touch</h1>
            <p className="text-[10px] text-zinc-500 font-medium">Free Music Player</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider px-3 mb-2">
          Discover
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all group cursor-pointer ${
                isActive
                  ? 'bg-pink-600/10 text-pink-400 border border-pink-500/15'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 transition-transform group-hover:scale-105 ${isActive ? 'text-pink-400' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isActive ? 'bg-pink-500 text-white' : 'bg-zinc-850 text-zinc-400 border border-zinc-800'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Sidebar Bedtime Control Section */}
        <div className="pt-6 mt-6 border-t border-zinc-800/60 space-y-4">
          <div className="px-3 flex items-center justify-between">
            <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider block">
              Bedtime controls
            </span>
            {sleepSecondsLeft !== null && (
              <span className="text-[10px] font-mono text-pink-400 bg-pink-500/10 border border-pink-500/20 px-1.5 py-0.5 rounded-full select-none animate-pulse">
                {Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}
              </span>
            )}
          </div>

          <div className="bg-zinc-950/40 border border-zinc-800/50 rounded-2xl p-4 space-y-3 mx-1">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-pink-500 flex-shrink-0" />
              <span className="text-xs font-semibold text-zinc-200">Sleep Timer</span>
            </div>
            
            <p className="text-[11px] text-zinc-400 leading-relaxed font-normal">
              Automatically pauses playback when the countdown finishes for bedtime listen.
            </p>

            <div className="grid grid-cols-4 gap-1 pt-1">
              {[0, 15, 30, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handleSetSleepTimer(mins)}
                  className={`py-1.5 text-[10px] rounded-lg font-bold border transition-all text-center cursor-pointer ${
                    (mins === 0 && sleepSecondsLeft === null) || (mins > 0 && sleepTimerOption === mins)
                      ? 'bg-pink-600/20 border-pink-500/30 text-pink-300'
                      : 'bg-zinc-850 border-zinc-800 text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {mins === 0 ? 'Off' : `${mins}m`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Radio AI integration section */}
        <div className="pt-4 space-y-3">
          <div className="bg-zinc-950/40 border border-zinc-800/50 rounded-2xl p-4 mx-1 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-500" />
                <span className="text-xs font-semibold text-zinc-200">Song Radio AI</span>
              </div>
              <p className="text-[10px] text-zinc-400 leading-tight font-normal">
                Generate tracks tailored to current vibe.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input 
                type="checkbox" 
                checked={aiEnabled} 
                onChange={(e) => setAiEnabled(e.target.checked)} 
                className="sr-only peer" 
              />
              <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-pink-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>
        </div>
      </nav>

      {/* Footer Settings Link */}
      <div className="p-4 border-t border-zinc-800/50 mt-auto flex flex-col gap-3 bg-zinc-900/40">
        
        {/* Google Play Store Banner elegantly placed here */}
        <div 
          className="w-full flex items-center justify-center gap-2 bg-zinc-950/50 text-zinc-500 border border-zinc-850 py-2 px-3 rounded-lg text-[10px] select-none"
          title="Direct Google Play Store is presently unavailable"
        >
          <svg className="w-3 h-3 opacity-30 shrink-0" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 5.25v13.5c0 .73.54 1.34 1.25 1.46l9.64-9.64-9.64-9.64c-.71.12-1.25.73-1.25 1.32zm12.3 6.75l2.76-1.59-12.8-7.39 10.04 8.98zm3.62-2.09c.47.27.7.79.54 1.29-.16.5-.62.83-1.14.83h-.12l-1.92-1.11 2.64-1.01zm-3.62 1.34l-10.04 8.98 12.8-7.39-2.76-1.59z" />
          </svg>
          Google Play Store (Unavailable)
        </div>

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800/50 transition-colors group cursor-pointer"
        >
          <Settings className="w-4 h-4 group-hover:rotate-45 transition-transform" />
          <span>Quick Settings</span>
        </button>
      </div>

    </aside>
  );
}
