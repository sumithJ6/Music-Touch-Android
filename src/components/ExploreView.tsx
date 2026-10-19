import React, { useState, useEffect, useRef } from 'react';
import { LoadingState } from './LoadingState';
import { YTSong, ActivityLogItem } from '../types';
import { Sparkles, TrendingUp, Music, Compass, Play, Plus, ListMusic, BrainCircuit } from 'lucide-react';
import { getArtistName } from '../utils';

interface ExploreViewProps {
  config?: { isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean };
  onPlayTrack: (track: YTSong) => void;
  onAddToQueue: (track: YTSong) => void;
  onArtistClick?: (id: string, name?: string) => void;
  history: YTSong[];
  playlists?: any[];
  onAddToPlaylist?: (track: any, playlistId: string) => void;
  onCreatePlaylistWithTrack?: (track: any) => void;
  activityLog: ActivityLogItem[];
  currentTrack?: YTSong | null;
  isPlaying?: boolean;
}

export function ExploreView({ onPlayTrack, onAddToQueue, history, activityLog, onArtistClick, config, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, currentTrack, isPlaying }: ExploreViewProps) {
  const [exploreData, setExploreData] = useState<YTSong[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<YTSong[]>([]);
 const [isAiLoading, setIsAiLoading] = useState(false);
 const [isLoading, setIsLoading] = useState(true);
  

 useEffect(() => {
 let mounted = true;
 const cookie = localStorage.getItem('ytm_cookie') || '';
 
 fetch('/api/explore', {
 headers: {
 'x-yt-cookie': cookie
 }
 })
 .then(r => {
   const contentType = r.headers.get("content-type");
   if (r.ok && contentType && contentType.includes("application/json")) {
     return r.json();
   }
   return { results: [] };
 })
 .then(data => {
 if (!mounted) return;
 // Search API often returns results, filter to only songs
 if (data.results && Array.isArray(data.results)) {
 const songs = data.results.filter((t: any) => t.type === 'SONG').map((t: any) => ({
 ...t,
 id: t.videoId // Ensure ID maps for internal usage if needed
 }));
  setExploreData(songs);
 }
 })
 .catch(console.error)
 .finally(() => {
 if (mounted) setIsLoading(false);
 });
 
 if (activityLog.length >= 3) {
 setIsAiLoading(true);
 
  const searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
  const savedAlbums = JSON.parse(localStorage.getItem('savedAlbums') || '[]');
  const followedArtists = JSON.parse(localStorage.getItem('followedArtists') || '[]');
  const localPlaylists = JSON.parse(localStorage.getItem('music_touch_playlists') || '[]');
  let customConfig: any = undefined;
  try {
    const savedAi = localStorage.getItem('userAiConfig');
    if (savedAi) customConfig = JSON.parse(savedAi);
  } catch {}

  fetch('/api/ai/recommendations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
  activityLog,
  searchHistory,
  savedAlbums,
  followedArtists,
  localPlaylists,
  customConfig
  })
  })
 .then(r => {
   const contentType = r.headers.get("content-type");
   if (r.ok && contentType && contentType.includes("application/json")) {
     return r.json();
   }
   return { songs: [] };
 })
 .then(data => {
 if (mounted && data.songs && Array.isArray(data.songs)) {
 setAiRecommendations(data.songs);
 }
 })
 .catch(console.error)
 .finally(() => {
 if (mounted) setIsAiLoading(false);
 });
 }

 return () => { mounted = false };
 }, [activityLog.length]);

 const customStyle: React.CSSProperties = {
   animation: 'fadeUp 0.6s ease-out backwards',
   ...(config?.bgColor ? { backgroundColor: config.bgColor } : {}),
   ...(config?.bgUrl ? { backgroundImage: `url(${config.bgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}),
 };

 if (config?.isBlank) {
   return (
     <div className="w-full h-full overflow-y-auto scrollbar-hide flex flex-col pt-4 md:pt-8 md:px-12 px-4 pb-32" style={customStyle} />
   );
 }

 return (
 <div className="w-full h-full overflow-y-auto scrollbar-hide flex flex-col pt-4 md:pt-8 md:px-12 px-4 pb-32" style={customStyle}>
 
 <div className="mb-6 mt-8 md:mt-2 px-2 md:px-0 border-b border-[var(--border-subtle)] pb-4">
  <h2 className="text-[34px] font-bold tracking-tight text-[var(--text-primary)] m-0 leading-none">Your Personal Arena</h2>
  </div>

 {config?.showRecommendations !== false && history && history.length > 0 && (
 <div className="mb-10 px-2 md:px-0">
 <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] mb-4">Recent Echoes</h3>
 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
 {history.slice(0, 5).map((track, i) => {
   const targetPlayId = currentTrack?.videoId;
   const isCurrent = Boolean(
     targetPlayId && track.videoId && String(track.videoId).trim() === String(targetPlayId).trim()
   );
   return (
 <div 
 key={`hist-${track.videoId}-${i}`}
 className="cursor-pointer group"
 onClick={() => onPlayTrack(track)}
 >
 <div className={`relative aspect-square mb-3 overflow-hidden rounded-xl bg-[var(--surface-raised)] border transition shadow-sm-tone ${isCurrent ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40 shadow-lg' : 'border-transparent group-hover:border-[var(--accent)]'}`}>
 <img 
 src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
 className="w-full h-full object-cover group-hover:scale-105 transition"
 alt={track.name}
 />
 {isCurrent && (
   <div className="absolute inset-0 bg-black/60 z-20 flex items-center justify-center backdrop-blur-[1px]">
     <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/80 border border-[var(--accent)]/50 shadow-lg">
       <div className="flex items-end space-x-0.5 h-3">
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite]' : 'h-1/2'} h-full`} />
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_200ms]' : 'h-1/3'} h-2/3`} />
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_400ms]' : 'h-2/3'} h-4/5`} />
       </div>
       <span className="text-[10px] font-bold text-[var(--accent)] tracking-wider uppercase">Playing</span>
     </div>
   </div>
 )}
 <div className={`absolute inset-0 bg-black/40 ${isCurrent ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'} transition duration-300 flex items-center justify-center`}>
 <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition duration-300">
 <Play className="w-5 h-5 text-[var(--surface-base)] ml-0.5" />
 </div>
 </div>
 </div>
 <h4 className={`text-sm font-bold leading-tight ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>{track.name}</h4>
 <p className="text-xs text-[var(--text-secondary)] leading-tight"><span className="hover:underline cursor-pointer hover:text-[var(--text-primary)] transition-colors" onClick={(e) => { e.stopPropagation(); const aId = Array.isArray(track.artist) ? track.artist[0]?.browseId || track.artist[0]?.artistId : track.artist?.browseId || track.artist?.artistId; if (onArtistClick && aId) onArtistClick(aId); }}>{getArtistName(track.artist)}</span></p>
 </div>
 );
 })}
 </div>
 </div>
 )}

 {config?.showRecommendations !== false && isAiLoading && activityLog.length >= 3 && (
<div className="mb-10 px-2 md:px-0">
<h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] mb-4">Listen Now</h3>
<LoadingState className="py-12" />
</div>
)}

 {config?.showRecommendations !== false && activityLog.length >= 3 && !isAiLoading && aiRecommendations.length > 0 && (
 <div className="mb-10 px-2 md:px-0 animate-in fade-in slide-in-from-bottom duration-500">
 <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] mb-4">
 Recommended For You
 </h3>
 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
 {aiRecommendations.slice(0, 5).map((track, i) => {
   const targetPlayId = currentTrack?.videoId;
   const isCurrent = Boolean(
     targetPlayId && track.videoId && String(track.videoId).trim() === String(targetPlayId).trim()
   );
   return (
 <div 
 key={`ai-${track.videoId}-${i}`}
 className="cursor-pointer group"
 onClick={() => onPlayTrack(track)}
 >
 <div className={`relative aspect-square mb-3 overflow-hidden rounded-xl bg-[var(--surface-raised)] border shadow-sm-tone transition ${isCurrent ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40 shadow-lg' : 'border-transparent group-hover:border-[var(--accent)]'}`}>
 <img 
 src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
 className="w-full h-full object-cover group-hover:scale-105 transition"
 alt={track.name}
 />
 {isCurrent && (
   <div className="absolute inset-0 bg-black/60 z-20 flex items-center justify-center backdrop-blur-[1px]">
     <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/80 border border-[var(--accent)]/50 shadow-lg">
       <div className="flex items-end space-x-0.5 h-3">
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite]' : 'h-1/2'} h-full`} />
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_200ms]' : 'h-1/3'} h-2/3`} />
         <div className={`w-0.5 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_400ms]' : 'h-2/3'} h-4/5`} />
       </div>
       <span className="text-[10px] font-bold text-[var(--accent)] tracking-wider uppercase">Playing</span>
     </div>
   </div>
 )}
 <div className={`absolute inset-0 bg-black/40 ${isCurrent ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'} transition flex items-center justify-center`}>
 <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition">
 <Play className="w-5 h-5 text-[var(--surface-base)] ml-0.5" />
 </div>
 </div>
 </div>
 <h4 className={`text-sm font-bold leading-tight ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>{track.name}</h4>
 <p className="text-xs text-[var(--text-secondary)] leading-tight"><span className="hover:underline cursor-pointer hover:text-[var(--text-primary)] transition-colors" onClick={(e) => { e.stopPropagation(); const aName = getArtistName(track.artist); const aId = Array.isArray(track.artist) ? track.artist[0]?.browseId || track.artist[0]?.artistId : track.artist?.browseId || track.artist?.artistId; if (onArtistClick && (aId || aName)) onArtistClick(aId || aName, aName); }}>{getArtistName(track.artist)}</span></p>
 </div>
 );
 })}
 </div>
 </div>
 )}

 <div className="mb-4 mt-2 px-2 md:px-0">
 <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">Global Soundscapes</h3>
 </div>
 
 {isLoading ? (
<LoadingState className="py-24" />
) : exploreData.length > 0 ? (
 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 px-2 md:px-0">
 {exploreData.map((track, idx) => {
   const targetPlayId = currentTrack?.videoId;
   const isCurrent = Boolean(
     targetPlayId && track.videoId && String(track.videoId).trim() === String(targetPlayId).trim()
   );
   return (
 <div 
 key={`${track.videoId}-${idx}`} 
 className={`group bg-[var(--surface-raised)] border rounded-2xl p-3 md:p-4 transition cursor-pointer relative ${isCurrent ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40 shadow-lg' : 'border-[var(--border-subtle)]'}`}
 onClick={() => onPlayTrack(track)}
 >
 <div className="aspect-square w-full rounded-xl overflow-hidden relative mb-4 shadow-sm-tone bg-[var(--surface-raised)] border border-[var(--border-subtle)]">
 <img 
 src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} 
 alt={track.name} 
 className="w-full h-full object-cover transition group-hover:scale-105"
 />
 {isCurrent && (
   <div className="absolute inset-0 bg-black/60 z-20 flex items-center justify-center backdrop-blur-[1px]">
     <div className="flex items-end space-x-0.5 h-3.5">
       <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite]' : 'h-1/2'} h-full`} />
       <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_200ms]' : 'h-1/3'} h-2/3`} />
       <div className={`w-1 bg-[var(--accent)] rounded-t-sm ${isPlaying !== false ? 'animate-[bounce_1s_infinite_400ms]' : 'h-2/3'} h-4/5`} />
     </div>
   </div>
 )}
 <div className={`absolute inset-0 bg-black/40 ${isCurrent ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'} transition flex items-center justify-center`}>
 <div className="w-12 h-12 rounded-full bg-[var(--text-primary)] text-[var(--surface-base)] flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition">
 <Play className="w-5 h-5 ml-1" />
 </div>
 </div>
 </div>
 
 <h3 className={`text-sm font-bold leading-tight mb-1 pr-8 ${isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>{track.name}</h3>
 <p className="text-xs text-[var(--text-secondary)] leading-tight pr-8">
 <span
   className="hover:underline cursor-pointer hover:text-[var(--accent)] transition-colors"
   onClick={(e) => {
     e.stopPropagation();
     const aName = getArtistName(track.artist);
     const aId = Array.isArray(track.artist) ? track.artist[0]?.browseId || track.artist[0]?.artistId : track.artist?.browseId || track.artist?.artistId;
     if (onArtistClick && (aId || aName)) onArtistClick(aId || aName, aName);
   }}
 >
   {getArtistName(track.artist)}
 </span>
 </p>

 <button 
 onClick={(e) => {
 e.stopPropagation();
 onAddToQueue(track);
 }}
 className="absolute bottom-3 right-3 md:bottom-4 md:right-4 w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center justify-center hover:text-[var(--accent)] hover:border-[var(--accent)] transition shadow-sm-tone z-10"
 title="Add to queue"
 >
 <Plus className="w-4 h-4" />
 </button>
 </div>
 );
 })}
 </div>
 ) : (
 <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl shadow-sm-tone">
 <TrendingUp className="w-12 h-12 text-[var(--text-muted)] mb-4" />
 <h3 className="text-[var(--text-primary)] font-bold mb-2">No recommendations available</h3>
 <p className="text-[var(--text-muted)] text-sm max-w-sm">Search for some music first or enable continuous play.</p>
 </div>
 )}
 </div>
 );
}
