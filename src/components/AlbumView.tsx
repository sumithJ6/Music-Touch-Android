import React, { useState, useEffect } from 'react';
import { Play, Heart, Plus, ArrowLeft, Disc, Check, BookmarkPlus } from 'lucide-react';
import { getApiUrl } from '../config';
import { normalizeTrack } from '../services/storage';
import { startHoverPreview, stopHoverPreview } from '../services/hoverPreview';

interface AlbumViewProps {
  albumId: string;
  customAlbumData?: {
    album: any;
    tracks: any[];
    query?: string;
    isMix?: boolean;
  } | null;
  onBack: () => void;
  onPlayTrack: (track: any, customQueue?: any[]) => void;
  onReplaceQueueWithMix?: (tracks: any[]) => void;
  onAddToQueue: (track: any) => void;
  onToggleLike: (track: any) => void;
  likedSongs: any[];
  currentTrack: any;
  isPlaying: boolean;
  onSelectArtist: (artistId: string) => void;
  onSaveAsPlaylist?: (name: string, tracks: any[]) => any;
}

export function AlbumView({
  albumId,
  customAlbumData,
  onBack,
  onPlayTrack,
  onReplaceQueueWithMix,
  onAddToQueue,
  onToggleLike,
  likedSongs,
  currentTrack,
  onSelectArtist,
  onSaveAsPlaylist
}: AlbumViewProps) {
  const [data, setData] = useState<{
    album: any;
    tracks: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedToPlaylists, setSavedToPlaylists] = useState(false);

  useEffect(() => {
    let active = true;
    setSavedToPlaylists(false);

    // If opened from a Curated Mix or preloaded custom album
    if (customAlbumData && customAlbumData.album) {
      const existingTracks = Array.isArray(customAlbumData.tracks)
        ? customAlbumData.tracks.map(normalizeTrack).filter(Boolean)
        : [];

      if (existingTracks.length > 0) {
        setData({
          album: {
            ...customAlbumData.album,
            artworkUrl: customAlbumData.album.artworkUrl || existingTracks[0]?.artworkUrl || ''
          },
          tracks: existingTracks
        });
        setLoading(false);
        return () => {
          active = false;
        };
      }

      // Fetch mix tracks dynamically if not yet populated
      setLoading(true);
      const qParam =
        customAlbumData.query ||
        customAlbumData.album.query ||
        customAlbumData.album.title ||
        'Top Hits';
      fetch(getApiUrl(`/api/ytmusic/ai-playlist?q=${encodeURIComponent(qParam)}`))
        .then(res => (res.ok ? res.json() : Promise.reject('Could not load mix')))
        .then(resData => {
          if (!active) return;
          const rawTracks = Array.isArray(resData?.tracks)
            ? resData.tracks
            : Array.isArray(resData?.songs)
            ? resData.songs
            : [];
          const normalizedTracks = rawTracks.map(normalizeTrack).filter(Boolean);
          setData({
            album: {
              ...customAlbumData.album,
              artworkUrl:
                customAlbumData.album.artworkUrl ||
                normalizedTracks[0]?.artworkUrl ||
                ''
            },
            tracks: normalizedTracks
          });
          setLoading(false);
        })
        .catch(() => {
          if (active) {
            setData({
              album: customAlbumData.album,
              tracks: []
            });
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }

    setLoading(true);
    fetch(getApiUrl(`/api/album/${encodeURIComponent(albumId)}`))
      .then(res => (res.ok ? res.json() : Promise.reject('Could not load album')))
      .then(resData => {
        if (!active) return;
        const rawTracks = Array.isArray(resData?.tracks)
          ? resData.tracks
          : Array.isArray(resData?.songs)
          ? resData.songs
          : [];
        const normalizedTracks = rawTracks.map(normalizeTrack).filter(Boolean);
        const albumObj =
          resData?.album ||
          (resData?.title || resData?.name
            ? {
                id: albumId,
                title: resData.title || resData.name,
                artist:
                  typeof resData.artist === 'string'
                    ? resData.artist
                    : resData.artist?.name || 'Various Artists',
                artistId: resData.artist?.artistId || '',
                genre: resData.genre || 'Album',
                artworkUrl:
                  resData.thumbnails?.[0]?.url || normalizedTracks[0]?.artworkUrl || '',
                releaseDate: resData.releaseDate
              }
            : null);
        setData({
          album: albumObj,
          tracks: normalizedTracks
        });
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [albumId, customAlbumData]);

  const isLiked = (id: string) => likedSongs.some(t => t.id === id);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-52 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-14 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || !data.album) {
    return (
      <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)] p-8">
        <p className="text-[var(--text-primary)] font-bold text-lg mb-2">
          This album wandered off stage.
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

  const { album, tracks = [] } = data;
  const isMixAlbum = Boolean(customAlbumData?.isMix || album.isMix);

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    if (isMixAlbum && onReplaceQueueWithMix) {
      onReplaceQueueWithMix(tracks);
    } else {
      onPlayTrack(tracks[0], tracks);
    }
  };

  const handleSaveAlbumToPlaylists = () => {
    if (!onSaveAsPlaylist || tracks.length === 0) return;
    onSaveAsPlaylist(album.title || 'Saved Album', tracks);
    setSavedToPlaylists(true);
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

      {/* Album / Mix Header Card */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-center lg:items-end justify-between gap-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shadow-lg flex items-center justify-center shrink-0">
            {album.artworkUrl ? (
              <img src={album.artworkUrl} alt={album.title} className="w-full h-full object-cover" />
            ) : (
              <Disc className="w-12 h-12 text-[var(--text-secondary)]" />
            )}
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-mono uppercase tracking-wider font-semibold">
              {album.genre || (isMixAlbum ? 'Curated Mix' : 'Album')}
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight mt-2">
              {album.title}
            </h1>
            {album.description ? (
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl">
                {album.description}
              </p>
            ) : (
              <p
                onClick={() => (album.artistId || album.artist) && onSelectArtist(album.artistId || album.artist)}
                className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer mt-1"
              >
                {album.artist}
              </p>
            )}
            <p className="text-xs font-mono text-[var(--text-secondary)] mt-1.5">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}{' '}
              {album.releaseDate ? `• ${new Date(album.releaseDate).getFullYear()}` : ''}
            </p>
          </div>
        </div>

        {tracks.length > 0 && (
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 shrink-0">
            {onSaveAsPlaylist && (
              <button
                onClick={handleSaveAlbumToPlaylists}
                disabled={savedToPlaylists}
                className={`px-4 py-3 rounded-xl border font-semibold text-xs flex items-center space-x-2 transition-all ${
                  savedToPlaylists
                    ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)] cursor-default'
                    : 'bg-[var(--surface-elevated)] hover:bg-[var(--surface-base)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)]/40'
                }`}
              >
                {savedToPlaylists ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--accent)]" />
                    <span>Saved in Playlists</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4 text-[var(--accent)]" />
                    <span>Save as Playlist</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={handlePlayAll}
              className="px-6 py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white font-semibold text-xs flex items-center space-x-2 shadow-md transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isMixAlbum ? 'Play Full Mix' : 'Play Full Album'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Tracklist */}
      <div className="space-y-2">
        {tracks.map((track, idx) => {
          const isCurrent = currentTrack?.id === track.id;
          return (
            <div
              key={`${track.id}-${idx}`}
              onMouseEnter={() => startHoverPreview(track)}
              onMouseLeave={() => stopHoverPreview()}
              onClick={() => {
                if (isMixAlbum && onReplaceQueueWithMix) {
                  const reordered = [...tracks.slice(idx), ...tracks.slice(0, idx)];
                  onReplaceQueueWithMix(reordered);
                } else {
                  onPlayTrack(track, tracks);
                }
              }}
              className={`flex items-center justify-between p-3 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer ${
                isCurrent ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center space-x-4 min-w-0 flex-1">
                <span className="text-xs font-mono text-[var(--text-secondary)] w-6 text-center">
                  {track.trackNumber || idx + 1}
                </span>
                {track.artworkUrl && (
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--surface-elevated)] shrink-0 border border-[var(--border-subtle)]">
                    <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover" />
                  </div>
                )}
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
                      e.stopPropagation();
                      if (track.artistId || track.artist) {
                        onSelectArtist(track.artistId || track.artist);
                      }
                    }}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline truncate w-fit max-w-full"
                  >
                    {track.artist}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {track.duration > 0 && (
                  <span className="text-xs font-mono text-[var(--text-secondary)] hidden sm:inline mr-2">
                    {(() => {
                      const sec = track.duration > 1000 ? Math.floor(track.duration / 1000) : Math.floor(track.duration);
                      return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, '0')}`;
                    })()}
                  </span>
                )}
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
    </div>
  );
}

export default AlbumView;
