import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  TouchSensor,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Play, GripVertical, Shuffle, Music, Radio } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackActionsMenu } from './TrackActionsMenu';
import { getArtistName, cleanSongTitle } from '../utils';

interface QueueListProps {
  queue: YTSong[];
  currentTrack?: YTSong | null;
  currentTrackIndex?: number | null;
  onPlay: (index: number) => void;
  onReorder: (newQueue: YTSong[]) => void;
  onRemove: (index: number) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onAlbumClick?: (id: string, title?: string, artist?: string) => void;
  onArtistClick?: (id: string) => void;
  onShuffle?: () => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}

interface SortableItemProps {
  key?: React.Key;
  id: string;
  track: YTSong;
  idx: number;
  isCurrent: boolean;
  onPlay: (idx: number) => void;
  onRemove: (idx: number) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onAlbumClick?: (id: string, title?: string, artist?: string) => void;
  onArtistClick?: (id: string) => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}

function SortableItem({
  id,
  track,
  idx,
  isCurrent,
  onPlay,
  onRemove,
  onStartRadio,
  onMoreLikeThis,
  playlists,
  onAddToPlaylist,
  onCreatePlaylistWithTrack,
}: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : 1,
  };

  const thumbnail = track.thumbnails?.[0]?.url;
  const artistName = getArtistName(track.artist);

  const formatTime = (seconds?: number) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center p-2.5 rounded-xl transition ${
        isDragging ? 'bg-[var(--border-str)] shadow-xl opacity-90 scale-[1.01]' : 'hover:bg-[var(--border-str)]/40'
      } ${isCurrent && !isDragging ? 'bg-[var(--border-str)]/80 border border-[var(--border-subtle)]/35' : 'border border-transparent'}`}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="w-8 sm:w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-5 h-5" />
      </div>

      {/* Index / Equalizer playing animation */}
      <div
        className="w-6 text-center text-[var(--text-muted)] text-sm group-hover:hidden flex items-center justify-center cursor-pointer shrink-0"
        onClick={() => onPlay(idx)}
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

      {/* Track Details */}
      <div
        className="flex items-center flex-1 min-w-0 px-3 cursor-pointer"
        onClick={() => onPlay(idx)}
      >
        <div className="relative mr-4 shrink-0 overflow-hidden rounded-lg">
          {thumbnail ? (
            <img src={thumbnail} alt={track.name} className="w-10 h-10 sm:w-11 sm:h-11 object-cover transition-transform duration-300 flex-shrink-0" />
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[var(--border-str)] flex items-center justify-center">
              <Play className="w-4 h-4 text-[var(--text-muted)]" />
            </div>
          )}

          {/* Subtle overlay on hover with play icon */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
            <Play className="w-5 h-5 fill-white text-[var(--text-primary)] drop-shadow-md" />
          </div>

          {/* Small mobile EQ if current track */}
          {isCurrent && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-[1px] z-10">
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

      {/* Actions */}
      <div className="flex items-center justify-end space-x-2 pr-1 sm:pr-2 shrink-0">
        <TrackActionsMenu
          track={track}
          onPlay={() => onPlay(idx)}
          onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
          onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
          onRemove={() => onRemove(idx)}
          playlists={playlists}
          onAddToPlaylist={onAddToPlaylist}
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
          isQueueRow={true}
        />
        
        <div className="w-9 sm:w-12 text-right text-[var(--text-secondary)] text-[10px] sm:text-xs font-mono">
          {formatTime(track.duration)}
        </div>
      </div>
    </div>
  );
}

export function QueueList({
  queue,
  currentTrack,
  currentTrackIndex,
  onPlay,
  onReorder,
  onRemove,
  onStartRadio,
  onMoreLikeThis,
  onAlbumClick,
  onArtistClick,
  onShuffle,
  playlists = [],
  onAddToPlaylist = () => {},
  onCreatePlaylistWithTrack,
}: QueueListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 50,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const formatTime = (seconds?: number) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = queue.findIndex((t, i) => `${t.videoId}-${i}` === active.id);
      const newIndex = queue.findIndex((t, i) => `${t.videoId}-${i}` === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newQueue = arrayMove(queue, oldIndex, newIndex);
        onReorder(newQueue);
      }
    }
  };

  if (!currentTrack && queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)] flex-1">
        <Music className="w-10 h-10 mb-3 opacity-30" />
        <p className="font-semibold text-sm">The queue is currently empty.</p>
        <p className="text-xs text-[var(--text-secondary)] mt-1">Play an album, playlist, or song to start listening.</p>
      </div>
    );
  }

  // Create unique IDs for dnd-kit context
  const items = queue.map((track, idx) => `${track.videoId}-${idx}`);

  return (
    <div className="px-1 sm:px-6 py-4 flex-1 overflow-y-auto pb-32 select-none">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* NOW PLAYING CARD */}
        {currentTrack && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)] flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent)]"></span>
                </span>
                Now Playing
              </span>
            </div>

            <div className="group flex items-center p-3 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--accent)]/30 shadow-md">
              {/* Artwork + EQ animation */}
              <div className="relative mr-3.5 shrink-0 overflow-hidden rounded-xl w-12 h-12 bg-black/40 shadow-sm">
                {currentTrack.thumbnails?.[0]?.url ? (
                  <img src={currentTrack.thumbnails[0].url} alt={currentTrack.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music className="w-5 h-5 text-[var(--text-muted)]" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <div className="flex items-end space-x-0.5 h-4">
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                    <div className="w-1 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
                  </div>
                </div>
              </div>

              {/* Title & Artist */}
              <div className="flex-1 min-w-0 pr-3">
                <h4 className="text-sm sm:text-base font-bold text-[var(--accent)] truncate tracking-tight" title={currentTrack.name}>
                  {cleanSongTitle(currentTrack.name)}
                </h4>
                <p 
                  className={`text-xs sm:text-sm text-[var(--text-secondary)] font-medium truncate mt-0.5 ${onArtistClick ? 'hover:underline cursor-pointer' : ''}`}
                  onClick={() => {
                    if (onArtistClick && currentTrack.artist) {
                      const aId = Array.isArray(currentTrack.artist) ? currentTrack.artist[0]?.artistId : currentTrack.artist?.artistId;
                      if (aId) onArtistClick(aId);
                    }
                  }}
                >
                  {getArtistName(currentTrack.artist) || 'Unknown Artist'}
                </p>
              </div>

              {/* Actions & Duration */}
              <div className="flex items-center space-x-2 pr-1 shrink-0">
                <TrackActionsMenu
                  track={currentTrack}
                  onStartRadio={onStartRadio ? () => onStartRadio(currentTrack) : undefined}
                  onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(currentTrack) : undefined}
                  playlists={playlists}
                  onAddToPlaylist={onAddToPlaylist}
                  onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                  isQueueRow={true}
                />
                <div className="w-9 sm:w-12 text-right text-[var(--text-secondary)] text-xs font-mono">
                  {formatTime(currentTrack.duration)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* UP NEXT / QUEUED SONGS */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
              Next in Queue {queue.length > 0 ? `(${queue.length})` : ''}
            </h3>
            {onShuffle && queue.length > 1 && (
              <button
                onClick={onShuffle}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[var(--accent)] hover:text-[var(--accent-hover)] bg-[var(--accent)]/10 hover:bg-[var(--accent-hover)]/15 border border-[var(--accent)]/15 hover:border-[var(--accent)]/30 rounded-xl transition cursor-pointer shadow-sm active:scale-[0.98]"
                title="Shuffle all upcoming tracks in the queue"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle Queue</span>
              </button>
            )}
          </div>

          {queue.length === 0 ? (
            <div className="text-center py-8 px-4 text-[var(--text-muted)] text-xs bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
              <Radio className="w-6 h-6 mx-auto mb-2 text-[var(--accent)]/60" />
              <p className="font-semibold text-[var(--text-secondary)]">No more songs queued.</p>
              <p className="mt-1">Autoplay will find similar tracks when the current song finishes.</p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={items}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {queue.map((track, idx) => {
                    const id = `${track.videoId}-${idx}`;
                    return (
                      <SortableItem
                        key={id}
                        id={id}
                        track={track}
                        idx={idx}
                        isCurrent={false}
                        onPlay={onPlay}
                        onRemove={onRemove}
                        onStartRadio={onStartRadio}
                        onMoreLikeThis={onMoreLikeThis}
                        onAlbumClick={onAlbumClick}
                        onArtistClick={onArtistClick}
                        playlists={playlists}
                        onAddToPlaylist={onAddToPlaylist}
                        onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

      </div>
    </div>
  );
}
