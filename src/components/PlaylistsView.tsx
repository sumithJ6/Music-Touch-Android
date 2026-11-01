import React, { useState } from 'react';
import { Plus, Play, Share2, Trash2, Music, ChevronLeft, Heart, Sparkles, Loader2 } from 'lucide-react';
import QueueList from './QueueList';
import { getApiUrl } from '../config';
import { normalizeTrack } from '../services/storage';

interface PlaylistsViewProps {
  playlists: any[];
  likedSongs?: any[];
  onToggleLike?: (track: any) => void;
  onCreatePlaylist: (name: string) => void;
  onCreatePlaylistWithTracks?: (name: string, tracks: any[]) => any;
  onSelectPlaylist: (playlist: any) => void;
  onSharePlaylist: (playlist: any) => void;
  onDeletePlaylist: (id: string) => void;
  currentTrack?: any;
  isPlaying?: boolean;
  onPlayTrack?: (track: any, customQueue?: any[]) => void;
  onRemoveTrackFromPlaylist?: (playlistId: string, trackIndex: number) => void;
}

const LIKED_PLAYLIST_ID = '__liked_songs_playlist__';

const MOOD_SUGGESTIONS = [
  'Driving at 2AM pretending I am in a movie',
  'Main character walking through an airport',
  'Rainy Sunday coffee & zero responsibilities',
  'Villain arc workout session',
  'Late night rooftop indie vibes'
];

