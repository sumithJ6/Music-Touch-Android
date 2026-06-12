import React from 'react';
import { Search, Loader2, Settings, History, Clock } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  onOpenSettings: () => void;
  viewMode: 'search' | 'queue' | 'history' | 'downloads';
  setViewMode: (mode: 'search' | 'queue' | 'history' | 'downloads') => void;
}

export function SearchBar({ onSearch, isLoading, onOpenSettings, viewMode, setViewMode }: SearchBarProps) {
  const [query, setQuery] = React.useState('');
  const [isFocused, setIsFocused] = React.useState(false);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);
  const [liveSuggestions, setLiveSuggestions] = React.useState<string[]>([]);

  React.useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        console.error('Error parsing recent searches', e);
      }
    }
  }, []);

  // Fetch live suggestions from YouTube Music API endpoint as the user types
  React.useEffect(() => {
    if (!query.trim()) {
      setLiveSuggestions([]);
      return;
    }
    const delayDebounceSelector = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggestions?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setLiveSuggestions(data);
          }
        }
      } catch (err) {
        console.error("Failed to fetch autocomplete suggestions:", err);
      }
    }, 250);

    return () => clearTimeout(delayDebounceSelector);
  }, [query]);

  const handleSearchSubmit = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    onSearch(searchQuery.trim());
    setViewMode('search');
    
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.toLowerCase() !== searchQuery.toLowerCase());
      const updated = [searchQuery.trim(), ...filtered].slice(0, 5);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      handleSearchSubmit(query);
    }
  };

  return (
    <div className="sticky top-0 z-40 bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/60 px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 transition-all duration-300">
      {/* Brand logo shown ONLY on mobile/tablet, hidden when the Sidebar is active */}
      <div className="flex items-center gap-2 shrink-0 md:hidden">
        <img src="/icon.svg" alt="Music Touch Logo" className="w-8 h-8 rounded-full shadow-lg shadow-pink-500/20" />
        <span className="text-base sm:text-lg font-bold text-white tracking-tight cursor-default whitespace-nowrap">Music Touch</span>
      </div>
      
      {/* Form expands beautifully up to max-w-4xl so it is wide and easy to see/use */}
      <form 
        onSubmit={handleSubmit} 
        className="flex-1 max-w-4xl mx-auto relative transition-all duration-300 focus-within:scale-[1.01] focus-within:translate-y-px z-50 px-1"
      >
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            placeholder="Search songs, artists, playlists..."
            className="w-full bg-zinc-900/90 border border-zinc-800/80 rounded-full py-2.5 pl-12 pr-12 text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-pink-500/40 transition-all shadow-inner"
          />
          {isLoading && (
            <Loader2 className="absolute right-4 w-5 h-5 text-pink-500 animate-spin" />
          )}
        </div>

        {/* Search suggestions dropdown panel */}
        {isFocused && (
          <div className="absolute top-full left-1 right-1 mt-2 bg-zinc-900 border border-zinc-800/80 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-left space-y-4 max-h-[350px] overflow-y-auto">
            
            {/* Live Autocomplete suggestions */}
            {query.trim().length > 0 && liveSuggestions.length > 0 && (
              <div>
                <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider mb-2 px-1">
                  Search Suggestions
                </div>
                <div className="space-y-1">
                  {liveSuggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setQuery(suggestion);
                        handleSearchSubmit(suggestion);
                      }}
                      className="w-full flex items-center hover:bg-zinc-800/50 rounded-xl px-2.5 py-2 text-sm text-zinc-200 transition-all cursor-pointer text-left font-medium"
                    >
                      <Search className="w-3.5 h-3.5 text-pink-500 mr-3 shrink-0" />
                      <span className="truncate">{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-wider mb-2 px-1">
                  <span>Recent Searches</span>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setRecentSearches([]);
                      localStorage.removeItem('recentSearches');
                    }}
                    className="hover:text-pink-500 font-semibold cursor-pointer transition-colors"
                  >
                    Clear All
                  </button>
                </div>
                <div className="space-y-1">
                  {recentSearches.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between hover:bg-zinc-800/50 rounded-xl group px-2 py-1.5 transition-colors">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setQuery(s);
                          handleSearchSubmit(s);
                        }}
                        className="flex-1 text-left text-xs text-zinc-300 font-medium cursor-pointer flex items-center gap-2"
                      >
                        <Clock className="w-3 h-3 text-zinc-500" />
                        <span>{s}</span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setRecentSearches(prev => {
                            const updated = prev.filter((_, i) => i !== idx);
                            localStorage.setItem('recentSearches', JSON.stringify(updated));
                            return updated;
                          });
                        }}
                        className="text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity cursor-pointer text-xs"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Popular recommendation chips */}
            <div>
              <div className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider mb-2 px-1">
                Popular Suggestions
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {[
                  "Lofi Coding beats",
                  "Synthwave hits",
                  "Acoustic Pop Chill",
                  "Jazz Cafe",
                  "Workout Motivation",
                  "Relaxing Piano"
                ].map((rec) => (
                  <button
                    key={rec}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setQuery(rec);
                      handleSearchSubmit(rec);
                    }}
                    className="flex items-center gap-2 text-left text-xs bg-zinc-850 hover:bg-zinc-805 text-zinc-350 border border-zinc-800/60 hover:border-zinc-700/50 rounded-xl p-3 transition-all text-ellipsis overflow-hidden whitespace-nowrap cursor-pointer hover:shadow-md hover:shadow-zinc-955/20 font-medium"
                  >
                    <span className="text-pink-500 shrink-0">✨</span>
                    <span className="truncate">{rec}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Navigation triggers shown ONLY on mobile, hidden on Desktop screens */}
      <div className="flex items-center gap-2 md:hidden">
        <button
          onClick={() => setViewMode(viewMode === 'history' ? 'search' : 'history')}
          className={`p-2 rounded-full transition-colors ${viewMode === 'history' ? 'bg-zinc-800 text-pink-400 font-semibold' : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'}`}
          title="Listening History"
        >
          <History className="w-5 h-5" />
        </button>
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-full transition-colors text-zinc-400 hover:text-white hover:bg-zinc-800/50"
          title="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

