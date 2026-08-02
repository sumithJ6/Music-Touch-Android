import React, { useState, useEffect, useRef } from 'react';
import { Play } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackActionsMenu } from './TrackActionsMenu';
import { getArtistName, cleanSongTitle } from '../utils';

interface TrackListProps {
  tracks: YTSong[];
  currentTrackId?: string;
  onPlay: (track: YTSong, index: number) => void;
  onAddToQueue: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onRemove?: (track: YTSong) => void;
  onMoveUp?: (track: YTSong, index: number) => void;
  onMoveDown?: (track: YTSong, index: number) => void;
  downloadedIds?: string[];
  onDownload?: (track: YTSong) => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;
  onArtistClick?: (id: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}

export function TrackList({
  tracks,
  currentTrackId,
  onPlay,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  onRemove,
  onMoveUp,
  onMoveDown,
  downloadedIds = [],
  onDownload,
  playlists = [],
  onAddToPlaylist = () => {},
  onRemoveFromPlaylist,
  onCreatePlaylistWithTrack,
  onArtistClick,
}: TrackListProps) {
  

  

  

  const formatTime = (seconds?: number) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (tracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)]">
        <p>No tracks found.</p>
      </div>
    );
  }

  const visibleTracks = tracks;

  return (
    <div className="px-1 sm:px-6 py-4 w-full">
      <div className="max-w-5xl mx-auto space-y-2">
        {visibleTracks.map((track, idx) => {
          const isCurrent = track.videoId === currentTrackId;
          const thumbnail = track.thumbnails?.[0]?.url;
          const artistName = getArtistName(track.artist);
          return (
            <div
              key={`${track.videoId}-${idx}`}
              className={`group flex items-center p-2 rounded-xl border border-transparent transition duration-300 select-none cursor-pointer hover:bg-[var(--surface-elevated)] hover:border-[var(--border-subtle)] ${
                isCurrent ? 'bg-[var(--surface-raised)] border-[var(--border-subtle)] shadow-sm' : ''
              }`}
              onDoubleClick={() => onPlay(track, idx)}
            >
              <div className="w-6 sm:w-10 text-center text-[var(--text-muted)] text-[10px] sm:text-sm font-mono shrink-0 block">
                {isCurrent ? (
                  <div className="flex items-end justify-center space-x-0.5 h-4 w-full">
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
                  </div>
                ) : (
                  <span className="opacity-60">{idx + 1}</span>
                )}
              </div>

              <div
                className="flex items-center flex-1 min-w-0 pr-4"
                onClick={() => onPlay(track, idx)}
              >
                <div className="relative mr-4 shrink-0 overflow-hidden rounded-lg">
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt={track.name}
                      className="w-10 h-10 sm:w-11 sm:h-11 object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[var(--surface-elevated)] flex items-center justify-center">
                      <Play className="w-4 h-4 text-[var(--text-muted)]" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                    <Play className="w-5 h-5 fill-white text-[var(--text-primary)] drop-shadow-md" />
                  </div>
                  {isCurrent && (
                    <div className="absolute inset-0 bg-black/50 sm:hidden flex items-center justify-center">
                      <div className="flex items-end space-x-0.5 h-3">
                        <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                        <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                        <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 pr-2">
                  <h4
                    className={`text-sm sm:text-base font-bold truncate tracking-tight ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)] transition'}`}
                    title={track.name}
                  >
                    {cleanSongTitle(track.name)}
                  </h4>
                  <p
                    className={`text-xs sm:text-sm truncate mt-0.5 font-medium transition ${onArtistClick ? 'text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline cursor-pointer' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'}`}
                    onClick={(e) => {
                      if (!onArtistClick) return;
                      let aId = null;
                      if (Array.isArray(track.artist) && track.artist[0]) {
                        aId = track.artist[0].browseId || track.artist[0].artistId || (track.artist[0] as any).id;
                      } else if (track.artist) {
                        aId = (track.artist as any).browseId || (track.artist as any).artistId || (track.artist as any).id;
                      }
                      if (!aId && (track as any).artists && Array.isArray((track as any).artists)) {
                        aId = (track as any).artists[0]?.browseId || (track as any).artists[0]?.artistId || (track as any).artists[0]?.id;
                      }
                      const target = aId || artistName;
                      if (target) {
                        e.stopPropagation();
                        onArtistClick(target);
                      }
                    }}
                  >
                    {artistName || 'Unknown Artist'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 sm:space-x-3 pr-1 sm:pr-4">
                <TrackActionsMenu
                  track={track}
                  onPlay={() => onPlay(track, idx)}
                  onAddToQueue={() => onAddToQueue(track)}
                  onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
                  onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
                  onRemove={onRemove ? () => onRemove(track) : undefined}
                  downloadedIds={downloadedIds}
                  onDownload={onDownload ? () => onDownload(track) : undefined}
                  playlists={playlists}
                  onAddToPlaylist={onAddToPlaylist}
                  onRemoveFromPlaylist={onRemoveFromPlaylist}
                  onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                />
                <div className="w-9 sm:w-12 text-right text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition text-[10px] sm:text-xs shrink-0 select-none font-mono font-medium">
                  {formatTime(track.duration)}
                </div>
              </div>
            </div>
          );
        })}
        
      </div>
    </div>
  );
}
