import React, { useState, useEffect, useRef } from 'react';
import { MoreVertical, Play, Plus, Repeat, Download, Trash2, FolderPlus, FolderHeart, Check, PlusCircle, Sparkles } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';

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
  isQueueRow = false,
}: TrackActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showPlaylistSubmenu, setShowPlaylistSubmenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isDownloaded = downloadedIds.includes(track.videoId);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowPlaylistSubmenu(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const toggleMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsOpen(!isOpen);
    setShowPlaylistSubmenu(false);
  };

  const handleAction = (e: React.MouseEvent, action: (() => void) | undefined) => {
    e.stopPropagation();
    e.preventDefault();
    if (action) {
      action();
    }
    setIsOpen(false);
  };

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        onClick={toggleMenu}
        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-full transition-all cursor-pointer"
        title="More actions"
      >
        <MoreVertical className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl z-50 py-1.5 text-left animate-in fade-in slide-in-from-top-2 duration-100">
          
          {onPlay && (
            <button
              onClick={(e) => handleAction(e, onPlay)}
              className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 text-zinc-400 mr-3" />
              <span>Play Now</span>
            </button>
          )}

          {onAddToQueue && (
            <button
              onClick={(e) => handleAction(e, onAddToQueue)}
              className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-zinc-400 mr-3" />
              <span>Add to Queue</span>
            </button>
          )}

          {onStartRadio && (
            <button
              onClick={(e) => handleAction(e, onStartRadio)}
              className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Repeat className="w-4 h-4 text-blue-500 mr-3" />
              <span>Start Song Radio</span>
            </button>
          )}

          {onMoreLikeThis && (
            <button
              onClick={(e) => handleAction(e, onMoreLikeThis)}
              className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-purple-400 mr-3" />
              <span>More like this</span>
            </button>
          )}

          {onDownload && (
            <button
              onClick={(e) => handleAction(e, onDownload)}
              className={`w-full flex items-center px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                isDownloaded ? 'text-blue-400 font-semibold' : 'text-zinc-200'
              } hover:bg-zinc-800`}
            >
              <Download className={`w-4 h-4 mr-3 ${isDownloaded ? 'text-blue-500' : 'text-zinc-400'}`} />
              <span>{isDownloaded ? 'Cached Offline' : 'Download Offline'}</span>
            </button>
          )}

          {/* Share track link */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              navigator.clipboard.writeText(`https://music.youtube.com/watch?v=${track.videoId}`);
              setIsOpen(false);
            }}
            className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 text-zinc-400 mr-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span>Share</span>
          </button>

          {/* ADD TO PLAYLIST SUBMENU */}
          <div className="border-t border-zinc-800/80 my-1"></div>
          
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                setShowPlaylistSubmenu(!showPlaylistSubmenu);
              }}
              className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <span className="flex items-center">
                <FolderPlus className="w-4 h-4 text-zinc-400 mr-3" />
                <span>Add to Playlist</span>
              </span>
              <span className={`text-[10px] text-zinc-500 transition-transform duration-200 ${showPlaylistSubmenu ? 'rotate-90' : ''}`}>▶</span>
            </button>

            {showPlaylistSubmenu && (
              <div className="bg-zinc-950 border-y border-zinc-800/50 py-1.5 max-h-48 overflow-y-auto animate-in slide-in-from-top-1 duration-150">
                {playlists.length === 0 ? (
                  <div className="px-4 py-2 text-xs text-zinc-500 italic text-center">
                    No playlists created yet.
                  </div>
                ) : (
                  playlists.map(playlist => (
                    <button
                      key={playlist.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onAddToPlaylist(track, playlist.id);
                        setIsOpen(false);
                        setShowPlaylistSubmenu(false);
                      }}
                      className="w-full flex items-center px-6 py-2 text-xs text-zinc-300 hover:bg-zinc-800 transition-colors truncate text-left cursor-pointer font-medium"
                    >
                      <FolderHeart className="w-3.5 h-3.5 text-blue-500 mr-2 shrink-0" />
                      <span className="truncate">{playlist.name}</span>
                    </button>
                  ))
                )}
                <div className="border-t border-zinc-800/40 my-1"></div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (onCreatePlaylistWithTrack) {
                      onCreatePlaylistWithTrack(track);
                    }
                    setIsOpen(false);
                    setShowPlaylistSubmenu(false);
                  }}
                  className="w-full flex items-center px-6 py-2 text-xs text-blue-400 hover:bg-zinc-800 transition-colors font-semibold cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 mr-2 shrink-0" />
                  <span>New Playlist...</span>
                </button>
              </div>
            )}
          </div>

          {onRemoveFromPlaylist && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onRemoveFromPlaylist(track, ''); // active ID will be parsed parent-side
                setIsOpen(false);
              }}
              className="w-full flex items-center px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-red-500 mr-3" />
              <span>Remove from Playlist</span>
            </button>
          )}

          {onRemove && (
            <button
              onClick={(e) => handleAction(e, onRemove)}
              className="w-full flex items-center px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer border-t border-zinc-800/80 mt-1"
            >
              <Trash2 className="w-4 h-4 text-red-500 mr-3" />
              <span>{isQueueRow ? 'Remove from Queue' : 'Remove History'}</span>
            </button>
          )}

        </div>
      )}
    </div>
  );
}
