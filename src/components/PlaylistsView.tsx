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
  onMoreLikeThis?: (track: YTSong) => void;
  downloadedSongs: YTSong[];
  onDownload: (track: YTSong) => void;
  onAddToPlaylist: (track: YTSong, playlistId: string) => void;
  viewPlaylistsMode: 'list' | 'detail';
  setViewPlaylistsMode: (mode: 'list' | 'detail') => void;
  onImportPlaylist?: (playlist: YTPlaylist) => void;
  onAlbumClick?: (id: string) => void;
  onArtistClick?: (id: string) => void;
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
  onMoreLikeThis,
  downloadedSongs,
  onDownload,
  onAddToPlaylist,
  viewPlaylistsMode,
  setViewPlaylistsMode,
  onImportPlaylist,
  onAlbumClick,
  onArtistClick,
}: PlaylistsViewProps) {
  const [selectedPlaylist, setSelectedPlaylist] = useState<YTPlaylist | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [hasJustImported, setHasJustImported] = useState(false);

  useEffect(() => {
    setHasJustImported(false);
  }, [selectedPlaylist?.id]);
  
  // Public playlists states
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [publicPlaylists, setPublicPlaylists] = useState<any[]>([]);
  const [isSearchingPublic, setIsSearchingPublic] = useState(false);
  const [isLoadingSongs, setIsLoadingSongs] = useState(false);
  
  const [savedAlbums, setSavedAlbums] = useState<any[]>([]);
  const [followedArtists, setFollowedArtists] = useState<any[]>([]);

  useEffect(() => {
    const refreshData = () => {
      setSavedAlbums(JSON.parse(localStorage.getItem('savedAlbums') || '[]'));
      setFollowedArtists(JSON.parse(localStorage.getItem('followedArtists') || '[]'));
    };
    refreshData();
    window.addEventListener('savedAlbumsUpdated', refreshData);
    window.addEventListener('followedArtistsUpdated', refreshData);
    return () => {
      window.removeEventListener('savedAlbumsUpdated', refreshData);
      window.removeEventListener('followedArtistsUpdated', refreshData);
    };
  }, []);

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
                  <Library className="w-6 h-6 text-blue-500 mr-2 shrink-0" />
                  My Library
                </h2>
                <p className="text-xs text-zinc-400 mt-1">Manage local playlists and discover collections.</p>
              </div>
              
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent)] hover:-translate-y-px text-white font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm-tone active:-translate-y-0 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Create Local Playlist</span>
              </button>
            </div>

            {/* Create Playlist Modal Popover */}
            {showCreateModal && (
              <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
                <form
                  onSubmit={handleCreateSubmit}
                  className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 transform scale-100 opacity-100" style={{ animation: 'modalSpring 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}
                >
                  <h3 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-[var(--accent)]" />
                    New Playlist
                  </h3>
                  <div className="space-y-4 mt-2">
                    <input
                      type="text"
                      required
                      placeholder="Playlist Name"
                      value={newPlaylistName}
                      onChange={(e) => setNewPlaylistName(e.target.value)}
                      className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring shadow-sm"
                    />
                    <textarea
                      placeholder="Description (Optional)"
                      value={newPlaylistDesc}
                      onChange={(e) => setNewPlaylistDesc(e.target.value)}
                      rows={3}
                      className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring resize-none shadow-sm"
                    />
                  </div>
                  <div className="flex gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1 bg-[var(--surface-elevated)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm hover:border-[var(--border-str)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-[var(--accent)] hover:bg-[var(--accent)] text-white font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm-tone hover:-translate-y-px"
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
                    className="text-blue-400 hover:text-blue-300 font-semibold text-xs mt-2 hover:underline cursor-pointer"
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
                        className="group bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-800 rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-blue-500/20 shadow-md hover:shadow-blue-500/2 transition-all duration-300 relative overflow-hidden"
                      >
                        <img
                          src={firstImage}
                          alt={playlist.name}
                          className="w-16 h-16 object-cover rounded-xl shadow group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-white text-sm font-bold truncate group-hover:text-blue-400 transition-colors">{playlist.name}</h4>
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

            {/* Saved Albums */}
            {savedAlbums && savedAlbums.length > 0 && (
               <div className="pt-8 border-t border-zinc-900 space-y-4">
                 <h3 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase">Saved Albums</h3>
                 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                   {savedAlbums.map((album) => (
                     <div
                        key={album.id}
                        onClick={() => onAlbumClick && onAlbumClick(album.id)}
                        className="cursor-pointer group flex flex-col gap-2"
                     >
                        <div className="aspect-square bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 shadow-md group-hover:border-blue-500/50 transition-colors">
                           <img src={album.thumbnails?.[1]?.url || album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} alt={album.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <div className="px-1">
                           <h4 className="text-white text-xs sm:text-sm font-bold truncate group-hover:text-blue-400 transition-colors">{album.title}</h4>
                           <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold mt-0.5 block">Album</span>
                        </div>
                     </div>
                   ))}
                 </div>
               </div>
            )}

            {/* Followed Artists */}
            {followedArtists && followedArtists.length > 0 && (
               <div className="pt-8 border-t border-zinc-900 space-y-4">
                 <h3 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase">Followed Artists</h3>
                 <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
                   {followedArtists.map((art) => (
                     <div
                        key={art.id}
                        onClick={() => onArtistClick && onArtistClick(art.id)}
                        className="cursor-pointer group flex flex-col items-center gap-3 w-28 sm:w-32 shrink-0 text-center"
                     >
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border border-[var(--border-subtle)] shadow-sm-tone group-hover:border-[var(--accent)] transition-colors">
                           <img src={art.thumbnails?.[1]?.url || art.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} alt={art.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <div className="px-1">
                           <h4 className="text-[var(--text-primary)] text-xs sm:text-sm font-bold truncate group-hover:text-[var(--accent)] transition-colors">{art.name}</h4>
                        </div>
                     </div>
                   ))}
                 </div>
               </div>
            )}

            {/* Discover Public Playlists from YouTube/Catalog section */}
            <div className="pt-8 border-t border-zinc-900 space-y-4">
              <div>
                <h3 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase flex items-center gap-2">
                  <Search className="w-4 h-4 text-blue-500" />
                  Explore Global Playlist Catalog
                </h3>
                <p className="text-[11px] text-zinc-400 mt-1">Search millions of public playlists from the global music catalog curated by curators and users.</p>
              </div>

              <form onSubmit={handlePublicSearch} className="flex gap-2 max-w-xl">
                <input
                  type="text"
                  placeholder="E.g., acoustic morning, synthwave chill, jazz study..."
                  value={playlistSearchQuery}
                  onChange={(e) => setPlaylistSearchQuery(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all font-medium"
                />
                <button
                  type="submit"
                  disabled={isSearchingPublic}
                  className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs px-4 rounded-xl transition cursor-pointer shrink-0"
                >
                  {isSearchingPublic ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Search Catalog</span>
                </button>
              </form>

              {publicPlaylists.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                  {publicPlaylists.map((pubPlaylist, idx) => {
                    const fallbackImg = pubPlaylist.thumbnails?.[1]?.url || pubPlaylist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
                    return (
                      <div
                        key={`${pubPlaylist.playlistId}-${idx}`}
                        onClick={() => handleSelectPublicPlaylist(pubPlaylist)}
                        className="group bg-zinc-900/40 hover:bg-zinc-800/60 border border-zinc-800 rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-blue-500/20 shadow-sm hover:shadow-blue-500/1 transition-all duration-300 text-left"
                      >
                        <img
                          src={fallbackImg}
                          alt={pubPlaylist.name}
                          className="w-13 h-13 object-cover rounded-xl shadow group-hover:scale-105 transition-transform duration-300 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-white text-xs sm:text-sm font-bold truncate group-hover:text-blue-400 transition-colors">{pubPlaylist.name}</h4>
                          <p className="text-zinc-500 text-[10px] sm:text-xs truncate font-medium mt-0.5">By {pubPlaylist.artist?.name || 'Curators'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                playlistSearchQuery && !isSearchingPublic && (
                  <p className="text-xs text-zinc-500 italic">No search results shown. Try entering other terms above.</p>
                )
              )}
            </div>

          </div>
        ) : (
          /* PLAYLIST VIEW MODE: DETAIL VIEW */
          <div className="space-y-6 animate-in fade-in zoom-in-99 duration-200">
            {/* Back button */}
            <button
              onClick={() => setViewPlaylistsMode('list')}
              className="flex items-center gap-2 text-zinc-400 hover:text-white font-bold text-xs tracking-tight py-2 px-3.5 bg-zinc-900 border border-zinc-800 rounded-xl cursor-pointer transition active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Library</span>
            </button>

            {isLoadingSongs ? (
              <div className="flex flex-col items-center justify-center p-32 space-y-3">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                <p className="text-xs text-zinc-400 font-medium">Loading tracks from Global Music Catalog...</p>
              </div>
            ) : selectedPlaylist ? (
              <div className="space-y-6">
                
                {/* Hero Card block */}
                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start relative overflow-hidden shadow-2xl">
                  {/* Subtle decorative glow */}
                  <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                  
                  <img
                    src={selectedPlaylist.songs?.[0]?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'}
                    alt={selectedPlaylist.name}
                    className="w-40 h-40 sm:w-48 sm:h-48 object-cover rounded-2xl shadow-2xl shadow-black/80"
                  />
                  <div className="flex-1 flex flex-col justify-end text-center md:text-left min-w-0 mt-2">
                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest block bg-blue-500/10 border border-blue-500/15 py-0.5 px-2 rounded-full self-center md:self-start mb-2.5 shadow-sm">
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
                          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm rounded-xl py-3 px-6 cursor-pointer shadow-lg shadow-blue-600/15 active:scale-[0.98] transition-all"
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

                      {!selectedPlaylist.isLocal && onImportPlaylist && selectedPlaylist.songs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onImportPlaylist(selectedPlaylist);
                            setHasJustImported(true);
                          }}
                          disabled={hasJustImported}
                          className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-xs select-none cursor-pointer border transition-all active:scale-[0.98] ${
                            hasJustImported
                              ? 'bg-emerald-600/10 border-emerald-500/35 text-emerald-400 cursor-default'
                              : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-blue-400 hover:text-blue-300'
                          }`}
                        >
                          <FolderHeart className="w-4 h-4 shrink-0" />
                          <span>{hasJustImported ? 'Imported to Library' : 'Import to My Playlists'}</span>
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
                    onMoreLikeThis={onMoreLikeThis}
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
