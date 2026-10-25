import { logAction } from '../tracking';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GripHorizontal, X, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2, Minimize2, Heart, AlignLeft, List, Expand } from 'lucide-react';
import { YTSong } from '../types';
import { getArtistName, cleanSongTitle } from '../utils';
import { YouTubeEmbed, prewarmPlayableQuery } from './YouTubeEmbed';

interface PlayerProps {
  currentTrack: YTSong | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onSetIsPlaying: (state: boolean) => void;
  onNext?: () => void;
  onTrackEnded?: () => void;
  onPrevious?: () => void;
  onToggleQueue?: () => void;
  isQueueVisible?: boolean;
  volume: number;
  onVolumeChange: (vol: number) => void;
  initialPosition?: number;
  onPositionChange: (time: number, duration?: number) => void;
  onArtistClick?: (id: string, name?: string) => void;
  sleepSecondsLeft?: number | null;
  onToggleLike?: (track: YTSong) => void;
  isLiked?: boolean;
  queue?: YTSong[];
  handedness?: 'right' | 'left';
}

export function Player({ 
   currentTrack, 
   isPlaying, 
   onPlayPause, 
   onSetIsPlaying,
  onPlayStateChange,
  onNext, 
  onTrackEnded,
   onPrevious, 
   onToggleQueue,
  isQueueVisible,
  volume,
  onVolumeChange,
  onPositionChange,
  onArtistClick,
  onToggleLike,
  isLiked,
  queue = [],
  initialPosition,
  handedness = 'right'
}: PlayerProps) {
  const [played, setPlayed] = useState<number>(!isPlaying && typeof initialPosition === 'number' && !isNaN(initialPosition) ? initialPosition : 0);
  const isFirstMount = useRef(true);
  const [duration, setDuration] = useState<number>(currentTrack?.duration || 0);
  const [isMuted, setIsMuted] = useState(false);
  const [seekTo, setSeekTo] = useState<number | undefined>(undefined);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'video' | 'upnext' | 'lyrics'>('video');
  const [lyrics, setLyrics] = useState<string>('');
  const [lyricsLoading, setLyricsLoading] = useState(false);

  useEffect(() => {
    if (typeof played === 'number' && !isNaN(played)) {
      onPositionChange(played, duration);
    }
  }, [played, duration, onPositionChange]);

  const parsedLyrics = useMemo(() => {
    if (!lyrics) return [];
    const lines = lyrics.split('\n');
    const result = [];
    lines.forEach(line => {
       const match = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
       if (match) {
          const mins = parseInt(match[1]);
          const secs = parseFloat(match[2]);
          result.push({ time: mins * 60 + secs, text: match[3].trim() });
       }
    });
    return result;
  }, [lyrics]);

  const activeLyricIndex = useMemo(() => {
    if (parsedLyrics.length === 0) return -1;
    let active = -1;
    for (let i = 0; i < parsedLyrics.length; i++) {
      if (played >= parsedLyrics[i].time - 0.5) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }, [parsedLyrics, played]);

  const lyricContainerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (activeLyricIndex !== -1 && lyricContainerRef.current) {
       const activeEl = lyricContainerRef.current.querySelector(`[data-index="${activeLyricIndex}"]`);
       if (activeEl) {
          lyricContainerRef.current.scrollTo({ top: activeEl.offsetTop - lyricContainerRef.current.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
       }
    }
  }, [activeLyricIndex]);

  const [isVideoFullscreen, setIsVideoFullscreen] = useState(false);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (!isPlaying && initialPosition && initialPosition > 0) {
        setPlayed(initialPosition);
      } else {
        setPlayed(0);
      }
    } else {
      setPlayed(0);
      setSeekTo(undefined);
    }
    setDuration(currentTrack?.duration || 0);
    setLyrics('');

    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name,
        artist: getArtistName(currentTrack.artist),
        album: currentTrack.album?.name || '',
        artwork: currentTrack.thumbnails?.map(t => ({
          src: t.url,
          sizes: `${t.width}x${t.height}`,
          type: 'image/jpeg'
        })) || []
      });
    }
  }, [currentTrack]);

  // Prefetch & pre-warm next tracks in queue for instant 0ms playback transitions
  useEffect(() => {
    if (!queue || queue.length === 0) return;
    const timer = setTimeout(() => {
      queue.slice(0, 3).forEach(t => {
        if (t?.name) {
          prewarmPlayableQuery(`${getArtistName(t.artist)} ${t.name}`);
        }
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [queue, currentTrack]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => onSetIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => onSetIsPlaying(false));
      navigator.mediaSession.setActionHandler('previoustrack', onPrevious || null);
      navigator.mediaSession.setActionHandler('nexttrack', onNext || null);
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
           setPlayed(details.seekTime);
           setSeekTo(details.seekTime);
           onPositionChange(details.seekTime);
           setTimeout(() => setSeekTo(undefined), 100);
        }
      });
    }
    
    // Cleanup
    return () => {
      if ('mediaSession' in navigator) {
         navigator.mediaSession.setActionHandler('play', null);
         navigator.mediaSession.setActionHandler('pause', null);
         navigator.mediaSession.setActionHandler('previoustrack', null);
         navigator.mediaSession.setActionHandler('nexttrack', null);
         navigator.mediaSession.setActionHandler('seekto', null);
      }
    };
  }, [onSetIsPlaying, onPrevious, onNext]);

  useEffect(() => {
    if (activeTab === 'lyrics' && !lyrics && currentTrack) {
      setLyricsLoading(true);
      fetch(`/api/ytlyrics?q=${encodeURIComponent(currentTrack.name + ' ' + getArtistName(currentTrack.artist))}`)
        .then(r => r.json())
        .then(d => {
           setLyrics(d.lyrics || "No lyrics found.");
           setLyricsLoading(false);
        })
        .catch(() => {
           setLyrics("Error loading lyrics.");
           setLyricsLoading(false);
        });
    }
  }, [activeTab, currentTrack, lyrics]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isNowPlayingOpen) return;
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'Escape' || e.key === 'Backspace') {
        setIsNowPlayingOpen(false);
        setIsVideoFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNowPlayingOpen]);

  if (!currentTrack) return null;

  const activeVolume = isMuted ? 0 : volume;

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setPlayed(val);
    setSeekTo(val);
    onPositionChange(val);
    setTimeout(() => setSeekTo(undefined), 100);
  };

    const [miniPos, setMiniPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number, startY: number, initialX: number, initialY: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isNowPlayingOpen) return;
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, initialX: miniPos.x, initialY: miniPos.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setMiniPos({ x: dragRef.current.initialX + dx, y: dragRef.current.initialY + dy });
  };
  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  
  const albumArtUrl = currentTrack.thumbnails?.[1]?.url || currentTrack.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&q=80&w=100&h=100';

  return (
    <>
      {/* PERSISTENT YOUTUBE EMBED CONTAINER */}
      {/* Handled dynamically depending on view states */}
      <div 
        className={`fixed transition-all ${isDragging ? 'duration-0' : 'duration-300'} ${
         isNowPlayingOpen
           ? (activeTab === 'video'
                ? (isVideoFullscreen
                    ? 'inset-0 w-full h-full z-[60] bg-black'
                    : 'top-14 md:top-16 left-1/2 -translate-x-1/2 w-[88%] sm:w-[70%] md:w-[48%] max-w-xl max-h-[34vh] md:max-h-[38vh] aspect-video rounded-2xl shadow-2xl opacity-100 z-[55] overflow-hidden border border-white/10')
               : 'opacity-0 pointer-events-none fixed -left-[9999px] w-[260px] aspect-video z-[-1]')
           : `bottom-28 md:bottom-24 ${handedness === 'left' ? 'left-4' : 'right-4'} w-[260px] max-w-[calc(100vw-32px)] aspect-video rounded-xl shadow-2xl opacity-100 pointer-events-auto border border-white/20 bg-black overflow-hidden z-40 group/pip`
        }`}
        style={!isNowPlayingOpen ? { transform: `translate(${miniPos.x}px, ${miniPos.y}px)`, touchAction: 'none' } : {}}
      >
        {!isNowPlayingOpen && (
           <>
             <div 
               className="absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent z-[62] flex items-center justify-center cursor-grab active:cursor-grabbing group/drag opacity-60 hover:opacity-100 transition-opacity"
               onPointerDown={handlePointerDown}
               onPointerMove={handlePointerMove}
               onPointerUp={handlePointerUp}
               onPointerCancel={handlePointerUp}
               title="Drag PIP video"
             >
                <div className="w-8 h-1 bg-white/50 rounded-full" />
             </div>
             <button
               onClick={() => { setIsNowPlayingOpen(true); setActiveTab('video'); }}
               className="absolute top-1.5 right-1.5 p-1 bg-black/60 hover:bg-black/90 rounded-md text-white/80 hover:text-white transition opacity-0 group-hover/pip:opacity-100 z-[63]"
               title="Expand to Fullscreen"
             >
               <Maximize2 className="w-3.5 h-3.5" />
             </button>
           </>
        )}
        <YouTubeEmbed 
           query={`${getArtistName(currentTrack.artist)} ${currentTrack.name}`} 
           isPlaying={isPlaying} 
           volume={activeVolume} 
           onEnded={() => {
             if (onTrackEnded) onTrackEnded();
             else if (onNext) onNext();
           }} 
           onDurationChange={(d) => { if (typeof d === 'number' && !isNaN(d) && d > 0) setDuration(d); }} 
           onProgress={(p) => { if (typeof p === 'number' && !isNaN(p) && p >= 0) setPlayed(p); }} 
           seekTo={seekTo}
           onPlayStateChange={onPlayStateChange} 
         />
         {isNowPlayingOpen && activeTab === 'video' && (
            <button 
               onClick={() => setIsVideoFullscreen(!isVideoFullscreen)}
               className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/80 rounded-full text-white transition z-[61]"
            >
               {isVideoFullscreen ? <Minimize2 className="w-5 h-5" /> : <Expand className="w-5 h-5" />}
            </button>
         )}
      </div>

      {/* FULL SCREEN OVERLAY BACKGROUND & CONTROLS */}
      {isNowPlayingOpen && (
        <div className="fixed inset-0 z-[50] bg-[var(--surface-base)] flex flex-col animate-in fade-in duration-300">
          <div className="flex justify-between items-center px-6 py-4 relative z-10 shrink-0 border-b border-[var(--border-str)]/40">
             <button 
               onClick={() => { setIsNowPlayingOpen(false); setIsVideoFullscreen(false); }} 
               className="p-2.5 bg-[var(--surface-raised)] rounded-full hover:bg-[var(--surface-elevated)] transition text-[var(--text-primary)] cursor-pointer"
               title="Minimize"
             >
               <Minimize2 className="w-5 h-5" />
             </button>
             
             <div className="flex items-center gap-2">
               <span className="text-xs uppercase font-extrabold tracking-widest text-[var(--accent)]">Now Playing</span>
             </div>

             {onToggleLike ? (
               <button 
                 onClick={() => onToggleLike(currentTrack)} 
                 className={`p-2.5 rounded-full transition cursor-pointer ${isLiked ? 'text-red-500 bg-red-500/10' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-raised)]'}`}
                 title={isLiked ? "Unlike" : "Like"}
               >
                 <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
               </button>
             ) : (
               <div className="w-10" />
             )}
          </div>
          
          {/* Center Spacer Area for Reduced Video */}
          <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-0">
             <div className="w-[88%] sm:w-[70%] md:w-[48%] max-w-xl max-h-[34vh] md:max-h-[38vh] aspect-video rounded-2xl mx-auto shrink-0" />
          </div>

          {/* Fixed Bottom Controls in Fullscreen */}
          <div className="w-full max-w-xl mx-auto shrink-0 flex flex-col gap-3 sm:gap-4 px-6 pb-6 pt-1">
             <div className="text-center flex flex-col items-center">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] mb-0.5 line-clamp-1">{cleanSongTitle(currentTrack.name)}</h2>
                <p 
                  className="text-sm sm:text-base text-[var(--text-secondary)] font-semibold cursor-pointer hover:text-[var(--accent)] transition-colors line-clamp-1"
                  onClick={() => {
                     setIsNowPlayingOpen(false);
                     if (onArtistClick && currentTrack.artist) {
                       const aName = getArtistName(currentTrack.artist);
                       const aId = Array.isArray(currentTrack.artist) ? currentTrack.artist[0]?.artistId : currentTrack.artist.artistId;
                       onArtistClick(aId || aName, aName);
                     }
                  }}
                >
                  {getArtistName(currentTrack.artist)}
                </p>
             </div>
             
             <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[var(--text-muted)] w-10 text-right">{formatTime(played)}</span>
                <input 
                  type="range" 
                  min={0} 
                  max={duration || 100} 
                  value={typeof played === 'number' && !isNaN(played) ? played : 0} 
                  onChange={handleSeek} 
                  className="flex-1 h-2 rounded-full appearance-none bg-[var(--surface-elevated)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer touch-none" 
                />
                <span className="text-xs font-mono text-[var(--text-muted)] w-10">{duration > 0 ? formatTime(duration) : "--:--"}</span>
             </div>
              
             <div className="flex items-center justify-center gap-6 sm:gap-8 pt-1">
                <button onClick={() => { logAction('click', 'prev_track'); onPrevious && onPrevious(); }} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer" title="Previous"><SkipBack className="w-7 h-7 fill-current" /></button>
                <button onClick={() => { logAction('click', 'play_pause'); onPlayPause(); }} className="w-14 h-14 sm:w-16 sm:h-16 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition shadow-lg shadow-[var(--accent)]/30 cursor-pointer" title={isPlaying ? "Pause" : "Play"}>
                  {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-0.5" />}
                </button>
                <button onClick={() => { logAction('click', 'next_track'); onNext && onNext(); }} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer" title="Next"><SkipForward className="w-7 h-7 fill-current" /></button>
             </div>

             <div className="flex items-center justify-center gap-3 pt-1">
               <button onClick={() => setIsMuted(!isMuted)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer" title={isMuted ? "Unmute" : "Mute"}>
                 {isMuted || activeVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
               </button>
               <input 
                 type="range" 
                 min={0} 
                 max={1} 
                 step={0.01} 
                 value={typeof activeVolume === 'number' && !isNaN(activeVolume) ? activeVolume : 1} 
                 onChange={e => onVolumeChange(parseFloat(e.target.value))} 
                 className="w-28 sm:w-36 h-1.5 rounded-full appearance-none bg-[var(--surface-elevated)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer" 
               />
             </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR (When minimized) */}
      <div className={`h-16 md:h-20 bg-[var(--surface-raised)]/95 backdrop-blur-lg md:bg-[var(--surface-raised)] border border-[var(--border-str)] md:border-l-0 md:border-r-0 md:border-b-0 flex items-center px-2 md:px-4 justify-between fixed md:relative bottom-[calc(92px+env(safe-area-inset-bottom))] md:bottom-auto left-2 right-2 md:left-auto md:right-auto z-[45] rounded-xl md:rounded-none shadow-2xl md:shadow-none overflow-hidden ${handedness === 'left' ? 'flex-row-reverse md:flex-row' : ''}`}>
        <div className="absolute top-0 left-0 w-full h-0.5 bg-[var(--border-subtle)]">
          <div className="h-full bg-[var(--accent)] relative" style={{ width: `${duration ? (played / duration) * 100 : 0}%` }} />
        </div>
        
        <div className={`flex items-center gap-3 md:gap-4 w-1/3 min-w-[170px] ${handedness === 'left' ? 'justify-end md:justify-start' : 'justify-start'}`}>
          <div className="relative group cursor-pointer shrink-0" onClick={() => setIsNowPlayingOpen(true)}>
            <img src={albumArtUrl} alt="Album Art" className={`w-12 h-12 md:w-14 md:h-14 rounded-lg object-cover shadow-sm transition-all ${isNowPlayingOpen ? 'opacity-0' : 'opacity-100 group-hover:brightness-50'}`} />
            {!isNowPlayingOpen && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-5 h-5 text-white" />
              </div>
            )}
          </div>
          <div className={`flex flex-col min-w-0 ${handedness === 'left' ? 'text-right md:text-left' : 'text-left'}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="text-sm font-bold text-[var(--text-primary)] truncate cursor-pointer hover:underline" onClick={() => setIsNowPlayingOpen(true)}>{currentTrack.name}</div>
              {isPlaying && (
                <div className="flex items-end space-x-0.5 h-3 shrink-0" title="Now playing">
                  <div className="w-0.5 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite] h-full" />
                  <div className="w-0.5 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_200ms] h-2/3" />
                  <div className="w-0.5 bg-[var(--accent)] rounded-t-sm animate-[bounce_1s_infinite_400ms] h-4/5" />
                </div>
              )}
            </div>
            <div className="text-xs text-[var(--text-secondary)] truncate hover:underline cursor-pointer" onClick={() => {
              if (onArtistClick && currentTrack.artist) {
                const aName = getArtistName(currentTrack.artist);
                const aId = Array.isArray(currentTrack.artist) ? currentTrack.artist[0]?.artistId : currentTrack.artist.artistId;
                onArtistClick(aId || aName, aName);
              }
            }}>{getArtistName(currentTrack.artist)}</div>
          </div>
          {onToggleLike && (
            <button onClick={() => onToggleLike(currentTrack)} className="ml-2 hidden sm:block shrink-0">
               <Heart className={`w-5 h-5 ${isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`} />
            </button>
          )}
        </div>
        
        <div className="flex flex-col items-center max-w-lg w-full px-2 md:px-4">
          <div className="flex items-center gap-3 sm:gap-4 md:gap-6">
            <button onClick={() => { logAction('click', 'prev_track'); onPrevious && onPrevious(); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-1"><SkipBack className="w-5 h-5 fill-current" /></button>
            <button onClick={() => { logAction('click', 'play_pause'); onPlayPause(); }} className="w-10 h-10 bg-[var(--text-primary)] text-[var(--surface-base)] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition shadow-sm">
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <button onClick={() => { logAction('click', 'next_track'); onNext && onNext(); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition p-1"><SkipForward className="w-5 h-5 fill-current" /></button>
          </div>
        </div>
        
        <div className={`flex items-center justify-end gap-4 w-1/3 min-w-[80px] md:min-w-[150px] ${handedness === 'left' ? 'order-first md:order-last justify-start md:justify-end' : ''}`}>
          <div className="hidden md:flex items-center gap-2 w-24">
            <button onClick={() => setIsMuted(!isMuted)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition">
              {activeVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input type="range" min={0} max={1} step={0.01} value={typeof activeVolume === 'number' && !isNaN(activeVolume) ? activeVolume : 1} onChange={(e) => onVolumeChange(parseFloat(e.target.value))} className="w-full h-1 bg-[var(--surface-elevated)] rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--text-primary)] cursor-pointer" />
          </div>
        </div>
      </div>
    </>
  );
}
