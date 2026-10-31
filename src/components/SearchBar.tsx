import React, { useState, useEffect } from 'react';
import { Search, Loader2, Clock, X, User, Smartphone } from 'lucide-react';

interface SearchBarProps {
  currentQuery: string;
  activeTab: string;
  onSearch: (query: string, type?: string) => void;
  isLoading: boolean;
  onOpenSettings: () => void;
  viewMode: 'explore' | 'search' | 'liked' | 'queue' | 'history' | 'playlists' | 'settings' | 'album' | 'artist' | 'admin' | 'radio';
  setViewMode: (mode: 'explore' | 'search' | 'liked' | 'queue' | 'history' | 'playlists' | 'settings' | 'album' | 'artist' | 'admin' | 'radio') => void;
  userProfile?: { username: string; pin?: string } | null;
  onOpenAuthModal?: () => void;
  onOpenSyncModal?: () => void;
}

const MOOD_GENRES = [
  'Chill',
  'Workout',
  'Party',
  'Focus',
  'Sleep',
  'Romance',
  'Hip Hop',
  'Pop',
  'Rock',
  'Jazz',
  'Classical',
  'R&B',
  'Electronic',
  'Country',
  'Indie',
];

export function SearchBar({
  currentQuery,
  activeTab,
  onSearch,
  isLoading,
  viewMode,
  setViewMode,
  userProfile,
  onOpenAuthModal,
  onOpenSyncModal,
}: SearchBarProps) {
  const [query, setQuery] = useState(currentQuery || '');
  const [localTab, setLocalTab] = useState(activeTab || 'all');

  useEffect(() => {
    setLocalTab(activeTab || 'all');
  }, [activeTab]);

  useEffect(() => {
    setQuery(currentQuery || '');
  }, [currentQuery]);

  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [liveSuggestions, setLiveSuggestions] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch {}
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(-1);
    if (!query.trim()) {
      setLiveSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggestions?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const text = await res.text();
          if (text.trim().startsWith('<')) return;
          const data = JSON.parse(text);
          if (Array.isArray(data)) {
            setLiveSuggestions(data);
          }
        }
      } catch {}
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (searchQuery: string, type: string = localTab) => {
    if (!searchQuery.trim()) return;
    const clean = searchQuery.trim();
    if (clean.toLowerCase() === '/admin' || clean.toLowerCase().startsWith('/admin')) {
      setViewMode('admin');
      setQuery('/admin');
      setIsOpen(false);
      return;
    }
    onSearch(clean, type);
    setViewMode('search');
    setQuery(clean);
    setIsOpen(false);

    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.toLowerCase() !== clean.toLowerCase());
      const updated = [clean, ...filtered].slice(0, 5);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
      return updated;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, liveSuggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < liveSuggestions.length) {
        handleSearchSubmit(liveSuggestions[selectedIndex]);
      } else if (query.trim()) {
        handleSearchSubmit(query);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      handleSearchSubmit(query);
    }
  };

  return (
    <>
      <div className="sticky top-0 z-40 bg-[#121214]/95 border-b border-white/[0.08] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2.5">
        <div
          onClick={() => {
            setQuery(currentQuery || '');
            setIsOpen(true);
          }}
          className="flex-1 min-w-0 max-w-xl flex items-center gap-2.5 bg-[#18181b] hover:bg-[#222226] border border-white/[0.08] rounded-md py-2 pl-3.5 pr-8 text-xs sm:text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium cursor-pointer transition duration-150 relative select-none"
        >
          <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span className="truncate">
            {currentQuery && viewMode === 'search' ? currentQuery : 'Search catalog, playlists, artists...'}
          </span>
          {isLoading && <Loader2 className="absolute right-3 w-3.5 h-3.5 text-[var(--accent)] animate-spin" />}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenSyncModal && (
            <button
              type="button"
              onClick={onOpenSyncModal}
              className="min-h-[38px] px-2.5 sm:px-3 bg-[#18181b] hover:bg-[#222226] border border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-md text-xs font-bold flex items-center gap-1.5 transition duration-150 cursor-pointer"
              title="P2P Device Sync"
            >
              <Smartphone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="hidden sm:inline">P2P Sync</span>
            </button>
          )}

          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[38px] flex items-center gap-1.5 bg-[#18181b] hover:bg-[#222226] border border-white/[0.08] text-[var(--text-primary)] px-3 py-1.5 rounded-md text-xs font-bold transition duration-150 cursor-pointer shrink-0"
              title="Local PIN Account"
            >
              <User className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="truncate max-w-[110px]">
                {userProfile ? `@${userProfile.username}` : 'Local PIN'}
              </span>
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="fixed inset-x-0 top-0 bottom-0 bg-black/75 z-[100] p-0 sm:p-6 flex flex-col items-center animate-in fade-in duration-150 overflow-y-auto">
          <div className="w-full h-full sm:h-auto sm:max-w-2xl bg-[#18181b] border border-white/[0.08] sm:rounded-md p-5 sm:p-6 sm:mt-10 mb-8 flex flex-col gap-5 relative text-left">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#222226] rounded-sm transition duration-150 cursor-pointer"
              title="Close Search Panel"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-left select-none mr-12">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Catalog Search</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Query iTunes catalog for songs, artists, albums, and music videos.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="relative w-full flex flex-col gap-3">
              <div className="flex gap-2">
                <div className="relative flex-1 group">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--accent)]" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search catalog, artists, or albums..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-[#121214] border border-white/[0.08] rounded-md py-3 pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] w-6 h-6 flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="px-5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs rounded-md transition duration-150 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pt-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'songs', label: 'Songs' },
                  { id: 'videos', label: 'Videos' },
                  { id: 'albums', label: 'Albums' },
                  { id: 'artists', label: 'Artists' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLocalTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-sm border transition duration-150 shrink-0 cursor-pointer ${
                      localTab === tab.id
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[#121214] border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </form>

            <div className="flex flex-col gap-4 text-left overflow-y-auto max-h-[340px] pr-1">
              {query.trim().length > 0 && liveSuggestions.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[var(--text-muted)] text-[10px] font-mono uppercase font-bold tracking-wider mb-1 px-1">
                    Suggestions
                  </div>
                  {liveSuggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSearchSubmit(suggestion)}
                      className={`w-full flex items-center hover:bg-[#222226] rounded-sm px-3 py-2 text-xs transition duration-150 cursor-pointer text-left font-medium ${
                        selectedIndex === idx
                          ? 'bg-[#222226] text-[var(--text-primary)] border border-[var(--accent)]'
                          : 'text-[var(--text-primary)] border border-transparent'
                      }`}
                    >
                      <Search className="w-3.5 h-3.5 mr-2.5 text-[var(--text-muted)] shrink-0" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}

              {recentSearches.length > 0 && (
                <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
                  <div className="flex items-center justify-between text-[var(--text-muted)] text-[10px] font-mono uppercase font-bold tracking-wider px-1">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" /> Recent
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        localStorage.removeItem('recentSearches');
                      }}
                      className="hover:text-[var(--accent)] font-bold cursor-pointer"
                    >
                      CLEAR
                    </button>
                  </div>
                  {recentSearches.map((recSearch, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between hover:bg-[#222226] rounded-sm px-2.5 py-1.5 transition duration-150"
                    >
                      <button
                        type="button"
                        onClick={() => handleSearchSubmit(recSearch)}
                        className="flex-1 text-left text-xs text-[var(--text-primary)] cursor-pointer flex items-center gap-2.5 font-medium"
                      >
                        <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        <span>{recSearch}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentSearches(prev => {
                            const updated = prev.filter((_, i) => i !== idx);
                            localStorage.setItem('recentSearches', JSON.stringify(updated));
                            return updated;
                          });
                        }}
                        className="text-[var(--text-muted)] hover:text-red-400 w-6 h-6 flex items-center justify-center rounded-sm cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 border-t border-white/[0.08] pt-3">
                <div className="text-[var(--text-muted)] text-[10px] font-mono uppercase font-bold tracking-wider px-1">
                  Moods &amp; Genres
                </div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {MOOD_GENRES.map(mood => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => handleSearchSubmit(mood)}
                      className="px-2.5 py-1 bg-[#121214] hover:bg-[#222226] border border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-sm text-xs font-medium transition duration-150 cursor-pointer"
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
