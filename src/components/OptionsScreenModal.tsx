import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-4 pb-0 overflow-hidden">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
      />
      <div 
        ref={menuRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:w-[380px] max-h-[85vh] bg-[var(--surface-base)]/95 backdrop-blur-xl border border-[var(--border-str)]/90 rounded-t-3xl sm:rounded-3xl shadow-2xl p-4 flex flex-col animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-8 sm:zoom-in-95 duration-200 select-none pb-10 sm:pb-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        {/* Compact Track Header */}
        <div className="flex items-center gap-3 p-3 bg-[var(--surface-raised)]/80 rounded-2xl border border-[var(--border-str)]/60 mb-2">
          <img 
            src={thumbnail} 
            alt={songTitle} 
            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10 shadow-sm" 
          />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[var(--text-primary)] text-sm truncate leading-snug">{songTitle}</p>
            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{artistName || 'Unknown Artist'}</p>
          </div>
        </div>

        {/* Main Options List */}
        <div className="space-y-1 overflow-y-auto scrollbar-thin px-1 pb-4">
          {onPlay && (
            <button
              onClick={(e) => { e.stopPropagation(); onPlay(track); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Play className="w-5 h-5 text-[var(--accent)] shrink-0 fill-[var(--accent)]/20" />
              <span className="text-sm">Play Now</span>
            </button>
          )}

          {onAddToQueue && (
            <button
              onClick={(e) => { e.stopPropagation(); onAddToQueue(track); showToast('Added to queue'); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Plus className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">Add to Queue</span>
            </button>
          )}

          {onStartRadio && (
            <button
              onClick={(e) => { e.stopPropagation(); onStartRadio(track); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Radio className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">Song Radio</span>
            </button>
          )}

          {onMoreLikeThis && (
            <button
              onClick={(e) => { e.stopPropagation(); onMoreLikeThis(track); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">More Like This</span>
            </button>
          )}

          {/* Playlist Option Toggle */}
          {playlists.length > 0 && onAddToPlaylist && (
            <div className="space-y-1">
              <button
                onClick={(e) => { e.stopPropagation(); setShowPlaylistsSubmenu(!showPlaylistsSubmenu); }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FolderPlus className="w-5 h-5 text-[var(--accent)] shrink-0" />
                  <span className="text-sm">Add to Playlist</span>
                </div>
                <ChevronRight className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${showPlaylistsSubmenu ? 'rotate-90' : ''}`} />
              </button>
              {showPlaylistsSubmenu && (
                <div className="px-2 py-2 mx-2 space-y-1 bg-[var(--surface-raised)]/60 rounded-2xl border border-[var(--border-str)]/50">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToPlaylist(track, pl.id);
                        showToast(`Added to ${pl.name}`);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-[var(--text-primary)] hover:bg-[var(--border-str)] active:bg-[var(--border-str)]/80 truncate transition-colors"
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
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <FolderPlus className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">New Playlist</span>
            </button>
          )}

          {onDownload && (
            <button
              onClick={(e) => { e.stopPropagation(); onDownload(track); onClose(); }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Download className={`w-5 h-5 shrink-0 ${isDownloaded ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`} />
                <span className="text-sm">{isDownloaded ? 'Remove Download' : 'Download Offline'}</span>
              </div>
              {isDownloaded && <span className="text-xs text-[var(--accent)] font-bold bg-[var(--accent)]/10 px-2 py-1 rounded-lg">Saved</span>}
            </button>
          )}

          {onOpenLyrics && (
            <button
              onClick={(e) => { e.stopPropagation(); onOpenLyrics(); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Music className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">View Lyrics</span>
            </button>
          )}

          {onOpenEqualizer && (
            <button
              onClick={(e) => { e.stopPropagation(); onOpenEqualizer(); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <span className="text-sm">Equalizer & FX</span>
            </button>
          )}

          <button
            onClick={handleShare}
            className="w-full flex items-center min-h-[44px] gap-3 px-4 py-3 rounded-2xl text-[var(--text-primary)] hover:bg-[var(--surface-raised)] active:scale-[0.98] transition-all font-medium cursor-pointer"
          >
            {copiedLink ? <Check className="w-5 h-5 text-[var(--accent)] shrink-0" /> : <Share2 className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />}
            <span className="text-sm">{copiedLink ? 'Link Copied!' : 'Share Track'}</span>
          </button>

          {onRemove && (
            <button
              onClick={(e) => { e.stopPropagation(); onRemove(track); showToast('Removed track'); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-3 mt-2 rounded-2xl text-red-400 hover:bg-red-500/10 active:scale-[0.98] transition-all font-medium cursor-pointer"
            >
              <Trash2 className="w-5 h-5 shrink-0" />
              <span className="text-sm">Remove Track</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );

}