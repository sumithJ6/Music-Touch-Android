import React, { useState, useEffect } from 'react';
import { Play, ArrowLeft, Loader2, Music, Check, Plus } from 'lucide-react';
import { TrackList } from './TrackList';
import { YTSearchResult } from '../types';

export function ArtistView({ id, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack }: any) {
  const [artist, setArtist] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowed, setIsFollowed] = useState(() => {
    const followed = localStorage.getItem('followedArtists');
    return followed ? JSON.parse(followed).some((a: any) => a.id === id) : false;
  });

  useEffect(() => {
    fetch('/api/artist/' + id)
      .then(res => res.json())
      .then(data => {
        setArtist(data);
        setLoading(false);
      });
  }, [id]);

  const toggleFollow = () => {
    const followedList = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    let newFollowed;
    if (isFollowed) {
        newFollowed = followedList.filter((a: any) => a.id !== id);
    } else {
        newFollowed = [...followedList, { id, name: artist.name, thumbnails: artist.thumbnails }];
    }
    localStorage.setItem('followedArtists', JSON.stringify(newFollowed));
    setIsFollowed(!isFollowed);
    window.dispatchEvent(new Event('followedArtistsUpdated'));
  };

  if (loading) {
    return <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" /></div>;
  }

  if (!artist) return null;

  return (
    <div className="flex-1 overflow-y-auto pb-32">
       <button onClick={onBack} className="m-4 mt-6 ml-6 text-[var(--accent)] text-sm font-bold flex items-center gap-2 hover:opacity-80 transition cursor-pointer"><ArrowLeft className="w-4 h-4" /> Back to Search</button>
       <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-4">
          <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-center sm:items-end mb-10 pb-8 border-b border-[var(--border-subtle)]">
             <img src={artist.thumbnails?.[1]?.url || artist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} className="w-48 h-48 sm:w-64 sm:h-64 rounded-full shadow-xl-tone object-cover" />
             <div className="text-center sm:text-left flex-1 min-w-0">
                <span className="uppercase text-[10px] font-bold tracking-widest text-[var(--text-secondary)]">Artist</span>
                <h1 className="text-4xl sm:text-6xl font-black text-[var(--text-primary)] mt-1 mb-2 tracking-tight line-clamp-2">{artist.name}</h1>
                <p className="text-[var(--text-secondary)] text-sm sm:text-base font-bold flex items-center gap-2 justify-center sm:justify-start">
                   {artist.subscribers}
                </p>
                <div className="mt-8 flex flex-wrap gap-4 items-center justify-center sm:justify-start">
                   <button onClick={() => onPlay(artist.topSongs?.[0], 0, artist.topSongs)} className="bg-[var(--accent)] hover:bg-[#2563eb] text-white flex items-center gap-2 font-black text-sm px-8 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-lg-tone cursor-pointer">
                      <Play className="w-4 h-4 fill-current" /> Play Top Songs
                   </button>
                   <button onClick={toggleFollow} className={`flex items-center gap-2 font-bold text-sm px-6 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-sm-tone border cursor-pointer ${isFollowed ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]' : 'bg-transparent text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-str)]'}`}>
                      {isFollowed ? <><Check className="w-4 h-4" /> Following</> : <><Plus className="w-4 h-4" /> Follow</>}
                   </button>
                </div>
             </div>
          </div>
          
          <div className="mb-6">
             <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] px-2.5 mb-4">Top Songs</h2>
             {artist.topSongs && (
                 <TrackList 
                   tracks={artist.topSongs || []}
                   onPlay={(track, idx) => onPlay(track, idx, artist.topSongs)}
                   onAddToQueue={onAddToQueue}
                   onStartRadio={onStartRadio}
                   onMoreLikeThis={onMoreLikeThis}
                   downloadedIds={downloadedIds}
                   onDownload={onDownload}
                   playlists={playlists}
                   onAddToPlaylist={onAddToPlaylist}
                   onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
                 />
             )}
          </div>
       </div>
    </div>
  );
}
