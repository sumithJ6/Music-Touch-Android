import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Plus, Radio, Sparkles, Download, Share2, 
  Music, Sliders, Trash2, FolderPlus, Check, MoreHorizontal,
  ChevronRight, Disc
} from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { getArtistName, cleanSongTitle } from '../utils';

interface OptionsScreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  track: YTSong | null;
  onPlay?: (track: YTSong) => void;
  onAddToQueue?: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  onMoreLikeThis?: (track: YTSong) => void;
  onRemove?: (track: YTSong) => void;
  downloadedIds?: string[];
  onDownload?: (track: YTSong) => void;
  playlists?: YTPlaylist[];
  onAddToPlaylist?: (track: YTSong, playlistId: string) => void;
  onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: YTSong) => void;
  onOpenLyrics?: () => void;
  onOpenEqualizer?: () => void;
  showToast?: (msg: string) => void;
  position?: 'top' | 'bottom';
}

export function OptionsScreenModal({
  isOpen,
  onClose,
  track,
  onPlay,
  onAddToQueue,
  onStartRadio,
  onMoreLikeThis,
  onRemove,
  downloadedIds = [],
  onDownload,
  playlists = [],
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onCreatePlaylistWithTrack,
  onOpenLyrics,
  onOpenEqualizer,
  showToast = () => {},
  position = 'bottom',
}: OptionsScreenModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPlaylistsSubmenu, setShowPlaylistsSubmenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !track) return null;

  const thumbnail = track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=300&auto=format&fit=crop';
  const artistName = getArtistName(track.artist);
  const songTitle = cleanSongTitle(track.name);
  const isDownloaded = downloadedIds.includes(track.videoId);

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?v=${track.videoId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    showToast('Track link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
    onClose();
  };

  const posClasses = position === 'top' 
    ? 'bottom-full mb-2 right-0' 
    : 'top-full mt-2 right-0';

  return (
    <div 
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      className={`absolute ${posClasses} z-[1000] w-64 sm:w-72 bg-[var(--surface-base)]/95 backdrop-blur-xl border border-[var(--border-str)]/90 rounded-2xl shadow-2xl p-2 space-y-1 text-left text-xs animate-in fade-in zoom-in-95 duration-150 select-none`}
    >
      {/* Compact Track Header */}
      <div className="flex items-center gap-2.5 p-2 bg-[var(--surface-raised)]/80 rounded-xl border border-[var(--border-str)]/60 mb-1">
        <img 
          src={thumbnail} 
          alt={songTitle} 
          className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10" 
        />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[var(--text-primary)] truncate text-xs leading-snug">{songTitle}</p>
          <p className="text-[11px] text-[var(--text-secondary)] truncate">{artistName || 'Unknown Artist'}</p>
        </div>
      </div>

      {/* Main Options List */}
      <div className="space-y-0.5 max-h-[70vh] overflow-y-auto scrollbar-thin">
        {onPlay && (
          <button
            onClick={(e) => { e.stopPropagation(); onPlay(track); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Play className="w-4 h-4 text-[var(--accent)] shrink-0 fill-[var(--accent)]/20" />
            <span>Play Now</span>
          </button>
        )}

        {onAddToQueue && (
          <button
            onClick={(e) => { e.stopPropagation(); onAddToQueue(track); showToast('Added to queue'); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>Add to Queue</span>
          </button>
        )}

        {onStartRadio && (
          <button
            onClick={(e) => { e.stopPropagation(); onStartRadio(track); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Radio className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>Song Radio</span>
          </button>
        )}

        {onMoreLikeThis && (
          <button
            onClick={(e) => { e.stopPropagation(); onMoreLikeThis(track); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
            <span>More Like This</span>
          </button>
        )}

        {/* Playlist Option Toggle */}
        {playlists.length > 0 && onAddToPlaylist && (
          <div className="space-y-1">
            <button
              onClick={(e) => { e.stopPropagation(); setShowPlaylistsSubmenu(!showPlaylistsSubmenu); }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FolderPlus className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Add to Playlist</span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform ${showPlaylistsSubmenu ? 'rotate-90' : ''}`} />
            </button>

            {showPlaylistsSubmenu && (
              <div className="pl-6 pr-1 py-1 space-y-1 bg-[var(--surface-raised)]/60 rounded-xl border border-[var(--border-str)]/50">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToPlaylist(track, pl.id);
                      showToast(`Added to ${pl.name}`);
                      onClose();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-[11px] text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-str)] truncate transition"
                  >
                    • {pl.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {onCreatePlaylistWithTrack && (
          <button
            onClick={(e) => { e.stopPropagation(); onCreatePlaylistWithTrack(track); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>New Playlist</span>
          </button>
        )}

        {onDownload && (
          <button
            onClick={(e) => { e.stopPropagation(); onDownload(track); onClose(); }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Download className={`w-4 h-4 shrink-0 ${isDownloaded ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`} />
              <span>{isDownloaded ? 'Remove Download' : 'Download Offline'}</span>
            </div>
            {isDownloaded && <span className="text-[10px] text-[var(--accent)] font-bold bg-[var(--accent)]/10 px-1.5 py-0.5 rounded">Saved</span>}
          </button>
        )}

        {onOpenLyrics && (
          <button
            onClick={(e) => { e.stopPropagation(); onOpenLyrics(); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Music className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>View Lyrics</span>
          </button>
        )}

        {onOpenEqualizer && (
          <button
            onClick={(e) => { e.stopPropagation(); onOpenEqualizer(); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span>Equalizer & FX</span>
          </button>
        )}

        <button
          onClick={handleShare}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition font-medium cursor-pointer"
        >
          {copiedLink ? <Check className="w-4 h-4 text-[var(--accent)] shrink-0" /> : <Share2 className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />}
          <span>{copiedLink ? 'Link Copied!' : 'Share Track'}</span>
        </button>

        {onRemove && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(track); showToast('Removed track'); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition font-medium cursor-pointer pt-1"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Remove Track</span>
          </button>
        )}
      </div>
    </div>
  );
}


