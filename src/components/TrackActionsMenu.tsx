import React, { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { OptionsScreenModal } from './OptionsScreenModal';

interface TrackActionsMenuProps {
  track: YTSong;
  onPlay?: () => void;
  onAddToQueue?: () => void;
  onStartRadio?: () => void;
  onMoreLikeThis?: () => void;
  onRemove?: () => void;
  downloadedIds?: string[];
  onDownload?: () => void;
  playlists: YTPlaylist[];
  onAddToPlaylist: (track: YTSong, playlistId: string) => void;
  onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
  isQueueRow?: boolean;
}

export function TrackActionsMenu({
  track,
  onPlay,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  onRemove,
  downloadedIds = [],
  onDownload,
  playlists,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onCreatePlaylistWithTrack,
}: TrackActionsMenuProps) {
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  return (
    <div className={`relative shrink-0 ${isOptionsOpen ? 'z-[100]' : 'z-10'}`}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setIsOptionsOpen((prev) => !prev);
        }}
        className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[var(--surface-raised)]/80 hover:bg-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-str)]/80 hover:border-[var(--border-subtle)] flex items-center justify-center transition cursor-pointer shadow-sm select-none active:scale-95"
        title="More options (...)"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOptionsOpen && (
        <OptionsScreenModal
          isOpen={isOptionsOpen}
          onClose={() => setIsOptionsOpen(false)}
          track={track}
          onPlay={onPlay ? () => onPlay() : undefined}
          onAddToQueue={onAddToQueue ? () => onAddToQueue() : undefined}
          onStartRadio={onStartRadio ? () => onStartRadio() : undefined}
          onMoreLikeThis={onMoreLikeThis ? () => onMoreLikeThis() : undefined}
          onRemove={onRemove ? () => onRemove() : undefined}
          downloadedIds={downloadedIds}
          onDownload={onDownload ? () => onDownload() : undefined}
          playlists={playlists}
          onAddToPlaylist={onAddToPlaylist}
          onRemoveFromPlaylist={onRemoveFromPlaylist}
          onCreatePlaylistWithTrack={onCreatePlaylistWithTrack ? () => onCreatePlaylistWithTrack(track) : undefined}
        />
      )}
    </div>
  );
}
