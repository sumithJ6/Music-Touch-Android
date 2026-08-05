import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, ListMusic, Maximize2, Minimize2, Heart } from 'lucide-react';
import { YTSong } from '../types';
import { getArtistName } from '../utils';
import { YouTubeEmbed } from './YouTubeEmbed';

interface PlayerProps {
  currentTrack: YTSong | null;
  isPlaying: boolean;
  onPlayPause: () => void;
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
}

export function Player({ 
  currentTrack, 
  isPlaying, 
  onPlayPause, 
  onSetIsPlaying,
  onNext, 
  onPrevious, 
  onToggleQueue,
  isQueueVisible,
  volume,
  onVolumeChange,
  onPositionChange,
  onArtistClick,
  onToggleLike,
  isLiked
}: PlayerProps) {
  const [played, setPlayed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [seekTo, setSeekTo] = useState<number | undefined>(undefined);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);

  useEffect(() => {
    setPlayed(0);
  }, [currentTrack?.videoId]);

  if (!currentTrack) return null;

  const activeVolume = isMuted ? 0 : volume;
  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "0:00";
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

  const albumArtUrl = currentTrack.thumbnails?.[1]?.url || currentTrack.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&q=80&w=100&h=100';
  const query = `${getArtistName(currentTrack.artist)} ${currentTrack.name}`;

  return (
    <>
      {/* PERSISTENT YOUTUBE EMBED CONTAINER */}
      {/* We mount it once so it doesn't lose state. When fullscreen, it takes up the large view. When minimized, it hides or shrinks. */}
      <div className={`fixed z-[51] transition-all duration-300 ${isNowPlayingOpen ? 'top-[10%] md:top-1/4 left-1/2 -translate-x-1/2 w-[90%] md:w-[45%] max-w-2xl aspect-video rounded-xl shadow-2xl opacity-100' : 'bottom-24 right-4 w-56 md:w-72 aspect-video rounded-lg shadow-xl opacity-100 pointer-events-auto border border-[var(--border-str)] bg-black overflow-hidden'}`}>
        <YouTubeEmbed 
          query={`${getArtistName(currentTrack.artist)} ${currentTrack.name} audio`} 
          isPlaying={isPlaying} 
          volume={activeVolume} 
          onEnded={() => onNext && onNext()} 
          onDurationChange={setDuration} 
          onProgress={setPlayed} 
          seekTo={seekTo} 
        />
      </div>

      {/* FULL SCREEN OVERLAY BACKGROUND & CONTROLS */}
      {isNowPlayingOpen && (
        <div className="fixed inset-0 z-[50] bg-[var(--surface-base)] flex flex-col p-6 animate-in fade-in duration-300">
          <div className="flex justify-between items-center mb-8 relative z-10">
             <button onClick={() => setIsNowPlayingOpen(false)} className="p-2 bg-[var(--surface-raised)] rounded-full hover:bg-[var(--surface-elevated)] transition">
               <Minimize2 className="w-5 h-5 text-[var(--text-primary)]" />
             </button>
             <div className="text-center">
               <div className="text-xs font-bold text-[var(--text-muted)] tracking-widest uppercase">Now Playing</div>
             </div>
             <div className="w-9" />
          </div>
          
          <div className="flex-1 flex flex-col md:flex-row gap-8 items-end md:items-center justify-center max-w-5xl mx-auto w-full pb-10">
            <div className="w-full md:w-1/2 hidden md:block" /> {/* Spacer for video */}
            
            <div className="w-full md:w-1/2 flex flex-col justify-center max-w-md mx-auto space-y-8 mt-60 md:mt-0">
               <div className="text-center md:text-left">
                  <h2 className="text-2xl md:text-4xl font-black tracking-tight text-[var(--text-primary)] mb-2 line-clamp-2">{currentTrack.name}</h2>
                  <p 
                    className="text-lg md:text-xl text-[var(--text-secondary)] font-medium cursor-pointer hover:text-[var(--accent)] transition-colors"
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
               
               {/* Controls */}
               <div className="space-y-6">
                 <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-[var(--text-muted)]">{formatTime(played)}</span>
                    <input type="range" min={0} max={duration || 100} value={played} onChange={handleSeek} className="flex-1 h-1.5 rounded-full appearance-none bg-[var(--surface-elevated)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer" />
                    <span className="text-xs font-mono text-[var(--text-muted)]">{formatTime(duration)}</span>
                 </div>
                 
                 <div className="flex items-center justify-center md:justify-start gap-8">
                    <button onClick={onPrevious} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipBack className="w-8 h-8 fill-current" /></button>
                    <button onClick={onPlayPause} className="w-16 h-16 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition shadow-lg shadow-[var(--accent)]/20">
                      {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                    </button>
                    <button onClick={onNext} className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipForward className="w-8 h-8 fill-current" /></button>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR */}
      <div className="h-20 bg-[var(--surface-raised)] border-t border-[var(--border-str)] flex items-center px-4 justify-between relative z-[40]">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-[var(--border-subtle)]">
          <div className="h-full bg-[var(--accent)] relative" style={{ width: `${duration ? (played / duration) * 100 : 0}%` }} />
        </div>
        
        <div className="flex items-center gap-3 md:gap-4 w-1/3 min-w-[200px]">
          <div className="relative group cursor-pointer" onClick={() => setIsNowPlayingOpen(true)}>
            <img src={albumArtUrl} alt="Album Art" className={`w-12 h-12 md:w-14 md:h-14 rounded-lg object-cover shadow-sm transition-all ${isNowPlayingOpen ? 'opacity-0' : 'opacity-100 group-hover:brightness-50'}`} />
            {!isNowPlayingOpen && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-5 h-5 text-white" />
              </div>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="text-sm font-bold text-[var(--text-primary)] truncate cursor-pointer hover:underline" onClick={() => setIsNowPlayingOpen(true)}>{currentTrack.name}</div>
            <div className="text-xs text-[var(--text-secondary)] truncate hover:underline cursor-pointer" onClick={() => {
              if (onArtistClick && currentTrack.artist && !Array.isArray(currentTrack.artist)) {
                onArtistClick(currentTrack.artist.artistId || '');
              }
            }}>{getArtistName(currentTrack.artist)}</div>
          </div>
          {onToggleLike && (
            <button onClick={() => onToggleLike(currentTrack)} className="ml-2 hidden sm:block">
               <Heart className={`w-5 h-5 ${isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`} />
            </button>
          )}
        </div>
        
        <div className="flex flex-col items-center max-w-lg w-full px-4">
          <div className="flex items-center gap-4 md:gap-6">
            <button onClick={onPrevious} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipBack className="w-5 h-5 fill-current" /></button>
            <button onClick={onPlayPause} className="w-10 h-10 bg-[var(--text-primary)] text-[var(--surface-base)] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition">
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <button onClick={onNext} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"><SkipForward className="w-5 h-5 fill-current" /></button>
          </div>
        </div>
        
        <div className="flex items-center justify-end gap-4 w-1/3 min-w-[150px]">
          <div className="hidden md:flex items-center gap-2 w-24">
            <button onClick={() => setIsMuted(!isMuted)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition">
              {activeVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input type="range" min={0} max={1} step={0.01} value={activeVolume} onChange={(e) => onVolumeChange(parseFloat(e.target.value))} className="w-full h-1 bg-[var(--surface-elevated)] rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--text-primary)] cursor-pointer" />
          </div>
          <button onClick={onToggleQueue} className={`p-2 rounded-lg transition-colors ${isQueueVisible ? 'bg-[var(--surface-elevated)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
            <ListMusic className="w-5 h-5" />
          </button>
        </div>
      </div>
    </>
  );
}
