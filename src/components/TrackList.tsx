import React from 'react';
import { Play } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackActionsMenu } from './TrackActionsMenu';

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

const cleanSongTitle = (title: string) => {
  if (!title) return '';
  const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
  return cleaned || title;
};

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
      <div className="flex flex-col items-center justify-center p-12 text-zinc-500">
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
          const artistName = Array.isArray(track.artist) 
            ? track.artist.map(a => a.name).join(', ') 
            : track.artist?.name;

          return (
            <div 
              key={`${track.videoId}-${idx}`}
              className={`group flex items-center p-2 rounded-xl border border-transparent transition-all duration-300 select-none cursor-pointer hover:bg-zinc-800/40 hover:border-zinc-700/50 ${
                isCurrent ? 'bg-zinc-800/60 border-zinc-700/50 shadow-sm shadow-blue-500/5' : ''
              }`}
              onDoubleClick={() => onPlay(track, idx)}
            >
              {/* Index Number / Playing Equalizer Column */}
              <div 
                className="w-10 text-center text-zinc-500 text-sm font-mono shrink-0 hidden sm:block"
              >
                {isCurrent ? (
                  <div className="flex items-end justify-center space-x-0.5 h-4 w-full">
                    <div className="w-1 bg-blue-500 rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                    <div className="w-1 bg-blue-500 rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                    <div className="w-1 bg-blue-400 rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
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
                    <div className="w-10 h-10 sm:w-11 sm:h-11 bg-zinc-800 flex items-center justify-center">
                       <Play className="w-4 h-4 text-zinc-600" />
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
                          <div className="w-1 bg-blue-500 rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                          <div className="w-1 bg-blue-500 rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                          <div className="w-1 bg-blue-400 rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
                        </div>
                     </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 pr-2">
                  <h4 className={`text-sm sm:text-base font-semibold line-clamp-1 leading-tight tracking-tight ${isCurrent ? 'text-blue-400 font-bold' : 'text-zinc-100 group-hover:text-white transition-colors'}`} title={track.name}>
                    {cleanSongTitle(track.name)}
                  </h4>
                  <p className="text-zinc-400 text-xs sm:text-sm truncate mt-0.5 group-hover:text-zinc-300 transition-colors font-medium">{artistName || 'Unknown Artist'}</p>
                </div>
              </div>

              {/* Album (hidden on mobile) */}
              <div className="hidden md:block w-1/3 text-zinc-400 text-xs sm:text-sm truncate pr-4 selection:bg-blue-500/20 font-medium group-hover:text-zinc-300 transition-colors">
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
                
                <div className="w-9 sm:w-12 text-right text-zinc-500 group-hover:text-zinc-400 transition-colors text-[10px] sm:text-xs shrink-0 select-none font-mono font-medium">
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
