import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LoadingState } from './LoadingState';
import { Search, Loader2, Music, Play } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackList } from './TrackList';

interface SearchViewProps {
 query: string;
 activeTab: string;
 setActiveTab: (tab: string) => void;
 onSearch: (q: string) => void;
 currentTrackId?: string;
 currentTrack?: YTSong | null;
 isPlaying?: boolean;
 onPlay: (track: YTSong, remaining?: YTSong[]) => void;
 onAddToQueue: (track: YTSong) => void;
 onStartRadio?: (track: YTSong) => void;
 onMoreLikeThis?: (track: YTSong) => void;
 playlists: YTPlaylist[];
 onAddToPlaylist: (track: YTSong, playlistId: string) => void;
 onCreatePlaylistWithTrack: (track: YTSong) => void;
 hasSearched: boolean;
 onAlbumClick?: (id: string, title?: string, artist?: string) => void;
 onArtistClick?: (id: string) => void;
}

const MOOD_GENRES = [
"Chill","Workout","Party","Focus","Sleep","Romance", 
"Hip Hop","Pop","Rock","Jazz","Classical","R&B", 
"Electronic","Country","Indie"
];

const SEARCH_TABS = [
 { id: 'all', label: 'All' },
 { id: 'songs', label: 'Songs' },
  { id: 'videos', label: 'Videos' },
 { id: 'artists', label: 'Artists' },
 { id: 'albums', label: 'Albums' }
];

const searchCache: Record<string, any[]> = {};

