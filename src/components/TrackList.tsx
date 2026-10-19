import React, { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Play, Trash2 } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackActionsMenu } from './TrackActionsMenu';
import { getArtistName, cleanSongTitle } from '../utils';

interface TrackListProps {
  tracks: YTSong[];
  currentTrackId?: string;
  currentTrack?: YTSong | null;
  isPlaying?: boolean;
  onPlay: (track: YTSong, index: number) => void;
  onAddToQueue: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onAlbumClick?: (id: string, title?: string, artist?: string) => void;
  onArtistClick?: (id: string) => void;
  onRemove?: (track: YTSong) => void;
  onReorder?: (startIndex: number, endIndex: number) => void;
  onMoveUp?: (track: YTSong, index: number) => void;
  onMoveDown?: (track: YTSong, index: number) => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
}


function SortableTrackItem({
  track,
  idx,
  id,
  isCurrent,
  isPlaying,
  thumbnail,
  artistName,
  onPlay,
  onArtistClick,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  onRemove,
  onMoveUp,
  onMoveDown,
  playlists,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onCreatePlaylistWithTrack,
  formatTime,
  isDraggable,
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !isDraggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center p-2 rounded-xl border transition duration-300 select-none cursor-pointer hover:bg-[var(--surface-elevated)] ${isDragging ? 'border-[var(--accent)] bg-[var(--surface-raised)] shadow-lg' : 'border-transparent hover:border-[var(--border-subtle)]'} ${
        isCurrent && !isDragging ? 'bg-[var(--surface-raised)] border-[var(--border-subtle)] shadow-sm' : ''
      }`}
      onDoubleClick={() => onPlay(track, idx)}
    >
      <div className="w-6 sm:w-10 flex items-center justify-center shrink-0">
        {isDraggable ? (
          <div {...attributes} {...listeners} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing p-1 -ml-1 mr-1">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>
          </div>
        ) : (
          <div className="text-[var(--text-muted)] text-[10px] sm:text-sm font-mono block">
            {isCurrent ? (
              <div className="flex items-end justify-center space-x-0.5 h-4 w-full">
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite]' : 'h-1/2'} h-full`} />
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_200ms]' : 'h-1/3'} h-2/3`} />
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_400ms]' : 'h-2/3'} h-4/5`} />
              </div>
            ) : (
              <span className="opacity-60">{idx + 1}</span>
            )}
          </div>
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
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-[1px] z-10">
              <div className="flex items-end space-x-0.5 h-3.5">
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite]' : 'h-1/2'} h-full`} />
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_200ms]' : 'h-1/3'} h-2/3`} />
                <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_400ms]' : 'h-2/3'} h-4/5`} />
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
              const isChannelHash = aId && /^UC[a-zA-Z0-9_-]{20,}$/.test(String(aId));
              const target = (!isChannelHash && aId) ? aId : artistName;
              if (target) {
                e.stopPropagation();
                onArtistClick(target, artistName);
              }
            }}
          >
            {artistName || 'Unknown Artist'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end space-x-2 sm:space-x-3 pr-1 sm:pr-4">
        {onRemove && isDraggable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(track);
            }}
            className="text-[var(--text-muted)] hover:text-red-400 p-2 sm:p-2.5 rounded-full hover:bg-red-400/10 transition-colors"
            title="Remove from Playlist"
          >
            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
          </button>
        )}
        <TrackActionsMenu
          track={track}
          onPlay={() => onPlay(track, idx)}
          onAddToQueue={() => onAddToQueue(track)}
          onStartRadio={onStartRadio ? () => onStartRadio(track) : undefined}
          onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis(track) : undefined}
          onRemove={onRemove ? () => onRemove(track) : undefined}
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
}

export function TrackList({
  tracks,
  currentTrackId,
  currentTrack,
  isPlaying,
  onPlay,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  onRemove,
  onReorder,
  onMoveUp,
  onMoveDown,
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

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = parseInt(String(active.id).split('-')[1]);
      const newIndex = parseInt(String(over?.id).split('-')[1]);
      if (onReorder) {
        onReorder(oldIndex, newIndex);
      }
    }
  };

  const visibleTracks = tracks;
  const items = visibleTracks.map((_, i) => `track-${i}`);

  return (
    <div className="px-1 sm:px-6 py-4 w-full">
      <div className="max-w-5xl mx-auto space-y-2">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={items}
            strategy={verticalListSortingStrategy}
          >
            {visibleTracks.map((track, idx) => {
              const targetPlayId = currentTrackId || currentTrack?.videoId;
              const isCurrent = Boolean(
                targetPlayId && track.videoId && String(track.videoId).trim() === String(targetPlayId).trim()
              );
              const thumbnail = track.thumbnails?.[0]?.url;
              const artistName = getArtistName(track.artist);
              const id = `track-${idx}`;

              return (
                <SortableTrackItem
                  key={id}
                  id={id}
                  idx={idx}
                  track={track}
                  isCurrent={isCurrent}
                  isPlaying={isPlaying}
                  thumbnail={thumbnail}
                  artistName={artistName}
                  onPlay={onPlay}
                  onArtistClick={onArtistClick}
                  onAddToQueue={onAddToQueue}
                  onStartRadio={onStartRadio}
                  onMoreLikeThis={onMoreLikeThis}
                  onRemove={onRemove}
                  onMoveUp={onMoveUp}
                  onMoveDown={onMoveDown}
                  playlists={playlists}
                  onAddToPlaylist={onAddToPlaylist}
                  onRemoveFromPlaylist={onRemoveFromPlaylist}
                  onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                  formatTime={formatTime}
                  isDraggable={!!onReorder}
                />
              );
            })}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
