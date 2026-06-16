import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Loader2, Music, Play } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackList } from './TrackList';

interface SearchViewProps {
  query: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSearch: (q: string) => void;
  currentTrackId?: string;
  onPlay: (track: YTSong, index?: number) => void;
  onAddToQueue: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  downloadedIds: string[];
  onDownload: (track: YTSong) => void;
  playlists: YTPlaylist[];
  onAddToPlaylist: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack: (track: YTSong) => void;
  hasSearched: boolean;
  onAlbumClick?: (id: string) => void;
  onArtistClick?: (id: string) => void;
}

const MOOD_GENRES = [
  "Chill", "Workout", "Party", "Focus", "Sleep", "Romance", 
  "Hip Hop", "Pop", "Rock", "Jazz", "Classical", "R&B", 
  "Electronic", "Country", "Indie"
];

const SEARCH_TABS = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'artists', label: 'Artists' },
  { id: 'albums', label: 'Albums' }
];

export function SearchView({
  query, activeTab, setActiveTab, onSearch, currentTrackId, onPlay, onAddToQueue,
  onStartRadio, onMoreLikeThis, downloadedIds, onDownload,
  playlists, onAddToPlaylist, onCreatePlaylistWithTrack, hasSearched,
  onAlbumClick, onArtistClick
}: SearchViewProps) {
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query) {
      setResults([]);
      return;
    }

    let isMounted = true;
    const fetchResults = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const url = `/api/search?q=${encodeURIComponent(query)}&type=${activeTab}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (isMounted) {
          setResults(Array.isArray(data) ? data : []);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error(err);
          setError("Failed to load results.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchResults();

    return () => {
      isMounted = false;
    };
  }, [query, activeTab]);

  const loadMoreData = useCallback(async () => {
    if (isLoadingMore || isLoading || results.length === 0) return;
    
    // Find the last song
    const lastSong = results.slice().reverse().find(r => r.type === 'SONG' || (r.type as string) === 'VIDEO');
    if (!lastSong || !lastSong.videoId) return;

    setIsLoadingMore(true);
    try {
      // Use the 'more like this' logic implicitly to append
      const cookie = localStorage.getItem('ytm_cookie') || '';
      const response = await fetch("/api/ytmusic/related-songs", {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-yt-cookie': cookie
        },
        body: JSON.stringify({ currentSong: lastSong }),
      });
      
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (data.songs && Array.isArray(data.songs)) {
           // Append only items not already in results
           setResults(prev => {
              const existingIds = new Set(prev.map(p => p.videoId).filter(Boolean));
              const newItems = data.songs.filter((d: any) => !existingIds.has(d.videoId));
              return [...prev, ...newItems];
           });
        } else if (Array.isArray(data)) {
           setResults(prev => {
              const existingIds = new Set(prev.map(p => p.videoId).filter(Boolean));
              const newItems = data.filter((d: any) => !existingIds.has(d.videoId));
              return [...prev, ...newItems];
           });
        }
      } catch (err) {
        console.error("Failed to parse JSON for load more:", text.substring(0, 100));
        throw err;
      }
    } catch (err) {
      console.error("Failed to load more results:", err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [results, isLoading, isLoadingMore]);

  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;
    
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        loadMoreData();
      }
    }, { threshold: 0.1 });
    
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMoreData]);

  const handleMoodClick = (mood: string) => {
    onSearch(mood);
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      );
    }

    if (error) {
       return (
         <div className="text-center py-10 text-red-400">
           {error}
         </div>
       );
    }

    if (results.length === 0 && query && hasSearched) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-zinc-500">
          <Search className="w-10 h-10 mb-4 opacity-50" />
          <p className="text-sm">No results found for "{query}".</p>
        </div>
      );
    }
    
    if (!query) {
      return null;
    }

    // Filter results if 'all' because the returned array might have mixed items
    let displaySongs: YTSong[] = [];
    
    if (activeTab === 'songs' || activeTab === 'all') {
      displaySongs = results.filter(r => r.type === 'SONG' || (r.type as string) === 'VIDEO').map(r => ({
        ...r,
        videoId: r.videoId,
        name: r.name || "Unknown",
        artist: r.artist || { name: 'Unknown' },
        thumbnails: r.thumbnails || []
      }));
    }

    const displayArtists = results.filter(r => (r.type as string) === 'ARTIST');
    const displayAlbums = results.filter(r => (r.type as string) === 'ALBUM');

    return (
      <div className="space-y-8 animate-in fade-in duration-300">
        
        {/* Render Artists */}
        {displayArtists.length > 0 && (activeTab === 'all' || activeTab === 'artists') && (
          <div className="mb-8">
            <h3 className="text-lg font-bold text-white mb-4 px-2 sm:px-0">Artists</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
              {displayArtists.map((artist, idx) => (
                <div 
                  key={idx} 
                  className="flex flex-col items-center cursor-pointer group"
                  onClick={() => onArtistClick && artist.artistId ? onArtistClick(artist.artistId) : onSearch(`${artist.name} songs`)}
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden mb-3 bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-sm-tone group-hover:border-[var(--accent)] transition">
                    <img 
                      src={artist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4'} 
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500" 
                      alt={artist.name} 
                    />
                  </div>
                  <span className="text-sm font-bold text-[var(--text-primary)] text-center truncate w-full group-hover:text-[var(--accent)] transition">{artist.name}</span>
                  <span className="text-xs text-[var(--text-muted)] mt-0.5">Artist</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Render Albums */}
        {displayAlbums.length > 0 && (activeTab === 'all' || activeTab === 'albums') && (
          <div className="mb-8">
            <h3 className="text-lg font-bold text-white mb-4 px-2 sm:px-0">Albums</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
              {displayAlbums.map((album, idx) => (
                <div 
                  key={idx} 
                  className="cursor-pointer group bg-[var(--surface-raised)] p-3 rounded-2xl border border-[var(--border-subtle)] transition shadow-sm-tone hover:-translate-y-1 hover:shadow-lg-tone"
                  onClick={() => onAlbumClick && album.albumId ? onAlbumClick(album.albumId) : onSearch(`${album.name} ${album.artist?.name || ''}`)}
                >
                  <div className="aspect-square rounded-xl overflow-hidden mb-3 bg-zinc-900 shadow-sm border border-[var(--border-subtle)]">
                     <img 
                      src={album.thumbnails?.[1]?.url || album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
                      className="w-full h-full object-cover group-hover:scale-105 transition" 
                      alt={album.name} 
                    />
                  </div>
                  <h4 className="text-sm font-bold text-white truncate w-full">{album.name}</h4>
                  <p className="text-xs text-zinc-400 truncate w-full mt-0.5">{album.artist?.name || 'Unknown'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Render Songs */}
        {displaySongs.length > 0 && (
          <div>
            <h3 className="text-lg font-bold text-white mb-4 px-2 sm:px-0">
              {activeTab === 'all' ? 'Top Songs' : 'Songs'}
            </h3>
            <TrackList 
              tracks={displaySongs} 
              currentTrackId={currentTrackId}
              onPlay={onPlay} 
              onAddToQueue={onAddToQueue}
              onStartRadio={onStartRadio}
              onMoreLikeThis={onMoreLikeThis}
              downloadedIds={downloadedIds}
              onDownload={onDownload}
              playlists={playlists}
              onAddToPlaylist={onAddToPlaylist}
              onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
            />
          </div>
        )}

        {/* Intersection Observer Target for Infinite Scroll */}
        {results.length > 0 && !isLoading && (
          <div ref={observerTarget} className="h-20 w-full flex items-center justify-center">
            {isLoadingMore && <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto pb-32 px-1 sm:px-6 py-4">
      <div className="max-w-5xl mx-auto flex flex-col h-full">
        
        {/* Mood & Genre Filters */}
        <div className="mb-6 px-2 sm:px-0">
          {!query && <h2 className="text-xl font-bold text-white mb-4">Discover Moods & Genres</h2>}
          <div className="flex flex-wrap gap-2">
            {MOOD_GENRES.map(mood => (
              <button
                key={mood}
                onClick={() => handleMoodClick(mood)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
                  query.toLowerCase() === mood.toLowerCase()
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                    : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                }`}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>

        {/* Search Tabs */}
        {query && hasSearched && (
          <div className="flex flex-wrap items-center gap-4 mb-6 border-b border-[var(--border-subtle)] pb-2 px-2 sm:px-0">
            {SEARCH_TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`nav-link pb-1 text-sm font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'active text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Results Container */}
        <div className="flex-1">
          {renderContent()}
        </div>

      </div>
    </div>
  );
}
