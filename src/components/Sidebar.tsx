import React, { useState, useEffect } from 'react';
import { 
  Search, History, Settings, Sparkles, Download, Library, Disc, 
  Compass, PanelLeftClose, PanelLeftOpen, Smartphone, User 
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
  userProfile?: { username: string; pin: string } | null;
  onOpenAuthModal?: () => void;
  privacyMode?: boolean;
}

export function Sidebar({
  viewMode,
  setViewMode,
  queueLength,
  onOpenSyncModal,
  userProfile,
  onOpenAuthModal,
  privacyMode = false,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isCollapsed));
  }, [isCollapsed]);

  let navSections = [
    {
      title: 'Arena',
      items: [
        { id: 'explore' as const, label: 'Explore', icon: Compass },
        { id: 'search' as const, label: 'Search', icon: Search },
      ],
    },
    {
      title: 'Library',
      items: [
        { id: 'playlists' as const, label: 'Playlists', icon: Library },
        { id: 'queue' as const, label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
        { id: 'history' as const, label: 'History', icon: History },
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

  
  
  let mobileNavItems = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'playlists', label: 'Library', icon: Library },
    { id: 'queue', label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];
  if (privacyMode) {
    navSections = [
      {
        title: 'Arena',
        items: [
          { id: 'search' as const, label: 'Search', icon: Search },
        ],
      },
      {
        title: 'System & Server',
        items: [
          { id: 'private' as const, label: 'Private Server', icon: Sparkles },
          { id: 'settings' as const, label: 'Settings', icon: Settings },
        ],
      }
    ];
    mobileNavItems = [
      { id: 'search', label: 'Search', icon: Search },
      { id: 'private', label: 'Private Server', icon: Sparkles },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  }


  

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex ${isCollapsed ? 'w-[72px]' : 'w-64'} bg-[var(--surface-base)]/95 border-r border-[var(--border-str)]/80 flex-col h-full shrink-0 max-h-[100dvh] text-[var(--text-primary)] select-none transition-all duration-300`}>
        {/* Brand Header */}
        <div className="p-4 pt-5 pb-3 flex items-center justify-between gap-1 relative overflow-hidden border-b border-[var(--surface-raised)]">
          <label 
            className={`flex items-center gap-2.5 cursor-pointer group ${isCollapsed ? 'mx-auto' : ''}`} 
            onClick={() => setViewMode('explore')}
          >
            <div className="w-8 h-8 rounded-xl bg-[var(--accent)] flex items-center justify-center text-[var(--text-on-accent)] font-bold shadow-md shadow-[var(--accent)]/30 shrink-0 relative overflow-hidden">
              <Disc className="w-5 h-5 animate-[spin_12s_linear_infinite]" />
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent to-black/20" />
              <div className="absolute inset-1.5 border border-white/20 rounded-full" />
              <div className="absolute w-2 h-2 bg-[var(--text-on-accent)] rounded-full shadow-inner" />
            </div>
            <div className={`min-w-0 ${isCollapsed ? 'hidden' : 'block'}`}>
              <h1 className="text-base font-extrabold text-[var(--text-primary)] tracking-tight leading-tight transition whitespace-nowrap">Music Touch</h1>
            </div>
          </label>
          {!isCollapsed && (
            <button
              onClick={() => setIsCollapsed(true)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1.5 rounded-xl hover:bg-[var(--surface-raised)] flex items-center justify-center cursor-pointer min-w-[44px] min-h-[44px]"
              title="Collapse Sidebar"
            >
              <PanelLeftClose className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 py-4 pb-[110px] space-y-5 overflow-y-auto overflow-x-hidden w-full px-3 scrollbar-thin">
          {isCollapsed && (
            <div className="flex items-center justify-center relative mb-2 pb-2 border-b border-[var(--surface-raised)]">
              <button
                onClick={() => setIsCollapsed(false)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-2 rounded-xl hover:bg-[var(--surface-raised)] flex w-full justify-center cursor-pointer min-w-[44px] min-h-[44px]"
                title="Expand Sidebar"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>
            </div>
          )}

          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {!isCollapsed && (
                <div className="text-[10px] font-extrabold tracking-wider text-[var(--text-muted)] uppercase px-3 pb-1 pt-1">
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
                    className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} px-3 py-2 min-h-[44px] text-xs font-semibold rounded-xl group cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/25 shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] border border-transparent'
                    }`}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <div className="flex items-center justify-start gap-3 min-w-0 w-full relative">
                      <Icon className={`w-5 h-5 shrink-0 transition ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'}`} />
                      <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap truncate`}>
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span className={`${isCollapsed ? 'hidden' : 'inline-flex'} text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full shrink-0 border transition ${
                          isActive ? 'bg-[var(--accent)]/20 text-[var(--accent)] border-[var(--accent)]/30' : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border-str)]'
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
          <div className="pt-3 border-t border-[var(--surface-raised)] space-y-1">
            {!isCollapsed && (
              <div className="text-[10px] font-extrabold tracking-wider text-[var(--text-muted)] uppercase px-3 pb-1">
                Account & Tools
              </div>
            )}
            {onOpenAuthModal && (
              <button
                onClick={onOpenAuthModal}
                className="w-full flex items-center justify-start px-3 py-2 min-h-[44px] text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] hover:bg-[var(--accent-hover)]/10 rounded-xl transition cursor-pointer"
                title={isCollapsed ? 'Account Profile' : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <User className="w-5 h-5 shrink-0" />
                  <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap font-bold truncate`}>
                    {userProfile ? `@${userProfile.username}` : 'Sign Up / Sign In'}
                  </span>
                </div>
              </button>
            )}
            {onOpenSyncModal && (
              <button
                onClick={onOpenSyncModal}
                className="w-full flex items-center justify-start px-3 py-2 min-h-[44px] text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] hover:bg-[var(--accent-hover)]/10 rounded-xl transition cursor-pointer"
                title={isCollapsed ? 'Device Sync' : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Smartphone className="w-5 h-5 shrink-0" />
                  <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap font-bold truncate`}>
                    Device Sync
                  </span>
                </div>
              </button>
            )}
          </div>
        </nav>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[72px] bg-[var(--surface-base)]/95 backdrop-blur-xl border-t border-[var(--border-str)] flex flex-row items-center justify-around z-40 px-2 pb-[calc(env(safe-area-inset-bottom)_+_8px)] pt-2">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id as any)}
              className={`flex flex-col items-center justify-center flex-1 h-full min-w-[44px] min-h-[44px] relative transition-colors cursor-pointer ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-6 h-6 transition-transform ${isActive ? 'scale-110' : 'scale-100'}`} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-2 bg-[var(--accent)] text-[var(--text-on-accent)] text-[8px] font-bold px-1 rounded-full border border-[var(--surface-base)]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
