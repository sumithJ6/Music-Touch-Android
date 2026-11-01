import React, { useState, useEffect } from 'react';
import { Play, Heart, Plus, ArrowLeft, Disc, User, Music } from 'lucide-react';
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

export function ArtistView({
  artistId,
  onBack,
  onPlayTrack,
  onAddToQueue,
  onToggleLike,
  likedSongs,
  currentTrack,
  isPlaying,
  onSelectAlbum
}: ArtistViewProps) {
  const [data, setData] = useState<{
    artist: any;
    topSongs: any[];
    albums: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(getApiUrl(`/api/artist/${encodeURIComponent(artistId)}`))
      .then(res => (res.ok ? res.json() : Promise.reject('Could not load artist')))
      .then(resData => {
        if (!active) return;
        const normalizedSongs = Array.isArray(resData?.topSongs)
          ? resData.topSongs.map(normalizeTrack).filter(Boolean)
          : [];
        const artistObj = resData?.artist || (resData?.name ? {
          id: resData.artistId || artistId,
          name: resData.name,
          genre: resData.genre || 'Artist',
          artworkUrl: resData.thumbnails?.[0]?.url || normalizedSongs[0]?.artworkUrl || ''
        } : null);
        setData({
          artist: artistObj,
          topSongs: normalizedSongs,
          albums: Array.isArray(resData?.albums) ? resData.albums : []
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

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-48 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-14 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl"></div>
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
  const heroArt = topSongs[0]?.artworkUrl || albums[0]?.artworkUrl || '';

  return (
    <div className="space-y-8 pb-12">
      <button
        onClick={onBack}
        className="inline-flex items-center space-x-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Artist Header Card */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shadow-md flex items-center justify-center shrink-0">
            {heroArt ? (
              <img src={heroArt} alt={artist.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-12 h-12 text-[var(--text-secondary)]" />
            )}
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-mono uppercase tracking-wider font-semibold">
              {artist.genre || 'Artist'}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight mt-2">
              {artist.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {topSongs.length} popular tracks • {albums.length} releases
            </p>
          </div>
        </div>

        {topSongs.length > 0 && (
          <button
            onClick={() => onPlayTrack(topSongs[0], topSongs)}
            className="px-6 py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white font-semibold text-xs flex items-center space-x-2 shadow-md transition-all shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Best Tracks</span>
          </button>
        )}
      </div>

      {/* Top Songs */}
      {topSongs.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">
            Songs Everyone Knows The Words To
          </h2>
          <div className="space-y-2">
            {topSongs.map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track, topSongs)}
                  className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer ${
                    isCurrent ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                    <span className="text-xs font-mono text-[var(--text-secondary)] w-5 text-center">
                      {idx + 1}
                    </span>
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[var(--surface-elevated)] shrink-0">
                      {track.artworkUrl ? (
                        <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover" />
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
                      <p className="text-xs text-[var(--text-secondary)] truncate">{track.album}</p>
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
        </section>
      )}

      {/* Albums */}
      {albums.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">Albums & eras</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {albums.map(album => (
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
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                  {album.releaseDate ? new Date(album.releaseDate).getFullYear() : 'Album'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ArtistView;
