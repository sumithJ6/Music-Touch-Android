import React, { useState, useEffect } from 'react';
import { Search, Loader2, Settings, History, Clock, X, Compass, Sparkles, Sliders, Music } from 'lucide-react';

interface SearchBarProps {
  currentQuery: string;
  activeTab: string;
  onSearch: (query: string, type?: string) => void;
  isLoading: boolean;
  onOpenSettings: () => void;
  viewMode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists';
  setViewMode: (mode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists') => void;
}

const MOOD_GENRES = [
  "Chill", "Workout", "Party", "Focus", "Sleep", "Romance", 
  "Hip Hop", "Pop", "Rock", "Jazz", "Classical", "R&B", 
  "Electronic", "Country", "Indie"
];

export function SearchBar({ currentQuery, activeTab, onSearch, isLoading, onOpenSettings, viewMode, setViewMode }: SearchBarProps) {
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

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing recent searches', e);
      }
    }
  }, []);

  // Listen for Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Live autocomplete debounced query fetching
  useEffect(() => {
    setSelectedIndex(-1); // Reset selected index on query change
    if (!query.trim()) {
      setLiveSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggestions?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const text = await res.text();
          try {
            const data = JSON.parse(text);
            if (Array.isArray(data)) {
              setLiveSuggestions(data);
            }
          } catch (jsonErr) {
            console.error("Failed to parse search recommendations JSON:", text.substring(0, 100));
          }
        }
      } catch (err) {
        console.error("Failed to fetch search recommendations:", err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (searchQuery: string, type: string = localTab) => {
    if (!searchQuery.trim()) return;
    onSearch(searchQuery.trim(), type);
    setViewMode('search');
    setQuery(searchQuery.trim());
    setIsOpen(false);
    
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.toLowerCase() !== searchQuery.toLowerCase());
      const updated = [searchQuery.trim(), ...filtered].slice(0, 5);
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
      {/* 1. Header Bar containing the search triggers, settings, and micro-logo */}
      <div className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-900 px-2.5 sm:px-6 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
        
        {/* Decreased Logo Size: Sleeter & Smaller to give maximum vertical screen estate */}
        <div className="flex items-center gap-1.5 select-none md:hidden shrink-0">
          <div className="w-8 h-8 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center shadow-sm-tone">
            <Music className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <span className="text-sm font-black text-white tracking-tight hidden xs:block">Music Touch</span>
        </div>

        {/* Unified Search trigger mock bar - clicked to open the hovering search modal panel */}
        <div 
          onClick={() => { setQuery(currentQuery || ''); setIsOpen(true); }}
          className="flex-1 min-w-0 max-w-xl mx-auto flex items-center gap-2 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-str)] rounded-full py-2.5 pl-4 pr-8 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] font-bold cursor-pointer transition relative group shadow-sm-tone hover:-translate-y-px select-none"
        >
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500 group-hover:scale-105 transition-transform shrink-0" />
          <span className="truncate">{currentQuery ? currentQuery : "Search catalog, playlists, artists..."}</span>
          {isLoading && (
            <Loader2 className="absolute right-3 w-3.5 h-3.5 text-blue-500 animate-spin" />
          )}
        </div>

        {/* Right segment settings trigger (hidden on desktop sidebar, visible on mobile header) */}
        <div className="flex items-center gap-1 sm:gap-2 select-none shrink-0 md:hidden">
          <button
            onClick={() => setViewMode(viewMode === 'history' ? 'search' : 'history')}
            className={`w-10 h-10 flex items-center justify-center rounded-xl transition ${viewMode === 'history' ? 'bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 shadow-sm-tone' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent shadow-sm'}`}
            title="Listening History"
          >
            <History className="w-5 h-5" />
          </button>
          
          <button
            onClick={onOpenSettings}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent transition shadow-sm"
            title="Open Control Panel"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. SPECIFICATION-COMPLIANT HOVERING MODAL SEARCH OVERLAY PANEL */}
      {isOpen && (
        <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-md z-[100] p-0 sm:p-6 flex flex-col items-center animate-in fade-in duration-150 overflow-y-auto">
          
          <div className="w-full h-full sm:h-auto sm:max-w-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] sm:rounded-2xl shadow-lg-tone p-5 sm:p-6 sm:mt-12 mb-8 flex flex-col gap-5 relative text-left !duration-300 transform scale-100 opacity-100" style={{ animation: 'modalSpring 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}>
            
            {/* Close trigger button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 w-10 h-10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] rounded-full transition cursor-pointer"
              title="Close Search Panel"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Panel Heading */}
            <div className="text-left select-none mr-12">
              <h3 className="text-sm font-black text-[var(--text-primary)] flex items-center gap-2 tracking-wide">
                <Search className="w-4 h-4 text-[var(--accent)]" />
                Stream Search Portal
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">Instant search indexing YouTube Music streams</p>
            </div>

            {/* Dynamic searching Input field */}
            <form onSubmit={handleSubmit} className="relative w-full flex flex-col gap-4 mt-2">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)] group-focus-within:text-[var(--accent)] transition" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search catalog, artists, or albums..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl py-4 pl-12 pr-11 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring transition shadow-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-bold w-6 h-6 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              <div className="flex gap-2.5 px-1 overflow-x-auto scrollbar-hide snap-x">
                {[{id: 'all', label: 'All'}, {id: 'songs', label: 'Songs'}, {id: 'artists', label: 'Artists'}, {id: 'albums', label: 'Albums'}].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setLocalTab(tab.id);
                      if (query.trim()) {
                        handleSearchSubmit(query, tab.id);
                      }
                    }}
                    className={`px-4 py-2 text-sm font-bold rounded-xl transition shadow-sm snap-center shrink-0 ${localTab === tab.id ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-str)] border border-[var(--border-subtle)] focus-ring'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </form>

            {/* Suggestions & history panel */}
            <div className="flex flex-col gap-5 text-left overflow-y-auto max-h-[350px] pr-2">
              
              {/* Autocomplete suggestions from YTMusic API */}
              {query.trim().length > 0 && liveSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[var(--text-secondary)] text-xs uppercase font-bold tracking-wider mb-2 px-1 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[var(--accent)]" /> Search Suggestions
                  </div>
                  <div className="space-y-1">
                    {liveSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSearchSubmit(suggestion)}
                        className={`w-full flex items-center hover:bg-[var(--surface-elevated)] rounded-xl px-3 py-3 text-sm transition cursor-pointer text-left font-bold ${selectedIndex === idx ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--accent)] shadow-sm-tone' : 'text-[var(--text-primary)] border border-transparent'}`}
                      >
                        <Search className={`w-4 h-4 mr-3 shrink-0 ${selectedIndex === idx ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`} />
                        <span className="truncate">{suggestion}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent search items recall */}
              {recentSearches.length > 0 && (
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex items-center justify-between text-[var(--text-secondary)] text-xs uppercase font-bold tracking-wider px-1 mb-2">
                    <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Recent Searches</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        localStorage.removeItem('recentSearches');
                      }}
                      className="hover:text-[var(--accent)] font-black cursor-pointer transition focus-ring rounded-lg px-2"
                    >
                      CLEAR ALL
                    </button>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.map((recSearch, idx) => (
                      <div key={idx} className="flex items-center justify-between hover:bg-[var(--surface-elevated)] rounded-xl px-3 py-2 transition group">
                        <button
                          type="button"
                          onClick={() => handleSearchSubmit(recSearch)}
                          className="flex-1 text-left text-sm text-[var(--text-primary)] cursor-pointer flex items-center gap-3 truncate font-bold"
                        >
                          <Clock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                          <span className="truncate">{recSearch}</span>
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
                          className="text-[var(--text-secondary)] hover:text-[var(--color-red-400)] w-8 h-8 flex items-center justify-center rounded-lg transition cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mood and Genre Filters inside SearchBar modal */}
              {true && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-5">
                  <div className="text-[var(--text-secondary)] text-xs uppercase font-bold tracking-wider px-1 mb-2">
                    <span className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Moods & Genres</span>
                  </div>
                  <div className="flex gap-2 px-1 pb-2 overflow-x-auto scrollbar-hide snap-x">
                    {MOOD_GENRES.map(mood => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => handleSearchSubmit(mood)}
                        className="px-4 py-2 bg-[var(--surface-elevated)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-full text-xs font-bold transition cursor-pointer shrink-0 snap-center focus-ring whitespace-nowrap"
                      >
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </>
  );
}
