import React, { useState } from 'react';
import { Play, Trash2, Volume2, GripVertical, Music } from 'lucide-react';

interface QueueListProps {
  queue: any[];
  currentTrack: any;
  isPlaying: boolean;
  onPlayTrack: (track: any) => void;
  onRemoveFromQueue: (index: number) => void;
  onReorderQueue?: (startIndex: number, endIndex: number) => void;
}

export default function QueueList({
  queue,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onRemoveFromQueue,
  onReorderQueue
}: QueueListProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-[var(--text-secondary)] bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)] p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mb-3">
          <Music className="w-5 h-5 text-[var(--text-secondary)]" />
        </div>
        <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">Crickets. Literal Crickets.</p>
        <p className="text-xs text-[var(--text-secondary)] max-w-xs">
          Your queue is emptier than a concert hall at 7 AM. Tap any song or mix to get things moving.
        </p>
      </div>
    );
  }

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex && onReorderQueue) {
      onReorderQueue(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const formatDuration = (dur?: number) => {
    if (!dur || isNaN(dur) || dur <= 0) return '3:15';
    const totalSec = dur > 1000 ? Math.floor(dur / 1000) : Math.floor(dur);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl overflow-hidden divide-y divide-[var(--border-subtle)] shadow-sm">
      {queue.map((track, index) => {
        const isCurrent = currentTrack && currentTrack.id === track.id;
        const isDragged = draggedIndex === index;
        const isDragOver = dragOverIndex === index;

        return (
          <div
            key={`${track.id}-${index}`}
            draggable={!!onReorderQueue}
            onDragStart={e => handleDragStart(e, index)}
            onDragOver={e => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            className={`group flex items-center justify-between px-3 py-1.5 h-[42px] transition-colors ${
              isCurrent
                ? 'bg-[var(--accent)]/12 text-[var(--accent)]'
                : 'hover:bg-[var(--surface-elevated)] text-[var(--text-primary)]'
            } ${isDragged ? 'opacity-40' : 'opacity-100'} ${
              isDragOver ? 'border-t-2 border-t-[var(--accent)]' : ''
            }`}
          >
            <div className="flex items-center space-x-2.5 flex-1 min-w-0">
              {onReorderQueue && (
                <div className="cursor-grab active:cursor-grabbing text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-0.5">
                  <GripVertical className="w-3.5 h-3.5" />
                </div>
              )}
              <span
                className={`text-[11px] font-mono tabular-nums w-5 text-right shrink-0 ${
                  isCurrent ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                }`}
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div
                className="relative w-7 h-7 rounded overflow-hidden flex-shrink-0 cursor-pointer bg-[var(--surface-elevated)]"
                onClick={() => onPlayTrack(track)}
              >
                {track.artworkUrl ? (
                  <img
                    src={track.artworkUrl}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  </div>
                )}
                <div
                  className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${
                    isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {isCurrent && isPlaying ? (
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent)] animate-pulse" />
                  ) : (
                    <Play className="w-3 h-3 text-white fill-current" />
                  )}
                </div>
              </div>

              <div
                className="flex-1 min-w-0 cursor-pointer flex items-center gap-2"
                onClick={() => onPlayTrack(track)}
              >
                <p
                  className={`text-xs sm:text-sm font-medium truncate ${
                    isCurrent ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {track.title}
                </p>
                <span className="text-[var(--text-secondary)] text-xs hidden sm:inline">·</span>
                <p className="text-xs text-[var(--text-secondary)] truncate hidden sm:inline max-w-[200px]">
                  {track.artist}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2.5 ml-3">
              <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] hidden sm:inline-block">
                {formatDuration(track.duration)}
              </span>
              <button
                onClick={() => onRemoveFromQueue(index)}
                className="p-1 text-[var(--text-secondary)] hover:text-red-500 rounded hover:bg-[var(--surface-base)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                title="Kick Out of Queue"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
