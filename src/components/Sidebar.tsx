import React, { useState, useEffect } from 'react';
import { Search, History, Settings, Library, Disc, Compass, Download, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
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
}: SidebarProps) {
  
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

  const topNavItems = [
    { id: 'search' as const, label: 'Search', icon: Search },
    { id: 'explore' as const, label: 'Listen Now', icon: Compass },
  ];

  const libraryNavItems = [
    { id: 'history' as const, label: 'Recently Added', icon: History },
    { id: 'playlists' as const, label: 'Playlists', icon: Library },
    { id: 'downloads' as const, label: 'Downloaded', icon: Download },
  ];

  const otherNavItems = [
    { id: 'queue' as const, label: 'Playing Next', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
    { id: 'settings' as const, label: 'Settings', icon: Settings },
  ];

  return (
    <aside className={`${isCollapsed ? 'w-16 md:w-[72px]' : 'hidden md:flex w-64'} bg-[var(--surface-raised)] border-r border-[var(--border-subtle)] flex-col h-full shrink-0 max-h-screen text-[var(--text-primary)] select-none transition-all duration-300 z-40`}>
      
      {/* Search Bar / Brand Header Area (macOS style) */}
      <div className={`pt-6 px-4 pb-2 flex items-center justify-between gap-1 relative`}>
        <div className={`flex items-center gap-2 cursor-pointer ${isCollapsed ? 'mx-auto' : ''}`} onClick={() => setViewMode('explore')}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] bg-white shadow-sm overflow-hidden shrink-0">
             <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" />
          </div>
        </div>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-1 rounded-md"
            title="Hide Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 pb-[120px] overflow-y-auto overflow-x-hidden w-full px-3">
        {isCollapsed && (
          <div className="flex items-center justify-center relative mb-4 pb-2 border-b border-[var(--border-subtle)]/50">
            <button
              onClick={() => setIsCollapsed(false)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-2"
              title="Show Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Apple Music section: Apple Music */}
        <div className={`mb-4 ${isCollapsed ? 'flex flex-col items-center space-y-2' : 'space-y-1'}`}>
          <div className={`text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider ${isCollapsed ? 'hidden' : 'px-2 mb-1'}`}>Apple Music</div>
          {topNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.id || (item.id === 'search' && (viewMode === 'album' || viewMode === 'artist'));
            return (
              <button
                key={item.id}
                onClick={() => setViewMode(item.id)}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center p-2' : 'justify-start px-2 py-1.5'} rounded-md text-[13px] font-medium transition outline-none ${
                  isActive
                    ? 'bg-[var(--border-str)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`${isCollapsed ? 'w-5 h-5' : 'w-4 h-4 mr-2'} ${isActive ? 'text-[var(--accent)]' : 'text-[var(--accent)] opacity-80'}`} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Apple Music section: Library */}
        <div className={`mb-4 ${isCollapsed ? 'flex flex-col items-center space-y-2' : 'space-y-1'}`}>
          <div className={`text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider ${isCollapsed ? 'hidden' : 'px-2 mb-1 mt-4'}`}>Library</div>
          {libraryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setViewMode(item.id)}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center p-2' : 'justify-start px-2 py-1.5'} rounded-md text-[13px] font-medium transition outline-none ${
                  isActive
                    ? 'bg-[var(--border-str)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`${isCollapsed ? 'w-5 h-5' : 'w-4 h-4 mr-2'} ${isActive ? 'text-[var(--accent)]' : 'text-[var(--accent)] opacity-80'}`} />
                {!isCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </div>
        
        {/* Apple Music section: Other */}
        <div className={`${isCollapsed ? 'flex flex-col items-center space-y-2' : 'space-y-1'}`}>
          {otherNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setViewMode(item.id)}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center p-2' : 'justify-start px-2 py-1.5'} rounded-md text-[13px] font-medium transition outline-none ${
                  isActive
                    ? 'bg-[var(--border-str)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <div className="relative flex items-center">
                   <Icon className={`${isCollapsed ? 'w-5 h-5' : 'w-4 h-4 mr-2'} ${isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`} />
                   {item.badge !== undefined && isCollapsed && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--accent)]" />
                   )}
                </div>
                {!isCollapsed && (
                  <>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[var(--border-subtle)] text-[var(--text-secondary)]">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
