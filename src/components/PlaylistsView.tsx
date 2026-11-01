import React, { useState } from 'react';
import { Plus, Play, Share2, Trash2, Music, ChevronLeft } from 'lucide-react';
import QueueList from './QueueList';

interface PlaylistsViewProps {
  playlists: any[];
  onCreatePlaylist: (name: string) => void;
  onSelectPlaylist: (playlist: any) => void;
  onSharePlaylist: (playlist: any) => void;
  onDeletePlaylist: (id: string) => void;
  currentTrack?: any;
  isPlaying?: boolean;
  onPlayTrack?: (track: any, customQueue?: any[]) => void;
  onRemoveTrackFromPlaylist?: (playlistId: string, trackIndex: number) => void;
}

export default function PlaylistsView({
  playlists,
  onCreatePlaylist,
  onSelectPlaylist,
  onSharePlaylist,
  onDeletePlaylist,
  currentTrack,
  isPlaying = false,
  onPlayTrack,
  onRemoveTrackFromPlaylist
}: PlaylistsViewProps) {
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPlaylistName.trim()) {
      onCreatePlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
    }
  };

  const activePlaylist = playlists.find(p => p.id === selectedPlaylistId);

  if (activePlaylist) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => setSelectedPlaylistId(null)}
          className="flex items-center space-x-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-xs font-mono uppercase tracking-wider"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to All Playlists</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-[var(--surface-raised)] p-6 rounded-2xl border border-[var(--border-subtle)] shadow-sm">
          <div className="flex items-center space-x-5">
            <div className="w-20 h-20 bg-[var(--accent)]/15 border border-[var(--accent)]/30 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
              <Music className="w-9 h-9 text-[var(--accent)]" />
            </div>
            <div>
              <p className="text-[10px] font-mono text-[var(--accent)] uppercase tracking-widest mb-1 font-semibold">
                Personal Mixtape
              </p>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-1">{activePlaylist.name}</h2>
              <p className="text-xs text-[var(--text-secondary)] font-mono">
                {activePlaylist.tracks.length}{' '}
                {activePlaylist.tracks.length === 1 ? 'track' : 'tracks'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            {activePlaylist.tracks.length > 0 && (
              <button
                onClick={() => onSelectPlaylist(activePlaylist)}
                className="flex items-center space-x-2 px-5 py-2.5 bg-[var(--accent)] hover:opacity-90 text-white font-semibold rounded-xl transition-colors text-xs shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Whole Thing</span>
              </button>
            )}
            <button
              onClick={() => onSharePlaylist(activePlaylist)}
              className="p-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-elevated)] rounded-xl border border-[var(--border-subtle)] transition-colors"
              title="Brag About This Playlist"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-6">
          <QueueList
            queue={activePlaylist.tracks}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayTrack={track =>
              onPlayTrack && onPlayTrack(track, activePlaylist.tracks)
            }
            onRemoveFromQueue={index =>
              onRemoveTrackFromPlaylist &&
              onRemoveTrackFromPlaylist(activePlaylist.id, index)
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="flex space-x-3">
        <input
          type="text"
          value={newPlaylistName}
          onChange={e => setNewPlaylistName(e.target.value)}
          placeholder="Name your new masterpiece (e.g., 'Main Character Delusion')..."
          className="flex-1 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={!newPlaylistName.trim()}
          className="px-5 py-2.5 bg-[var(--accent)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create</span>
        </button>
      </form>

      {playlists.length === 0 ? (
        <div className="text-center py-16 text-[var(--text-secondary)] bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-subtle)] p-6">
          <Music className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">Zero Playlists Found</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Make one above—your currently playing song will automatically hop in as track #1.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map(playlist => (
            <div
              key={playlist.id}
              onClick={() => setSelectedPlaylistId(playlist.id)}
              className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-4 hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)]/40 transition-all group flex flex-col justify-between cursor-pointer shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
                    <Music className="w-5 h-5" />
                  </div>
                  <div
                    className="flex space-x-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    onClick={e => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onSharePlaylist(playlist)}
                      className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--surface-base)] transition-colors"
                      title="Share Playlist"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeletePlaylist(playlist.id)}
                      className="p-2 text-[var(--text-secondary)] hover:text-red-500 rounded-lg hover:bg-[var(--surface-base)] transition-colors"
                      title="Delete Playlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] mb-0.5 truncate group-hover:text-[var(--accent)] transition-colors">
                  {playlist.name}
                </h3>
                <p className="text-xs font-mono text-[var(--text-secondary)] mb-4">
                  {playlist.tracks.length}{' '}
                  {playlist.tracks.length === 1 ? 'track' : 'tracks'}
                </p>
              </div>

              <button
                onClick={e => {
                  e.stopPropagation();
                  onSelectPlaylist(playlist);
                }}
                disabled={playlist.tracks.length === 0}
                className="w-full py-2 bg-[var(--surface-base)] hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-white border border-[var(--border-subtle)] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Playlist</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
