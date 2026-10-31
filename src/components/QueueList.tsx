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
import { Play, GripVertical, Shuffle, Music, Radio, Repeat } from 'lucide-react';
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
  autoQueueEnabled?: boolean;
  onToggleAutoQueue?: (enabled: boolean) => void;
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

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
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center p-2 rounded-md border transition duration-150 ${
        isDragging
          ? 'bg-[#222226] border-white/[0.16] opacity-95'
          : isCurrent
          ? 'bg-[#222226] border-[var(--accent)]/40'
          : 'bg-[#121214] border-white/[0.06] hover:bg-[#18181b]'
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="w-8 h-9 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-4 h-4" />
      </div>

      <div
        className="w-6 text-center text-[var(--text-muted)] text-xs font-mono tabular-nums flex items-center justify-center cursor-pointer shrink-0"
        onClick={() => onPlay(idx)}
      >
        {idx + 1}
      </div>

      <div className="flex items-center flex-1 min-w-0 px-2.5 cursor-pointer" onClick={() => onPlay(idx)}>
        <div className="relative mr-3 shrink-0 overflow-hidden rounded-sm border border-white/[0.08]">
          {thumbnail ? (
            <img src={thumbnail} alt={track.name} className="w-10 h-10 object-cover flex-shrink-0" />
          ) : (
            <div className="w-10 h-10 bg-[#18181b] flex items-center justify-center">
              <Play className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center">
            <Play className="w-4 h-4 fill-white text-white" />
          </div>
        </div>

        <div className="flex-1 min-w-0 pr-2">
          <h4
            className={`text-xs sm:text-sm font-bold truncate tracking-tight ${
              isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
            }`}
            title={track.name}
          >
            {cleanSongTitle(track.name)}
          </h4>
          <p className="text-[var(--text-secondary)] text-[11px] truncate mt-0.5">{artistName || 'Unknown Artist'}</p>
        </div>
      </div>

      <div className="flex items-center justify-end space-x-2 pr-1 shrink-0">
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

        <div className="w-10 text-right text-[var(--text-muted)] text-[11px] font-mono tabular-nums">
          {formatTime(track.duration)}
        </div>
      </div>
    </div>
  );
}

export function QueueList({
  queue,
  currentTrack,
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
  autoQueueEnabled = true,
  onToggleAutoQueue,
}: QueueListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 50, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const formatTime = (seconds?: number) => {
    if (!seconds) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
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
      <div className="flex flex-col items-center justify-center p-10 text-[var(--text-muted)] flex-1">
        <Music className="w-8 h-8 mb-2 opacity-40" />
        <p className="font-bold text-xs">Queue is empty.</p>
      </div>
    );
  }

  const items = queue.map((track, idx) => `${track.videoId}-${idx}`);

  return (
    <div className="px-1 sm:px-4 py-2 flex-1 overflow-y-auto pb-28 select-none">
      <div className="max-w-4xl mx-auto space-y-5">
        {currentTrack && (
          <div className="space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent)] flex items-center gap-1.5">
              <span className="inline-flex rounded-sm h-2 w-2 bg-[var(--accent)]" />
              Now Playing
            </span>

            <div className="flex items-center p-2.5 rounded-md bg-[#121214] border border-[var(--accent)]/35">
              <div className="relative mr-3 shrink-0 overflow-hidden rounded-sm w-11 h-11 bg-[#18181b] border border-white/[0.08]">
                {currentTrack.thumbnails?.[0]?.url ? (
                  <img
                    src={currentTrack.thumbnails[0].url}
                    alt={currentTrack.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music className="w-4 h-4 text-[var(--text-muted)]" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 pr-3">
                <h4 className="text-xs sm:text-sm font-bold text-[var(--accent)] truncate">
                  {cleanSongTitle(currentTrack.name)}
                </h4>
                <p
                  className={`text-xs text-[var(--text-secondary)] truncate mt-0.5 ${
                    onArtistClick ? 'hover:underline cursor-pointer' : ''
                  }`}
                  onClick={() => {
                    if (onArtistClick && currentTrack.artist) {
                      const aId = Array.isArray(currentTrack.artist)
                        ? currentTrack.artist[0]?.artistId
                        : currentTrack.artist?.artistId;
                      if (aId) onArtistClick(aId);
                    }
                  }}
                >
                  {getArtistName(currentTrack.artist) || 'Unknown Artist'}
                </p>
              </div>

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
                <div className="w-10 text-right text-[var(--text-muted)] text-[11px] font-mono tabular-nums">
                  {formatTime(currentTrack.duration)}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-white/[0.08]">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
              Up Next {queue.length > 0 ? `(${queue.length})` : ''}
            </h3>

            <div className="flex items-center gap-2">
              {onToggleAutoQueue && (
                <button
                  type="button"
                  onClick={() => onToggleAutoQueue(!autoQueueEnabled)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold rounded-sm border transition duration-150 cursor-pointer ${
                    autoQueueEnabled
                      ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                      : 'bg-[#121214] border-white/[0.08] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Toggle Continuous Auto-Queue"
                >
                  <Repeat className="w-3 h-3" />
                  <span>Auto-Queue: {autoQueueEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}

              {onShuffle && queue.length > 1 && (
                <button
                  onClick={onShuffle}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-bold text-[var(--text-primary)] bg-[#121214] hover:bg-[#222226] border border-white/[0.08] rounded-sm transition duration-150 cursor-pointer"
                  title="Shuffle upcoming tracks"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Shuffle</span>
                </button>
              )}
            </div>
          </div>

          {queue.length === 0 ? (
            <div className="text-center py-8 px-4 text-[var(--text-muted)] text-xs bg-[#121214] rounded-md border border-white/[0.08]">
              <Radio className="w-5 h-5 mx-auto mb-1.5 text-[var(--accent)]/70" />
              <p className="font-semibold text-[var(--text-secondary)]">No upcoming tracks queued.</p>
              <p className="mt-0.5 text-[11px]">
                {autoQueueEnabled
                  ? 'Continuous Auto-Queue will automatically fetch related songs.'
                  : 'Enable Auto-Queue or add tracks manually.'}
              </p>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={items} strategy={verticalListSortingStrategy}>
                <div className="space-y-1.5">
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
