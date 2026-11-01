import React from 'react';
import {
  Compass,
  Search,
  ListMusic,
  Library,
  Settings,
  Smartphone,
  Disc,
  Download
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSettings?: () => void;
  onOpenSync?: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  onOpenSettings,
  onOpenSync
}: SidebarProps) {
  const navItems = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'queue', label: 'Up Next', icon: ListMusic },
    { id: 'playlists', label: 'Playlists', icon: Library }
  ];

  return (
    <div className="w-60 bg-[var(--surface-base)] h-full flex flex-col border-r border-[var(--border-subtle)] select-none">
      {/* Brand Header */}
      <div className="p-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center shadow-sm">
            <Disc className="w-4 h-4 text-white animate-spin" style={{ animationDuration: '8s' }} />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)] block leading-none">
              MusicTouch
            </span>
            <span className="text-[10px] font-mono text-[var(--text-secondary)] uppercase tracking-widest">
              Zero Ads. Just Vibes.
            </span>
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
          Menu
        </div>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'explore' && (activeTab === 'artist' || activeTab === 'album')) ||
            (item.id === 'playlists' && activeTab === 'liked');
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-[var(--surface-raised)] text-[var(--accent)] border border-[var(--border-subtle)] shadow-sm font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[var(--accent)]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Controls */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
        <div className="p-3 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[var(--text-primary)]">Android App</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent)] font-semibold">
              APK Ready
            </span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed">
            Play Store version in progress • iOS app in development
          </p>
          <a
            href="https://docs.google.com/uc?export=download&id=1eE9M0_SXVbgZ9_BdpBPiJqySA2UlDKXP"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg bg-[var(--accent)] hover:opacity-90 text-white text-xs font-semibold transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Android</span>
          </a>
        </div>

        {onOpenSync && (
          <button
            onClick={onOpenSync}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors"
          >
            <div className="flex items-center space-x-2.5">
              <Smartphone className="w-4 h-4 text-[var(--accent)]" />
              <span>Move Devices</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--text-secondary)]">Instant</span>
          </button>
        )}

        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors"
          >
            <div className="flex items-center space-x-2.5">
              <Settings className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>Look & Controls</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--text-secondary)]">Theme</span>
          </button>
        )}
      </div>
    </div>
  );
}
