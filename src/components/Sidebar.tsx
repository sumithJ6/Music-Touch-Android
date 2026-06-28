import React from 'react';
import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc, Music, Compass, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState, useEffect } from 'react';
import { AppLogo } from './AppLogo';

interface SidebarProps {
  viewMode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist';
  setViewMode: (mode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist') => void;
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
  
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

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
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
    }
  ];

  return (
    <aside className={`${isCollapsed ? 'w-16 md:w-[72px]' : 'w-16 md:w-64'} bg-[var(--surface-base)] border-r border-[var(--border-subtle)] flex flex-col h-full shrink-0 max-h-screen text-[var(--text-primary)] select-none transition-all duration-300`}>
      
      {/* Brand Header */}
      <div className={`p-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-1 relative overflow-hidden`}>
        <label className={`flex items-center gap-2.5 cursor-pointer group ${isCollapsed ? 'mx-auto' : ''}`} onClick={() => setViewMode('explore')}>
          <AppLogo size="sm" animate={true} />
          <div className={`min-w-0 hidden ${isCollapsed ? '' : 'md:block'}`}>
            <h1 className="text-base font-black text-white tracking-tight leading-tight transition whitespace-nowrap">Music Touch</h1>
          </div>
        </label>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="hidden md:flex text-zinc-500 hover:text-zinc-300 transition-colors p-1.5 rounded-xl hover:bg-zinc-800/50 items-center justify-center"
            title="Collapse Sidebar"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-6 pb-[100px] md:pb-[110px] space-y-4 overflow-y-auto overflow-x-hidden w-full px-2 md:px-3">
        {isCollapsed && (
          <div className="px-2 md:block hidden md:flex items-center justify-center relative -mt-2 mb-4 pb-2 border-b border-[var(--border-subtle)]/50">
            <button
              onClick={() => setIsCollapsed(false)}
              className="text-zinc-500 hover:text-zinc-300 transition-colors p-2 rounded-xl hover:bg-zinc-800/50 flex w-full justify-center"
              title="Expand Sidebar"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className={`text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest text-center ${isCollapsed ? '' : 'md:text-left md:px-2.5'} mb-2 hidden ${isCollapsed ? '' : 'md:block'}`}>
          Discover
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`nav-link w-full flex items-center justify-center md:justify-between px-0 md:px-3 py-2 rounded-lg md:rounded-none md:p-x-3 md:py-1 text-xs font-bold group cursor-pointer focus-ring outline-none border-none shadow-none ${
                isActive
                  ? 'active text-[var(--text-primary)] md:bg-transparent bg-[var(--surface-elevated)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] md:hover:bg-transparent'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <div className="flex items-center justify-center md:justify-start gap-3 min-w-0 w-full relative">
                <Icon className={`w-5 h-5 md:w-4 md:h-4 shrink-0 transition mx-auto md:mx-0 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'}`} />
                <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap`} style={{ paddingBottom: '8px' }}>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`hidden ${isCollapsed ? '' : 'md:inline-flex'} text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 border transition ${
                    isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/20' : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}>
                    {item.badge}
                  </span>
                )}
                {/* Mobile Badge dot indicator */}
                {item.badge !== undefined && (
                  <span className={`block md:hidden absolute top-0 right-1 w-2 h-2 rounded-full ${isActive ? 'bg-[var(--accent)]' : 'bg-zinc-500'}`} />
                )}
              </div>
            </button>
          );
        })}
      </nav>

    </aside>
  );
}
