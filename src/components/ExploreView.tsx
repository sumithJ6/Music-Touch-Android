import React, { useState, useEffect, useRef } from 'react';
import { LoadingState } from './LoadingState';
import { YTSong, ActivityLogItem } from '../types';
import { Sparkles, TrendingUp, Music, Compass, Play, Plus, ListMusic, BrainCircuit, Smartphone, Download } from 'lucide-react';
import { getArtistName } from '../utils';

const ANDROID_APK_DOWNLOAD_URL = 'https://docs.google.com/uc?export=download&id=1H0XnBG7upkyXYVvAo0lSi2gimftIK_RI';

interface ExploreViewProps {
  config?: { isBlank: boolean, bgUrl: string, bgColor: string, showRecommendations: boolean };
  onPlayTrack: (track: YTSong) => void;
  onPlayMix?: (tracks: YTSong[], startIndex?: number, mixTitle?: string) => void;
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

export function ExploreView({ onPlayTrack, onPlayMix, onAddToQueue, history, activityLog, onArtistClick, config, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, currentTrack, isPlaying }: ExploreViewProps) {
  const [exploreData, setExploreData] = useState<YTSong[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<YTSong[]>([]);
  const [aiPlaylists, setAiPlaylists] = useState<{ title: string; description: string; tracks: YTSong[] }[]>([]);
  const [aiInsight, setAiInsight] = useState<{ headline: string; summary: string; tier?: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const cookie = localStorage.getItem('ytm_cookie') || '';

    fetch('/api/explore', {
      headers: {
        'x-yt-cookie': cookie,
      },
    })
      .then(r => {
        const contentType = r.headers.get('content-type');
        if (r.ok && contentType && contentType.includes('application/json')) {
          return r.json();
        }
        return { results: [] };
      })
      .then(data => {
        if (!mounted) return;
        if (data.results && Array.isArray(data.results)) {
          const songs = data.results
            .filter((t: any) => t.type === 'SONG')
            .map((t: any) => ({
              ...t,
              id: t.videoId,
            }));
          setExploreData(songs);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    setIsAiLoading(true);
    const searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    const savedAlbums = JSON.parse(localStorage.getItem('savedAlbums') || '[]');
    const followedArtists = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    let customConfig: any = undefined;
    try {
      const savedAi = localStorage.getItem('userAiConfig');
      if (savedAi) customConfig = JSON.parse(savedAi);
    } catch {}

    Promise.all([
      fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityLog,
          searchHistory,
          savedAlbums,
          followedArtists,
          customConfig,
        }),
      }).then(r => (r.ok ? r.json() : { songs: [], playlists: [] })),
      fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityLog,
          customConfig,
        }),
      }).then(r => (r.ok ? r.json() : null)),
    ])
      .then(([recData, insightData]) => {
        if (!mounted) return;
        if (recData?.songs && Array.isArray(recData.songs)) {
          setAiRecommendations(recData.songs);
        }
        if (recData?.playlists && Array.isArray(recData.playlists)) {
          setAiPlaylists(recData.playlists.filter((p: any) => Array.isArray(p.tracks) && p.tracks.length > 0));
        }
        if (insightData && insightData.headline && insightData.summary) {
          setAiInsight(insightData);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (mounted) setIsAiLoading(false);
      });

    return () => {
      mounted = false;
    };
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
  
  <div className="mb-5 mt-8 md:mt-2 px-2 md:px-0 border-b border-[var(--border-subtle)] pb-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
    <div>
      <h2 className="text-[34px] font-bold tracking-tight text-[var(--text-primary)] m-0 leading-none">Your Personal Arena</h2>
      <p className="text-xs text-[var(--text-secondary)] mt-2">
        Android app available for direct download · Google Play Store version in progress · iOS app in development
      </p>
    </div>
    <a
      href={ANDROID_APK_DOWNLOAD_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition duration-150 shrink-0 self-start lg:self-auto"
    >
      <Download className="w-3.5 h-3.5" />
      <span>Download Android App</span>
    </a>
  </div>

  <div className="mb-8 px-2 md:px-0">
    <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-sm bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
          <Smartphone className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] tracking-tight">
            MusicTouch Mobile Apps
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Download the official Android APK directly below. The Google Play Store ready version is currently in progress, and the iOS app is in active development.
          </p>
        </div>
      </div>
      <a
        href={ANDROID_APK_DOWNLOAD_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-[#222226] hover:bg-[var(--accent)] border border-white/[0.12] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-white text-xs font-bold transition duration-150 shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Get Android APK</span>
      </a>
    </div>
  </div>

  {config?.showRecommendations !== false && aiInsight && (
    <div className="mb-8 px-2 md:px-0">
      <div className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-sm bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)] shrink-0 mt-0.5">
            <BrainCircuit className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] tracking-tight">
                {aiInsight.headline}
              </h3>
              <span className="text-[10px] font-mono text-[var(--accent)] bg-[#121214] border border-white/[0.08] px-1.5 py-0.5 rounded-sm uppercase">
                {aiInsight.tier === 'tier1-nvidia'
                  ? 'NVIDIA NIM'
                  : aiInsight.tier === 'tier2-airforce'
                  ? 'DEEPSEEK-V3'
                  : aiInsight.tier === 'byok'
                  ? 'CUSTOM BYOK'
                  : 'AUTONOMOUS'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">{aiInsight.summary}</p>
          </div>
        </div>
      </div>
    </div>
  )}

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

  {config?.showRecommendations !== false && isAiLoading && (
  <div className="mb-10 px-2 md:px-0">
    <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] mb-4">Curating AI Mixes...</h3>
    <LoadingState className="py-12" />
  </div>
  )}

  {config?.showRecommendations !== false && !isAiLoading && aiPlaylists.length > 0 && (
    <div className="mb-10 px-2 md:px-0 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">Curated Mixes</h3>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm bg-[#18181b] border border-white/[0.08] text-[var(--accent)]">
            Full Queue Replace
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {aiPlaylists.map((pl, idx) => (
          <div
            key={`ai-pl-${idx}`}
            className="bg-[#18181b] border border-white/[0.08] rounded-md p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">{pl.title}</h4>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {pl.tracks.length} tracks in mix
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (onPlayMix) {
                      onPlayMix(pl.tracks, 0, pl.title);
                    } else if (pl.tracks[0]) {
                      onPlayTrack(pl.tracks[0]);
                    }
                  }}
                  className="px-2.5 py-1 rounded-sm bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[11px] font-bold flex items-center gap-1 transition duration-150 cursor-pointer shrink-0"
                >
                  <Play className="w-3 h-3 fill-current" /> Play Mix
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">{pl.description}</p>
            </div>
            <div className="divide-y divide-white/[0.06] border-t border-white/[0.08] pt-2">
              {pl.tracks.slice(0, 5).map((t, tIdx) => (
                <div
                  key={`${t.videoId}-${tIdx}`}
                  onClick={() => {
                    if (onPlayMix) {
                      onPlayMix(pl.tracks, tIdx, pl.title);
                    } else {
                      onPlayTrack(t);
                    }
                  }}
                  className="py-1.5 flex items-center justify-between gap-2 cursor-pointer hover:text-[var(--accent)] transition duration-150"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={t.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=80'}
                      alt={t.name}
                      className="w-7 h-7 rounded-sm object-cover shrink-0 border border-white/[0.08]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">{t.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">{getArtistName(t.artist)}</div>
                    </div>
                  </div>
                  <Play className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )}

  {config?.showRecommendations !== false && !isAiLoading && aiRecommendations.length > 0 && (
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
