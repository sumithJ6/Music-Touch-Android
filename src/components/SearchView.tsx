import React, { useState, useEffect } from 'react';
import { Play, Heart, Plus, User, Disc, ChevronRight, Sparkles, Music } from 'lucide-react';
import { getApiUrl } from '../config';
import { normalizeTrack } from '../services/storage';
import { startHoverPreview, stopHoverPreview, useHoverPreviewId } from '../services/hoverPreview';

interface SearchViewProps {
  query: string;
  onPlayTrack: (track: any) => void;
  onAddToQueue: (track: any) => void;
  onToggleLike: (track: any) => void;
  likedSongs: any[];
  currentTrack: any;
  isPlaying: boolean;
  onSelectArtist: (artistId: string) => void;
  onSelectAlbum: (albumId: string) => void;
  userHistory?: any[];
}

export default function SearchView({
  query,
  onPlayTrack,
  onAddToQueue,
  onToggleLike,
  likedSongs,
  currentTrack,
  isPlaying,
  onSelectArtist,
  onSelectAlbum,
  userHistory = []
}: SearchViewProps) {
  const [results, setResults] = useState<{
    songs: any[];
    artists: any[];
    albums: any[];
    intermixedResults?: any[];
    topResult?: any;
  }>({ songs: [], artists: [], albums: [], intermixedResults: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'songs' | 'artists' | 'albums'>('all');
  const previewingTrackId = useHoverPreviewId();

  useEffect(() => {
    if (!query.trim()) {
      setResults({ songs: [], artists: [], albums: [], intermixedResults: [] });
      return;
    }

    const parseSearchPayload = (data: any) => {
      if (Array.isArray(data)) {
        const songs = data.filter((i: any) => i?.type === 'SONG' || i?.entityType === 'song').map(normalizeTrack).filter(Boolean);
        const artists = data.filter((i: any) => i?.type === 'ARTIST' || i?.entityType === 'artist').map((a: any) => ({
          id: String(a.id || a.artistId || a.name),
          name: String(a.name || a.title || 'Unknown Artist'),
          genre: String(a.genre || a.primaryGenreName || 'Artist'),
          artworkUrl: a.artworkUrl || a.thumbnails?.[0]?.url || '',
          entityType: 'artist'
        }));
        const albums = data.filter((i: any) => i?.type === 'ALBUM' || i?.entityType === 'album').map((al: any) => ({
          id: String(al.id || al.albumId || al.name),
          title: String(al.title || al.name || 'Unknown Album'),
          artist: typeof al.artist === 'string' ? al.artist : String(al.artist?.name || 'Various Artists'),
          artworkUrl: al.artworkUrl || al.thumbnails?.[1]?.url || al.thumbnails?.[0]?.url || '',
          entityType: 'album'
        }));
        const intermixed = [...songs.map(s => ({ ...s, entityType: 'song' })), ...artists, ...albums];
        return { songs, artists, albums, intermixedResults: intermixed, topResult: intermixed[0] || null };
      }
      const songs = Array.isArray(data?.songs) ? data.songs.map(normalizeTrack).filter(Boolean) : [];
      const artists = Array.isArray(data?.artists) ? data.artists : [];
      const albums = Array.isArray(data?.albums) ? data.albums : [];
      const intermixedResults = Array.isArray(data?.intermixedResults)
        ? data.intermixedResults.map((item: any) => (item?.entityType === 'song' || item?.type === 'SONG' ? { ...normalizeTrack(item), entityType: 'song' } : item))
        : [];
      return {
        songs,
        artists,
        albums,
        intermixedResults,
        topResult: data?.topResult || intermixedResults[0] || songs[0] || null
      };
    };

    const fetchResults = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(getApiUrl('/api/search'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: query,
            likedSongs: likedSongs.slice(0, 15),
            history: userHistory.slice(0, 15)
          })
        });
        if (!res.ok) throw new Error('Search tripped over a cable');
        const data = await res.json();
        setResults(parseSearchPayload(data));
      } catch (err) {
        try {
          const fallbackRes = await fetch(getApiUrl(`/api/search?q=${encodeURIComponent(query)}`));
          const fallbackData = await fallbackRes.json();
          setResults(parseSearchPayload(fallbackData));
        } catch {
          setError('Even our search bar has no idea what that means. Try spelling it like a human.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [query]);

  const isLiked = (id: string) => likedSongs.some(t => t.id === id);

  if (!query.trim()) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center mb-4">
          <Sparkles className="w-7 h-7 text-[var(--accent)]" />
        </div>
        <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Type Something Already</h3>
        <p className="text-[var(--text-secondary)] text-sm max-w-md">
          Search for a song you heard in a coffee shop, that one artist you pretend to know, or an album from 2014 you still haven't moved on from.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="flex gap-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-9 w-24 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-64 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
          <div className="lg:col-span-7 space-y-2.5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-16 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)] p-8">
        <p className="text-red-500 font-medium">{error}</p>
      </div>
    );
  }

  const hasResults = results.songs.length > 0 || results.artists.length > 0 || results.albums.length > 0;

  if (!hasResults) {
    return (
      <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)]">
        <p className="text-[var(--text-primary)] text-lg font-bold mb-1">Zero results for "{query}"</p>
        <p className="text-[var(--text-secondary)] text-sm">Either that song doesn't exist or your cat walked across the keyboard.</p>
      </div>
    );
  }

  const intermixedFeed: any[] = results.intermixedResults && results.intermixedResults.length > 0
    ? results.intermixedResults
    : [
        ...results.songs.map((s) => ({ ...s, entityType: 'song' })),
        ...results.artists.map((a) => ({ ...a, entityType: 'artist' })),
        ...results.albums.map((al) => ({ ...al, entityType: 'album' })),
      ];

  const topMatch = results.topResult || intermixedFeed[0] || (
    results.songs[0] ? { ...results.songs[0], entityType: 'song' } :
    results.artists[0] ? { ...results.artists[0], entityType: 'artist' } :
    results.albums[0] ? { ...results.albums[0], entityType: 'album' } : null
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(['all', 'songs', 'artists', 'albums'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-2 rounded-lg text-xs font-mono uppercase tracking-wider transition-all ${
                activeFilter === filter
                  ? 'bg-[var(--accent)] text-white font-semibold shadow-sm'
                  : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              {filter === 'all' ? 'All Results' : filter}
            </button>
          ))}
        </div>
      </div>

      {/* ALL VIEW: Silently Ranked & Intermixed Songs, Artists & Albums */}
      {activeFilter === 'all' && (
        <div className="space-y-10">
          {/* Top Highlight + Quick Picks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {topMatch && (
              <div className="lg:col-span-5 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">Top Match</h3>
                </div>

                <div
                  onMouseEnter={() => {
                    if ((topMatch.entityType || 'song') === 'song') startHoverPreview(topMatch);
                  }}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => {
                    if (topMatch.entityType === 'artist') onSelectArtist(topMatch.id);
                    else if (topMatch.entityType === 'album') onSelectAlbum(topMatch.id);
                    else onPlayTrack(topMatch);
                  }}
                  className="flex-1 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 rounded-2xl p-6 transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className={`relative w-28 h-28 sm:w-32 sm:h-32 overflow-hidden shadow-md border border-[var(--border-subtle)] ${topMatch.entityType === 'artist' ? 'rounded-full' : 'rounded-2xl'}`}>
                      {topMatch.artworkUrl ? (
                        <img src={topMatch.artworkUrl} alt={topMatch.title || topMatch.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full bg-[var(--surface-elevated)] flex items-center justify-center">
                          {topMatch.entityType === 'artist' ? <User className="w-12 h-12 text-[var(--text-secondary)]" /> : <Disc className="w-12 h-12 text-[var(--text-secondary)]" />}
                        </div>
                      )}
                    </div>

                    <span className="px-2.5 py-1 rounded-md bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      {topMatch.entityType || 'song'}
                    </span>
                  </div>

                  <div className="mt-6 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <h4 className="text-2xl font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                        {topMatch.title || topMatch.name}
                      </h4>
                      <p className="text-sm text-[var(--text-secondary)] truncate mt-1">
                        {topMatch.entityType === 'artist'
                          ? topMatch.genre || 'Artist'
                          : topMatch.artist}
                      </p>
                    </div>

                    <div className="w-12 h-12 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
                      {topMatch.entityType === 'song' ? (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Next 4 Intermixed Items (Songs, Artists, or Albums) */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">Best Matches</h3>
              </div>
              <div className="space-y-2 flex-1 flex flex-col justify-between">
                {intermixedFeed.slice(1, 5).map((item, idx) => {
                  const type = item.entityType || 'song';
                  const isCurrentSong = type === 'song' && currentTrack?.id === item.id;

                  if (type === 'artist') {
                    return (
                      <div
                        key={`top-artist-${item.id}-${idx}`}
                        onClick={() => onSelectArtist(item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/30 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                          <div className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                            {item.artworkUrl ? (
                              <img src={item.artworkUrl} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <User className="w-6 h-6 text-[var(--text-secondary)]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                                {item.name}
                              </p>
                              <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                                Artist
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{item.genre || 'Artist Profile'}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent)] mr-2" />
                      </div>
                    );
                  }

                  if (type === 'album') {
                    return (
                      <div
                        key={`top-album-${item.id}-${idx}`}
                        onClick={() => onSelectAlbum(item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/30 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                            {item.artworkUrl ? (
                              <img src={item.artworkUrl} alt={item.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Disc className="w-6 h-6 text-[var(--text-secondary)]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                                {item.title}
                              </p>
                              <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                                Album
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{item.artist}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent)] mr-2" />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`top-song-${item.id}-${idx}`}
                      className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-all group cursor-pointer ${
                        isCurrentSong ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
                      }`}
                      onMouseEnter={() => startHoverPreview(item)}
                      onMouseLeave={() => stopHoverPreview()}
                      onClick={() => onPlayTrack(item)}
                    >
                      <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)]">
                          <img src={item.artworkUrl} alt={item.title} className="w-full h-full object-cover" />
                          <div className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${isCurrentSong ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <Play className="w-5 h-5 text-white fill-current" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className={`text-sm font-semibold truncate ${isCurrentSong ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                              {item.title}
                            </p>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                              {previewingTrackId === item.id ? 'Previewing' : 'Song'}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                            {item.artist} {item.album ? `• ${item.album}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); onToggleLike(item); }}
                          className={`p-2 rounded-lg hover:bg-[var(--surface-base)] ${isLiked(item.id) ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                        >
                          <Heart className={`w-4 h-4 ${isLiked(item.id) ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onAddToQueue(item); }}
                          className="p-2 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          title="Add to Queue"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Complete Intermixed Feed */}
          {intermixedFeed.length > 5 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">More Results</h3>
                  <p className="text-xs text-[var(--text-secondary)]">Songs, artists, and albums blended together</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {intermixedFeed.slice(5).map((item, idx) => {
                  const type = item.entityType || 'song';
                  const isCurrentSong = type === 'song' && currentTrack?.id === item.id;

                  if (type === 'artist') {
                    return (
                      <div
                        key={`mix-artist-${item.id}-${idx}`}
                        onClick={() => onSelectArtist(item.id)}
                        className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/30 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shrink-0">
                            {item.artworkUrl ? (
                              <img src={item.artworkUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <User className="w-5 h-5 text-[var(--text-secondary)]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                                Artist
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[var(--text-primary)] truncate mt-1 group-hover:text-[var(--accent)] transition-colors">
                              {item.name}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">{item.genre || 'Artist'}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0" />
                      </div>
                    );
                  }

                  if (type === 'album') {
                    return (
                      <div
                        key={`mix-album-${item.id}-${idx}`}
                        onClick={() => onSelectAlbum(item.id)}
                        className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/30 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shrink-0">
                            {item.artworkUrl ? (
                              <img src={item.artworkUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Disc className="w-5 h-5 text-[var(--text-secondary)]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                                Album
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[var(--text-primary)] truncate mt-1 group-hover:text-[var(--accent)] transition-colors">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">{item.artist}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0" />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`mix-song-${item.id}-${idx}`}
                      onMouseEnter={() => startHoverPreview(item)}
                      onMouseLeave={() => stopHoverPreview()}
                      onClick={() => onPlayTrack(item)}
                      className={`flex items-center justify-between p-3 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-all group cursor-pointer ${
                        isCurrentSong ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[var(--surface-elevated)] shrink-0">
                          {item.artworkUrl ? (
                            <img src={item.artworkUrl} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Music className="w-5 h-5 text-[var(--text-secondary)]" />
                            </div>
                          )}
                          <div className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${isCurrentSong ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <Play className="w-4 h-4 text-white fill-current" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[9px] font-mono uppercase">
                              {previewingTrackId === item.id ? 'Previewing' : 'Song'}
                            </span>
                          </div>
                          <p className={`text-sm font-semibold truncate mt-1 ${isCurrentSong ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                            {item.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] truncate">{item.artist}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={(e) => { e.stopPropagation(); onToggleLike(item); }}
                          className={`p-1.5 rounded-lg hover:bg-[var(--surface-base)] ${isLiked(item.id) ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                        >
                          <Heart className={`w-4 h-4 ${isLiked(item.id) ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); onAddToQueue(item); }}
                          className="p-1.5 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          title="Add to Queue"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SONGS TAB */}
      {activeFilter === 'songs' && results.songs.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">Songs</h3>
          <div className="space-y-2">
            {results.songs.map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer ${
                    isCurrent ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
                  }`}
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track)}
                >
                  <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)]">
                      <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover" />
                      <div className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        <Play className="w-5 h-5 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold truncate ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                        {track.title}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                        {track.artist} {track.album ? `• ${track.album}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); onToggleLike(track); }}
                      className={`p-2 rounded-lg hover:bg-[var(--surface-base)] ${isLiked(track.id) ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked(track.id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); onAddToQueue(track); }}
                      className="p-2 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ARTISTS TAB */}
      {activeFilter === 'artists' && results.artists.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">Artists</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {results.artists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => onSelectArtist(artist.id)}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-2xl transition-all cursor-pointer group text-center flex flex-col items-center"
              >
                <div className="w-24 h-24 rounded-full bg-[var(--surface-elevated)] mb-3 flex items-center justify-center overflow-hidden shadow-md group-hover:scale-105 transition-transform border border-[var(--border-subtle)]">
                  {artist.artworkUrl ? (
                    <img src={artist.artworkUrl} alt={artist.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors" />
                  )}
                </div>
                <h4 className="font-semibold text-[var(--text-primary)] text-sm truncate w-full group-hover:text-[var(--accent)] transition-colors">{artist.name}</h4>
                <p className="text-xs text-[var(--text-secondary)] mt-1 truncate w-full">{artist.genre || 'Artist'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ALBUMS TAB */}
      {activeFilter === 'albums' && results.albums.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">Albums</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {results.albums.map((album) => (
              <div
                key={album.id}
                onClick={() => onSelectAlbum(album.id)}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3.5 rounded-2xl transition-all cursor-pointer group flex flex-col"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden mb-3 bg-[var(--surface-elevated)] relative shadow-sm">
                  {album.artworkUrl ? (
                    <img src={album.artworkUrl} alt={album.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc className="w-10 h-10 text-[var(--text-secondary)]" />
                    </div>
                  )}
                </div>
                <h4 className="font-semibold text-[var(--text-primary)] text-sm truncate w-full group-hover:text-[var(--accent)] transition-colors">{album.title}</h4>
                <p className="text-xs text-[var(--text-secondary)] mt-1 truncate w-full">{album.artist}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
