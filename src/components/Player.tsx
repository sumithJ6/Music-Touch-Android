import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Flame, Zap } from 'lucide-react';
import ReactPlayer from 'react-player';
import { YTSong } from '../types';

interface PlayerProps {
  currentTrack: YTSong | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onToggleQueue?: () => void;
  isQueueVisible?: boolean;
  volume: number;
  onVolumeChange: (vol: number) => void;
  initialPosition?: number;
  onPositionChange: (time: number) => void;
  sleepSecondsLeft?: number | null;
}

export function Player({ 
  currentTrack, 
  isPlaying, 
  onPlayPause, 
  onNext, 
  onPrevious, 
  onToggleQueue, 
  isQueueVisible,
  volume,
  onVolumeChange,
  initialPosition,
  onPositionChange,
  sleepSecondsLeft
}: PlayerProps) {
  const [duration, setDuration] = useState(0);
  const [played, setPlayed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loop, setLoop] = useState(false);
  
  const playerRef = useRef<ReactPlayer>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasSeekedRef = useRef<string | null>(null);

  const cleanSongTitle = (title?: string) => {
    if (!title) return '';
    const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
    return cleaned || title;
  };

  // Setup Media Session API and Initial Seek
  useEffect(() => {
    if (initialPosition && playerRef.current && currentTrack && hasSeekedRef.current !== currentTrack.videoId) {
      playerRef.current.seekTo(initialPosition, 'seconds');
      setPlayed(initialPosition);
      hasSeekedRef.current = currentTrack.videoId;
    }

    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: cleanSongTitle(currentTrack.name),
        artist: Array.isArray(currentTrack.artist)
          ? currentTrack.artist.map(a => a.name).join(', ')
          : currentTrack.artist?.name || 'Unknown Artist',
        album: currentTrack.album?.name || 'Album',
        artwork: [
          { src: currentTrack.thumbnails?.[1]?.url || currentTrack.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop', sizes: '512x512', type: 'image/jpeg' }
        ]
      });

      navigator.mediaSession.setActionHandler('play', onPlayPause);
      navigator.mediaSession.setActionHandler('pause', onPlayPause);
      navigator.mediaSession.setActionHandler('previoustrack', onPrevious || null);
      navigator.mediaSession.setActionHandler('nexttrack', onNext || null);
      
      return () => {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
      };
    }
  }, [currentTrack]); // Only re-run when the track actually changes

  // Infinite ambient or active canvas visualizer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 96;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      
      // We will render beautiful pulsing pink & blue wave bars matching playstate
      const count = Math.min(100, Math.floor(width / 8));
      const barWidth = Math.max(3, (width / count) - 4);
      const speed = isPlaying ? 0.08 : 0.015;
      const multiplier = isPlaying ? 0.7 : 0.15;
      
      phase += speed;
      
      for (let i = 0; i < count; i++) {
        const factor = (i / count) * Math.PI * 4;
        const wave = Math.sin(factor + phase) * Math.cos(factor * 0.4 - phase * 0.6);
        const barHeight = (Math.abs(wave) * (height / 1.8) * multiplier) + 2;
        
        const x = (i / count) * width;
        const y = height - barHeight;
        
        // Draw elegant gradient columns with subtle glow
        const grad = ctx.createLinearGradient(x, y, x, height);
        grad.addColorStop(0, 'rgba(236, 72, 153, 0.6)'); // pink-500
        grad.addColorStop(0.5, 'rgba(59, 130, 246, 0.3)'); // blue-500
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        
        ctx.fillStyle = grad;
        // adding a subtle shadow to bars
        ctx.shadowColor = 'rgba(236, 72, 153, 0.2)';
        ctx.shadowBlur = 8;
        ctx.fillRect(x, y, barWidth, barHeight);
        ctx.shadowBlur = 0; // reset
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const date = new Date(seconds * 1000);
    const hh = date.getUTCHours();
    const mm = date.getUTCMinutes();
    const ss = date.getUTCSeconds().toString().padStart(2, '0');
    if (hh) {
      return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
    }
    return `${mm}:${ss}`;
  };

  if (!currentTrack) return null;

  const currentThumbnail = currentTrack.thumbnails?.[1]?.url || currentTrack.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
  const artistName = Array.isArray(currentTrack.artist) 
    ? currentTrack.artist.map(a => a.name).join(', ') 
    : currentTrack.artist?.name;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-5xl bg-zinc-950/85 backdrop-blur-2xl border border-zinc-800/80 rounded-2xl shadow-2xl shadow-black/80 z-50 flex flex-col p-3 transition-all duration-350 hover:border-pink-500/40 overflow-hidden">
      
      {/* Dynamic Animated Canvas Spectrum Visualizer (Rendered in background of track container) */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-x-0 bottom-0 w-full h-[150%] pointer-events-none opacity-50 -z-10 translate-y-1/4" 
      />

      {/* Hidden ReactPlayer inside player */}
      <ReactPlayer
        ref={playerRef}
        url={`https://www.youtube.com/watch?v=${currentTrack.videoId}`}
        playing={isPlaying && !seeking}
        volume={volume}
        muted={isMuted}
        playbackRate={playbackRate}
        loop={loop}
        width="0"
        height="0"
        onProgress={(e: any) => {
          if (!seeking) {
            setPlayed(e.playedSeconds);
            onPositionChange(e.playedSeconds);
          }
        }}
        onDuration={(total: number) => setDuration(total)}
        onBuffer={() => setIsBuffering(true)}
        onBufferEnd={() => setIsBuffering(false)}
        onEnded={() => {
          if (!loop) {
            onNext && onNext();
          }
        }}
        config={{
          youtube: {
            playerVars: { disablekb: 1 },
          }
        }}
      />

      {/* Main Track Controls */}
      <div className="flex items-center justify-between gap-3 relative z-10 px-2.5">
        
        {/* Left column: Track image and identifiers */}
        <div className="flex items-center flex-1 min-w-0 md:max-w-[30%]">
          <div className="relative shrink-0">
            {isPlaying && (
               <div className="absolute inset-0 bg-pink-500 blur-xl opacity-20 rounded-full animate-pulse-slow"></div>
            )}
            <img 
              src={currentThumbnail} 
              alt="artwork" 
              className={`relative z-10 w-11 h-11 sm:w-13 sm:h-13 rounded-xl object-cover flex-shrink-0 shadow-lg border border-zinc-800/50 transition-transform duration-500 ${isPlaying ? 'scale-105' : 'scale-95 opacity-80'}`} 
            />
          </div>
          <div className="ml-3 flex-1 min-w-0 select-none">
            <h4 className="text-white font-bold text-xs sm:text-sm line-clamp-1 leading-tight tracking-tight hover:text-pink-400 transition-colors cursor-pointer" title={currentTrack.name}>
              {cleanSongTitle(currentTrack.name)}
            </h4>
            <div className="text-zinc-400 text-[10px] sm:text-xs truncate mt-1 flex items-center gap-1.5 leading-none">
              <span className="truncate font-medium text-zinc-350">{artistName || 'Unknown Artist'}</span>
              <span className="text-zinc-700 font-bold">•</span>
              <span className="font-mono text-zinc-400 whitespace-nowrap bg-zinc-900/80 px-1.5 py-0.5 rounded border border-zinc-800/60 shadow-inner">
                {formatTime(played)} / {formatTime(duration)}
              </span>
            </div>
          </div>
        </div>

        {/* Center column: Primary Playback buttons */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button 
            onClick={() => setPlaybackRate(prev => prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : prev === 1.5 ? 2 : 1)}
            className="hidden sm:flex text-zinc-400 hover:text-white transition-all text-[9px] font-black w-7 h-7 items-center justify-center rounded-full bg-zinc-900/60 border border-zinc-800/60 hover:border-zinc-700"
            title="Speed Control"
          >
            {playbackRate}x
          </button>

          <button 
            onClick={onPrevious}
            className="text-zinc-400 hover:text-white transition disabled:opacity-20 disabled:pointer-events-none p-2 cursor-pointer"
            disabled={!onPrevious}
            title="Previous song"
          >
            <SkipBack className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          </button>
          
          <button 
            onClick={onPlayPause}
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition cursor-pointer shadow-lg shadow-pink-500/5 hover:shadow-white/10"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin text-pink-500" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current" />
            ) : (
              <Play className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current ml-0.5" />
            )}
          </button>

          <button 
            onClick={onNext}
            className="text-zinc-400 hover:text-white transition disabled:opacity-20 disabled:pointer-events-none p-2 cursor-pointer"
            disabled={!onNext}
            title="Next song"
          >
            <SkipForward className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          </button>

          <button
            onClick={() => setLoop(!loop)}
            className={`hidden sm:flex transition-all p-1.5 w-7 h-7 items-center justify-center rounded-full border ${loop ? 'text-pink-500 bg-pink-500/10 border-pink-500/15' : 'text-zinc-400 bg-zinc-900/60 border-zinc-800/60 hover:text-white'}`}
            title={loop ? "Repeat Song: On" : "Repeat Song: Off"}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right column: Action shortcuts / volumes */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-3 pl-2 shrink-0 md:min-w-[20%]">
          {sleepSecondsLeft !== undefined && sleepSecondsLeft !== null && (
            <div className="flex items-center gap-1 bg-pink-500/10 border border-pink-500/20 text-pink-400 text-[9px] sm:text-[10px] px-2 py-1 rounded-full font-mono select-none" title="Sleep timer active">
              <Clock className="w-3 h-3 text-pink-500 shrink-0" />
              <span>{Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}</span>
            </div>
          )}

          {onToggleQueue && (
            <button 
              onClick={onToggleQueue}
              className={`p-2 rounded-xl transition-colors shrink-0 ${isQueueVisible ? 'text-pink-400 bg-pink-500/10 border border-pink-500/15' : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'}`}
              title="Show Play Queue"
            >
              <ListMusic className="w-4.5 h-4.5" />
            </button>
          )}
          
          {/* Volume controls - hidden on compact view to maximize space */}
          <div className="hidden lg:flex items-center gap-2">
            <button 
              onClick={() => setIsMuted(!isMuted)} 
              className="text-zinc-400 hover:text-white transition p-1.5"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-pink-500" />}
            </button>
            <input 
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onVolumeChange(val);
                if (val > 0) setIsMuted(false);
              }}
              className="w-16 md:w-20 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white hover:accent-pink-500"
            />
          </div>
        </div>

      </div>

      {/* Embedded Seek/Progress Slider bar on the bottom boundary */}
      <div className="w-full mt-2 group relative px-1">
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={played}
          onMouseDown={() => setSeeking(true)}
          onChange={(e) => setPlayed(parseFloat(e.target.value))}
          onMouseUp={(e) => {
            setSeeking(false);
            const val = parseFloat(e.currentTarget.value);
            playerRef.current?.seekTo(val, 'seconds');
            onPositionChange(val);
          }}
          className="w-full h-1 bg-zinc-800 group-hover:h-1.5 rounded-full appearance-none cursor-pointer accent-pink-500 hover:accent-pink-400 transition-all block outline-none"
          style={{ WebkitAppearance: 'none' }}
        />
      </div>

    </div>
  );
}
