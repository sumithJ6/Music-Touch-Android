import React from 'react';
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
  downloadedIds?: string[];
  onDownload?: (track: YTSong) => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}

// cleanSongTitle helper is now imported from ../utils

export function TrackList({ 
  tracks, 
  currentTrackId, 
  onPlay, 
  onAddToQueue, 
  onStartRadio, 
  onMoreLikeThis,
  onRemove, 
  downloadedIds = [], 
  onDownload,
  playlists = [],
  onAddToPlaylist = () => {},
  onRemoveFromPlaylist,
  onCreatePlaylistWithTrack,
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
        <p>No tracks found. Try searching for something else.</p>
      </div>
    );
  }

  return (
    <div className="px-1 sm:px-6 py-4 flex-1 overflow-y-auto pb-32">
      <div className="max-w-5xl mx-auto space-y-2">
        {tracks.map((track, idx) => {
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
              {/* Index Number / Playing Equalizer Column */}
              <div 
                className="w-10 text-center text-[var(--text-muted)] text-sm font-mono shrink-0 hidden sm:block"
              >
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
              
              {/* Title & Artist & Thumbnail */}
              <div 
                className="flex items-center flex-1 min-w-0 pr-4"
                onClick={() => onPlay(track, idx)}
              >
                <div className="relative mr-4 shrink-0 overflow-hidden rounded-lg">
                  {thumbnail ? (
                    <img src={thumbnail} alt={track.name} className="w-10 h-10 sm:w-11 sm:h-11 object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[var(--surface-elevated)] flex items-center justify-center">
                       <Play className="w-4 h-4 text-[var(--text-muted)]" />
                    </div>
                  )}
                  {/* Subtle overlay on hover with play icon */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                    <Play className="w-5 h-5 fill-white text-white drop-shadow-md" />
                  </div>
                  {/* Small mobile EQ if current track */}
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
                  <h4 className={`text-sm sm:text-base font-bold truncate tracking-tight ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)] transition'}`} title={track.name}>
                    {cleanSongTitle(track.name)}
                  </h4>
                  <p className="text-[var(--text-secondary)] text-xs sm:text-sm truncate mt-0.5 group-hover:text-[var(--text-primary)] transition font-medium">{artistName || 'Unknown Artist'}</p>
                </div>
              </div>

              {/* Album (hidden on mobile) */}
              <div className="hidden md:block w-1/3 text-[var(--text-secondary)] text-xs sm:text-sm truncate pr-4 font-medium group-hover:text-[var(--text-primary)] transition">
                {track.album?.name || ''}
              </div>

              {/* Action Column with unified Dropdown popover */}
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
