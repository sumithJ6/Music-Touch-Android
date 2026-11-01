import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Heart,
  Plus,
  ArrowLeft,
  Disc,
  User,
  Music,
  Calendar,
  MapPin,
  BookOpen,
  Search,
  ChevronDown,
  ChevronUp,
  Maximize2,
  X
} from 'lucide-react';
import { getApiUrl } from '../config';
import { normalizeTrack } from '../services/storage';
import { startHoverPreview, stopHoverPreview } from '../services/hoverPreview';

interface ArtistViewProps {
  artistId: string;
  onBack: () => void;
  onPlayTrack: (track: any, customQueue?: any[]) => void;
  onAddToQueue: (track: any) => void;
  onToggleLike: (track: any) => void;
  likedSongs: any[];
  currentTrack: any;
  isPlaying: boolean;
  onSelectAlbum: (albumId: string) => void;
}

const PREVIEW_LIMIT = 6;

export function ArtistView({
  artistId,
  onBack,
  onPlayTrack,
  onAddToQueue,
  onToggleLike,
  likedSongs,
  currentTrack,
  onSelectAlbum
}: ArtistViewProps) {
  const [data, setData] = useState<{
    artist: any;
    topSongs: any[];
    albums: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [songFilter, setSongFilter] = useState('');
  const [albumFilter, setAlbumFilter] = useState('');
  const [showAllSongs, setShowAllSongs] = useState(false);
  const [showAllAlbums, setShowAllAlbums] = useState(false);
  const [expandedModal, setExpandedModal] = useState<'songs' | 'albums' | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSongFilter('');
    setAlbumFilter('');
    setShowAllSongs(false);
    setShowAllAlbums(false);
    setExpandedModal(null);

    fetch(getApiUrl(`/api/artist/${encodeURIComponent(artistId)}`))
      .then(res => (res.ok ? res.json() : Promise.reject('Could not load artist')))
      .then(resData => {
        if (!active) return;
        const rawSongs = Array.isArray(resData?.allSongs)
          ? resData.allSongs
          : Array.isArray(resData?.topSongs)
          ? resData.topSongs
          : [];
        const normalizedSongs = rawSongs.map(normalizeTrack).filter(Boolean);

        const rawAlbums = Array.isArray(resData?.allAlbums)
          ? resData.allAlbums
          : Array.isArray(resData?.albums)
          ? resData.albums
          : [];

        const artistObj =
          resData?.artist ||
          (resData?.name
            ? {
                id: resData.artistId || artistId,
                name: resData.name,
                genre: resData.genre || 'Artist',
                artworkUrl:
                  resData.thumbnails?.[0]?.url || normalizedSongs[0]?.artworkUrl || '',
                biography: resData.biography,
                age: resData.age,
                debutYear: resData.debutYear,
                origin: resData.origin
              }
            : null);

        if (artistObj) {
          artistObj.biography = artistObj.biography || resData?.biography || '';
          artistObj.age = artistObj.age || resData?.age || 'Active Artist';
          artistObj.debutYear = artistObj.debutYear || resData?.debutYear || '2014';
          artistObj.origin = artistObj.origin || resData?.origin || 'International';
        }

        setData({
          artist: artistObj,
          topSongs: normalizedSongs,
          albums: rawAlbums
        });
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [artistId]);

  const isLiked = (id: string) => likedSongs.some(t => t.id === id);

  const filteredSongs = useMemo(() => {
    const all = data?.topSongs || [];
    if (!songFilter.trim()) return all;
    const q = songFilter.toLowerCase().trim();
    return all.filter(
      t =>
        String(t.title || '').toLowerCase().includes(q) ||
        String(t.album || '').toLowerCase().includes(q)
    );
  }, [data?.topSongs, songFilter]);

  const filteredAlbums = useMemo(() => {
    const all = data?.albums || [];
    if (!albumFilter.trim()) return all;
    const q = albumFilter.toLowerCase().trim();
    return all.filter(a => String(a.title || '').toLowerCase().includes(q));
  }, [data?.albums, albumFilter]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-56 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div className="h-32 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div
              key={i}
              className="h-14 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl"
            ></div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || !data.artist) {
    return (
      <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)] p-8">
        <p className="text-[var(--text-primary)] font-bold text-lg mb-2">
          This artist is currently hiding from the paparazzi.
        </p>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-mono text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Head Back</span>
        </button>
      </div>
    );
  }

  const { artist, topSongs = [], albums = [] } = data;
  const heroArt = artist.artworkUrl || topSongs[0]?.artworkUrl || albums[0]?.artworkUrl || '';

  // Show only 6 songs and 6 albums by default until expanded
  const displayedSongs =
    showAllSongs || songFilter.trim().length > 0
      ? filteredSongs
      : filteredSongs.slice(0, PREVIEW_LIMIT);
  const displayedAlbums =
    showAllAlbums || albumFilter.trim().length > 0
      ? filteredAlbums
      : filteredAlbums.slice(0, PREVIEW_LIMIT);

  const handleExpandAlbums = () => {
    setShowAllAlbums(true);
    setExpandedModal('albums');
  };

  const handleExpandSongs = () => {
    setShowAllSongs(true);
    setExpandedModal('songs');
  };

  return (
    <div className="space-y-8 pb-12">
      <button
        onClick={onBack}
        className="inline-flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Artist Header & Quick Facts Card */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden bg-[var(--surface-elevated)] border-2 border-[var(--accent)]/40 shadow-lg flex items-center justify-center shrink-0">
              {heroArt ? (
                <img src={heroArt} alt={artist.name} className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-[var(--text-secondary)]" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-mono uppercase tracking-wider font-semibold">
                  {artist.genre || 'Artist'}
                </span>
                {artist.origin && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[10px] font-mono">
                    <MapPin className="w-3 h-3 text-[var(--accent)]" />
                    {artist.origin}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight mt-2">
                {artist.name}
              </h1>
              <p className="text-xs text-[var(--text-secondary)] font-mono mt-1">
                {topSongs.length} {topSongs.length === 1 ? 'song' : 'songs'} • {albums.length}{' '}
                {albums.length === 1 ? 'album' : 'albums & releases'}
              </p>
            </div>
          </div>

          {topSongs.length > 0 && (
            <button
              onClick={() => onPlayTrack(topSongs[0], topSongs)}
              className="px-6 py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white font-semibold text-xs flex items-center space-x-2 shadow-md transition-all shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Artist Catalog</span>
            </button>
          )}
        </div>

        {/* Artist Stats Grid: Age, Debut Year, All Albums (clickable to expand), All Songs (clickable to expand) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              <User className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Age / Status</span>
            </div>
            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
              {artist.age || 'Active Artist'}
            </p>
          </div>

          <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Debut Year</span>
            </div>
            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
              {artist.debutYear || '2014'}
            </p>
          </div>

          <div
            onClick={handleExpandAlbums}
            className="bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 rounded-xl p-3.5 cursor-pointer transition-all group"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              <span className="flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>All Albums</span>
              </span>
              <Maximize2 className="w-3 h-3 text-[var(--text-secondary)] group-hover:text-[var(--accent)]" />
            </div>
            <p className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate">
              {albums.length} Releases
            </p>
          </div>

          <div
            onClick={handleExpandSongs}
            className="bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 rounded-xl p-3.5 cursor-pointer transition-all group"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              <span className="flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>All Songs</span>
              </span>
              <Maximize2 className="w-3 h-3 text-[var(--text-secondary)] group-hover:text-[var(--accent)]" />
            </div>
            <p className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate">
              {topSongs.length} Tracks
            </p>
          </div>
        </div>

        {/* Artist Biography */}
        {artist.biography && (
          <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
                <BookOpen className="w-4 h-4" />
                <span>Artist Biography</span>
              </div>
              {artist.biography.length > 260 && (
                <button
                  onClick={() => setBioExpanded(!bioExpanded)}
                  className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center gap-1"
                >
                  <span>{bioExpanded ? 'Show Less' : 'Read Full Bio'}</span>
                  {bioExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
            <p
              className={`text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed ${
                !bioExpanded && artist.biography.length > 260 ? 'line-clamp-3' : ''
              }`}
            >
              {artist.biography}
            </p>
          </div>
        )}
      </div>

      {/* All Albums Section (Shows 6 by default, expands on click) */}
      {albums.length > 0 && (
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Albums & Releases ({albums.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Showing {displayedAlbums.length} of {albums.length} releases — expand to browse the full discography
              </p>
            </div>
            <div className="flex items-center gap-2">
              {albums.length > PREVIEW_LIMIT && (
                <>
                  <button
                    onClick={handleExpandAlbums}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs font-semibold shadow-sm transition-all"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Expand All {albums.length} Albums</span>
                  </button>
                  {showAllAlbums && (
                    <button
                      onClick={() => setShowAllAlbums(false)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Show 6</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {displayedAlbums.map(album => (
              <div
                key={album.id}
                onClick={() => onSelectAlbum(album.id)}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3 rounded-2xl transition-all cursor-pointer group flex flex-col shadow-sm"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden mb-2.5 bg-[var(--surface-elevated)]">
                  {album.artworkUrl ? (
                    <img
                      src={album.artworkUrl}
                      alt={album.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc className="w-8 h-8 text-[var(--text-secondary)]" />
                    </div>
                  )}
                </div>
                <h4 className="font-semibold text-[var(--text-primary)] text-xs truncate group-hover:text-[var(--accent)] transition-colors">
                  {album.title}
                </h4>
                <p className="text-[11px] font-mono text-[var(--text-secondary)] mt-0.5 truncate">
                  {album.releaseDate ? new Date(album.releaseDate).getFullYear() : album.year || 'Album'}
                  {album.trackCount ? ` • ${album.trackCount} tracks` : ''}
                </p>
              </div>
            ))}
          </div>

          {!showAllAlbums && albums.length > PREVIEW_LIMIT && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={handleExpandAlbums}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 text-xs font-mono text-[var(--accent)] font-semibold transition-all"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand Full Discography ({albums.length} Albums)</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* All Songs Section (Shows 6 by default, expands on click) */}
      {topSongs.length > 0 && (
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Songs ({filteredSongs.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Showing {displayedSongs.length} of {filteredSongs.length} songs by {artist.name}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={songFilter}
                  onChange={e => setSongFilter(e.target.value)}
                  placeholder={`Filter ${artist.name} songs...`}
                  className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] w-44 sm:w-52"
                />
              </div>

              {filteredSongs.length > PREVIEW_LIMIT && (
                <>
                  <button
                    onClick={handleExpandSongs}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs font-semibold shadow-sm transition-all shrink-0"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Expand All {filteredSongs.length} Songs</span>
                  </button>
                  {showAllSongs && (
                    <button
                      onClick={() => setShowAllSongs(false)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Show 6</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {displayedSongs.map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={`${track.id}-${idx}`}
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track)}
                  className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer ${
                    isCurrent
                      ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                    <span className="text-xs font-mono text-[var(--text-secondary)] w-6 text-center">
                      {idx + 1}
                    </span>
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[var(--surface-elevated)] shrink-0">
                      {track.artworkUrl ? (
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Music className="w-5 h-5 text-[var(--text-secondary)]" />
                        </div>
                      )}
                      <div
                        className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p
                        onClick={e => {
                          if (track.albumId) {
                            e.stopPropagation();
                            onSelectAlbum(track.albumId);
                          }
                        }}
                        className={`text-xs text-[var(--text-secondary)] truncate ${
                          track.albumId ? 'hover:text-[var(--accent)] hover:underline' : ''
                        }`}
                      >
                        {track.album}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        onToggleLike(track);
                      }}
                      className={`p-2 rounded-lg hover:bg-[var(--surface-base)] ${
                        isLiked(track.id)
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked(track.id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        onAddToQueue(track);
                      }}
                      className="p-2 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {!showAllSongs && filteredSongs.length > PREVIEW_LIMIT && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={handleExpandSongs}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 text-xs font-mono text-[var(--accent)] font-semibold transition-all"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand All Songs ({filteredSongs.length} Tracks)</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* EXPAND MODAL FOR FULL SONGS OR FULL ALBUMS */}
      {expandedModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={() => setExpandedModal(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface-raised)]">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--accent)]/40 shrink-0">
                  {heroArt ? (
                    <img src={heroArt} alt={artist.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 m-3 text-[var(--text-secondary)]" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">
                      {expandedModal === 'songs'
                        ? `${artist.name} — Full Song Catalog (${filteredSongs.length})`
                        : `${artist.name} — Full Album Discography (${filteredAlbums.length})`}
                    </h3>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {expandedModal === 'songs'
                      ? 'Click any track to play immediately and build a fresh queue'
                      : 'Select any album or release to open its full tracklist'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Switch between Full Songs & Full Albums inside Modal */}
                <div className="flex rounded-xl bg-[var(--surface-base)] p-1 border border-[var(--border-subtle)]">
                  <button
                    onClick={() => setExpandedModal('songs')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                      expandedModal === 'songs'
                        ? 'bg-[var(--accent)] text-white font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Songs ({topSongs.length})
                  </button>
                  <button
                    onClick={() => setExpandedModal('albums')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                      expandedModal === 'albums'
                        ? 'bg-[var(--accent)] text-white font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Albums ({albums.length})
                  </button>
                </div>

                <button
                  onClick={() => setExpandedModal(null)}
                  className="p-2 rounded-xl bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Bar inside Modal */}
            <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-base)] flex items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={expandedModal === 'songs' ? songFilter : albumFilter}
                  onChange={e =>
                    expandedModal === 'songs'
                      ? setSongFilter(e.target.value)
                      : setAlbumFilter(e.target.value)
                  }
                  placeholder={
                    expandedModal === 'songs'
                      ? `Search all ${topSongs.length} songs by ${artist.name}...`
                      : `Search all ${albums.length} albums by ${artist.name}...`
                  }
                  className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl pl-10 pr-4 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              {expandedModal === 'songs' && filteredSongs.length > 0 && (
                <button
                  onClick={() => {
                    onPlayTrack(filteredSongs[0], filteredSongs);
                    setExpandedModal(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play All</span>
                </button>
              )}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {expandedModal === 'songs' ? (
                <div className="space-y-2">
                  {filteredSongs.map((track, idx) => {
                    const isCurrent = currentTrack?.id === track.id;
                    return (
                      <div
                        key={`modal-song-${track.id}-${idx}`}
                        onMouseEnter={() => startHoverPreview(track)}
                        onMouseLeave={() => stopHoverPreview()}
                        onClick={() => onPlayTrack(track)}
                        className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer ${
                          isCurrent
                            ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]'
                            : 'border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                          <span className="text-xs font-mono text-[var(--text-secondary)] w-7 text-center">
                            {idx + 1}
                          </span>
                          <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[var(--surface-elevated)] shrink-0">
                            {track.artworkUrl ? (
                              <img
                                src={track.artworkUrl}
                                alt={track.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Music className="w-5 h-5 text-[var(--text-secondary)]" />
                              </div>
                            )}
                            <div
                              className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                                isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              <Play className="w-4 h-4 text-white fill-current" />
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold truncate ${
                                isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {track.title}
                            </p>
                            <p
                              onClick={e => {
                                if (track.albumId) {
                                  e.stopPropagation();
                                  setExpandedModal(null);
                                  onSelectAlbum(track.albumId);
                                }
                              }}
                              className={`text-xs text-[var(--text-secondary)] truncate ${
                                track.albumId ? 'hover:text-[var(--accent)] hover:underline' : ''
                              }`}
                            >
                              {track.album}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1">
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              onToggleLike(track);
                            }}
                            className={`p-2 rounded-lg hover:bg-[var(--surface-base)] ${
                              isLiked(track.id)
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isLiked(track.id) ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              onAddToQueue(track);
                            }}
                            className="p-2 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {filteredAlbums.map(album => (
                    <div
                      key={`modal-album-${album.id}`}
                      onClick={() => {
                        setExpandedModal(null);
                        onSelectAlbum(album.id);
                      }}
                      className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3 rounded-2xl transition-all cursor-pointer group flex flex-col shadow-sm"
                    >
                      <div className="w-full aspect-square rounded-xl overflow-hidden mb-2.5 bg-[var(--surface-elevated)]">
                        {album.artworkUrl ? (
                          <img
                            src={album.artworkUrl}
                            alt={album.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Disc className="w-8 h-8 text-[var(--text-secondary)]" />
                          </div>
                        )}
                      </div>
                      <h4 className="font-semibold text-[var(--text-primary)] text-xs truncate group-hover:text-[var(--accent)] transition-colors">
                        {album.title}
                      </h4>
                      <p className="text-[11px] font-mono text-[var(--text-secondary)] mt-0.5 truncate">
                        {album.releaseDate
                          ? new Date(album.releaseDate).getFullYear()
                          : album.year || 'Album'}
                        {album.trackCount ? ` • ${album.trackCount} tracks` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ArtistView;