export function SearchView({
 query, activeTab, setActiveTab, onSearch, currentTrackId, currentTrack, isPlaying, onPlay, onAddToQueue,
 onStartRadio, onMoreLikeThis, 
 playlists, onAddToPlaylist, onCreatePlaylistWithTrack, hasSearched,
 onAlbumClick, onArtistClick
}: SearchViewProps) {
 const [results, setResults] = useState<any[]>([]);
 const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
 
 
 useEffect(() => {
 if (!query) {
 setResults([]);
 return;
 }

 let isMounted = true;
 const fetchResults = async () => {
    const cacheKey = `${query}-${activeTab}`;
    if (searchCache[cacheKey]) {
      setResults(searchCache[cacheKey]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const url = `/api/search?q=${encodeURIComponent(query)}&type=${activeTab}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Search failed");
      let data = await res.json();
      
      if (Array.isArray(data) && data.length > 0 && (activeTab === 'all' || activeTab === 'songs')) {
        const firstSong = data.find((r: any) => r.type === 'SONG' || r.type === 'VIDEO');
        if (firstSong && firstSong.videoId) {
            const cookie = localStorage.getItem('ytm_cookie') || '';
            const fetchRelated = async (song: any) => {
                const response = await fetch("/api/ytmusic/related-songs", {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-yt-cookie': cookie },
                    body: JSON.stringify({ currentSong: song })
                });
                if (response.ok) {
                    const text = await response.text();
                    try {
                        const relatedData = JSON.parse(text);
                        return relatedData.songs || relatedData || [];
                    } catch (e) {
                        return [];
                    }
                }
                return [];
            };

            const relatedSongs1 = await fetchRelated(firstSong);
            if (Array.isArray(relatedSongs1) && relatedSongs1.length > 0) {
                const existingIds = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                const newItems1 = relatedSongs1.filter((d: any) => d.videoId && !existingIds.has(d.videoId));
                data = [...data, ...newItems1];

                const lastNewSong = newItems1[newItems1.length - 1];
                if (lastNewSong && lastNewSong.videoId) {
                    const relatedSongs2 = await fetchRelated(lastNewSong);
                    if (Array.isArray(relatedSongs2) && relatedSongs2.length > 0) {
                        const existingIds2 = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                        const newItems2 = relatedSongs2.filter((d: any) => d.videoId && !existingIds2.has(d.videoId));
                        data = [...data, ...newItems2];
                        
                        const lastNewSong2 = newItems2[newItems2.length - 1];
                        if (lastNewSong2 && lastNewSong2.videoId) {
                            const relatedSongs3 = await fetchRelated(lastNewSong2);
                            if (Array.isArray(relatedSongs3) && relatedSongs3.length > 0) {
                                const existingIds3 = new Set(data.map((p: any) => p.videoId).filter(Boolean));
                                const newItems3 = relatedSongs3.filter((d: any) => d.videoId && !existingIds3.has(d.videoId));
                                data = [...data, ...newItems3];
                            }
                        }
                    }
                }
            }
        }
      }

      if (isMounted) {
        const finalData = Array.isArray(data) ? data : [];
        setResults(finalData);
        searchCache[cacheKey] = finalData;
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

 

 

 const handleMoodClick = (mood: string) => {
 onSearch(mood);
 };

 const renderContent = () => {
 if (isLoading) {
 return (
 <LoadingState className="flex-1 py-20" />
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
 <div className="flex-1 flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
 <Search className="w-10 h-10 mb-4 opacity-50" />
 <p className="text-sm">No results found for"{query}".</p>
 </div>
 );
 }
 
 if (!query) {
 return null;
 }

 // Filter results if 'all' because the returned array might have mixed items
 let displaySongs: YTSong[] = [];
 
 if (activeTab === 'songs' || activeTab === 'videos' || activeTab === 'all') {
 displaySongs = results.filter(r => activeTab === 'videos' ? r.type === 'VIDEO' : activeTab === 'songs' ? r.type === 'SONG' : (r.type === 'SONG' || r.type === 'VIDEO')).map(r => ({
 ...r,
 videoId: r.videoId,
 name: r.name ||"Unknown",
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
 <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4 px-2 sm:px-0">Artists</h3>
 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
 {displayArtists.map((artist, idx) => (
 <div 
 key={idx} 
 className="flex flex-col items-center cursor-pointer group"
 style={{ animation: `fadeUp 0.4s ease-out backwards ${Math.min(idx * 0.05, 0.5)}s` }}
 onClick={() => onArtistClick && artist.artistId ? onArtistClick(artist.artistId) : onSearch(`${artist.name} songs`)}
 >
 <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden mb-3 bg-[var(--surface-raised)] border border-[var(--border-subtle)] shadow-sm-tone group-hover:border-[var(--accent)] transition">
 <img 
 src={artist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4'} 
 className="w-full h-full object-cover group-hover:scale-105 transition duration-500" 
 alt={artist.name} 
 />
 </div>
 <span className="text-sm font-bold text-[var(--text-primary)] text-center leading-tight w-full group-hover:text-[var(--accent)] transition">{artist.name}</span>
 <span className="text-xs text-[var(--text-muted)] mt-0.5">Artist</span>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Render Albums */}
 {displayAlbums.length > 0 && (activeTab === 'all' || activeTab === 'albums') && (
 <div className="mb-8">
 <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4 px-2 sm:px-0">Albums</h3>
 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
 {displayAlbums.map((album, idx) => (
 <div 
 key={idx} 
 className="cursor-pointer group bg-[var(--surface-raised)] p-3 rounded-2xl border border-[var(--border-subtle)] transition shadow-sm-tone hover:-translate-y-1 hover:shadow-lg-tone"
 style={{ animation: `fadeUp 0.4s ease-out backwards ${Math.min(idx * 0.05, 0.5)}s` }}
 onClick={() => onAlbumClick && album.albumId ? onAlbumClick(album.albumId, album.name, album.artist?.name) : onSearch(`${album.name} ${album.artist?.name || ''}`)}
 >
 <div className="aspect-square rounded-xl overflow-hidden mb-3 bg-[var(--surface-raised)] shadow-sm border border-[var(--border-subtle)]">
 <img 
 src={album.thumbnails?.[1]?.url || album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
 className="w-full h-full object-cover group-hover:scale-105 transition" 
 alt={album.name} 
 />
 </div>
 <h4 className="text-sm font-bold text-[var(--text-primary)] leading-tight w-full">{album.name}</h4>
 <p className="text-xs text-[var(--text-secondary)] leading-tight w-full mt-0.5">{album.artist?.name || 'Unknown'}</p>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Render Songs */}
 {displaySongs.length > 0 && (
 <div>
 <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4 px-2 sm:px-0">
 {activeTab === 'all' ? 'Top Songs' : activeTab === 'videos' ? 'Videos' : 'Songs'}
 </h3>
 <TrackList onArtistClick={onArtistClick} 
 tracks={displaySongs} 
 currentTrackId={currentTrackId}
 currentTrack={currentTrack}
 isPlaying={isPlaying}
 onPlay={(t, idx) => { onPlay(t, displaySongs.slice(idx + 1)); }} 
 onAddToQueue={onAddToQueue}
 onStartRadio={onStartRadio}
 onMoreLikeThis={onMoreLikeThis}
 
 playlists={playlists}
 onAddToPlaylist={onAddToPlaylist}
 onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
 />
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
 {!query && <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">Discover Moods & Genres</h2>}
 <div className="flex flex-wrap gap-2">
 {MOOD_GENRES.map(mood => (
 <button
 key={mood}
 onClick={() => handleMoodClick(mood)}
 className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
 query.toLowerCase() === mood.toLowerCase()
 ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow-lg shadow-[var(--accent)]/30'
 : 'bg-[var(--border-str)]/80 text-[var(--text-primary)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-primary)]'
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
