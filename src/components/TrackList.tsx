import React from 'react';
import { Play, Plus, Sparkles, Trash2, Download, CheckCircle2 } from 'lucide-react';
import { YTSong } from '../types';

interface TrackListProps {
  tracks: YTSong[];
  currentTrackId?: string;
  onPlay: (track: YTSong, index: number) => void;
  onAddToQueue: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  onRemove?: (track: YTSong) => void;
  downloadedIds?: string[];
  onDownload?: (track: YTSong) => void;
}

export function TrackList({ tracks, currentTrackId, onPlay, onAddToQueue, onStartRadio, onRemove, downloadedIds = [], onDownload }: TrackListProps) {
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
    <div className="px-6 py-4 flex-1 overflow-y-auto pb-32">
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
              className={`group flex items-center p-3 rounded-lg hover:bg-zinc-800/50 transition ${
                isCurrent ? 'bg-zinc-800' : ''
              }`}
            >
              <div 
                className="w-10 text-center text-zinc-500 text-sm group-hover:hidden cursor-pointer"
                onClick={() => onPlay(track, idx)}
              >
                {isCurrent ? (
                  <div className="flex items-end justify-center space-x-0.5 h-4">
                    <div className="w-1 bg-blue-500 animate-[bounce_1s_infinite] h-full" />
                    <div className="w-1 bg-blue-500 animate-[bounce_1s_infinite_100ms] h-2/3" />
                    <div className="w-1 bg-blue-500 animate-[bounce_1s_infinite_200ms] h-full" />
                  </div>
                ) : (
                  idx + 1
                )}
              </div>
              
              <div 
                className="w-10 text-center hidden group-hover:flex items-center justify-center cursor-pointer"
                onClick={() => onPlay(track, idx)}
              >
                <Play className="w-4 h-4 fill-white text-white" />
              </div>

              <div 
                className="flex items-center flex-1 min-w-0 pr-4 cursor-pointer"
                onClick={() => onPlay(track, idx)}
              >
                {thumbnail && (
                  <img src={thumbnail} alt={track.name} className="w-10 h-10 object-cover rounded mr-4 flex-shrink-0" />
                )}
                <div className="truncate">
                  <h4 className={`text-sm font-medium truncate ${isCurrent ? 'text-blue-400' : 'text-white'}`}>
                    {track.name}
                  </h4>
                  <p className="text-zinc-400 text-xs truncate mt-0.5">{artistName || 'Unknown Artist'}</p>
                </div>
              </div>

              <div className="hidden md:block w-1/3 text-zinc-400 text-xs truncate pr-4">
                {track.album?.name || ''}
              </div>

              <div className="flex items-center justify-end space-x-1 sm:space-x-4 pr-4">
                {onDownload && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!downloadedIds.includes(track.videoId)) {
                        onDownload(track);
                      }
                    }}
                    className={`opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 transition rounded-full hover:bg-zinc-700/50 ${
                      downloadedIds.includes(track.videoId) ? 'text-pink-500' : 'text-zinc-400 hover:text-white'
                    }`}
                    title={downloadedIds.includes(track.videoId) ? "Downloaded" : "Download mock (offline caching)"}
                  >
                    {downloadedIds.includes(track.videoId) ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  </button>
                )}
                {onStartRadio && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartRadio(track);
                    }}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-blue-400 transition rounded-full hover:bg-zinc-700/50"
                    title="Start Song Radio"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                )}
                {onRemove && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(track);
                    }}
                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-400 transition flex-shrink-0 rounded-full hover:bg-zinc-700/50"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddToQueue(track);
                  }}
                  className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-white transition rounded-full hover:bg-zinc-700/50"
                  title="Add to Queue"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <div className="w-12 text-right text-zinc-400 text-xs">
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
