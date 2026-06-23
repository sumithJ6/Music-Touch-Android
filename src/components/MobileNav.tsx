import React from 'react';
import { Compass, Search, Library, Download } from 'lucide-react';

interface MobileNavProps {
  viewMode: string;
  setViewMode: (mode: any) => void;
}

export function MobileNav({ viewMode, setViewMode }: MobileNavProps) {
  const navItems = [
    { id: 'explore', label: 'Listen Now', icon: Compass },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'playlists', label: 'Library', icon: Library },
    { id: 'downloads', label: 'Offline', icon: Download },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 glass-effect border-t border-[var(--border-subtle)] pb-safe pt-1 z-40 px-2 flex justify-around items-center" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 8px)' }}>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = viewMode === item.id || (item.id === 'search' && (viewMode === 'album' || viewMode === 'artist'));
        return (
          <button
            key={item.id}
            onClick={() => setViewMode(item.id)}
            className={`flex flex-col items-center justify-center w-16 h-12 gap-1 rounded-lg transition-colors ${
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Icon className={`w-6 h-6 ${isActive ? 'fill-current opacity-20 text-[var(--accent)]' : ''}`} />
            <span className="text-[10px] font-medium tracking-tight leading-none">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
