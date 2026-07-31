import React, { useState, useEffect } from 'react';
import { 
  Search, History, Settings, Sparkles, Download, Library, Disc, 
  Compass, PanelLeftClose, PanelLeftOpen, Smartphone, Trophy, User 
} from 'lucide-react';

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
  onOpenSyncModal?: () => void;
  onOpenWorldRanks?: () => void;
  userProfile?: { username: string; pin: string } | null;
  onOpenAuthModal?: () => void;
}

export function Sidebar({
  viewMode,
  setViewMode,
  queueLength,
  onOpenSyncModal,
  onOpenWorldRanks,
  userProfile,
  onOpenAuthModal,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

  const navSections = [
    {
      title: 'Discover',
      items: [
        { id: 'explore' as const, label: 'Browse', icon: Compass },
        { id: 'search' as const, label: 'Search', icon: Search },
      ],
    },
    {
      title: 'Library',
      items: [
        { id: 'playlists' as const, label: 'Playlists', icon: Library },
        { id: 'queue' as const, label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
        { id: 'history' as const, label: 'History', icon: History },
        { id: 'downloads' as const, label: 'Downloaded', icon: Download },
      ],
    },
    {
      title: 'System & Server',
      items: [
        { id: 'private' as const, label: 'Private Server', icon: Sparkles },
        { id: 'settings' as const, label: 'Settings', icon: Settings },
      ],
    },
  ];

  return (
    <aside className={`${isCollapsed ? 'w-16 md:w-[72px]' : 'w-16 md:w-64'} bg-zinc-950/95 border-r border-zinc-800/80 flex flex-col h-full shrink-0 max-h-screen text-zinc-100 select-none transition-all duration-300`}>
      
      {/* Brand Header */}
      <div className="p-4 pt-5 pb-3 flex items-center justify-between gap-1 relative overflow-hidden border-b border-zinc-900">
        <label 
          className={`flex items-center gap-2.5 cursor-pointer group ${isCollapsed ? 'mx-auto' : ''}`} 
          onClick={() => setViewMode('explore')}
        >
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-600/30 shrink-0">
            M
          </div>
          <div className={`min-w-0 hidden ${isCollapsed ? '' : 'md:block'}`}>
            <h1 className="text-base font-extrabold text-white tracking-tight leading-tight transition whitespace-nowrap">Music Touch</h1>
          </div>
        </label>

        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="hidden md:flex text-zinc-400 hover:text-white transition-colors p-1.5 rounded-xl hover:bg-zinc-900 items-center justify-center cursor-pointer"
            title="Collapse Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 py-4 pb-[100px] md:pb-[110px] space-y-5 overflow-y-auto overflow-x-hidden w-full px-2 md:px-3 scrollbar-thin">
        {isCollapsed && (
          <div className="px-2 md:block hidden md:flex items-center justify-center relative mb-2 pb-2 border-b border-zinc-900">
            <button
              onClick={() => setIsCollapsed(false)}
              className="text-zinc-400 hover:text-white transition-colors p-2 rounded-xl hover:bg-zinc-900 flex w-full justify-center cursor-pointer"
              title="Expand Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            {!isCollapsed && (
              <div className="text-[10px] font-extrabold tracking-wider text-zinc-500 uppercase px-3 pb-1 pt-1 hidden md:block">
                {section.title}
              </div>
            )}

            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setViewMode(item.id)}
                  className={`w-full flex items-center justify-center md:justify-between px-2.5 md:px-3 py-2 text-xs font-semibold rounded-xl group cursor-pointer transition-all ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/25 shadow-sm'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <div className="flex items-center justify-center md:justify-start gap-3 min-w-0 w-full relative">
                    <Icon className={`w-4 h-4 shrink-0 transition ${isActive ? 'text-blue-400' : 'text-zinc-400 group-hover:text-zinc-200'}`} />
                    <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap truncate`}>
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className={`hidden ${isCollapsed ? '' : 'md:inline-flex'} text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 border transition ${
                        isActive ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        {/* Tools Section */}
        <div className="pt-3 border-t border-zinc-900 space-y-1">
          {!isCollapsed && (
            <div className="text-[10px] font-extrabold tracking-wider text-zinc-500 uppercase px-3 pb-1 hidden md:block">
              Account & Tools
            </div>
          )}

          {onOpenAuthModal && (
            <button
              onClick={onOpenAuthModal}
              className="w-full flex items-center justify-center md:justify-start px-2.5 md:px-3 py-2 text-xs font-semibold text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-xl transition cursor-pointer"
              title={isCollapsed ? 'Account Profile' : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <User className="w-4 h-4 shrink-0" />
                <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap font-bold truncate`}>
                  {userProfile ? `@${userProfile.username}` : 'Sign Up / Sign In'}
                </span>
              </div>
            </button>
          )}

          {onOpenWorldRanks && (
            <button
              onClick={onOpenWorldRanks}
              className="w-full flex items-center justify-center md:justify-start px-2.5 md:px-3 py-2 text-xs font-semibold text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-xl transition cursor-pointer"
              title={isCollapsed ? 'World Ranks' : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Trophy className="w-4 h-4 shrink-0" />
                <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap font-bold truncate`}>
                  World Ranks
                </span>
              </div>
            </button>
          )}

          {onOpenSyncModal && (
            <button
              onClick={onOpenSyncModal}
              className="w-full flex items-center justify-center md:justify-start px-2.5 md:px-3 py-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-xl transition cursor-pointer"
              title={isCollapsed ? 'Device Sync' : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span className={`hidden ${isCollapsed ? '' : 'md:block'} text-left flex-1 whitespace-nowrap font-bold truncate`}>
                  Device Sync
                </span>
              </div>
            </button>
          )}
        </div>
      </nav>

    </aside>
  );
}
