import React from 'react';
import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc, Music, Compass } from 'lucide-react';

interface SidebarProps {
  viewMode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings';
  setViewMode: (mode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings') => void;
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
      id: 'explore' as const,
      label: 'Explore',
      icon: Compass,
    },
    {
      id: 'search' as const,
      label: 'Search',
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
    <aside className="w-64 bg-[var(--surface-base)] border-r border-[var(--border-subtle)] flex flex-col h-full shrink-0 max-h-screen text-[var(--text-primary)] hidden md:flex select-none">
      
      {/* Brand Header */}
      <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col gap-1">
        <label className="flex items-center gap-2.5 cursor-pointer group" onClick={() => setViewMode('explore')}>
          <div className="w-8 h-8 rounded-full shadow-sm-tone shrink-0 bg-[var(--surface-raised)] flex items-center justify-center transition border border-[var(--border-subtle)]">
            <Music className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-black text-white tracking-tight truncate leading-tight transition">Music Touch</h1>
          </div>
        </label>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-6 space-y-4 overflow-y-auto">
        <div className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest px-2.5 mb-2">
          Discover
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`nav-link w-full flex items-center justify-between px-3 py-1 rounded-none text-xs font-bold group cursor-pointer focus-ring outline-none border-none shadow-none ${
                isActive
                  ? 'active text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={{ paddingBottom: '8px' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 transition ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'}`} />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 border transition ${
                  isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/20' : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Settings Link */}
      <div className="p-4 border-t border-[var(--border-subtle)] mt-auto flex flex-col bg-transparent relative">
        <button
          onClick={() => setViewMode('settings')}
          className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-xs font-bold transition group cursor-pointer focus-ring border border-transparent shadow-none ${viewMode === 'settings' ? 'text-[var(--text-primary)] bg-[var(--surface-elevated)] border-[var(--border-subtle)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'}`}
        >
          <div className="flex items-center gap-2.5">
            <Settings className={`w-4 h-4 transition ${viewMode === 'settings' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--accent)]'}`} />
            <span>Settings</span>
          </div>
          {sleepSecondsLeft !== null && (
            <span className="text-[9px] font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-1.5 py-0.5 rounded-sm select-none border border-[var(--accent)]/20">
              {Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </button>
      </div>

    </aside>
  );
}
