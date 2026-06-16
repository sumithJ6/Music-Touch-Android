import React, { useState, useEffect } from 'react';
import { YTSong, ActivityLogItem } from '../types';
import { Sparkles, TrendingUp, Music, Compass, Play, Plus, ListMusic, BrainCircuit } from 'lucide-react';
import { getArtistName } from '../utils';

interface ExploreViewProps {
  onPlayTrack: (track: YTSong) => void;
  onAddToQueue: (track: YTSong) => void;
  history: YTSong[];
  activityLog: ActivityLogItem[];
}

export function ExploreView({ onPlayTrack, onAddToQueue, history, activityLog }: ExploreViewProps) {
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
      .then(r => r.json())
      .then(data => {
        if (!mounted) return;
        // Search API often returns results, filter to only songs
        if (data.results && Array.isArray(data.results)) {
          const songs = data.results.filter((t: any) => t.type === 'SONG').map((t: any) => ({
            ...t,
            id: t.videoId // Ensure ID maps for internal usage if needed
          }));
          setExploreData(songs.slice(0, 12));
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

      fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          activityLog,
          searchHistory,
          savedAlbums,
          followedArtists,
          localPlaylists
        })
      })
        .then(r => r.json())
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

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-hide flex flex-col pt-4 md:pt-8 md:px-12 px-4 pb-32" style={{ animation: 'fadeUp 0.6s ease-out backwards' }}>
      <div className="flex items-center gap-3 mb-8 px-2 md:px-0 mt-8 md:mt-0">
        <div className="w-10 h-10 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center shadow-sm-tone">
          <Compass className="w-5 h-5 text-[var(--accent)]" />
        </div>
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white m-0 leading-none">Discover</h2>
        </div>
      </div>

      {history && history.length > 0 && (
        <div className="mb-10 px-2 md:px-0">
          <h3 className="text-lg font-bold text-white mb-4">Jump Back In</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {history.slice(0, 5).map((track, i) => (
              <div 
                key={`hist-${track.videoId}-${i}`}
                className="cursor-pointer group"
                onClick={() => onPlayTrack(track)}
              >
                <div className="relative aspect-square mb-3 overflow-hidden rounded-xl bg-[var(--surface-raised)] border border-transparent group-hover:border-[var(--accent)] transition shadow-sm-tone">
                  <img 
                    src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                    alt={track.name}
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition duration-300 flex items-center justify-center">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition duration-300">
                      <Play className="w-5 h-5 text-black ml-0.5" />
                    </div>
                  </div>
                </div>
                <h4 className="text-sm font-bold text-white truncate">{track.name}</h4>
                <p className="text-xs text-zinc-400 truncate">{getArtistName(track.artist)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAiLoading && activityLog.length >= 3 && (
        <div className="mb-10 px-2 md:px-0">
          <h3 className="text-lg font-bold text-[var(--accent)] mb-4 flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-[var(--accent)]" />
            Analyzing your taste...
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={`ai-skel-${i}`}>
                <div className="relative aspect-square mb-3 rounded-xl skeleton border border-[var(--border-subtle)]"></div>
                <div className="h-3 skeleton rounded w-2/3 mb-1"></div>
                <div className="h-2 skeleton rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activityLog.length >= 3 && !isAiLoading && aiRecommendations.length > 0 && (
        <div className="mb-10 px-2 md:px-0 animate-in fade-in slide-in-from-bottom duration-500">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-[var(--accent)]" />
            Recommended For You
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {aiRecommendations.slice(0, 5).map((track, i) => (
              <div 
                key={`ai-${track.videoId}-${i}`}
                className="cursor-pointer group"
                onClick={() => onPlayTrack(track)}
              >
                <div className="relative aspect-square mb-3 overflow-hidden rounded-xl bg-[var(--surface-raised)] border border-transparent shadow-sm-tone transition group-hover:border-[var(--accent)]">
                  <img 
                    src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                    alt={track.name}
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition">
                      <Play className="w-5 h-5 text-black ml-0.5" />
                    </div>
                  </div>
                </div>
                <h4 className="text-sm font-bold text-white truncate">{track.name}</h4>
                <p className="text-xs text-zinc-400 truncate">{getArtistName(track.artist)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-4 mt-2 px-2 md:px-0">
        <h3 className="text-lg font-bold text-white">Trending Picks</h3>
      </div>
      
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 px-2 md:px-0">
          {[...Array(10)].map((_, i) => (
             <div key={i}>
               <div className="relative aspect-square mb-3 rounded-xl skeleton shadow-sm-tone"></div>
               <div className="h-3 skeleton rounded w-2/3 mb-1"></div>
               <div className="h-2 skeleton rounded w-1/2"></div>
             </div>
          ))}
        </div>
      ) : exploreData.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 px-2 md:px-0">
          {exploreData.map((track) => (
            <div 
              key={track.videoId} 
              className="group bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-3 md:p-4 transition cursor-pointer relative"
              onClick={() => onPlayTrack(track)}
            >
              <div className="aspect-square w-full rounded-xl overflow-hidden relative mb-4 shadow-sm-tone bg-zinc-900 border border-[var(--border-subtle)]">
                <img 
                  src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} 
                  alt={track.name}
                  className="w-full h-full object-cover transition group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition">
                    <Play className="w-5 h-5 ml-1" />
                  </div>
                </div>
              </div>
              
              <h3 className="text-sm font-bold text-white truncate mb-1 pr-8">{track.name}</h3>
              <p className="text-xs text-zinc-400 truncate pr-8">
                {getArtistName(track.artist)}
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
          ))}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl shadow-sm-tone">
          <TrendingUp className="w-12 h-12 text-zinc-500 mb-4" />
          <h3 className="text-zinc-300 font-bold mb-2">No recommendations available</h3>
          <p className="text-zinc-500 text-sm max-w-sm">Search for some music first or enable continuous play.</p>
        </div>
      )}
    </div>
  );
}
