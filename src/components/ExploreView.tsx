import React, { useState, useEffect } from 'react';
import { YTSong } from '../types';
import { Sparkles, TrendingUp, Music, Compass, Play, Plus, ListMusic } from 'lucide-react';

interface ExploreViewProps {
  onPlayTrack: (track: YTSong) => void;
  onAddToQueue: (track: YTSong) => void;
}

export function ExploreView({ onPlayTrack, onAddToQueue }: ExploreViewProps) {
  const [exploreData, setExploreData] = useState<YTSong[]>([]);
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
      
    return () => { mounted = false };
  }, []);

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-hide flex flex-col pt-4 md:pt-8 md:px-12 px-4 pb-32">
      <div className="flex items-center gap-3 mb-8 px-2 md:px-0 mt-8 md:mt-0">
        <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
          <Compass className="w-5 h-5 text-blue-500" />
        </div>
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white m-0 leading-none">Discover</h2>
          <p className="text-zinc-500 text-xs font-medium uppercase tracking-widest mt-1">Trending & Recommended</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-zinc-900/50 rounded-xl aspect-square flex flex-col justify-end p-4 border border-zinc-800/50">
              <div className="h-4 bg-zinc-800 rounded w-2/3 mb-2"></div>
              <div className="h-3 bg-zinc-800 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : exploreData.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
          {exploreData.map((track) => (
            <div 
              key={track.videoId} 
              className="group bg-zinc-900/40 hover:bg-zinc-800/80 border border-zinc-800/80 rounded-[20px] p-3 md:p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-500/10 cursor-pointer overflow-hidden relative"
              onClick={() => onPlayTrack(track)}
            >
              <div className="aspect-square w-full rounded-xl overflow-hidden relative mb-4 shadow-md bg-zinc-900">
                <img 
                  src={track.thumbnails?.[1]?.url || track.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop'} 
                  alt={track.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-all duration-300">
                    <Play className="w-5 h-5 ml-1" />
                  </div>
                </div>
              </div>
              
              <h3 className="text-sm font-bold text-white truncate mb-1 pr-8">{track.name}</h3>
              <p className="text-xs text-zinc-400 truncate pr-8">
                {Array.isArray(track.artist) ? track.artist.map(a => a.name).join(', ') : track.artist?.name || 'Unknown Artist'}
              </p>

              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToQueue(track);
                }}
                className="absolute bottom-3 right-3 md:bottom-4 md:right-4 w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center hover:bg-zinc-700 hover:text-white hover:scale-110 transition-all shadow-md z-10"
                title="Add to queue"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-zinc-900/20 border border-zinc-800/50 rounded-2xl">
          <TrendingUp className="w-12 h-12 text-zinc-600 mb-4" />
          <h3 className="text-zinc-300 font-bold mb-2">No recommendations available</h3>
          <p className="text-zinc-500 text-sm max-w-sm">Search for some music first or enable continuous play.</p>
        </div>
      )}
    </div>
  );
}
