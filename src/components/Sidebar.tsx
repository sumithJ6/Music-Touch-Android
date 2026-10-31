import React, { useState, useEffect } from 'react';
import {
  Search,
  History,
  Settings,
  Library,
  Disc,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
  User,
  Heart,
  Download,
} from 'lucide-react';

const ANDROID_APK_DOWNLOAD_URL = 'https://docs.google.com/uc?export=download&id=1H0XnBG7upkyXYVvAo0lSi2gimftIK_RI';

interface SidebarProps {
  viewMode:
    | 'explore'
    | 'search'
    | 'liked'
    | 'queue'
    | 'history'
    | 'playlists'
    | 'settings'
    | 'album'
    | 'artist'
    | 'admin'
    | 'radio';
  setViewMode: (
    mode:
      | 'explore'
      | 'search'
      | 'liked'
      | 'queue'
      | 'history'
      | 'playlists'
      | 'settings'
      | 'album'
      | 'artist'
      | 'admin'
      | 'radio'
  ) => void;
  queueLength: number;
  onOpenSettings: () => void;
  sleepSecondsLeft: number | null;
  sleepTimerOption: number;
  handleSetSleepTimer: (minutes: number) => void;
  aiEnabled: boolean;
  setAiEnabled: (enabled: boolean) => void;
  onOpenSyncModal?: () => void;
  userProfile?: { username: string; pin?: string } | null;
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
      title: 'Discovery',
      items: [
        { id: 'explore' as const, label: 'Explore', icon: Compass },
        { id: 'search' as const, label: 'Search', icon: Search },
      ],
    },
    {
      title: 'Collection',
      items: [
        { id: 'liked' as const, label: 'Liked Songs', icon: Heart },
        { id: 'playlists' as const, label: 'Playlists', icon: Library },
        { id: 'queue' as const, label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
        { id: 'history' as const, label: 'History', icon: History },
      ],
    },
    {
      title: 'System',
      items: [{ id: 'settings' as const, label: 'Settings', icon: Settings }],
    },
  ];

  let mobileNavItems = [
    { id: 'explore' as const, label: 'Explore', icon: Compass },
    { id: 'search' as const, label: 'Search', icon: Search },
    { id: 'playlists' as const, label: 'Library', icon: Library },
    { id: 'queue' as const, label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
    { id: 'settings' as const, label: 'Settings', icon: Settings },
  ];

  if (privacyMode) {
    navSections = [
      {
        title: 'Discovery',
        items: [{ id: 'search' as const, label: 'Search', icon: Search }],
      },
      {
        title: 'System',
        items: [{ id: 'settings' as const, label: 'Settings', icon: Settings }],
      },
    ];

    mobileNavItems = [
      { id: 'search' as const, label: 'Search', icon: Search },
      { id: 'settings' as const, label: 'Settings', icon: Settings },
    ];
  }

  return (
    <>
      <aside
        className={`hidden md:flex ${
          isCollapsed ? 'w-16' : 'w-60'
        } bg-[#121214] border-r border-white/[0.08] flex-col h-full shrink-0 max-h-[100dvh] text-[var(--text-primary)] select-none transition-all duration-150`}
      >
        <div className="p-3.5 flex items-center justify-between gap-1 border-b border-white/[0.08]">
          <div
            className={`flex items-center gap-2.5 cursor-pointer group ${isCollapsed ? 'mx-auto' : ''}`}
            onClick={() => setViewMode('explore')}
          >
            <div className="w-7 h-7 rounded-sm bg-[var(--accent)] flex items-center justify-center text-white font-bold shrink-0">
              <Disc className="w-4 h-4" />
            </div>
            <div className={`min-w-0 ${isCollapsed ? 'hidden' : 'block'}`}>
              <h1 className="text-sm font-bold text-[var(--text-primary)] tracking-tight leading-tight whitespace-nowrap">
                MusicTouch
              </h1>
            </div>
          </div>
          {!isCollapsed && (
            <button
              onClick={() => setIsCollapsed(true)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-sm hover:bg-[#18181b] flex items-center justify-center cursor-pointer transition duration-150"
              title="Collapse Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 py-3 pb-[90px] space-y-5 overflow-y-auto overflow-x-hidden w-full px-2.5 scrollbar-thin">
          {isCollapsed && (
            <div className="flex items-center justify-center mb-2 pb-2 border-b border-white/[0.08]">
              <button
                onClick={() => setIsCollapsed(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 rounded-sm hover:bg-[#18181b] flex w-full justify-center cursor-pointer transition duration-150"
                title="Expand Sidebar"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {!isCollapsed && (
                <div className="text-[10px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase px-2.5 pb-1">
                  {section.title}
                </div>
              )}
              {section.items.map(item => {
                const Icon = item.icon;
                const isActive = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setViewMode(item.id)}
                    className={`w-full flex items-center ${
                      isCollapsed ? 'justify-center' : 'justify-between'
                    } px-2.5 py-2 min-h-[40px] text-xs font-medium rounded-md group cursor-pointer transition duration-150 ${
                      isActive
                        ? 'bg-[#18181b] text-[var(--text-primary)] border border-white/[0.12]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#18181b]/60 border border-transparent'
                    }`}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <div className="flex items-center justify-start gap-2.5 min-w-0 w-full">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition duration-150 ${
                          isActive
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                        }`}
                      />
                      <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap truncate`}>
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`${
                            isCollapsed ? 'hidden' : 'inline-flex'
                          } text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-sm shrink-0 border tabular-nums ${
                            isActive
                              ? 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/30'
                              : 'bg-[#18181b] text-[var(--text-secondary)] border-white/[0.08]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}

          <div className="pt-3 border-t border-white/[0.08] space-y-1">
            {!isCollapsed && (
              <div className="text-[10px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase px-2.5 pb-1">
                Device Sync
              </div>
            )}
            {onOpenAuthModal && (
              <button
                onClick={onOpenAuthModal}
                className="w-full flex items-center justify-start px-2.5 py-2 min-h-[40px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#18181b] rounded-md transition duration-150 cursor-pointer"
                title={isCollapsed ? 'Account Profile' : undefined}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <User className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap truncate`}>
                    {userProfile ? `@${userProfile.username}` : 'Local PIN Profile'}
                  </span>
                </div>
              </button>
            )}
            {onOpenSyncModal && (
              <button
                onClick={onOpenSyncModal}
                className="w-full flex items-center justify-start px-2.5 py-2 min-h-[40px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#18181b] rounded-md transition duration-150 cursor-pointer"
                title={isCollapsed ? 'Device Sync' : undefined}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap truncate`}>
                    P2P Device Sync
                  </span>
                </div>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.08] space-y-1.5">
            {!isCollapsed && (
              <div className="text-[10px] font-mono font-bold tracking-wider text-[var(--text-muted)] uppercase px-2.5 pb-0.5">
                Mobile Apps
              </div>
            )}
            <a
              href={ANDROID_APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center' : 'justify-start'
              } px-2.5 py-2 min-h-[40px] text-xs font-medium text-[var(--text-primary)] bg-[#18181b] hover:bg-[var(--accent)] hover:text-white border border-white/[0.08] rounded-md transition duration-150`}
              title={isCollapsed ? 'Download Android App (Play Store in progress · iOS in development)' : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Download className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span className={`${isCollapsed ? 'hidden' : 'block'} text-left flex-1 whitespace-nowrap truncate font-bold`}>
                  Download Android App
                </span>
              </div>
            </a>
            {!isCollapsed && (
              <p className="px-2.5 text-[10px] text-[var(--text-muted)] leading-relaxed">
                Play Store ready version in progress · iOS app in development
              </p>
            )}
          </div>
        </nav>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[64px] bg-[#121214]/95 border-t border-white/[0.08] flex flex-row items-center justify-around z-40 px-2 pb-[env(safe-area-inset-bottom)]">
        {mobileNavItems.map(item => {
          const Icon = item.icon;
          const isActive = viewMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setViewMode(item.id)}
              className={`flex flex-col items-center justify-center flex-1 h-full min-w-[44px] min-h-[44px] relative transition duration-150 cursor-pointer ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-2.5 bg-[var(--accent)] text-white text-[9px] font-mono font-bold px-1 rounded-sm tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
