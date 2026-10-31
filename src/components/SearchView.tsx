import React, { useState, useEffect } from 'react';
import { LoadingState } from './LoadingState';
import { Search, Play, BrainCircuit, Sparkles, Disc, User } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackList } from './TrackList';
import { getArtistName } from '../utils';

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
  onArtistClick?: (id: string, name?: string) => void;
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

export function SearchView({
  query,
  activeTab,
  setActiveTab,
  onSearch,
  currentTrackId,
  currentTrack,
  isPlaying,
  onPlay,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  playlists,
  onAddToPlaylist,
  onCreatePlaylistWithTrack,
  hasSearched,
  onAlbumClick,
  onArtistClick,
}: SearchViewProps) {
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryTrigger, setRetryTrigger] = useState(0);

  // Force unified 'all' categorization so Albums, Artists, and Songs are always categorized together and AI-ranked
  useEffect(() => {
    if (activeTab !== 'all') {
      setActiveTab('all');
    }
  }, [activeTab, setActiveTab]);

  useEffect(() => {
    if (!query || !query.trim()) {
      setResults([]);
      setError(null);
      return;
    }

    let isMounted = true;
    const fetchResults = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const url = `/api/search?q=${encodeURIComponent(query.trim())}&type=all`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`Search request failed (${res.status})`);
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Unexpected response format');
        }
        const data = await res.json();

        if (isMounted) {
          const finalData = Array.isArray(data) ? data : [];
          setResults(finalData);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error(err);
          setError('Could not load search results. Please check your connection and try again.');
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
  }, [query, retryTrigger]);

  const handleMoodClick = (mood: string) => {
    onSearch(mood);
  };

  const renderContent = () => {
    if (isLoading) {
      return <LoadingState className="flex-1 py-20" />;
    }

    if (error) {
      return (
        <div className="text-center py-12 flex flex-col items-center gap-3">
          <p className="text-red-400 text-sm font-medium">{error}</p>
          <button
            onClick={() => setRetryTrigger(prev => prev + 1)}
            className="px-4 py-2 rounded-sm bg-[#18181b] hover:bg-[#222226] border border-white/[0.08] text-xs font-bold text-[var(--text-primary)] transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      );
    }

    if (results.length === 0 && query && hasSearched) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
          <Search className="w-10 h-10 mb-4 opacity-50" />
          <p className="text-sm">No results found for &ldquo;{query}&rdquo;.</p>
        </div>
      );
    }

    if (!query) {
      return null;
    }

    // AI-Ranked Songs, Artists, and Albums
    const displaySongs: YTSong[] = results
      .filter(r => r.type === 'SONG')
      .sort((a, b) => (b.aiRankScore || 0) - (a.aiRankScore || 0))
      .map(r => ({
        ...r,
        videoId: r.videoId,
        name: r.name || 'Unknown',
        artist: r.artist || { name: 'Unknown' },
        thumbnails: r.thumbnails || [],
      }));

    const displayArtists = results
      .filter(r => (r.type as string) === 'ARTIST')
      .sort((a, b) => (b.aiRankScore || 0) - (a.aiRankScore || 0));

    const displayAlbums = results
      .filter(r => (r.type as string) === 'ALBUM')
      .sort((a, b) => (b.aiRankScore || 0) - (a.aiRankScore || 0));

    // Determine AI-recommended category order (e.g. ['SONG', 'ARTIST', 'ALBUM'] or ['ARTIST', 'SONG', 'ALBUM'])
    const categoryOrder: ('SONG' | 'ARTIST' | 'ALBUM')[] =
      Array.isArray(results[0]?.aiCategoryOrder) && results[0].aiCategoryOrder.length === 3
        ? results[0].aiCategoryOrder
        : ['SONG', 'ARTIST', 'ALBUM'];

    // Determine single #1 highest AI-scored match across all categories
    const allRanked = [...results].sort((a, b) => (b.aiRankScore || 0) - (a.aiRankScore || 0));
    const topMatch = allRanked[0];

    const renderSongsSection = (rankIdx: number) =>
      displaySongs.length > 0 ? (
        <div key="cat-songs" className="space-y-3">
          <div className="flex items-center justify-between px-2 sm:px-0">
            <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>Songs</span>
              <span className="text-[10px] font-mono text-[var(--accent)] bg-[#18181b] border border-white/[0.08] px-2 py-0.5 rounded-sm uppercase">
                AI Rank #{rankIdx + 1} Category
              </span>
            </h3>
          </div>
          <TrackList
            onArtistClick={onArtistClick}
            tracks={displaySongs}
            currentTrackId={currentTrackId}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlay={(t, idx) => {
              onPlay(t, displaySongs.slice(idx + 1));
            }}
            onAddToQueue={onAddToQueue}
            onStartRadio={onStartRadio}
            onMoreLikeThis={onMoreLikeThis}
            playlists={playlists}
            onAddToPlaylist={onAddToPlaylist}
            onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
          />
        </div>
      ) : null;

    const renderArtistsSection = (rankIdx: number) =>
      displayArtists.length > 0 ? (
        <div key="cat-artists" className="space-y-3">
          <div className="flex items-center justify-between px-2 sm:px-0">
            <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>Artists</span>
              <span className="text-[10px] font-mono text-[var(--accent)] bg-[#18181b] border border-white/[0.08] px-2 py-0.5 rounded-sm uppercase">
                AI Rank #{rankIdx + 1} Category
              </span>
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
            {displayArtists.map((artist, idx) => (
              <div
                key={`art-${artist.artistId || idx}`}
                className="flex flex-col items-center cursor-pointer group bg-[#18181b] border border-white/[0.08] hover:border-[var(--accent)] p-3 rounded-md transition duration-150"
                onClick={() =>
                  onArtistClick && (artist.artistId || artist.name)
                    ? onArtistClick(artist.artistId || artist.name, artist.name)
                    : onSearch(`${artist.name} songs`)
                }
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden mb-2.5 bg-[#121214] border border-white/[0.08] group-hover:border-[var(--accent)] transition">
                  <img
                    src={artist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4'}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    alt={artist.name}
                  />
                </div>
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] text-center leading-tight w-full truncate group-hover:text-[var(--accent)] transition">
                  {artist.name}
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1">
                  Artist · #{idx + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null;

    const renderAlbumsSection = (rankIdx: number) =>
      displayAlbums.length > 0 ? (
        <div key="cat-albums" className="space-y-3">
          <div className="flex items-center justify-between px-2 sm:px-0">
            <h3 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>Albums</span>
              <span className="text-[10px] font-mono text-[var(--accent)] bg-[#18181b] border border-white/[0.08] px-2 py-0.5 rounded-sm uppercase">
                AI Rank #{rankIdx + 1} Category
              </span>
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-2 sm:px-0">
            {displayAlbums.map((album, idx) => (
              <div
                key={`alb-${album.albumId || idx}`}
                className="cursor-pointer group bg-[#18181b] p-3 rounded-md border border-white/[0.08] hover:border-[var(--accent)] transition duration-150"
                onClick={() =>
                  onAlbumClick && album.albumId
                    ? onAlbumClick(album.albumId, album.name, album.artist?.name)
                    : onSearch(`${album.name} ${album.artist?.name || ''}`)
                }
              >
                <div className="aspect-square rounded-sm overflow-hidden mb-2.5 bg-[#121214] border border-white/[0.08]">
                  <img
                    src={
                      album.thumbnails?.[1]?.url ||
                      album.thumbnails?.[0]?.url ||
                      'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'
                    }
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                    alt={album.name}
                  />
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] leading-tight w-full truncate">
                  {album.name}
                </h4>
                <p className="text-[11px] text-[var(--text-secondary)] leading-tight w-full mt-0.5 truncate">
                  {album.artist?.name || 'Unknown'}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null;

    return (
      <div className="space-y-8 animate-in fade-in duration-200">
        {/* AI Personalized Top Result Spotlight */}
        {topMatch && (
          <div className="px-2 sm:px-0">
            <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={
                    topMatch.thumbnails?.[1]?.url ||
                    topMatch.thumbnails?.[0]?.url ||
                    'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'
                  }
                  alt={topMatch.name}
                  className={`w-14 h-14 object-cover shrink-0 border border-white/[0.08] ${
                    topMatch.type === 'ARTIST' ? 'rounded-full' : 'rounded-sm'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[var(--accent)] flex items-center gap-1">
                      <BrainCircuit className="w-3 h-3" /> #1 AI Match ({topMatch.type})
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Ranked by your listening recommendations
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate mt-1">
                    {topMatch.name}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {topMatch.type === 'ARTIST'
                      ? topMatch.primaryGenreName || 'Featured Artist'
                      : getArtistName(topMatch.artist)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (topMatch.type === 'SONG') {
                    onPlay(topMatch, displaySongs.filter(s => s.videoId !== topMatch.videoId));
                  } else if (topMatch.type === 'ARTIST' && onArtistClick) {
                    onArtistClick(topMatch.artistId || topMatch.name, topMatch.name);
                  } else if (topMatch.type === 'ALBUM' && onAlbumClick) {
                    onAlbumClick(topMatch.albumId, topMatch.name, topMatch.artist?.name);
                  }
                }}
                className="px-4 py-2 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition duration-150 cursor-pointer shrink-0"
              >
                {topMatch.type === 'SONG' ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> Play Best Match
                  </>
                ) : topMatch.type === 'ARTIST' ? (
                  <>
                    <User className="w-3.5 h-3.5" /> Open Artist
                  </>
                ) : (
                  <>
                    <Disc className="w-3.5 h-3.5" /> Open Album
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Render Categories in AI-Ranked Priority Order */}
        {categoryOrder.map((cat, idx) => {
          if (cat === 'SONG') return renderSongsSection(idx);
          if (cat === 'ARTIST') return renderArtistsSection(idx);
          if (cat === 'ALBUM') return renderAlbumsSection(idx);
          return null;
        })}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto pb-32 px-1 sm:px-6 py-4">
      <div className="max-w-5xl mx-auto flex flex-col h-full">
        {/* Mood & Genre Filters */}
        <div className="mb-6 px-2 sm:px-0">
          {!query && <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">Discover Moods &amp; Genres</h2>}
          <div className="flex flex-wrap gap-2">
            {MOOD_GENRES.map(mood => (
              <button
                key={mood}
                onClick={() => handleMoodClick(mood)}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold border transition duration-150 cursor-pointer ${
                  query.toLowerCase() === mood.toLowerCase()
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[#18181b] border-white/[0.08] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>

        {/* Unified "All" Categorized & AI-Ranked Header */}
        {query && hasSearched && (
          <div className="flex items-center justify-between gap-3 mb-6 border-b border-white/[0.08] pb-2.5 px-2 sm:px-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm bg-[var(--accent)] text-white">
                All Results
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                Songs, Artists &amp; Albums categorized and ranked by AI recommendations
              </span>
            </div>
          </div>
        )}

        {/* Results Container */}
        <div className="flex-1">{renderContent()}</div>
      </div>
    </div>
  );
}
