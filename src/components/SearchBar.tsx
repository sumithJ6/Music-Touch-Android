import React, { useState, useEffect, useRef } from 'react';
import { Search, Loader2, X, Music, User, Disc } from 'lucide-react';
import { getApiUrl } from '../config';

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialQuery?: string;
  onSelectArtist?: (artistId: string) => void;
  onSelectAlbum?: (albumId: string) => void;
  onPlayTrack?: (track: any) => void;
}

export default function SearchBar({
  onSearch,
  initialQuery = '',
  onSelectArtist,
  onSelectAlbum,
  onPlayTrack
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<{
    songs: any[];
    artists: any[];
    albums: any[];
  }>({ songs: [], artists: [], albums: [] });
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions({ songs: [], artists: [], albums: [] });
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(getApiUrl(`/api/search?q=${encodeURIComponent(query)}`));
        const data = await res.json();
        setSuggestions({
          songs: (data.songs || []).slice(0, 4),
          artists: (data.artists || []).slice(0, 2),
          albums: (data.albums || []).slice(0, 2)
        });
      } catch {
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setShowDropdown(false);
      onSearch(query);
    }
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions({ songs: [], artists: [], albums: [] });
    onSearch('');
  };

  const hasSuggestions =
    suggestions.songs.length > 0 ||
    suggestions.artists.length > 0 ||
    suggestions.albums.length > 0;

  return (
    <div className="relative w-full max-w-xl" ref={dropdownRef}>
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 w-4 h-4 text-[var(--text-secondary)] pointer-events-none" />
          <input
            type="text"
            className="w-full pl-10 pr-9 py-2 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] transition-all"
            placeholder="Search songs, artists, or that one stuck in your head..."
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 flex items-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              ) : (
                <X className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </form>

      {/* Instant Autocomplete Dropdown */}
      {showDropdown && query.trim() && (hasSuggestions || loading) && (
        <div className="absolute mt-2 w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl shadow-2xl overflow-hidden z-50 divide-y divide-[var(--border-subtle)] max-h-[75vh] overflow-y-auto">
          {loading && !hasSuggestions && (
            <div className="p-4 text-center text-[var(--text-secondary)] flex items-center justify-center space-x-2 text-xs font-mono">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              <span>Rummaging through the record crates...</span>
            </div>
          )}

          {suggestions.songs.length > 0 && (
            <div className="p-2">
              <div className="text-[10px] font-mono text-[var(--text-secondary)] uppercase tracking-wider px-3 py-1">
                Songs
              </div>
              {suggestions.songs.map(song => (
                <div
                  key={song.id}
                  onClick={() => {
                    setShowDropdown(false);
                    if (onPlayTrack) onPlayTrack(song);
                    else onSearch(song.title);
                  }}
                  className="flex items-center space-x-3 p-2 hover:bg-[var(--surface-elevated)] rounded-xl cursor-pointer transition-colors"
                >
                  <img
                    src={song.artworkUrl}
                    alt={song.title}
                    className="w-9 h-9 rounded-lg object-cover bg-[var(--surface-elevated)]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{song.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">{song.artist}</p>
                  </div>
                  <Music className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </div>
              ))}
            </div>
          )}

          {suggestions.artists.length > 0 && (
            <div className="p-2">
              <div className="text-[10px] font-mono text-[var(--text-secondary)] uppercase tracking-wider px-3 py-1">
                Artists
              </div>
              {suggestions.artists.map(artist => (
                <div
                  key={artist.id}
                  onClick={() => {
                    setShowDropdown(false);
                    if (onSelectArtist) onSelectArtist(artist.id);
                    else onSearch(artist.name);
                  }}
                  className="flex items-center space-x-3 p-2 hover:bg-[var(--surface-elevated)] rounded-xl cursor-pointer transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] flex items-center justify-center overflow-hidden">
                    {artist.artworkUrl ? (
                      <img src={artist.artworkUrl} alt={artist.name} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-[var(--text-secondary)]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{artist.name}</p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">{artist.genre}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {suggestions.albums.length > 0 && (
            <div className="p-2">
              <div className="text-[10px] font-mono text-[var(--text-secondary)] uppercase tracking-wider px-3 py-1">
                Albums
              </div>
              {suggestions.albums.map(album => (
                <div
                  key={album.id}
                  onClick={() => {
                    setShowDropdown(false);
                    if (onSelectAlbum) onSelectAlbum(album.id);
                    else onSearch(album.title);
                  }}
                  className="flex items-center space-x-3 p-2 hover:bg-[var(--surface-elevated)] rounded-xl cursor-pointer transition-colors"
                >
                  <img
                    src={album.artworkUrl}
                    alt={album.title}
                    className="w-9 h-9 rounded-lg object-cover bg-[var(--surface-elevated)]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{album.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">{album.artist}</p>
                  </div>
                  <Disc className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </div>
              ))}
            </div>
          )}

          <div
            onClick={handleSubmit}
            className="p-2.5 bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] text-center text-xs font-mono text-[var(--accent)] cursor-pointer transition-colors font-semibold"
          >
            See all results for "{query}" →
          </div>
        </div>
      )}
    </div>
  );
}
