import React from 'react';
import { Search, History, Settings, Clock, Sparkles, Download, Library, Disc, Music, Compass, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState, useEffect } from 'react';

interface SidebarProps {
  viewMode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist' | 'private';
  setViewMode: (mode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist' | 'private') => void;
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
      label: 'Browse',
      icon: Compass,
    },
    {
      id: 'search' as const,
      label: 'Search',
      icon: Search,
    },
    {
      id: 'playlists' as const,
      label: 'Playlists',
      icon: Library,
    },
    {
      id: 'queue' as const,
      label: 'Queue',
      icon: Disc,
      badge: queueLength > 0 ? queueLength : undefined
    },
    {
      id: 'history' as const,
      label: 'History',
      icon: History,
    },
    {
      id: 'downloads' as const,
      label: 'Downloaded',
      icon: Download,
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
    },
    {
      id: 'private' as const,
      label: 'Private Server',
      icon: Sparkles,
    }
  ];

  return (
    <aside className={`${isCollapsed ? 'w-16 md:w-[72px]' : 'w-16 md:w-64'} bg-[var(--surface-base)] border-r border-[var(--border-subtle)] flex flex-col h-full shrink-0 max-h-screen text-[var(--text-primary)] select-none transition-all duration-300`}>
      
      {/* Brand Header */}
      <div className={`p-4 pt-6 pb-2 flex items-center justify-between gap-1 relative overflow-hidden`}>
        <label className={`flex items-center gap-2 cursor-pointer group ${isCollapsed ? 'mx-auto' : ''}`} onClick={() => setViewMode('explore')}>
          <div className={`min-w-0 hidden ${isCollapsed ? '' : 'md:block'}`}>
            <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight leading-tight transition whitespace-nowrap">Music Touch</h1>
          </div>
        </label>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="hidden md:flex text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1.5 rounded-xl hover:bg-[var(--surface-elevated)] items-center justify-center"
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
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-2 rounded-xl hover:bg-[var(--surface-elevated)] flex w-full justify-center"
              title="Expand Sidebar"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className={`text-[var(--text-muted)] text-[11px] font-semibold text-center ${isCollapsed ? '' : 'md:text-left md:px-3'} mb-1 mt-4 hidden ${isCollapsed ? '' : 'md:block'} uppercase`}>
          Library
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`nav-link w-full flex items-center justify-center md:justify-between px-0 md:px-3 py-2 text-[13px] font-medium group cursor-pointer focus-ring outline-none border-none shadow-none transition-colors ${
                isActive
                  ? 'active text-[var(--accent)] md:bg-transparent bg-[var(--surface-elevated)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] md:hover:bg-transparent'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <div className="flex items-center justify-center md:justify-start gap-3 min-w-0 w-full relative">
                <Icon className={`w-5 h-5 md:w-4 md:h-4 shrink-0 transition mx-auto md:mx-0 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'}`} />
                <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap`}>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`hidden ${isCollapsed ? '' : 'md:inline-flex'} text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 border transition ${
                    isActive ? 'bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/20' : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}>
                    {item.badge}
                  </span>
                )}
                {/* Mobile Badge dot indicator */}
                {item.badge !== undefined && (
                  <span className={`block md:hidden absolute top-0 right-1 w-2 h-2 rounded-full ${isActive ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'}`} />
                )}
              </div>
            </button>
          );
        })}
      </nav>

    </aside>
  );
}
