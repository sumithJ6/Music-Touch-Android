import React, { useState, useEffect } from 'react';
import { LoadingState } from './LoadingState';
import { ListMusic, Plus, Play, Trash2, FolderHeart, ArrowLeft, Loader2, Library, FolderOpen, Calendar, Search, Sparkles, History, Download } from 'lucide-react';
import { YTSong, YTPlaylist } from '../types';
import { TrackList } from './TrackList';

interface PlaylistsViewProps {
 onOpenHistory?: () => void;
 onOpenRadio?: () => void;
 playlists: YTPlaylist[];
 onPlayPlaylist: (playlist: YTPlaylist) => void;
 onCreatePlaylist: (name: string, description?: string) => void;
  onCreatePlaylistWithTracks?: (name: string, description: string | undefined, tracks: YTSong[]) => void;
 onDeletePlaylist: (id: string) => void;
  onUpdatePlaylist?: (id: string, updates: Partial<YTPlaylist>) => void;
 onRemoveTrackFromPlaylist: (track: YTSong, playlistId: string) => void;
 onPlayTrack: (track: YTSong, index: number, tracksContext?: YTSong[]) => void;
 onAddToQueue: (track: YTSong) => void;
 onStartRadio?: (track: YTSong) => void;
 onMoreLikeThis?: (track: YTSong) => void;
 onAddToPlaylist: (track: YTSong, playlistId: string) => void;
 viewPlaylistsMode: 'list' | 'detail';
 setViewPlaylistsMode: (mode: 'list' | 'detail') => void;
 onImportPlaylist?: (playlist: YTPlaylist) => void;
 onAlbumClick?: (id: string, title?: string, artist?: string) => void;
 onArtistClick?: (id: string) => void;
  setViewMode?: (mode: string) => void;
}