export default function PlaylistsView({
  playlists,
  likedSongs = [],
  onToggleLike,
  onCreatePlaylist,
  onCreatePlaylistWithTracks,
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
  const [vibePrompt, setVibePrompt] = useState('');
  const [buildingVibe, setBuildingVibe] = useState(false);

  const likedSongsPlaylist = {
    id: LIKED_PLAYLIST_ID,
    name: 'Songs You Actually Liked',
    isLikedCollection: true,
    tracks: likedSongs
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPlaylistName.trim()) {
      onCreatePlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
    }
  };

  const handleBuildVibePlaylist = async (customMood?: string) => {
    const moodText = (customMood ?? vibePrompt).trim();
    if (!moodText || buildingVibe) return;

    setBuildingVibe(true);
    try {
      const res = await fetch(
        getApiUrl(`/api/ytmusic/ai-playlist?q=${encodeURIComponent(moodText)}`)
      );
      if (res.ok) {
        const data = await res.json();
        const rawTracks = Array.isArray(data?.tracks)
          ? data.tracks
          : Array.isArray(data?.songs)
          ? data.songs
          : [];
        const cleanTracks = rawTracks.map(normalizeTrack).filter(Boolean);
        if (cleanTracks.length > 0 && onCreatePlaylistWithTracks) {
          const formattedTitle =
            moodText.length > 42
              ? `${moodText.slice(0, 40).trim()}...`
              : moodText.charAt(0).toUpperCase() + moodText.slice(1);
          const created = onCreatePlaylistWithTracks(formattedTitle, cleanTracks);
          setVibePrompt('');
          if (created && created.id) {
            setSelectedPlaylistId(created.id);
          }
        }
      }
    } catch {
      // Ignore network failure gracefully
    } finally {
      setBuildingVibe(false);
    }
  };

  const activePlaylist =
    selectedPlaylistId === LIKED_PLAYLIST_ID
      ? likedSongsPlaylist
      : playlists.find(p => p.id === selectedPlaylistId);

  if (activePlaylist) {
    const isLikedCollection = Boolean(activePlaylist.isLikedCollection);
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
            <div className="w-20 h-20 bg-[var(--accent)]/15 border border-[var(--accent)]/30 rounded-2xl flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
              {activePlaylist.tracks[0]?.artworkUrl ? (
                <img
                  src={activePlaylist.tracks[0].artworkUrl}
                  alt={activePlaylist.name}
                  className="w-full h-full object-cover"
                />
              ) : isLikedCollection ? (
                <Heart className="w-9 h-9 text-[var(--accent)] fill-current" />
              ) : (
                <Music className="w-9 h-9 text-[var(--accent)]" />
              )}
            </div>
            <div>
              <p className="text-[10px] font-mono text-[var(--accent)] uppercase tracking-widest mb-1 font-semibold">
                {isLikedCollection ? 'Permanent Collection' : 'Personal Mixtape'}
              </p>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-1">
                {activePlaylist.name}
              </h2>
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
            onRemoveFromQueue={index => {
              if (isLikedCollection) {
                const target = activePlaylist.tracks[index];
                if (target && onToggleLike) onToggleLike(target);
              } else if (onRemoveTrackFromPlaylist) {
                onRemoveTrackFromPlaylist(activePlaylist.id, index);
              }
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Custom Mood / Vibe Mixtape Builder (No mention of AI) */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-sm space-y-3.5">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Instant Mixtape From Any Mood
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Too lazy to pick songs one by one? Describe a hyper-specific situation and we'll assemble a full playlist for you.
            </p>
          </div>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            handleBuildVibePlaylist();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={vibePrompt}
            onChange={e => setVibePrompt(e.target.value)}
            placeholder="Describe a vibe (e.g., 'Driving at 2AM pretending I'm in a movie')..."
            className="flex-1 bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={!vibePrompt.trim() || buildingVibe}
            className="px-5 py-2.5 bg-[var(--accent)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-sm shrink-0"
          >
            {buildingVibe ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Digging Through Crates...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Assemble Mixtape</span>
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mr-1">
            Quick ideas:
          </span>
          {MOOD_SUGGESTIONS.map((mood, idx) => (
            <button
              key={idx}
              type="button"
              disabled={buildingVibe}
              onClick={() => {
                setVibePrompt(mood);
                handleBuildVibePlaylist(mood);
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--accent)]/15 text-[var(--text-secondary)] hover:text-[var(--accent)] border border-[var(--border-subtle)] transition-colors"
            >
              {mood}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Playlist Creation */}
      <form onSubmit={handleCreate} className="flex space-x-3">
        <input
          type="text"
          value={newPlaylistName}
          onChange={e => setNewPlaylistName(e.target.value)}
          placeholder="Or name a blank playlist (e.g., 'Main Character Delusion')..."
          className="flex-1 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={!newPlaylistName.trim()}
          className="px-5 py-2.5 bg-[var(--surface-raised)] hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-white border border-[var(--border-subtle)] text-xs font-semibold rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Create Empty</span>
        </button>
      </form>

      {/* Playlists Grid (Pinned Liked Songs Playlist + User Playlists) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Built-in Liked Songs Playlist Card */}
        <div
          onClick={() => setSelectedPlaylistId(LIKED_PLAYLIST_ID)}
          className="bg-[var(--surface-raised)] border border-[var(--accent)]/30 rounded-2xl p-4 hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)] transition-all group flex flex-col justify-between cursor-pointer shadow-sm relative overflow-hidden"
        >
          <div>
            <div className="flex items-start justify-between mb-3">
              <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
                <Heart className="w-5 h-5 fill-current" />
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[10px] font-mono uppercase tracking-wider font-semibold">
                Pinned Playlist
              </span>
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)] mb-0.5 truncate group-hover:text-[var(--accent)] transition-colors">
              Songs You Actually Liked
            </h3>
            <p className="text-xs font-mono text-[var(--text-secondary)] mb-4">
              {likedSongs.length} {likedSongs.length === 1 ? 'track' : 'tracks'} that survived your skip button
            </p>
          </div>

          <button
            onClick={e => {
              e.stopPropagation();
              if (likedSongs.length > 0) {
                onSelectPlaylist(likedSongsPlaylist);
              } else {
                setSelectedPlaylistId(LIKED_PLAYLIST_ID);
              }
            }}
            disabled={likedSongs.length === 0}
            className="w-full py-2 bg-[var(--accent)] hover:opacity-90 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center space-x-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play Liked Songs</span>
          </button>
        </div>

        {/* User & Saved Playlists */}
        {playlists.map(playlist => (
          <div
            key={playlist.id}
            onClick={() => setSelectedPlaylistId(playlist.id)}
            className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-4 hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)]/40 transition-all group flex flex-col justify-between cursor-pointer shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)] overflow-hidden">
                  {playlist.tracks?.[0]?.artworkUrl ? (
                    <img
                      src={playlist.tracks[0].artworkUrl}
                      alt={playlist.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Music className="w-5 h-5" />
                  )}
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
    </div>
  );
}
