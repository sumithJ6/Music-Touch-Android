import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Music, Sliders } from 'lucide-react';
import ReactPlayer from 'react-player';
import { YTSong } from '../types';

const PLAYER_CONFIG = {
  youtube: {
    playerVars: { disablekb: 1, playsinline: 1 },
  }
};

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
  sleepSecondsLeft?: number | null;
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
  
  const [showPremiumDesk, setShowPremiumDesk] = useState(false);
  const [acousticPreset, setAcousticPreset] = useState('Flat Console');

  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [syncedLyrics, setSyncedLyrics] = useState<{time: number, text: string}[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
  const [isLyricsLoading, setIsLyricsLoading] = useState(false);

  const cleanSongTitle = (title?: string) => {
    if (!title) return '';
    const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
    return cleaned || title;
  };

  const [lyricOffset, setLyricOffset] = useState(0);

  useEffect(() => {
    if (!currentTrack) return;
    let isMounted = true;
    setLyricOffset(0); // Reset offset on track change
    const fetchLyrics = async () => {
      setIsLyricsLoading(true);
      setSyncedLyrics(null);
      setPlainLyrics(null);
      try {
        const qTitle = encodeURIComponent(cleanSongTitle(currentTrack.name));
        const artist = Array.isArray(currentTrack.artist) ? currentTrack.artist[0].name : currentTrack.artist?.name || '';
        const qArtist = encodeURIComponent(artist);
        
        const res = await fetch(`/api/lyrics?track=${qTitle}&artist=${qArtist}`);
        const data = await res.json();
        
        if (!isMounted) return;

        if (data.syncedLyrics) {
          const lines = data.syncedLyrics.split('\n');
          const parsed = lines.map((line: string) => {
            const match = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
            if (match) {
              return {
                time: parseInt(match[1]) * 60 + parseFloat(match[2]),
                text: match[3].trim() || '♪' // Fallback for interlude
              };
            }
            return null;
          }).filter(Boolean);
          setSyncedLyrics(parsed);
        } else if (data.plainLyrics) {
          setPlainLyrics(data.plainLyrics);
        }
      } catch (e) {
        console.error(e);
      }
      if (isMounted) setIsLyricsLoading(false);
    };
    fetchLyrics();
    return () => { isMounted = false; };
  }, [currentTrack]);

  const activeLyricIndex = useMemo(() => {
    if (!syncedLyrics) return -1;
    const adjustedPlayed = played + lyricOffset;
    for (let i = syncedLyrics.length - 1; i >= 0; i--) {
      if (adjustedPlayed >= syncedLyrics[i].time - 0.3) {
        return i;
      }
    }
    return 0;
  }, [played, syncedLyrics, lyricOffset]);

  const lyricsContainerRef = useRef<HTMLDivElement>(null);
  const fullScreenLyricsContainerRef = useRef<HTMLDivElement>(null);
  
  const playerRef = useRef<ReactPlayer>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasSeekedRef = useRef<string | null>(null);

  useEffect(() => {
    if (activeLyricIndex >= 0 && lyricsContainerRef.current) {
      const container = lyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }
    if (activeLyricIndex >= 0 && fullScreenLyricsContainerRef.current) {
      const container = fullScreenLyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }
  }, [activeLyricIndex]);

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

      navigator.mediaSession.setActionHandler('play', () => onSetIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => onSetIsPlaying(false));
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
      
      // We will render beautiful pulsing blue wave bars matching playstate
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
        
        // Draw elegant gradient columns
        const grad = ctx.createLinearGradient(x, y, x, height);
        grad.addColorStop(0, 'rgba(59, 130, 246, 0.4)'); // blue-500
        grad.addColorStop(0.5, 'rgba(147, 197, 253, 0.2)'); // blue-300
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  // Prevent background pause on mobile Chrome via silent audio loop
  useEffect(() => {
    const silentAudio = new Audio("data:audio/mpeg;base64,SUQzBAAAAAABEVRYWFgAAAATAAADc29mdHdhcmUATGF2ZjU3LjgzLjEwMAAA//OEAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAABIAD+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+AAAAAExhdmYAAAAAAAAAAAAAAAAAAAAAACgDAAAAAAAAASAAAQAAAAAAAAAAAAAAAAAAAAAA//NExAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqP/zRMQAAADSAAIAABMwQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqj/80TEAAAA0gAAAAATEFNRTMuMTCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo//NExAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqP/zRMQAAADSAAIAABMwQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqj");
    silentAudio.loop = true;
    silentAudio.volume = 0.01; // tiny volume
    // We MUST use play() and catch errors
    if (isPlaying) {
      silentAudio.play().catch(() => {});
    } else {
      silentAudio.pause();
    }
    
    return () => {
      silentAudio.pause();
      silentAudio.src = "";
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
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-5xl bg-zinc-950/85 backdrop-blur-2xl border border-zinc-800/80 rounded-2xl shadow-xl z-50 flex flex-col p-3 transition-all duration-300 hover:border-blue-500/30 overflow-hidden">
      
      {/* Dynamic Animated Canvas Spectrum Visualizer (Rendered in background of track container) */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-x-0 bottom-0 w-full h-[120%] pointer-events-none opacity-40 -z-10 translate-y-1/4" 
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
        playsinline={true}
        width="0"
        height="0"
        progressInterval={200}
        onReady={() => {
          if (initialPosition && playerRef.current && hasSeekedRef.current !== currentTrack.videoId) {
            playerRef.current.seekTo(initialPosition, 'seconds');
            setPlayed(initialPosition);
            hasSeekedRef.current = currentTrack.videoId;
          }
        }}
        onProgress={(e: any) => {
          if (!seeking) {
            setPlayed(e.playedSeconds);
            onPositionChange(e.playedSeconds);
          }
        }}
        onDuration={(total: number) => setDuration(total)}
        onBuffer={() => setIsBuffering(true)}
        onBufferEnd={() => setIsBuffering(false)}
        onPlay={() => onSetIsPlaying(true)}
        onPause={() => onSetIsPlaying(false)}
        onEnded={() => {
          if (!loop) {
            onNext && onNext();
          }
        }}
        config={PLAYER_CONFIG}
      />

      {/* Main Track Controls */}
      <div className="flex items-center justify-between gap-3 relative z-10 px-2.5">
        
        {/* Left column: Track image and identifiers */}
        <div className="flex items-center flex-1 min-w-0 md:max-w-[30%]">
          <div className="relative shrink-0 cursor-pointer group" onClick={() => setIsNowPlayingOpen(true)}>
            <img 
              src={currentThumbnail} 
              alt="artwork" 
              className={`relative z-10 w-11 h-11 sm:w-13 sm:h-13 rounded-xl object-cover flex-shrink-0 border border-zinc-800/50 transition-all duration-300 group-hover:opacity-80 ${isPlaying ? 'scale-100' : 'scale-95 opacity-80'}`} 
            />
            <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8M9 9 3 3m6 6V4.2M9 9H4.2"/></svg>
            </div>
          </div>
          <div className="ml-3 flex-1 min-w-0 select-none cursor-pointer" onClick={() => setIsNowPlayingOpen(true)}>
            <h4 className="text-white font-semibold text-xs sm:text-sm line-clamp-1 leading-tight tracking-tight hover:text-blue-400 transition-colors" title={currentTrack.name}>
              {cleanSongTitle(currentTrack.name)}
            </h4>
            <div className="text-zinc-500 text-[10px] sm:text-xs truncate mt-1 leading-none">
              <span className="truncate font-medium text-zinc-400">{artistName || 'Unknown Artist'}</span>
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
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition cursor-pointer shadow-md"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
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
            className={`hidden sm:flex transition-all p-1.5 w-7 h-7 items-center justify-center rounded-full border ${loop ? 'text-blue-500 bg-blue-500/10 border-blue-500/15' : 'text-zinc-400 bg-zinc-900/60 border-zinc-800/60 hover:text-white'}`}
            title={loop ? "Repeat Song: On" : "Repeat Song: Off"}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right column: Action shortcuts / volumes */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-3 pl-2 shrink-0 md:min-w-[20%]">
          {sleepSecondsLeft !== undefined && sleepSecondsLeft !== null && (
            <div className="flex items-center gap-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] sm:text-[10px] px-2 py-1 rounded-full font-mono select-none" title="Sleep timer active">
              <Clock className="w-3 h-3 text-blue-500 shrink-0" />
              <span>{Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}</span>
            </div>
          )}

          {onToggleQueue && (
            <button 
              onClick={onToggleQueue}
              className={`p-2 rounded-xl transition-colors shrink-0 ${isQueueVisible ? 'text-blue-400 bg-blue-500/10 border border-blue-500/15' : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'}`}
              title="Show Play Queue"
            >
              <ListMusic className="w-4.5 h-4.5" />
            </button>
          )}

          {/* Collapsible Lyrics & Sound Profiler Preset Slider */}
          <button 
            type="button"
            onClick={() => setShowPremiumDesk(!showPremiumDesk)}
            className={`p-2 rounded-xl transition-colors shrink-0 ${showPremiumDesk ? 'text-blue-400 bg-blue-500/10 border border-blue-500/15' : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'}`}
            title="Lyrics & Acoustics Profiler"
          >
            <Sliders className="w-4.5 h-4.5" />
          </button>
          
          {/* Volume controls - hidden on compact view to maximize space */}
          <div className="hidden lg:flex items-center gap-2">
            <button 
              onClick={() => setIsMuted(!isMuted)} 
              className="text-zinc-400 hover:text-white transition p-1.5"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-blue-500" />}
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
              className="w-16 md:w-20 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white hover:accent-blue-500"
            />
          </div>
        </div>

      </div>

      {/* 4. COLLAPSIBLE PREMIUM PANEL (Lyrics & Sound Profilers) */}
      {showPremiumDesk && (
        <div className="border-t border-zinc-900 mt-2 pt-3 grid grid-cols-1 md:grid-cols-2 gap-3.5 px-1 pb-1 select-none animate-in slide-in-from-bottom duration-200">
          
          {/* Scrolling Lyrics */}
          <div className="bg-zinc-950/60 border border-zinc-900 rounded-xl p-3 flex flex-col h-28 justify-between">
            <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1"><Music className="w-2.5 h-2.5 text-blue-500" /> Synced Lyrics Stream</span>
              <button onClick={() => setIsNowPlayingOpen(true)} className="px-2 py-0.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded cursor-pointer transition-colors">Expand</button>
            </span>
            <div className="flex-1 overflow-y-auto space-y-2 p-0.5 text-left scrollbar-thin relative" ref={lyricsContainerRef}>
              {isLyricsLoading ? (
                <div className="h-full flex items-center justify-center text-xs text-zinc-500"><Loader2 className="w-4 h-4 animate-spin" /></div>
              ) : syncedLyrics ? (
                syncedLyrics.map((lyric, idx) => {
                  const isActive = idx === activeLyricIndex;
                  return (
                    <p 
                      key={idx} 
                      className={`text-[12px] transition-all duration-300 ${
                        isActive 
                          ? 'text-white font-bold scale-[1.02] origin-left' 
                          : 'text-zinc-600 font-medium'
                      }`}
                    >
                      {lyric.text}
                    </p>
                  );
                })
              ) : plainLyrics ? (
                <div className="text-[11px] text-zinc-400 whitespace-pre-wrap">{plainLyrics}</div>
              ) : (
                <div className="text-[11px] text-zinc-500 italic h-full flex items-center justify-center">No lyrics found.</div>
              )}
            </div>
          </div>

          {/* Acoustical Preset Selection */}
          <div className="bg-zinc-950/60 border border-zinc-900 rounded-xl p-3 flex flex-col justify-between">
            <div>
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block mb-2 flex items-center gap-1">
                <Sliders className="w-2.5 h-2.5 text-blue-500" /> Premium Acoustical Presets
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { name: 'Flat Console', desc: 'Neutral studio response' },
                  { name: 'Warm Tape', desc: 'Analogue tape saturation' },
                  { name: 'Concert Stage', desc: 'Spacious reverb acoustics' },
                  { name: 'Pure Bass Boost', desc: 'Punchy low frequency shelf' }
                ].map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setAcousticPreset(preset.name)}
                    className={`p-1 text-[9px] text-left border rounded-lg transition-all cursor-pointer ${
                      acousticPreset === preset.name
                        ? 'bg-blue-600/10 border-blue-500/30 text-blue-400'
                        : 'bg-zinc-950 border-zinc-800 hover:border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <div className="font-bold">{preset.name}</div>
                    <div className="text-[7.5px] text-zinc-500 truncate leading-none mt-0.5">{preset.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Embedded Seek/Progress Slider bar on the bottom boundary with clear timing blocks */}
      <div className="w-full mt-2 group px-1 flex items-center gap-2.5 min-w-0">
        <span className="font-mono text-[10px] text-zinc-500 shrink-0 w-8 text-left select-none">{formatTime(played)}</span>
        
        <div className="flex-1 relative pb-0.5" 
          onWheel={(e) => {
            const delta = e.deltaY > 0 ? -5 : 5; // scroll up = +5s, scroll down = -5s
            const newTime = Math.max(0, Math.min((duration || 100), played + delta));
            playerRef.current?.seekTo(newTime, 'seconds');
            setPlayed(newTime);
            onPositionChange(newTime);
          }}
        >
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={played}
            onPointerDown={() => setSeeking(true)}
            onChange={(e) => setPlayed(parseFloat(e.target.value))}
            onPointerUp={(e) => {
              setSeeking(false);
              const val = parseFloat(e.currentTarget.value);
              playerRef.current?.seekTo(val, 'seconds');
              onPositionChange(val);
            }}
            className="w-full h-1 bg-zinc-800 group-hover:h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all block outline-none"
            style={{ WebkitAppearance: 'none' }}
          />
        </div>

        <span className="font-mono text-[10px] text-zinc-500 shrink-0 w-8 text-right select-none">{formatTime(duration)}</span>
      </div>

      {/* FULL SCREEN NOW PLAYING OVERLAY */}
      {isNowPlayingOpen && (
        <div className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300">
          <div className="absolute top-4 right-4 z-[110]">
            <button 
              onClick={() => setIsNowPlayingOpen(false)}
              className="w-10 h-10 bg-zinc-900 hover:bg-zinc-800 text-white rounded-full flex items-center justify-center transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          
          <div className="flex-1 border-b md:border-b-0 md:border-r border-zinc-900 bg-zinc-950/50 flex flex-col items-center justify-center p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-blue-500/5 blur-[100px] -z-10"></div>
            <img 
              src={currentThumbnail} 
              alt="artwork" 
              className="w-64 h-64 md:w-96 md:h-96 object-cover rounded-3xl shadow-2xl mb-8 border border-zinc-800/50 mt-12 md:mt-0" 
            />
            <h2 className="text-2xl md:text-4xl font-extrabold text-white text-center max-w-lg mb-2">{cleanSongTitle(currentTrack.name)}</h2>
            <p className="text-zinc-400 text-sm md:text-lg text-center">{artistName}</p>
          </div>

          <div className="flex-1 bg-zinc-950 flex flex-col relative">
            <div className="p-6 border-b border-zinc-900 select-none flex flex-row items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                <Music className="w-4 h-4 text-blue-500" /> Live Lyrics
              </h3>
              {syncedLyrics && (
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-bold text-zinc-500">Sync: {lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(1)}s</span>
                  <div className="flex bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800">
                    <button onClick={() => setLyricOffset(p => p - 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition">-0.5s</button>
                    <div className="w-[1px] bg-zinc-800"></div>
                    <button onClick={() => setLyricOffset(p => p + 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition">+0.5s</button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide text-left" ref={fullScreenLyricsContainerRef}>
              {isLyricsLoading ? (
                <div className="h-full flex items-center justify-center text-zinc-500"><Loader2 className="w-6 h-6 animate-spin" /></div>
              ) : syncedLyrics ? (
                syncedLyrics.map((lyric, idx) => {
                  const isActive = idx === activeLyricIndex;
                  return (
                    <p 
                      key={idx} 
                      className={`text-2xl md:text-4xl font-bold transition-all duration-300 origin-left ${
                        isActive 
                          ? 'text-white scale-[1.02]' 
                          : 'text-zinc-700 blur-[0.5px] scale-100'
                      }`}
                    >
                      {lyric.text}
                    </p>
                  );
                })
              ) : plainLyrics ? (
                <div className="text-xl md:text-2xl text-zinc-400 font-semibold leading-relaxed whitespace-pre-wrap max-w-3xl">{plainLyrics}</div>
              ) : (
                <div className="text-xl text-zinc-600 italic h-full flex flex-col items-center justify-center">
                  <Music className="w-12 h-12 text-zinc-800 mb-4" />
                  <span>No lyrics available for this track</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