export function PlaylistsView({
 onOpenHistory,
 onOpenRadio,
 playlists,
 onPlayPlaylist,
 onCreatePlaylist,
  onCreatePlaylistWithTracks,
 onDeletePlaylist,
  onUpdatePlaylist,
 onRemoveTrackFromPlaylist,
 onPlayTrack,
 onAddToQueue,
 onStartRadio,
 onMoreLikeThis,
 
 onAddToPlaylist,
 viewPlaylistsMode,
 setViewPlaylistsMode,
 onImportPlaylist,
 onAlbumClick,
  onArtistClick,
  setViewMode,
}: PlaylistsViewProps) {
 const [selectedPlaylist, setSelectedPlaylist] = useState<YTPlaylist | null>(null);
 const [showCreateModal, setShowCreateModal] = useState(false);
 const [isEditing, setIsEditing] = useState(false);
 const [newPlaylistName, setNewPlaylistName] = useState('');
 const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
 const [hasJustImported, setHasJustImported] = useState(false);

  const [showAIModal, setShowAIModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const handleCreateAIPlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isGeneratingAI) return;
    
    setIsGeneratingAI(true);
    try {
      let customAi: any = undefined;
      try {
        const savedAi = localStorage.getItem('userAiConfig');
        if (savedAi) customAi = JSON.parse(savedAi);
      } catch {}

      const res = await fetch('/api/ytmusic/ai-playlist', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt, customAi })
      });
      if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) {
        throw new Error("Failed to generate AI playlist");
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate AI playlist");
      }
      if (data.songs && data.songs.length > 0 && onCreatePlaylistWithTracks) {
         onCreatePlaylistWithTracks(`${aiPrompt.slice(0, 20)}...`, "Custom Mix", data.songs);
         setAiPrompt('');
         setShowAIModal(false);
      } else {
        alert("No tracks found for that vibe. Try another description!");
      }
    } catch(err: any) {
      console.error(err);
      alert(err.message || "Failed to generate AI Playlist");
    } finally {
      setIsGeneratingAI(false);
    }
  };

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
 if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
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
 if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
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
 description:`Global Music Catalog collection by ${pubPlaylist.artist?.name || 'Premium Catalog'}`,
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

 
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPlaylistName, setEditPlaylistName] = useState('');
  const [editPlaylistDesc, setEditPlaylistDesc] = useState('');

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlaylist || !onUpdatePlaylist) return;
    const name = editPlaylistName.trim();
    if (name) {
      const desc = editPlaylistDesc.trim();
      const updated = { ...selectedPlaylist, name, description: desc };
      setSelectedPlaylist(updated);
      onUpdatePlaylist(updated.id, { name, description: desc });
      setShowEditModal(false);
    }
  };

  const openEditModal = () => {
    if (selectedPlaylist) {
      setEditPlaylistName(selectedPlaylist.name);
      setEditPlaylistDesc(selectedPlaylist.description || '');
      setShowEditModal(true);
    }
  };

  const handleOpenPlaylist = (playlist: YTPlaylist) => {
    setSelectedPlaylist(playlist);
    setViewPlaylistsMode('detail');
    setIsEditing(false);
  };

 
  
  const handleReorder = (oldIndex: number, newIndex: number) => {
    if (!selectedPlaylist || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const [removed] = newSongs.splice(oldIndex, 1);
    newSongs.splice(newIndex, 0, removed);
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };

  const handleMoveUp = (track: YTSong, index: number) => {
    if (!selectedPlaylist || index === 0 || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const temp = newSongs[index - 1];
    newSongs[index - 1] = newSongs[index];
    newSongs[index] = temp;
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };


  const handleMoveDown = (track: YTSong, index: number) => {
    if (!selectedPlaylist || index === selectedPlaylist.songs.length - 1 || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const temp = newSongs[index + 1];
    newSongs[index + 1] = newSongs[index];
    newSongs[index] = temp;
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };

  const handlePlayFromPlaylist = (track: YTSong, index: number) => {
 if (selectedPlaylist) {
 // Re-map index play to load the playlist's tracks
 onPlayTrack(track, index, selectedPlaylist.songs);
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
  let cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq|restored|high definition|4k|feat|ft\.)[\)\]]\s*/gi, '');
  cleaned = cleaned.replace(/\s*-\s*(?:remastered|remaster|live|official|restored|hd).*/gi, '');
  cleaned = cleaned.replace(/\s+(remastered( \d{4})?|restored|hd|hq|4k)$/gi, '');
  return cleaned.trim() || title;
 };

 return (
 <div className="flex-1 overflow-y-auto pb-32 px-4 sm:px-6 py-4 select-none">
 <div className="max-w-5xl mx-auto">
 
 {viewPlaylistsMode === 'list' ? (
 <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
 {/* Header banner */}
 <div className="flex items-center justify-between flex-wrap gap-4 border-b border-[var(--border-str)] pb-4">
 <div>
 <h2 className="text-2xl font-black text-[var(--text-primary)] flex items-center tracking-tight">
 <Library className="w-6 h-6 text-[var(--accent)] mr-2 shrink-0" />
 My Library
 </h2>
 <p className="text-xs text-[var(--text-secondary)] mt-1">Manage local playlists and discover collections.</p>
 </div>
 
 <div className="flex items-center gap-2">
 {onOpenHistory && (
   <button
     onClick={onOpenHistory}
     className="md:hidden flex items-center gap-2 bg-[var(--surface-raised)] border border-[var(--border-str)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm active:-translate-y-0 transition"
   >
     <History className="w-4 h-4" />
     <span>History</span>
   </button>
 )}
 <button
 onClick={() => setShowCreateModal(true)}
 className="flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] hover:-translate-y-px text-[var(--text-on-accent)] font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm-tone active:-translate-y-0 transition"
 >
 <Plus className="w-4 h-4" />
 <span className="hidden sm:inline">Create Local Playlist</span><span className="sm:hidden">Create</span>
 </button>
 </div>
 <button
 onClick={() => setShowAIModal(true)}
 className="flex items-center gap-2 bg-[var(--surface-elevated)] hover:bg-[var(--surface-highlight)] text-[var(--accent)] font-medium text-[13px] rounded-lg py-1.5 px-3 cursor-pointer transition"
>
 <Sparkles className="w-4 h-4" />
 <span className="hidden sm:inline">Smart Playlist</span><span className="sm:hidden">Smart</span>
 </button>
 </div>

 {/* Create Playlist Modal Popover */}
 {showCreateModal && (
 <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
 <form
 onSubmit={handleCreateSubmit}
 className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 max-h-[90vh] overflow-y-auto transform scale-100 opacity-100" style={{ animation: 'modalFadeIn 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}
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
 className="flex-1 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm-tone hover:-translate-y-px"
 >
 Create
 </button>
 </div>
 </form>
 </div>
 )}

 {/* AI Playlist Modal Popover */}
 
      {showEditModal && (
        <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
          <form
            onSubmit={handleEditSubmit}
            className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 transform scale-100 opacity-100" style={{ animation: 'modalFadeIn 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}
          >
            <h3 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-[var(--accent)]" />
              Edit Playlist
            </h3>
            <div className="space-y-4 mt-2">
              <input
                type="text"
                required
                placeholder="Playlist Name"
                value={editPlaylistName}
                onChange={(e) => setEditPlaylistName(e.target.value)}
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring shadow-sm"
              />
              <textarea
                placeholder="Description (Optional)"
                value={editPlaylistDesc}
                onChange={(e) => setEditPlaylistDesc(e.target.value)}
                rows={3}
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring resize-none shadow-sm"
              />
            </div>
            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="flex-1 bg-[var(--surface-elevated)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm hover:border-[var(--border-str)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm-tone hover:-translate-y-px"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {showAIModal && (
 <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
 <form
 onSubmit={handleCreateAIPlaylist}
 className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 max-h-[90vh] overflow-y-auto transform scale-100 opacity-100" style={{ animation: 'modalFadeIn 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}
 >
 <h3 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
 <Sparkles className="w-5 h-5 text-[var(--accent)]" />
 Smart Playlist
 </h3>
 <p className="text-xs text-[var(--text-secondary)]">Describe the mood, vibe, or genre and we will curate 10 tracks.</p>
 <div className="space-y-4 mt-2">
 <textarea
 required
 value={aiPrompt}
 onChange={(e) => setAiPrompt(e.target.value)}
 placeholder="e.g. Late night driving vibes, mostly dark synthwave..."
 className="w-full bg-[var(--surface)] text-[var(--text-primary)] px-4 py-3 rounded-xl border border-[var(--border-subtle)] focus-ring outline-none transition text-sm min-h-[100px] resize-none"
 />
 <div className="flex gap-3 pt-2">
 <button
 type="button"
 onClick={() => setShowAIModal(false)}
 className="flex-1 bg-[var(--surface-elevated)] hover:bg-[var(--surface-highlight)] text-[var(--text-primary)] font-bold text-xs py-3 rounded-xl transition cursor-pointer"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={isGeneratingAI}
 className="flex-1 bg-[var(--accent)] text-[var(--text-on-accent)] font-bold text-xs py-3 rounded-xl hover:opacity-90 transition disabled:opacity-50 flex justify-center items-center cursor-pointer shadow-md-tone"
 >
 {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate"}
 </button>
 </div>
 </div>
 </form>
 </div>
 )}

 {/* Grid of Local Custom Playlists */}
 <div className="space-y-4">
 <h3 className="text-sm font-semibold tracking-wide text-[var(--text-muted)] uppercase">Local Playlists</h3>
 {playlists.length === 0 ? (
 <div className="bg-[var(--surface-raised)]/30 border border-[var(--surface-raised)] rounded-2xl p-8 flex flex-col items-center justify-center text-center">
 <FolderHeart className="w-10 h-10 text-[var(--border-subtle)] mb-3" />
 <p className="text-[var(--text-secondary)] text-sm font-medium">You haven't created any playlists yet.</p>
 <button
 onClick={() => setShowCreateModal(true)}
 className="text-[var(--accent)] hover:text-[var(--accent-hover)] font-semibold text-xs mt-2 hover:underline cursor-pointer"
 >
 Click here to create your first playlist
 </button>
 </div>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
 
 {/* History Card */}
 {onOpenHistory && (
 <div
 onClick={onOpenHistory}
 className="group bg-[var(--surface-raised)]/60 hover:bg-[var(--border-str)]/80 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-md hover:shadow-[var(--accent)]/2 transition-all duration-300 relative overflow-hidden"
 >
 <div className="w-16 h-16 rounded-xl shadow group-hover:scale-105 transition-transform duration-300 bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
 <History className="w-8 h-8 text-[var(--accent)]" />
 </div>
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">History</h4>
 <p className="text-[var(--text-muted)] text-xs mt-0.5">Your recently played tracks</p>
 </div>
 </div>
 )}

 {/* Song Radio Card */}
 {onOpenRadio && (
 <div
 onClick={onOpenRadio}
 className="group bg-[var(--surface-raised)]/60 hover:bg-[var(--border-str)]/80 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-md hover:shadow-[var(--accent)]/2 transition-all duration-300 relative overflow-hidden"
 >
 <div className="w-16 h-16 rounded-xl shadow group-hover:scale-105 transition-transform duration-300 bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
 <Sparkles className="w-8 h-8 text-[var(--accent)]" />
 </div>
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">Song Radio</h4>
 <p className="text-[var(--text-muted)] text-xs mt-0.5">Your AI-generated stations</p>
 </div>
 </div>
 )}

 {playlists.map((playlist, idx) => {
 const firstImage = playlist.id === 'liked_songs' ? '/icon.svg' : playlist.songs[0]?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
 return (
 <div
 key={`${playlist.id}-${idx}`}
 onClick={() => handleOpenPlaylist(playlist)}
 className="group bg-[var(--surface-raised)]/60 hover:bg-[var(--border-str)]/80 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-md hover:shadow-[var(--accent)]/2 transition-all duration-300 relative overflow-hidden"
 >
 <img
 src={firstImage}
 alt={playlist.name}
 className="w-16 h-16 object-cover rounded-xl shadow group-hover:scale-105 transition-transform duration-300"
 />
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">{playlist.name}</h4>
 <p className="text-[var(--text-muted)] text-xs mt-0.5">{playlist.songs.length} {playlist.songs.length === 1 ? 'song' : 'songs'}</p>
 {playlist.description && (
 <p className="text-[var(--text-secondary)] text-[10px] leading-tight mt-1">{playlist.description}</p>
 )}
 </div>
 {playlist.id !== 'liked_songs' && (
      <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 flex gap-1">
         <button
           onClick={(e) => {
             e.stopPropagation();
             handleOpenPlaylist(playlist);
             setIsEditing(true);
             setEditPlaylistName(playlist.name);
             setEditPlaylistDesc(playlist.description || '');
           }}
           className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-highlight)] rounded-full transition-all cursor-pointer"
           title="Edit Playlist"
         >
           <FolderOpen className="w-4 h-4" />
         </button>
         <button
           onClick={(e) => {
             e.stopPropagation();
             onDeletePlaylist(playlist.id);
           }}
           className="p-2 text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-full transition-all cursor-pointer"
           title="Delete Playlist"
         >
           <Trash2 className="w-4 h-4" />
         </button>
      </div>
    )}
 </div>
 );
 })}
 </div>
 )}
 </div>

 {/* Saved Albums */}
 {savedAlbums && savedAlbums.length > 0 && (
 <div className="pt-8 border-t border-[var(--surface-raised)] space-y-4">
 <h3 className="text-sm font-semibold tracking-wide text-[var(--text-muted)] uppercase">Saved Albums</h3>
 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
 {savedAlbums.map((album, idx) => (
 <div
 key={`${album.id}-${idx}`}
 onClick={() => onAlbumClick && onAlbumClick(album.id, album.title, album.artist)}
 className="cursor-pointer group flex flex-col gap-2"
 >
 <div className="aspect-square bg-[var(--surface-raised)] rounded-xl overflow-hidden border border-[var(--border-str)] shadow-md group-hover:border-[var(--accent)]/50 transition-colors">
 <img src={album.thumbnails?.[1]?.url || album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} alt={album.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
 </div>
 <div className="px-1">
 <h4 className="text-[var(--text-primary)] text-xs sm:text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">{album.title}</h4>
 <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest font-semibold mt-0.5 block">Album</span>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Followed Artists */}
 {followedArtists && followedArtists.length > 0 && (
 <div className="pt-8 border-t border-[var(--surface-raised)] space-y-4">
 <h3 className="text-sm font-semibold tracking-wide text-[var(--text-muted)] uppercase">Followed Artists</h3>
 <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
 {followedArtists.map((art, idx) => (
 <div
 key={`${art.id}-${idx}`}
 onClick={() => onArtistClick && onArtistClick(art.id)}
 className="cursor-pointer group flex flex-col items-center gap-3 w-28 sm:w-32 shrink-0 text-center"
 >
 <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border border-[var(--border-subtle)] shadow-sm-tone group-hover:border-[var(--accent)] transition-colors">
 <img src={art.thumbnails?.[1]?.url || art.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} alt={art.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
 </div>
 <div className="px-1">
 <h4 className="text-[var(--text-primary)] text-xs sm:text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">{art.name}</h4>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Discover Public Playlists from YouTube/Catalog section */}
 <div className="pt-8 border-t border-[var(--surface-raised)] space-y-4">
 <div>
 <h3 className="text-sm font-semibold tracking-wide text-[var(--text-muted)] uppercase flex items-center gap-2">
 <Search className="w-4 h-4 text-[var(--accent)]" />
 Explore Global Artisan Catalog
 </h3>
 <p className="text-[11px] text-[var(--text-secondary)] mt-1">Discover hand-crafted collections curated by global enthusiasts.</p>
 </div>

 <form onSubmit={handlePublicSearch} className="flex gap-2 max-w-xl">
 <input
 type="text"
 placeholder="E.g., acoustic morning, synthwave chill, jazz study..."
 value={playlistSearchQuery}
 onChange={(e) => setPlaylistSearchQuery(e.target.value)}
 className="flex-1 bg-[var(--surface-base)] border border-[var(--border-str)] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-all font-medium"
 />
 <button
 type="submit"
 disabled={isSearchingPublic}
 className="flex items-center justify-center gap-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--text-on-accent)] font-bold text-xs px-4 rounded-xl transition cursor-pointer shrink-0"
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
 className="group bg-[var(--surface-raised)]/40 hover:bg-[var(--border-str)]/60 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-sm hover:shadow-[var(--accent)]/1 transition-all duration-300 text-left"
 >
 <img
 src={fallbackImg}
 alt={pubPlaylist.name}
 className="w-13 h-13 object-cover rounded-xl shadow group-hover:scale-105 transition-transform duration-300 shrink-0"
 referrerPolicy="no-referrer"
 />
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-xs sm:text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">{pubPlaylist.name}</h4>
 <p className="text-[var(--text-muted)] text-[10px] sm:text-xs leading-tight font-medium mt-0.5">By {pubPlaylist.artist?.name || 'Curators'}</p>
 </div>
 </div>
 );
 })}
 </div>
 ) : (
 playlistSearchQuery && !isSearchingPublic && (
 <p className="text-xs text-[var(--text-muted)] italic">No search results shown. Try entering other terms above.</p>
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
 className="flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold text-xs tracking-tight py-2 px-3.5 bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl cursor-pointer transition active:scale-[0.98]"
 >
 <ArrowLeft className="w-4 h-4" />
 <span>Back to Library</span>
 </button>

 {isLoadingSongs ? (
 <div className="flex flex-col items-center justify-center p-32 space-y-3">
 <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
 <p className="text-xs text-[var(--text-secondary)] font-medium">Loading tracks from Global Music Catalog...</p>
 </div>
 ) : selectedPlaylist ? (
 <div className="space-y-6">
 
 {/* Hero Card block */}
 <div className="bg-[var(--surface-raised)]/80 border border-[var(--border-str)] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start relative overflow-hidden shadow-2xl">
 {/* Subtle decorative glow */}
 <div className="absolute top-0 right-0 w-48 h-48 bg-[var(--accent)]/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
 
 <img
 src={selectedPlaylist.id === 'liked_songs' ? '/icon.svg' : selectedPlaylist.songs?.[0]?.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'}
 alt={selectedPlaylist.name}
 className="w-40 h-40 sm:w-48 sm:h-48 object-cover rounded-2xl shadow-2xl shadow-black/80"
 />
 <div className="flex-1 flex flex-col justify-end text-center md:text-left min-w-0 mt-2">
 <span className="text-[10px] font-bold text-[var(--accent)] uppercase tracking-widest block bg-[var(--accent)]/10 border border-[var(--accent)]/15 py-0.5 px-2 rounded-full self-center md:self-start mb-2.5 shadow-sm">
 {selectedPlaylist.isLocal !== false ? 'Personal Vault' : 'Global Artisan Catalog'}
 </span>
 
  {isEditing ? (
    <div className="flex-1 flex flex-col justify-end text-center md:text-left min-w-0 mt-2 space-y-3 w-full max-w-xl">
        <input 
            type="text" 
            value={editPlaylistName} 
            onChange={e => setEditPlaylistName(e.target.value)} 
            className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-xl font-black text-[var(--text-primary)]" 
            placeholder="Playlist Name"
        />
        <textarea 
            value={editPlaylistDesc} 
            onChange={e => setEditPlaylistDesc(e.target.value)} 
            className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-sm text-[var(--text-secondary)] resize-none" 
            rows={2} 
            placeholder="Description"
        />
        <div className="flex gap-2 justify-center md:justify-start">
            <button onClick={() => { setIsEditing(false); setEditPlaylistName(selectedPlaylist.name); setEditPlaylistDesc(selectedPlaylist.description || ''); }} className="px-4 py-2 text-xs font-bold bg-[var(--surface-elevated)] rounded-xl border border-[var(--border-subtle)] cursor-pointer">Cancel</button>
            <button onClick={(e) => { handleEditSubmit(e as any); setIsEditing(false); }} className="px-4 py-2 text-xs font-bold bg-[var(--accent)] text-white rounded-xl cursor-pointer">Save Changes</button>
        </div>
    </div>
  ) : (
    <>
      <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">{selectedPlaylist.name}</h1>
      
      {selectedPlaylist.description && (
      <p className="text-[var(--text-secondary)] text-xs sm:text-sm mt-2 leading-relaxed font-normal">{selectedPlaylist.description}</p>
      )}
    </>
  )}

 
 <div className="flex items-center justify-center md:justify-start gap-4 text-xs font-mono text-[var(--text-muted)] mt-4 flex-wrap">
 <span className="flex items-center"><Calendar className="w-3.5 h-3.5 mr-1" /> {new Date(selectedPlaylist.createdAt).toLocaleDateString()}</span>
 <span>•</span>
 <span>{selectedPlaylist.songs.length} {selectedPlaylist.songs.length === 1 ? 'song' : 'songs'}</span>
 </div>

 {/* Big Action Bar */}
 <div className="flex items-center justify-center md:justify-start gap-3 mt-6 flex-wrap">
 {selectedPlaylist.songs.length > 0 ? (
 <button
 onClick={() => onPlayPlaylist(selectedPlaylist)}
 className="flex items-center justify-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-extrabold text-sm rounded-xl py-3 px-6 cursor-pointer shadow-lg shadow-[var(--accent)]/15 active:scale-[0.98] transition-all"
 >
 <Play className="w-4 h-4 fill-white" />
 <span>Play Playlist</span>
 </button>
 ) : (
 <div className="text-xs text-[var(--text-muted)] italic">Add some tracks using the three-dots menu on any song!</div>
 )}
 
 
              {selectedPlaylist.isLocal && onUpdatePlaylist && (
                <button
                  onClick={() => { setIsEditing(!isEditing); if(!isEditing) { setEditPlaylistName(selectedPlaylist.name); setEditPlaylistDesc(selectedPlaylist.description || ''); } }}
                  className={`flex items-center gap-1.5 px-4 py-3 ${isEditing ? 'bg-[var(--accent)] text-white shadow-lg' : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-highlight)]'} border border-[var(--border-subtle)] rounded-xl cursor-pointer transition-all`}
                  title={isEditing ? "Finish Editing" : "Edit Playlist"}
                >
                  <FolderOpen className={`w-4 h-4 ${isEditing ? 'text-white' : ''}`} />
                  <span className="font-bold text-xs">{isEditing ? "Done" : ""}</span>
                </button>
              )}

              {selectedPlaylist.isLocal && selectedPlaylist.id !== 'liked_songs' && (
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
 ? 'bg-[var(--accent)]/10 border-[var(--accent)]/35 text-[var(--accent)] cursor-default'
 : 'bg-[var(--border-str)] hover:bg-[var(--border-subtle)] border-[var(--border-subtle)] text-[var(--accent)] hover:text-[var(--accent-hover)]'
 }`}
 >
 <FolderHeart className="w-4 h-4 shrink-0" />
 <span>{hasJustImported ? 'Imported to Vault' : 'Import to Vault'}</span>
 </button>
 )}
 </div>
 </div>
 </div>

 {/* Playlist Tracks list */}
 <div className="bg-[var(--surface-base)] rounded-2xl border border-[var(--surface-raised)] overflow-hidden">
 <TrackList onArtistClick={onArtistClick}
 tracks={selectedPlaylist.songs}
 currentTrackId={undefined}
 onPlay={handlePlayFromPlaylist}
 onAddToQueue={onAddToQueue}
 onStartRadio={onStartRadio}
 onMoreLikeThis={onMoreLikeThis}
 onRemove={isEditing && selectedPlaylist.isLocal !== false ? (track) => onRemoveTrackFromPlaylist(track, selectedPlaylist.id) : undefined}
 onReorder={isEditing && selectedPlaylist.isLocal !== false ? handleReorder : undefined}
 
 playlists={playlists}
 onAddToPlaylist={onAddToPlaylist}
 />
 </div>

 </div>
 ) : (
 <div className="text-center p-12 text-[var(--text-muted)]">Playlist not found.</div>
 )}

 </div>
 )}

 </div>
 </div>
 );
}
