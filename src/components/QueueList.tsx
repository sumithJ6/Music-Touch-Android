import React from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Play, GripVertical, Shuffle } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackActionsMenu } from './TrackActionsMenu';

interface QueueListProps {
  queue: YTSong[];
  currentTrackIndex: number | null;
  onPlay: (index: number) => void;
  onReorder: (newQueue: YTSong[]) => void;
  onRemove: (index: number) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onShuffle?: () => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}

export function QueueList({ 
  queue, 
  currentTrackIndex, 
  onPlay, 
  onReorder, 
  onRemove, 
  onStartRadio, 
  onMoreLikeThis,
  onShuffle,
  playlists = [],
  onAddToPlaylist = () => {},
  onCreatePlaylistWithTrack,
}: QueueListProps) {
  
  const cleanSongTitle = (title: string) => {
    if (!title) return '';
    const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
    return cleaned || title;
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    if (sourceIndex === destIndex) return;

    const items = Array.from(queue);
    const [reorderedItem] = items.splice(sourceIndex, 1);
    items.splice(destIndex, 0, reorderedItem);

    onReorder(items);
  };

  const formatTime = (seconds?: number) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-zinc-500 flex-1">
        <p>The queue is currently empty.</p>
      </div>
    );
  }

  return (
    <div className="px-1 sm:px-6 py-4 flex-1 overflow-y-auto pb-32 select-none">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
          <h2 className="text-xl font-bold text-white tracking-tight">Play Queue</h2>
          {onShuffle && queue.length > 1 && (
            <button
              onClick={onShuffle}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/15 hover:border-blue-500/30 rounded-xl transition cursor-pointer shadow-sm active:scale-[0.98]"
              title="Shuffle all tracks in the queue while preserving the playing track"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle Queue</span>
            </button>
          )}
        </div>
        
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="queue-list">
            {(provided) => (
              <div 
                {...provided.droppableProps} 
                ref={provided.innerRef}
                className="space-y-2"
              >
                {queue.map((track, idx) => {
                  const isCurrent = idx === currentTrackIndex;
                  const thumbnail = track.thumbnails?.[0]?.url;
                  const artistName = Array.isArray(track.artist) 
                    ? track.artist.map(a => a.name).join(', ') 
                    : track.artist?.name;

                  return (
                    <Draggable key={`${track.videoId}-${idx}`} draggableId={`${track.videoId}-${idx}`} index={idx}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`group flex items-center p-2.5 rounded-xl transition ${
                            snapshot.isDragging ? 'bg-zinc-800 shadow-xl' : 'hover:bg-zinc-800/40'
                          } ${isCurrent ? 'bg-zinc-800/80 border border-zinc-700/35' : 'border border-transparent'}`}
                        >
                          {/* Drag handle */}
                          <div 
                            {...provided.dragHandleProps}
                            className="w-8 text-center text-zinc-500 hover:text-zinc-300 cursor-grab active:cursor-grabbing flex items-center justify-center shrink-0"
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>

                          {/* Index / Equalizer playing animation */}
                          <div 
                            className="w-6 text-center text-zinc-500 text-sm group-hover:hidden flex items-center justify-center cursor-pointer shrink-0"
                            onClick={() => onPlay(idx)}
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

                          {/* Track Details */}
                          <div 
                            className="flex items-center flex-1 min-w-0 px-3 cursor-pointer"
                            onClick={() => onPlay(idx)}
                          >
                            <div className="relative mr-4 shrink-0 overflow-hidden rounded-lg">
                              {thumbnail ? (
                                <img src={thumbnail} alt={track.name} className="w-10 h-10 sm:w-11 sm:h-11 object-cover transition-transform duration-300 group-hover:scale-105 flex-shrink-0" />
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

                          {/* Actions: TrackActionsMenu drop-down popover */}
                          <div className="flex items-center justify-end space-x-2 pr-1 sm:pr-2">
                            <TrackActionsMenu
                              track={track}
                              onPlay={() => onPlay(idx)}
                              onAddToQueue={undefined} // Already in queue, so omit option
                              onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
                              onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
                              onRemove={() => onRemove(idx)}
                              playlists={playlists}
                              onAddToPlaylist={onAddToPlaylist}
                              onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                              isQueueRow={true}
                            />
                            
                            <div className="w-9 sm:w-12 text-right text-zinc-400 text-[10px] sm:text-xs flex-shrink-0 font-mono">
                              {formatTime(track.duration)}
                            </div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    </div>
  );
}
