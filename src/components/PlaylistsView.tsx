import React, { useState, useEffect } from 'react';
import { ListMusic, Plus, Play, Trash2, FolderHeart, ArrowLeft, Loader2, Library, FolderOpen, Calendar, Search } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackList } from './TrackList';

interface PlaylistsViewProps {
  playlists: YTPlaylist[];
  onPlayPlaylist: (playlist: YTPlaylist) => void;
  onCreatePlaylist: (name: string, description?: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRemoveTrackFromPlaylist: (track: YTSong, playlistId: string) => void;
  onPlayTrack: (track: YTSong, index: number) => void;
  onAddToQueue: (track: YTSong) => void;
  onStartRadio?: (track: YTSong) => void;
  downloadedSongs: YTSong[];
  onDownload: (track: YTSong) => void;
  onAddToPlaylist: (track: YTSong, playlistId: string) => void;
  viewPlaylistsMode: 'list' | 'detail';
  setViewPlaylistsMode: (mode: 'list' | 'detail') => void;
}

export function PlaylistsView({
  playlists,
  onPlayPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onPlayTrack,
  onAddToQueue,
  onStartRadio,
  downloadedSongs,
  onDownload,
  onAddToPlaylist,
  viewPlaylistsMode,
  setViewPlaylistsMode,
}: PlaylistsViewProps) {
  const [selectedPlaylist, setSelectedPlaylist] = useState<YTPlaylist | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  
  // Public playlists states
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [publicPlaylists, setPublicPlaylists] = useState<any[]>([]);
  const [isSearchingPublic, setIsSearchingPublic] = useState(false);
  const [isLoadingSongs, setIsLoadingSongs] = useState(false);

  // Search public playlists from YTMusic API
  const handlePublicSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistSearchQuery.trim()) return;
    setIsSearchingPublic(true);
    try {
      const res = await fetch(`/api/search/playlists?q=${encodeURIComponent(playlistSearchQuery.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setPublicPlaylists(data);
      }
    } catch (e) {
      console.error('Failed to search public playlists:', e);
    } finally {
      setIsSearchingPublic(false);
    }
  };

  // Fetch songs of a public YTMusic playlist and open detail
  const handleSelectPublicPlaylist = async (pubPlaylist: any) => {
    setIsLoadingSongs(true);
    setViewPlaylistsMode('detail');
    try {
      const res = await fetch(`/api/playlist/${pubPlaylist.playlistId}/songs`);
      if (res.ok) {
        const videos = await res.json();
        
        // Convert VideoDetailed objects into YTSong structure
        const mappedSongs: YTSong[] = videos.map((v: any) => {
          const artistObj = v.artist ? { name: v.artist.name, browseId: v.artist.artistId || undefined } : { name: 'Unknown Artist' };
          return {
            type: 'SONG',
            videoId: v.videoId,
            name: v.name,
            artist: artistObj,
            duration: v.duration || 0,
            thumbnails: v.thumbnails || []
          };
        });

        setSelectedPlaylist({
          id: pubPlaylist.playlistId,
          name: pubPlaylist.name,
          description: `Global Music Catalog collection by ${pubPlaylist.artist?.name || 'Premium Catalog'}`,
          songs: mappedSongs,
          createdAt: Date.now(),
          isLocal: false,
          thumbnails: pubPlaylist.thumbnails,
          artistName: pubPlaylist.artist?.name || 'Curated'
        });
      }
    } catch (e) {
      console.error('Failed to fetch public playlist songs:', e);
    } finally {
      setIsLoadingSongs(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    onCreatePlaylist(newPlaylistName.trim(), newPlaylistDesc.trim());
    setNewPlaylistName('');
    setNewPlaylistDesc('');
    setShowCreateModal(false);
  };

  const handleOpenPlaylist = (playlist: YTPlaylist) => {
    setSelectedPlaylist(playlist);
    setViewPlaylistsMode('detail');
  };

  const handlePlayFromPlaylist = (track: YTSong, index: number) => {
    if (selectedPlaylist) {
      // Re-map index play to load the playlist's tracks
      onPlayTrack(track, index);
    }
  };

  // Update selectedPlaylist songs reference if changes are made to local playlists
  useEffect(() => {
    if (selectedPlaylist && selectedPlaylist.isLocal) {
      const refreshed = playlists.find(p => p.id === selectedPlaylist.id);
      if (refreshed) {
        setSelectedPlaylist(refreshed);
      } else {
        // Was deleted
        setSelectedPlaylist(null);
        setViewPlaylistsMode('list');
      }
    }
  }, [playlists, selectedPlaylist]);

  const cleanSongTitle = (title: string) => {
    if (!title) return '';
    const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
    return cleaned || title;
  };

  return (
    <div className="flex-1 overflow-y-auto pb-32 px-4 sm:px-6 py-4 select-none">
      <div className="max-w-5xl mx-auto">
        
        {viewPlaylistsMode === 'list' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
            {/* Header banner */}
            <div className="flex items-center justify-between flex-wrap gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-2xl font-black text-white flex items-center tracking-tight">
                  <Library className="w-6 h-6 text-pink-500 mr-2 shrink-0" />
                  My Library
                </h2>
                <p className="text-xs text-zinc-400 mt-1">Manage local playlists and discover/import YouTube public lists.</p>
              </div>
              
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs tracking-tight rounded-xl py-2.5 px-4 cursor-pointer shadow-lg shadow-pink-600/10 active:scale-[0.98] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Local Playlist</span>
              </button>
            </div>

            {/* Create Playlist Modal Popover */}
            {showCreateModal && (
              <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-in fade-in duration-150">
                <form
                  onSubmit={handleCreateSubmit}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
                >
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-pink-500" />
                    New Playlist
                  </h3>
                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Playlist Name"
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-pink-500"
                    />
                    <textarea
                      placeholder="Description (Optional)"
                      value={newPlaylistDesc}
                      onChange={(e) => setNewPlaylistDesc(e.target.value)}
                      rows={3}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none"
                    />
                  </div>
                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1 bg-zinc-800 hover:bg-zinc-750 text-white font-semibold py-2.5 rounded-xl transition text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-bold py-2.5 rounded-xl transition text-xs cursor-pointer"
                    >
                      Create
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Grid of Local Custom Playlists */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase">Local Playlists</h3>
              {playlists.length === 0 ? (
                <div className="bg-zinc-900/30 border border-zinc-900 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                  <FolderHeart className="w-10 h-10 text-zinc-700 mb-3" />
                  <p className="text-zinc-400 text-sm font-medium">You haven't created any playlists yet.</p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="text-pink-400 hover:text-pink-300 font-semibold text-xs mt-2 hover:underline cursor-pointer"
                  >
                    Click here to create your first playlist
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {playlists.map((playlist) => {
                    const firstImage = playlist.songs[0]?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
                    return (
                      <div
                        key={playlist.id}
                        onClick={() => handleOpenPlaylist(playlist)}
                        className="group bg-zinc-900/60 hover:bg-zinc-850/80 border border-zinc-850 rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-pink-500/20 shadow-md hover:shadow-pink-500/2 transition-all duration-300 relative overflow-hidden"
                      >
                        <img
                          src={firstImage}
                          alt={playlist.name}
                          className="w-16 h-16 object-cover rounded-xl shadow group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-white text-sm font-bold truncate group-hover:text-pink-450 transition-colors">{playlist.name}</h4>
                          <p className="text-zinc-500 text-xs truncate mt-0.5">{playlist.songs.length} {playlist.songs.length === 1 ? 'song' : 'songs'}</p>
                          {playlist.description && (
                            <p className="text-zinc-400 text-[10px] truncate mt-1">{playlist.description}</p>
                          )}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePlaylist(playlist.id);
                          }}
                          className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-all cursor-pointer"
                          title="Delete Playlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Discover Public Playlists from YouTube section */}
            <div className="space-y-4 pt-6 mt-8 border-t border-zinc-800/80">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-white mb-0.5 flex items-center gap-1.5"><Search className="w-4 h-4 text-pink-500" /> Discover Global Playlists</h3>
                <p className="text-xs text-zinc-400 mt-1">Explore our vast premium network of curated playlists globally.</p>
              </div>

              <form onSubmit={handlePublicSearch} className="flex gap-2 max-w-lg">
                <input
                  type="text"
                  required
                  placeholder="e.g. Hits, Rock Classics, Coding, Lofi..."
                  value={playlistSearchQuery}
                  onChange={(e) => setPlaylistSearchQuery(e.target.value)}
                  className="flex-1 bg-zinc-950/80 border border-zinc-800/80 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-pink-500 placeholder-zinc-500 shadow-inner hover:border-zinc-700/80 transition-colors"
                />
                <button
                  type="submit"
                  disabled={isSearchingPublic}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold p-3 rounded-xl cursor-pointer shrink-0 border border-zinc-700 transition-colors"
                >
                  {isSearchingPublic ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                </button>
              </form>

              {publicPlaylists.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {publicPlaylists.map((pub, idx) => {
                    const pubThumbnail = pub.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
                    return (
                      <div
                        key={`${pub.playlistId}-${idx}`}
                        className="group bg-zinc-900/40 hover:bg-zinc-800/80 border border-zinc-800/60 rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-pink-500/20 shadow-sm hover:shadow-pink-500/5 transition-all duration-300"
                        onClick={() => handleSelectPublicPlaylist(pub)}
                      >
                        <img
                          src={pubThumbnail}
                          alt={pub.name}
                          className="w-16 h-16 object-cover rounded-xl shadow border border-zinc-800/40"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[9px] bg-pink-500/10 text-pink-400 border border-pink-500/15 font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded-md">Global Mix</span>
                          <h4 className="text-white text-sm font-bold truncate mt-1.5 px-0.5 block hover:text-pink-400 transition-colors">{pub.name}</h4>
                          <p className="text-zinc-400 text-xs truncate mt-0.5 px-0.5">By {pub.artist?.name || 'Curated'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        ) : (
          /* PLAYLIST VIEW MODE: DETAIL VIEW */
          <div className="space-y-6 animate-in fade-in zoom-in-99 duration-200">
            {/* Back button */}
            <button
              onClick={() => setViewPlaylistsMode('list')}
              className="flex items-center gap-2 text-zinc-400 hover:text-white font-bold text-xs tracking-tight py-2 px-3.5 bg-zinc-900 border border-zinc-850 rounded-xl cursor-pointer transition active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Library</span>
            </button>

            {isLoadingSongs ? (
              <div className="flex flex-col items-center justify-center p-32 space-y-3">
                <Loader2 className="w-8 h-8 text-pink-500 animate-spin" />
                <p className="text-xs text-zinc-400 font-medium">Loading tracks from Global Music Catalog...</p>
              </div>
            ) : selectedPlaylist ? (
              <div className="space-y-6">
                
                {/* Hero Card block */}
                <div className="bg-zinc-900/80 border border-zinc-850 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start relative overflow-hidden shadow-2xl">
                  {/* Subtle decorative glow */}
                  <div className="absolute top-0 right-0 w-48 h-48 bg-pink-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                  
                  <img
                    src={selectedPlaylist.songs?.[0]?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'}
                    alt={selectedPlaylist.name}
                    className="w-40 h-40 sm:w-48 sm:h-48 object-cover rounded-2xl shadow-2xl shadow-black/80"
                  />
                  <div className="flex-1 flex flex-col justify-end text-center md:text-left min-w-0 mt-2">
                    <span className="text-[10px] font-bold text-pink-500 uppercase tracking-widest block bg-pink-500/10 border border-pink-500/15 py-0.5 px-2 rounded-full self-center md:self-start mb-2.5 shadow-sm">
                      {selectedPlaylist.isLocal ? 'Personal Collection' : 'Global Playlist Catalog'}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight line-clamp-2">{selectedPlaylist.name}</h1>
                    
                    {selectedPlaylist.description && (
                      <p className="text-zinc-400 text-xs sm:text-sm mt-2 line-clamp-3 leading-relaxed font-normal">{selectedPlaylist.description}</p>
                    )}
                    
                    <div className="flex items-center justify-center md:justify-start gap-4 text-xs font-mono text-zinc-500 mt-4 flex-wrap">
                      <span className="flex items-center"><Calendar className="w-3.5 h-3.5 mr-1" /> {new Date(selectedPlaylist.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>{selectedPlaylist.songs.length} {selectedPlaylist.songs.length === 1 ? 'song' : 'songs'}</span>
                    </div>

                    {/* Big Action Bar */}
                    <div className="flex items-center justify-center md:justify-start gap-3 mt-6 flex-wrap">
                      {selectedPlaylist.songs.length > 0 ? (
                        <button
                          onClick={() => onPlayPlaylist(selectedPlaylist)}
                          className="flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-sm rounded-xl py-3 px-6 cursor-pointer shadow-lg shadow-pink-600/15 active:scale-[0.98] transition-all"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          <span>Play Playlist</span>
                        </button>
                      ) : (
                        <div className="text-xs text-zinc-500 italic">Add some tracks using the three-dots menu on any song!</div>
                      )}
                      
                      {selectedPlaylist.isLocal && (
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this playlist?')) {
                              onDeletePlaylist(selectedPlaylist.id);
                            }
                          }}
                          className="flex items-center gap-1.5 p-3 text-red-400 hover:text-red-300 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/25 rounded-xl cursor-pointer"
                          title="Delete Playlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Playlist Tracks list */}
                <div className="bg-zinc-950 rounded-2xl border border-zinc-900 overflow-hidden">
                  <TrackList
                    tracks={selectedPlaylist.songs}
                    currentTrackId={undefined}
                    onPlay={handlePlayFromPlaylist}
                    onAddToQueue={onAddToQueue}
                    onStartRadio={onStartRadio}
                    onRemove={selectedPlaylist.isLocal ? (track) => onRemoveTrackFromPlaylist(track, selectedPlaylist.id) : undefined}
                    downloadedIds={downloadedSongs.map(s => s.videoId)}
                    onDownload={onDownload}
                    playlists={playlists}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                </div>

              </div>
            ) : (
              <div className="text-center p-12 text-zinc-500">Playlist not found.</div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
