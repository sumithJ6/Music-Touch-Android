import React from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Play, GripVertical, Trash2, Sparkles, Shuffle } from 'lucide-react';
import { YTSong } from '../types';

interface QueueListProps {
  queue: YTSong[];
  currentTrackIndex: number | null;
  onPlay: (index: number) => void;
  onReorder: (newQueue: YTSong[]) => void;
  onRemove: (index: number) => void;
  onStartRadio?: (track: YTSong) => void;
  onShuffle?: () => void;
}

export function QueueList({ queue, currentTrackIndex, onPlay, onReorder, onRemove, onStartRadio, onShuffle }: QueueListProps) {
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
    <div className="px-6 py-4 flex-1 overflow-y-auto pb-32">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="text-xl font-semibold text-white">Play Queue</h2>
          {onShuffle && queue.length > 1 && (
            <button
              onClick={onShuffle}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-pink-400 hover:text-pink-300 bg-pink-500/10 hover:bg-pink-500/15 border border-pink-500/15 hover:border-pink-500/30 rounded-xl transition cursor-pointer shadow-sm active:scale-[0.98]"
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
                          className={`group flex items-center p-2 rounded-lg transition ${
                            snapshot.isDragging ? 'bg-zinc-800 shadow-xl' : 'hover:bg-zinc-800/50'
                          } ${isCurrent ? 'bg-zinc-800/80' : ''}`}
                        >
                          <div 
                            {...provided.dragHandleProps}
                            className="w-8 text-center text-zinc-500 hover:text-white cursor-grab active:cursor-grabbing flex items-center justify-center"
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>

                          <div 
                            className="w-8 text-center hidden group-hover:flex items-center justify-center cursor-pointer"
                            onClick={() => onPlay(idx)}
                          >
                            <Play className="w-4 h-4 fill-white text-white" />
                          </div>
                          <div 
                            className="w-8 text-center text-zinc-500 text-sm group-hover:hidden flex items-center justify-center cursor-pointer"
                            onClick={() => onPlay(idx)}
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
                            className="flex items-center flex-1 min-w-0 px-4 cursor-pointer"
                            onClick={() => onPlay(idx)}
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

                          <div className="flex items-center justify-end space-x-2 pr-2">
                            {onStartRadio && (
                              <button
                                onClick={() => onStartRadio(track)}
                                className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-blue-400 transition flex-shrink-0"
                                title="Start Song Radio"
                              >
                                <Sparkles className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => onRemove(idx)}
                              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-400 transition flex-shrink-0"
                              title="Remove from Queue"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <div className="w-12 text-right text-zinc-400 text-xs flex-shrink-0">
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
