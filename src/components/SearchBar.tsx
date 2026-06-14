import React, { useState, useEffect } from 'react';
import { Search, Loader2, Settings, History, Clock, X, Compass, Sparkles, Sliders, Music } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  onOpenSettings: () => void;
  viewMode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists';
  setViewMode: (mode: 'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists') => void;
}

export function SearchBar({ onSearch, isLoading, onOpenSettings, viewMode, setViewMode }: SearchBarProps) {
  const [query, setQuery] = useState('');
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
          const data = await res.json();
          if (Array.isArray(data)) {
            setLiveSuggestions(data);
          }
        }
      } catch (err) {
        console.error("Failed to fetch search recommendations:", err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    onSearch(searchQuery.trim());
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
          <div className="w-6 h-6 rounded-full shadow-md shadow-blue-500/20 bg-gradient-to-tr from-blue-600 to-blue-400 flex items-center justify-center">
            <Music className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-black text-white tracking-tight hidden xs:block">Music Touch</span>
        </div>

        {/* Unified Search trigger mock bar - clicked to open the hovering search modal panel */}
        <div 
          onClick={() => setIsOpen(true)}
          className="flex-1 min-w-0 max-w-xl mx-auto flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-full py-1.5 sm:py-2 pl-3 sm:pl-4 pr-8 text-[11px] sm:text-sm text-zinc-400 font-medium cursor-pointer transition relative group hover:shadow-lg hover:shadow-blue-500/2 select-none"
        >
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500 group-hover:scale-105 transition-transform shrink-0" />
          <span className="truncate">Search catalog, playlists, artists...</span>
          {isLoading && (
            <Loader2 className="absolute right-3 w-3.5 h-3.5 text-blue-500 animate-spin" />
          )}
        </div>

        {/* Right segment settings trigger (hidden on desktop sidebar, visible on mobile header) */}
        <div className="flex items-center gap-1 sm:gap-2 select-none shrink-0 md:hidden">
          <button
            onClick={() => setViewMode(viewMode === 'history' ? 'search' : 'history')}
            className={`p-1.5 sm:p-2 rounded-xl transition-all ${viewMode === 'history' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/15' : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'}`}
            title="Listening History"
          >
            <History className="w-3.5 h-3.5" />
          </button>
          
          <button
            onClick={onOpenSettings}
            className="p-1.5 sm:p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent transition-all"
            title="Open Control Panel"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. SPECIFICATION-COMPLIANT HOVERING MODAL SEARCH OVERLAY PANEL */}
      {isOpen && (
        <div className="fixed inset-x-0 top-0 bottom-0 bg-black/75 backdrop-blur-md z-50 p-4 sm:p-6 flex flex-col items-center animate-in fade-in duration-150 overflow-y-auto">
          
          <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800/80 rounded-2xl shadow-3xl p-5 sm:p-6 mt-4 sm:mt-12 mb-8 flex flex-col gap-5 relative animate-in slide-in-from-top-4 duration-200">
            
            {/* Close trigger button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
              title="Close Search Panel"
            >
              <X className="w-4 h-4 sm:w-5 h-5" />
            </button>

            {/* Panel Heading */}
            <div className="text-left select-none">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Search className="w-4 h-4 text-blue-500" />
                Stream Search Portal
              </h3>
              <p className="text-[11px] text-zinc-400 mt-1">Instant search indexing YouTube Music streams</p>
            </div>

            {/* Dynamic searching Input field */}
            <form onSubmit={handleSubmit} className="relative w-full">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                autoFocus
                type="text"
                placeholder="Type here to search..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-11 text-sm sm:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-inner"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white text-sm"
                >
                  Clear
                </button>
              )}
            </form>

            {/* Suggestions & history panel */}
            <div className="flex flex-col gap-4 text-left overflow-y-auto max-h-[300px]">
              
              {/* Autocomplete suggestions from YTMusic API */}
              {query.trim().length > 0 && liveSuggestions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider mb-1 px-1 flex items-center gap-1 selection:bg-blue-500/20">
                    <Search className="w-3 h-3 text-blue-500" /> Search Suggestions
                  </div>
                  <div className="space-y-1">
                    {liveSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSearchSubmit(suggestion)}
                        className={`w-full flex items-center hover:bg-zinc-800/40 rounded-xl px-3 py-2.5 text-xs sm:text-sm transition cursor-pointer text-left font-medium ${selectedIndex === idx ? 'bg-zinc-800/60 text-white border border-blue-500/30' : 'text-zinc-200 border border-transparent'}`}
                      >
                        <Search className={`w-3.5 h-3.5 mr-2.5 shrink-0 ${selectedIndex === idx ? 'text-blue-400' : 'text-blue-500'}`} />
                        <span className="truncate">{suggestion}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent search items recall */}
              {recentSearches.length > 0 && (
                <div className="space-y-1.5 border-t border-zinc-800/60 pt-4">
                  <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-wider px-1 mb-1">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Recent Searches</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        localStorage.removeItem('recentSearches');
                      }}
                      className="hover:text-blue-400 font-extrabold cursor-pointer transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.map((recSearch, idx) => (
                      <div key={idx} className="flex items-center justify-between hover:bg-zinc-800/40 rounded-xl px-2 py-1.5 transition-colors group">
                        <button
                          type="button"
                          onClick={() => handleSearchSubmit(recSearch)}
                          className="flex-1 text-left text-xs sm:text-sm text-zinc-300 cursor-pointer flex items-center gap-2 truncate font-medium"
                        >
                          <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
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
                          className="text-zinc-500 hover:text-red-400 p-1 rounded-md transition-all cursor-pointer text-xs"
                        >
                          &times;
                        </button>
                      </div>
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
