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
              className={`group flex items-center p-3 rounded-lg hover:bg-zinc-800/40 transition select-none ${
                isCurrent ? 'bg-zinc-800' : ''
              }`}
            >
              {/* Index Number / Playing Equalizer Column */}
              <div 
                className="w-10 text-center text-zinc-500 text-sm group-hover:hidden cursor-pointer shrink-0"
                onClick={() => onPlay(track, idx)}
              >
                {isCurrent ? (
                  <div className="flex items-end justify-center space-x-0.5 h-4">
                    <div className="w-1 bg-pink-500 animate-[bounce_1s_infinite] h-full" />
                    <div className="w-1 bg-pink-500 animate-[bounce_1s_infinite_100ms] h-2/3" />
                    <div className="w-1 bg-pink-500 animate-[bounce_1s_infinite_200ms] h-full" />
                  </div>
                ) : (
                  idx + 1
                )}
              </div>
              
              {/* Play Icon shown on Hover */}
              <div 
                className="w-10 text-center hidden group-hover:flex items-center justify-center cursor-pointer shrink-0"
                onClick={() => onPlay(track, idx)}
              >
                <Play className="w-4 h-4 fill-white text-white" />
              </div>

              {/* Title & Artist */}
              <div 
                className="flex items-center flex-1 min-w-0 pr-4 cursor-pointer"
                onClick={() => onPlay(track, idx)}
              >
                {thumbnail && (
                  <img src={thumbnail} alt={track.name} className="w-10 h-10 object-cover rounded mr-4 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0 pr-2">
                  <h4 className={`text-sm font-medium line-clamp-2 leading-tight ${isCurrent ? 'text-pink-400' : 'text-white'}`} title={track.name}>
                    {cleanSongTitle(track.name)}
                  </h4>
                  <p className="text-zinc-400 text-xs truncate mt-0.5">{artistName || 'Unknown Artist'}</p>
                </div>
              </div>

              {/* Album (hidden on mobile) */}
              <div className="hidden md:block w-1/3 text-zinc-400 text-xs truncate pr-4 selection:bg-pink-500/20">
                {track.album?.name || ''}
              </div>

              {/* Action Column with unified Dropdown popover */}
              <div className="flex items-center justify-end space-x-3 pr-1 sm:pr-4">
                <TrackActionsMenu
                  track={track}
                  onPlay={() => onPlay(track, idx)}
                  onAddToQueue={() => onAddToQueue(track)}
                  onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
                  onRemove={onRemove ? () => onRemove(track) : undefined}
                  downloadedIds={downloadedIds}
                  onDownload={onDownload ? () => onDownload(track) : undefined}
                  playlists={playlists}
                  onAddToPlaylist={onAddToPlaylist}
                  onRemoveFromPlaylist={onRemoveFromPlaylist}
                  onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                />
                
                <div className="w-9 sm:w-12 text-right text-zinc-400 text-[10px] sm:text-xs shrink-0 select-none font-mono">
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
