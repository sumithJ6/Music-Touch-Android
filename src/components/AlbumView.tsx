import React, { useState, useEffect } from 'react';
import { LoadingState } from './LoadingState';
import { Play, ArrowLeft, Heart, Loader2, Music, Share2 } from 'lucide-react';
import { TrackList } from './TrackList';
import { YTSong } from '../types';

export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, onArtistClick, onSearch, currentTrackId, currentTrack, isPlaying }: any) {
 const [album, setAlbum] = useState<any>(null);
 const [loading, setLoading] = useState(true);
  
 const [isSaved, setIsSaved] = useState(() => {
 const saved = localStorage.getItem('savedAlbums');
 return saved ? JSON.parse(saved).some((a: any) => a.id === id) : false;
 });

 useEffect(() => {
 fetch(`/api/album/${id}?title=${encodeURIComponent(title || '')}&artist=${encodeURIComponent(artist || '')}`)
 .then(res => {
 if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
 return res.json();
 }
 return null;
 })
 .then(data => {
 if (data) setAlbum(data);
 setLoading(false);
 })
 .catch(() => setLoading(false));
 }, [id, title, artist]);

 const toggleSave = () => {
 const savedAlbums = JSON.parse(localStorage.getItem('savedAlbums') || '[]');
 let newSaved;
 if (isSaved) {
 newSaved = savedAlbums.filter((a: any) => a.id !== id);
 } else {
 newSaved = [...savedAlbums, { id, title: album.title || album.name, artist: album.artist?.name, thumbnails: album.thumbnails }];
 }
 localStorage.setItem('savedAlbums', JSON.stringify(newSaved));
 setIsSaved(!isSaved);
 // Dispatch an event so PlaylistsView can update if needed
 window.dispatchEvent(new Event('savedAlbumsUpdated'));
 };

 if (loading) {
 return <LoadingState className="flex-1" />;
 }

 if (!album) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="text-[var(--text-muted)] mb-4">Album not found or failed to load.</div>
        <button onClick={onBack} className="text-[var(--accent)] text-sm font-bold flex items-center gap-2 hover:opacity-80 transition cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

 return (
 <div className="flex-1 overflow-y-auto pb-32">
 <button onClick={onBack} className="m-4 mt-6 ml-6 text-[var(--accent)] text-sm font-bold flex items-center gap-2 hover:opacity-80 transition cursor-pointer"><ArrowLeft className="w-4 h-4" /> Back</button>
 <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-4">
 <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-center sm:items-end mb-10">
 <img src={album.thumbnails?.[1]?.url || album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} className="w-48 h-48 sm:w-64 sm:h-64 rounded-2xl shadow-xl-tone object-cover" />
 <div className="text-center sm:text-left flex-1 min-w-0">
 <span className="uppercase text-[10px] font-bold tracking-widest text-[var(--text-secondary)]">Album</span>
 <h1 className="text-3xl sm:text-5xl font-black text-[var(--text-primary)] mt-1 mb-2 tracking-tight">{album.title || album.name}</h1>
 <p className="text-[var(--text-secondary)] text-sm sm:text-base font-bold flex items-center gap-2 justify-center sm:justify-start">
 {album.artist?.name || artist || 'Various Artists'} {album.year ? `• ${album.year}` : ''} • {album.songs?.length || 0} songs
 </p>
 <div className="mt-8 flex flex-wrap gap-4 items-center justify-center sm:justify-start">
 <button onClick={() => onPlay(album.songs?.[0], 0, album.songs)} className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] flex items-center gap-2 font-black text-sm px-8 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-lg-tone cursor-pointer">
 <Play className="w-4 h-4 fill-current" /> Play Album
 </button>
 <button onClick={toggleSave} className={`flex items-center gap-2 font-bold text-sm px-6 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-sm-tone border cursor-pointer ${isSaved ? 'bg-[var(--accent)]/10 text-[var(--accent)] border-[var(--accent)]/30' : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-str)]'}`}>
 <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} /> {isSaved ? 'Saved' : 'Save Album'}
 </button>
 <button onClick={() => window.dispatchEvent(new CustomEvent('openShare', { detail: { type: 'album', id, name: album.title || album.name, artist: album.artist?.name || artist } }))} className="flex items-center gap-2 font-bold text-sm px-6 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-sm-tone border cursor-pointer bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-str)]">
 <Share2 className="w-4 h-4" /> Share
 </button>
 </div>
 </div>
 </div>
 
 <TrackList onArtistClick={onArtistClick} 
 tracks={album.songs || []}
 currentTrackId={currentTrackId}
 currentTrack={currentTrack}
 isPlaying={isPlaying}
 onPlay={(track, idx) => onPlay(track, idx, album.songs)}
 onAddToQueue={onAddToQueue}
 onStartRadio={onStartRadio}
 onMoreLikeThis={onMoreLikeThis}
   playlists={playlists}
 onAddToPlaylist={onAddToPlaylist}
 onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
 />
 </div>
 </div>
 );
}
