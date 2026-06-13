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
      </nav>

      {/* Footer Settings Link - Modern Hover Bar Structure */}
      <div className="p-3 border-t border-zinc-800/50 mt-auto flex flex-col gap-2.5 bg-zinc-900/40 relative">
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-800/60 transition-all group cursor-pointer shadow-sm shadow-black/20 border border-zinc-800/40"
        >
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 group-hover:rotate-45 transition-transform text-zinc-400 group-hover:text-pink-400" />
            <span>Control Center</span>
          </div>
          {sleepSecondsLeft !== null && (
            <span className="text-[9px] font-mono text-pink-400 bg-pink-500/10 px-1.5 py-0.5 rounded-full animate-pulse select-none">
              {Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </button>
      </div>

    </aside>
  );
}
