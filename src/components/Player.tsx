import { logAction } from '../tracking';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GripHorizontal, X, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2, Minimize2, Heart, AlignLeft, List, Expand } from 'lucide-react';
import { YTSong } from '../types';
import { getArtistName } from '../utils';
import { YouTubeEmbed } from './YouTubeEmbed';

interface PlayerProps {
  currentTrack: YTSong | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onSetIsPlaying: (state: boolean) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onToggleQueue?: () => void;
  isQueueVisible?: boolean;
  volume: number;
  onVolumeChange: (vol: number) => void;
  initialPosition?: number;
  onPositionChange: (time: number) => void;
  onArtistClick?: (id: string) => void;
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
  const [played, setPlayed] = useState(initialPosition || 0);
  const isFirstMount = useRef(true);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [seekTo, setSeekTo] = useState<number | undefined>(initialPosition);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'video' | 'upnext' | 'lyrics'>('video');
  const [lyrics, setLyrics] = useState<string>('');
  const [lyricsLoading, setLyricsLoading] = useState(false);

  useEffect(() => {
    onPositionChange(played);
  }, [played, onPositionChange]);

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
      if (initialPosition) {
         setPlayed(initialPosition);
         setSeekTo(initialPosition);
         setTimeout(() => setSeekTo(undefined), 500);
      }
    } else {
      setPlayed(0);
      // Removed setSeekTo(0): YouTube automatically begins at 0 on video load.
      // Eliminates the audio restart bug on the previous song!
    }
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

  // Prefetch & pre-warm next track in queue for instant playback transitions
  useEffect(() => {
    if (!queue || queue.length === 0 || !isPlaying) return;
    const nextTrack = queue[0];
    if (!nextTrack) return;
    const prewarmQuery = `${getArtistName(nextTrack.artist)} ${nextTrack.name}`;
    const timer = setTimeout(() => {
      fetch(`/api/find-playable?q=${encodeURIComponent(prewarmQuery)}`).catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [queue, currentTrack, isPlaying]);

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
                    : 'top-20 left-1/2 -translate-x-1/2 w-[90%] md:w-[60%] max-w-4xl aspect-video rounded-xl shadow-2xl opacity-100 z-[55]')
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
           onEnded={() => onNext && onNext()} 
           onDurationChange={setDuration} 
           onProgress={setPlayed} 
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
          <div className="flex justify-between items-center p-6 relative z-10 shrink-0 border-b border-[var(--border-str)]">
             <button onClick={() => { setIsNowPlayingOpen(false); setIsVideoFullscreen(false); }} className="p-2 bg-[var(--surface-raised)] rounded-full hover:bg-[var(--surface-elevated)] transition">
               <Minimize2 className="w-5 h-5 text-[var(--text-primary)]" />
             </button>
             
             <div className="flex bg-[var(--surface-raised)] p-1 rounded-full">
               <button onClick={() => setActiveTab('video')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition ${activeTab === 'video' ? 'bg-[var(--surface-base)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>Video</button>
               <button onClick={() => setActiveTab('lyrics')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition ${activeTab === 'lyrics' ? 'bg-[var(--surface-base)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>Lyrics</button>
               <button onClick={() => setActiveTab('upnext')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition ${activeTab === 'upnext' ? 'bg-[var(--surface-base)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>Up Next</button>
             </div>

             <div className="w-9" />
          </div>
          
          <div className="flex-1 flex flex-col justify-between overflow-y-auto w-full pb-8">
            
            {/* Main Content Area based on Tab */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 mt-8 md:mt-0">
               {activeTab === 'video' && (
                  <div className="w-full max-w-4xl aspect-video" /> 
                  // Spacer for the absolute positioned video embed
               )}

               {activeTab === 'lyrics' && (
                  <div className="w-full max-w-2xl text-center mx-auto space-y-6">
                     <h3 className="text-2xl font-black text-[var(--text-primary)]">Lyrics</h3>
                     {lyricsLoading ? (
                        <p className="text-[var(--text-muted)] animate-pulse">Loading lyrics...</p>
                     ) : (
                        

                        <div 
                          className="w-full max-w-2xl text-center mx-auto space-y-4 max-h-[50vh] overflow-y-auto px-4 lyrics-scroll" 
                          ref={lyricContainerRef}
                        >
                           {parsedLyrics.length > 0 ? parsedLyrics.map((line, i) => (
                              <p key={i} data-index={i} className={`text-xl md:text-3xl font-bold leading-relaxed tracking-tight transition-all duration-300 ${activeLyricIndex === i ? 'text-[var(--accent)] scale-105' : 'text-[var(--text-primary)] opacity-50'}`}>
                                 {line.text || ' '}
                              </p>
                           )) : (
                              <p className="text-xl md:text-3xl font-bold leading-relaxed tracking-tight text-[var(--text-primary)] whitespace-pre-wrap">
                                {lyrics}
                              </p>
                           )}
                        </div>

                     )}
                  </div>
               )}

               {activeTab === 'upnext' && (
                  <div className="w-full max-w-2xl mx-auto flex flex-col items-start text-left space-y-4 max-h-[50vh] overflow-y-auto pr-2">
                     <h3 className="text-2xl font-black text-[var(--text-primary)] sticky top-0 bg-[var(--surface-base)] pb-4 w-full z-10">Up Next</h3>
                     {queue && queue.length > 0 ? (
                        queue.map((track, i) => (
                           <div key={i} className="flex items-center gap-4 p-3 hover:bg-[var(--surface-raised)] rounded-xl w-full transition group">
                              <img src={track.thumbnails?.[0]?.url} alt={track.name} className="w-12 h-12 rounded-lg object-cover" />
                              <div className="flex-1 min-w-0">
                                 <div className="font-bold text-[var(--text-primary)] truncate">{track.name}</div>
                                 <div className="text-sm text-[var(--text-secondary)] truncate">{getArtistName(track.artist)}</div>
                              </div>
                           </div>
                        ))
                     ) : (
                        <p className="text-[var(--text-muted)]">Queue is empty. We'll play something similar next.</p>
                     )}
                  </div>
               )}
            </div>

            {/* Bottom Controls in Fullscreen */}
            <div className="w-full max-w-2xl mx-auto mt-auto shrink-0 flex flex-col gap-6 px-4 pt-8">
               <div className="text-center md:text-left flex flex-col items-center">
                  <h2 className="text-2xl md:text-3xl font-black tracking-tight text-[var(--text-primary)] mb-1 line-clamp-1">{currentTrack.name}</h2>
                  <p 
                    className="text-lg text-[var(--text-secondary)] font-medium cursor-pointer hover:text-[var(--accent)] transition-colors"
                    onClick={() => {
                       setIsNowPlayingOpen(false);
                       if (onArtistClick && currentTrack.artist && !Array.isArray(currentTrack.artist)) {
                         onArtistClick(currentTrack.artist.artistId || '');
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
                    value={played} 
                    onChange={handleSeek} 
                    className="flex-1 h-2 rounded-full appearance-none bg-[var(--surface-elevated)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer touch-none" 
                  />
                  <span className="text-xs font-mono text-[var(--text-muted)] w-10">{duration > 0 ? formatTime(duration) : "--:--"}</span>
               </div>
                
               <div className="flex items-center justify-center gap-8">
                  <button onClick={() => { logAction('click', 'prev_track'); onPrevious && onPrevious(); }} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipBack className="w-8 h-8 fill-current" /></button>
                  <button onClick={() => { logAction('click', 'play_pause'); onPlayPause(); }} className="w-16 h-16 bg-[var(--text-primary)] text-[var(--surface-base)] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition shadow-lg shadow-black/20">
                    {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                  </button>
                  <button onClick={() => { logAction('click', 'next_track'); onNext && onNext(); }} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipForward className="w-8 h-8 fill-current" /></button>
               </div>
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
            <div className="text-sm font-bold text-[var(--text-primary)] truncate cursor-pointer hover:underline" onClick={() => setIsNowPlayingOpen(true)}>{currentTrack.name}</div>
            <div className="text-xs text-[var(--text-secondary)] truncate hover:underline cursor-pointer" onClick={() => {
              if (onArtistClick && currentTrack.artist && !Array.isArray(currentTrack.artist)) {
                onArtistClick(currentTrack.artist.artistId || '');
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
            <input type="range" min={0} max={1} step={0.01} value={activeVolume} onChange={(e) => onVolumeChange(parseFloat(e.target.value))} className="w-full h-1 bg-[var(--surface-elevated)] rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--text-primary)] cursor-pointer" />
          </div>
        </div>
      </div>
    </>
  );
}
