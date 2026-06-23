import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, ListMusic, Clock, Repeat, Music, Sliders, Heart, MoreVertical, Download } from 'lucide-react';
import ReactPlayer from 'react-player';
import { YTSong } from '../types';
import { getArtistName, cleanSongTitle } from '../utils';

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
 onToggleLike?: (track: YTSong) => void;
 isLiked?: boolean;
  onDurationUpdate?: (duration: number) => void;
  onDownloadOffline?: (track: YTSong) => void;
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
 sleepSecondsLeft,
 onToggleLike,
 isLiked,
  onDurationUpdate,
  onDownloadOffline
}: PlayerProps) {
 const [duration, setDuration] = useState(0);
 const [played, setPlayed] = useState(0);
 const [isMuted, setIsMuted] = useState(false);
 const [isBuffering, setIsBuffering] = useState(false);
 const [seeking, setSeeking] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showDownloadToast, setShowDownloadToast] = useState(false);
 const [playbackRate, setPlaybackRate] = useState(1);
 const [loop, setLoop] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let urlToRevoke: string | null = null;
    
    if (!currentTrack) return;
    const loadCached = async () => {
      try {
        const { getCachedAudio } = await import('../lib/cache');
        const blob = await getCachedAudio(currentTrack.videoId);
        if (blob && isMounted) {
          urlToRevoke = URL.createObjectURL(blob);
          setBlobUrl(urlToRevoke);
        } else if (isMounted) {
          setBlobUrl(null);
        }
      } catch(e) { }
    };
    loadCached();
    
    return () => {
      isMounted = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    }
  }, [currentTrack?.videoId]);

  // Reset played progress and duration on track change so they do not linger
  useEffect(() => {
    setPlayed(0);
    setDuration(0);
  }, [currentTrack?.videoId]);
 
 const [showPremiumDesk, setShowPremiumDesk] = useState(false);
 const [acousticPreset, setAcousticPreset] = useState('Flat Console');

 // Custom Equalizer Parametric Boosters
 const [eqBass, setEqBass] = useState(50);
 const [eqMid, setEqMid] = useState(50);
 const [eqTreble, setEqTreble] = useState(50);

 // Sound Visualizer Theme Customizer
 const [visualizerTheme, setVisualizerTheme] = useState<'Classic' | 'Cyber' | 'Sunset' | 'Emerald' | 'Ocean'>(() => {
 return (localStorage.getItem('visualizerTheme') as any) || 'Classic';
 });

 useEffect(() => {
 localStorage.setItem('visualizerTheme', visualizerTheme);
 }, [visualizerTheme]);

 // Sync / manual lyrics overrides states
 const [customLyricsMap, setCustomLyricsMap] = useState<Record<string, { syncedLyrics?: string; plainLyrics?: string }>>(() => {
 try {
 const saved = localStorage.getItem('customLyricsMap');
 return saved ? JSON.parse(saved) : {};
 } catch { return {}; }
 });

 const [showManualLyricsForm, setShowManualLyricsForm] = useState(false);
 const [manualTitle, setManualTitle] = useState('');
 const [manualArtist, setManualArtist] = useState('');
 const [manualIsLoading, setManualIsLoading] = useState(false);
 const [manualLyricsText, setManualLyricsText] = useState('');
 const [lyricsTrigger, setLyricsTrigger] = useState(0);
 const [localLyricsError, setLocalLyricsError] = useState<string | null>(null);

 const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
 const [syncedLyrics, setSyncedLyrics] = useState<{time: number, text: string}[] | null>(null);
 const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
 const [isLyricsLoading, setIsLyricsLoading] = useState(false);

 // cleanSongTitle helper is now imported from ../utils

 const [lyricOffset, setLyricOffset] = useState(0);

 useEffect(() => {
 if (!currentTrack) return;
 let isMounted = true;
 setLyricOffset(0); // Reset offset on track change
 setLocalLyricsError(null);

 // If there is custom overridden lyrics
 if (customLyricsMap[currentTrack.videoId]) {
 const saved = customLyricsMap[currentTrack.videoId];
 if (saved.syncedLyrics) {
 const lines = saved.syncedLyrics.split('\n');
 const parsed = lines.map((line: string) => {
 const matchParts = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
 if (matchParts) {
 return {
 time: parseInt(matchParts[1]) * 60 + parseFloat(matchParts[2]),
 text: matchParts[3].trim() || '♪'
 };
 }
 return null;
 }).filter(Boolean);
 setSyncedLyrics(parsed as any);
 setPlainLyrics(null);
 } else if (saved.plainLyrics) {
 setPlainLyrics(saved.plainLyrics);
 setSyncedLyrics(null);
 } else {
 setSyncedLyrics(null);
 setPlainLyrics(null);
 }
 setIsLyricsLoading(false);
 return;
 }

 const fetchLyrics = async () => {
 setIsLyricsLoading(true);
 setSyncedLyrics(null);
 setPlainLyrics(null);
 try {
 const qTitle = encodeURIComponent(cleanSongTitle(currentTrack.name));
 const artist = getArtistName(currentTrack.artist);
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
 setSyncedLyrics(parsed as any);
 } else if (data.plainLyrics) {
 setPlainLyrics(data.plainLyrics);
 } else {
 setLocalLyricsError("No lyrics resolved automatically.");
 }
 } catch (e) {
 console.error(e);
 setLocalLyricsError("Failed to fetch lyrics automatically.");
 }
 if (isMounted) setIsLyricsLoading(false);
 };
 fetchLyrics();
 return () => { isMounted = false; };
 }, [currentTrack, customLyricsMap, lyricsTrigger]);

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
 if (playerRef.current && currentTrack && hasSeekedRef.current !== currentTrack.videoId) {
 playerRef.current.seekTo(initialPosition || 0, 'seconds');
 setPlayed(initialPosition || 0);
 hasSeekedRef.current = currentTrack.videoId;
 }

 if ('mediaSession' in navigator && currentTrack) {
 navigator.mediaSession.metadata = new MediaMetadata({
 title: cleanSongTitle(currentTrack.name),
 artist: getArtistName(currentTrack.artist),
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
 
 // We will render beautiful pulsing wave bars matching playstate and visual theme
 const count = Math.min(100, Math.floor(width / 8));
 const barWidth = Math.max(3, (width / count) - 4);
 const speed = isPlaying ? 0.08 : 0.015;
 const multiplier = isPlaying ? 0.7 : 0.15;
 
 phase += speed;
 
 for (let i = 0; i < count; i++) {
 const factor = (i / count) * Math.PI * 4;
 const wave = Math.sin(factor + phase) * Math.cos(factor * 0.4 - phase * 0.6);
 
 // Equalizer parametric multiplier band shaping
 let eqBoost = 1.0;
 if (i < count * 0.33) {
 eqBoost = (eqBass / 50); // Low band
 } else if (i < count * 0.66) {
 eqBoost = (eqMid / 50); // Mid band
 } else {
 eqBoost = (eqTreble / 50); // High band
 }

 const barHeight = (Math.abs(wave) * (height / 1.8) * multiplier * eqBoost) + 2;
 
 const x = (i / count) * width;
 const y = height - barHeight;
 
 let color1 = 'rgba(37, 99, 235, 0.8)'; // blue-600
 let color2 = 'rgba(59, 130, 246, 0.4)'; // blue-500
 
 switch (visualizerTheme) {
 case 'Cyber':
 color1 = 'rgba(219, 39, 119, 0.8)'; // pink-600
 color2 = 'rgba(124, 58, 237, 0.4)'; // violet-600
 break;
 case 'Sunset':
 color1 = 'rgba(234, 88, 12, 0.8)'; // orange-600
 color2 = 'rgba(202, 138, 4, 0.4)'; // yellow-600
 break;
 case 'Emerald':
 color1 = 'rgba(5, 150, 105, 0.8)'; // emerald-600
 color2 = 'rgba(16, 185, 129, 0.4)'; // emerald-500
 break;
 case 'Ocean':
 color1 = 'rgba(2, 132, 199, 0.8)'; // sky-600
 color2 = 'rgba(45, 212, 191, 0.15)'; // teal-400
 break;
 default:
 color1 = 'rgba(59, 130, 246, 0.4)'; // blue-500
 color2 = 'rgba(147, 197, 253, 0.15)'; // blue-300
 break;
 }
 
 // Draw elegant gradient columns
 const grad = ctx.createLinearGradient(x, y, x, height);
 grad.addColorStop(0, color1);
 grad.addColorStop(0.5, color2);
 grad.addColorStop(1, 'rgba(9, 9, 11, 0)');
 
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
 }, [isPlaying, visualizerTheme, eqBass, eqMid, eqTreble]);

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
 silentAudio.src ="";
 };
 }, [isPlaying]);

 // Global Keyboard Shortcuts
 useEffect(() => {
 const handleKeyDown = (e: KeyboardEvent) => {
 // Avoid triggering when user is typing in forms
 if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
 return;
 }

 switch (e.code) {
 case 'Space':
 e.preventDefault();
 onPlayPause();
 break;
 case 'ArrowRight':
 e.preventDefault();
 if (playerRef.current) {
 const nextTime = Math.min(duration, played + 10);
 playerRef.current.seekTo(nextTime, 'seconds');
 setPlayed(nextTime);
 onPositionChange(nextTime);
 }
 break;
 case 'ArrowLeft':
 e.preventDefault();
 if (playerRef.current) {
 const prevTime = Math.max(0, played - 10);
 playerRef.current.seekTo(prevTime, 'seconds');
 setPlayed(prevTime);
 onPositionChange(prevTime);
 }
 break;
 case 'ArrowUp':
 e.preventDefault();
 onVolumeChange(Math.min(1, volume + 0.1));
 if (isMuted) setIsMuted(false);
 break;
 case 'ArrowDown':
 e.preventDefault();
 onVolumeChange(Math.max(0, volume - 0.1));
 break;
 case 'KeyM':
 e.preventDefault();
 setIsMuted(!isMuted);
 break;
 }
 };
 
 window.addEventListener('keydown', handleKeyDown);
 return () => window.removeEventListener('keydown', handleKeyDown);
 }, [played, duration, volume, isMuted, onPlayPause, onPositionChange, onVolumeChange]);

 const formatTime = (seconds: number) => {
 if (isNaN(seconds)) return '0:00';
 const date = new Date(seconds * 1000);
 const hh = date.getUTCHours();
 const mm = date.getUTCMinutes();
 const ss = date.getUTCSeconds().toString().padStart(2, '0');
 if (hh) {
 return`${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
 }
 return`${mm}:${ss}`;
 };

 if (!currentTrack) return null;

 const currentThumbnail = currentTrack.thumbnails?.[1]?.url || currentTrack.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?q=80&w=200&auto=format&fit=crop';
 const artistName = getArtistName(currentTrack.artist);

 const handleSaveCustomLyrics = (synced: string, plain: string) => {
 setCustomLyricsMap(prev => {
 const updated = {
 ...prev,
 [currentTrack.videoId]: { syncedLyrics: synced || undefined, plainLyrics: plain || undefined }
 };
 localStorage.setItem('customLyricsMap', JSON.stringify(updated));
 return updated;
 });
 setLyricsTrigger(p => p + 1);
 };

 const activeVolume = sleepSecondsLeft !== undefined && sleepSecondsLeft !== null && sleepSecondsLeft > 0 && sleepSecondsLeft <= 5
 ? volume * (sleepSecondsLeft / 5)
 : volume;

 const handleLyricClick = (time: number) => {
 if (playerRef.current) {
 playerRef.current.seekTo(time, 'seconds');
 setPlayed(time);
 onPositionChange(time);
 }
 };

 return (
 <>
 <div className="fixed bottom-0 md:bottom-4 left-0 md:left-1/2 md:-translate-x-1/2 w-full md:w-[96%] max-w-5xl bg-zinc-950/98 backdrop-blur-3xl border-t border-zinc-900 md:border md:border-zinc-800/80 rounded-t-3xl md:rounded-2xl shadow-[0_-10px_50px_rgba(0,0,0,0.7)] z-[60] flex flex-col p-3 pt-4 md:p-3 transition duration-300 overflow-hidden">
 
 {/* Dynamic Animated Canvas Spectrum Visualizer (Rendered in background of track container) */}
 <canvas 
 ref={canvasRef} 
 className="absolute inset-0 w-full h-full pointer-events-none -z-10 opacity-30 mix-blend-screen" 
 />

 {/* Hidden ReactPlayer inside player */}
 <ReactPlayer
 ref={playerRef}
 url={blobUrl || `https://www.youtube.com/watch?v=${currentTrack.videoId}`}
 playing={isPlaying && !seeking}
 volume={activeVolume}
 muted={isMuted}
 playbackRate={playbackRate}
 loop={loop}
 playsinline={true}
 width="0"
 height="0"
 progressInterval={200}
 onReady={() => {
 if (playerRef.current && currentTrack && hasSeekedRef.current !== currentTrack.videoId) {
 playerRef.current.seekTo(initialPosition || 0, 'seconds');
 setPlayed(initialPosition || 0);
 hasSeekedRef.current = currentTrack.videoId;
 }
 }}
 onProgress={(e: any) => {
 if (!seeking) {
 setPlayed(e.playedSeconds);
 onPositionChange(e.playedSeconds);
 }
 }}
 onDuration={(total: number) => { setDuration(total); if(onDurationUpdate) onDurationUpdate(total); }}
 onBuffer={() => setIsBuffering(true)}
 onBufferEnd={() => setIsBuffering(false)}
 onPlay={() => onSetIsPlaying(true)}
 onPause={() => onSetIsPlaying(false)}
 onEnded={() => {
 if (!loop) {
 onNext && onNext();
 }
 }}
 config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}
 />

 {/* Main Track Controls */}
 <div className="flex items-center justify-between gap-1 sm:gap-3 relative z-10 px-1 sm:px-2.5">
 
 {/* Left column: Track image and identifiers */}
 <div className="flex items-center flex-1 min-w-0 max-w-[42%] sm:max-w-[35%] md:max-w-[30%]">
 <div className="relative shrink-0 cursor-pointer group w-12 h-12 sm:w-14 sm:h-14" onClick={() => setIsNowPlayingOpen(true)}>
 <img 
 src={currentThumbnail} 
 alt="artwork" 
 className={`relative z-10 w-full h-full rounded-xl object-cover flex-shrink-0 border border-[var(--border-subtle)] transition duration-300 group-hover:opacity-80 shadow-sm-tone ${isPlaying ? 'scale-100' : 'scale-95 opacity-80'}`} 
 />
 <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8M9 9 3 3m6 6V4.2M9 9H4.2"/></svg>
 </div>
 </div>
 <div className="ml-4 flex-1 min-w-0 select-none flex items-center justify-between group/title">
 <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setIsNowPlayingOpen(true)}>
 <h4 className="text-[var(--text-primary)] md:text-base font-bold text-sm leading-tight tracking-tight hover:text-[var(--accent)] transition-colors" title={currentTrack.name}>
 {cleanSongTitle(currentTrack.name)}
 </h4>
 <div className="text-[var(--text-muted)] text-xs mt-0.5 leading-tight">
 <span className="">{artistName || 'Unknown Artist'}</span>
 </div>
 </div>
 {onToggleLike && (
 <button
 onClick={(e) => { e.stopPropagation(); onToggleLike(currentTrack); }}
 className="ml-2 hover:bg-[var(--surface-elevated)] w-10 h-10 hidden md:flex items-center justify-center rounded-full transition-colors flex-shrink-0 focus-ring"
 title={isLiked ?"Remove from Liked Songs" :"Save to Liked Songs"}
 >
 <Heart className={`w-4 h-4 ${isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`} />
 </button>
 )}
 </div>
 </div>

 {/* Center column: Primary Playback buttons */}
 <div className="flex items-center justify-center gap-1 sm:gap-3 md:gap-4 shrink-0 py-1 md:py-0 pt-2.5 md:pt-0">
 {/* Precision Playback Rate Slider deck */}
 <div className="items-center gap-2 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] py-1.5 px-3 rounded-xl hidden lg:flex">
 <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">Rate</span>
 <input 
 type="range"
 min={0.5}
 max={2.0}
 step={0.05}
 value={playbackRate}
 onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
 className="w-12 h-1 bg-[var(--border-str)] rounded-full appearance-none cursor-pointer focus-ring"
 title={`Playback Rate: ${playbackRate}x`}
 />
 <span className="text-[10px] font-bold text-[var(--text-primary)] font-mono shrink-0 w-6 text-center">{playbackRate}x</span>
 </div>

 <button 
 onClick={onPrevious}
 className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition disabled:opacity-20 disabled:pointer-events-none w-10 h-10 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-[var(--surface-elevated)]"
 disabled={!onPrevious}
 title="Previous song"
 >
 <SkipBack className="w-5 h-5 fill-current" />
 </button>
 
 <button 
 onClick={onPlayPause}
 className="w-12 h-12 flex items-center justify-center rounded-full bg-[var(--accent)] text-[var(--text-primary)] transition active:-translate-y-0 hover:-translate-y-1 hover:shadow-lg-tone cursor-pointer shadow-sm-tone focus-ring"
 title={isPlaying ?"Pause" :"Play"}
 >
 {isBuffering ? (
 <Loader2 className="w-5 h-5 animate-spin" />
 ) : isPlaying ? (
 <Pause className="w-5 h-5 fill-current" />
 ) : (
 <Play className="w-5 h-5 fill-current ml-0.5" />
 )}
 </button>

 <button 
 onClick={onNext}
 className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition disabled:opacity-20 disabled:pointer-events-none w-10 h-10 flex items-center justify-center cursor-pointer focus-ring rounded-full hover:bg-[var(--surface-elevated)]"
 disabled={!onNext}
 title="Next song"
 >
 <SkipForward className="w-5 h-5 fill-current" />
 </button>

 <button
 onClick={() => setLoop(!loop)}
 className={`hidden md:flex transition w-8 h-8 sm:w-10 sm:h-10 items-center justify-center rounded-full border focus-ring ${loop ? 'text-[var(--accent)] bg-[var(--accent)]/10 border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] border-transparent hover:text-[var(--text-primary)]'}`}
 title={loop ?"Repeat Song: On" :"Repeat Song: Off"}
 >
 <Repeat className="w-4 h-4" />
 </button>
 </div>

 {/* Right column: Action shortcuts / volumes */}
 <div 
 className="flex items-center justify-end shrink-0 md:w-[25%] lg:min-w-[20%] gap-1"
 onWheel={(e) => {
 // Scroll to Adjust Volume
 const delta = e.deltaY < 0 ? 0.05 : -0.05;
 const updatedVol = Math.max(0, Math.min(1, volume + delta));
 onVolumeChange(updatedVol);
 if (updatedVol > 0) setIsMuted(false);
 }}
 >
 {sleepSecondsLeft !== undefined && sleepSecondsLeft !== null && (
 <div className="hidden md:flex items-center gap-1.5 bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-[10px] px-3 py-1.5 rounded-full font-mono select-none font-bold mr-2 lg:mr-4" title="Sleep timer active">
 <Clock className="w-3.5 h-3.5 shrink-0" />
 <span>{Math.floor(sleepSecondsLeft / 60)}:{String(sleepSecondsLeft % 60).padStart(2, '0')}</span>
 </div>
 )}

 {onToggleQueue && (
 <button 
 onClick={onToggleQueue}
 className={`w-10 h-10 flex items-center justify-center rounded-xl transition shrink-0 focus-ring ${isQueueVisible ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}`}
 title="Show Play Queue"
 >
 <ListMusic className="w-5 h-5" />
 </button>
 )}

 <div className="relative flex items-center shrink-0">
 <button 
 onClick={() => setShowMobileMenu(!showMobileMenu)}
 className="w-10 h-10 flex md:hidden items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition rounded-xl focus-ring"
 >
 <MoreVertical className="w-5 h-5" />
 </button>
 
 {showMobileMenu && (
 <div className="absolute bottom-full right-0 mb-2 w-48 bg-zinc-950/98 backdrop-blur-xl border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[999] rounded-xl py-2 flex flex-col md:hidden animate-in fade-in slide-in-from-bottom-2 duration-100">
 {onToggleLike && (
 <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)]/80 transition" onClick={() => { onToggleLike(currentTrack); setShowMobileMenu(false); }}>
 <Heart className={`w-4 h-4 ${isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} />
 <span>{isLiked ? 'Unlike Track' : 'Like Track'}</span>
 </button>
 )}
 <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)]/80 transition" onClick={() => { setLoop(!loop); setShowMobileMenu(false); }}>
 <Repeat className={`w-4 h-4 ${loop ? 'text-[var(--accent)]' : ''}`} />
 <span>{loop ? 'Repeat: On' : 'Repeat: Off'}</span>
 </button>
 <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)]/80 transition" onClick={() => { setShowPremiumDesk(!showPremiumDesk); setShowMobileMenu(false); }}>
 <Sliders className="w-4 h-4" />
 <span>Premium Desk</span>
 </button>
 <button className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)]/80 transition" onClick={() => {
 setShowMobileMenu(false);
 if (currentTrack && onDownloadOffline) {
 onDownloadOffline(currentTrack);
 }
 }}>
 <Download className="w-4 h-4" />
 <span>Download Track</span>
 </button>
 </div>
 )}
 </div>

 {/* Collapsible Lyrics & Sound Profiler Preset Slider */}
 <button 
 type="button"
 onClick={() => setShowPremiumDesk(!showPremiumDesk)}
 className={`hidden md:flex w-10 h-10 items-center justify-center rounded-xl transition shrink-0 focus-ring ${showPremiumDesk ? 'text-[var(--accent)] bg-[var(--accent)]/10 border border-[var(--accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'}`}
 title="Lyrics & Acoustics Profiler"
 >
 <Sliders className="w-5 h-5" />
 </button>
 
 {/* Volume controls */}
 <div className="hidden lg:flex items-center gap-1 sm:gap-1.5 ml-1 sm:ml-2">
 <button 
 onClick={() => setIsMuted(!isMuted)} 
 className="w-10 h-10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition hover:bg-[var(--surface-elevated)] rounded-full focus-ring"
 title={isMuted ?"Unmute" :"Mute"}
 >
 {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-[var(--accent)]" />}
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
 className="w-16 md:w-20 h-1 bg-[var(--border-str)] rounded-lg appearance-none cursor-pointer focus-ring"
 />
 </div>
 </div>

 </div>

 {/* 4. COLLAPSIBLE PREMIUM PANEL (Lyrics & Sound Profilers) */}
 {showPremiumDesk && (
 <div className="border-t border-zinc-900 mt-2 pt-3 grid grid-cols-1 md:grid-cols-3 gap-3.5 px-1 pb-1 select-none animate-in slide-in-from-bottom duration-200">
 
 {/* Scrolling Lyrics */}
 <div className="bg-[var(--surface-raised)] border border-zinc-900 rounded-xl p-3 flex flex-col h-36 justify-between">
 <span className="text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider block mb-1 flex items-center justify-between">
 <span className="flex items-center gap-1"><Music className="w-2.5 h-2.5 text-[var(--accent)]" /> Synced Lyrics (Click Line to Seek)</span>
 <div className="flex gap-1.5">
 <button onClick={() => setShowManualLyricsForm(!showManualLyricsForm)} className="px-1.5 py-0.5 bg-[var(--border-subtle)] hover:bg-zinc-700 text-zinc-300 rounded text-[8px] cursor-pointer" title="Search or paste lyrics manually">Relink</button>
 <button onClick={() => setIsNowPlayingOpen(true)} className="px-2 py-0.5 bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 text-blue-400 rounded text-[8px] cursor-pointer">Expand</button>
 </div>
 </span>

 {showManualLyricsForm ? (
 <div className="flex-1 overflow-y-auto space-y-2 p-1 bg-zinc-950 border border-zinc-800 rounded-lg text-left">
 <div className="flex gap-1">
 <input 
 type="text" 
 placeholder="Track" 
 value={manualTitle} 
 onChange={(e) => setManualTitle(e.target.value)}
 className="w-1/2 bg-[var(--surface-raised)] border border-zinc-800 rounded px-1.5 py-0.5 text-[9px] text-[var(--text-primary)] outline-none"
 />
 <input 
 type="text" 
 placeholder="Artist" 
 value={manualArtist} 
 onChange={(e) => setManualArtist(e.target.value)}
 className="w-1/2 bg-[var(--surface-raised)] border border-zinc-800 rounded px-1.5 py-0.5 text-[9px] text-[var(--text-primary)] outline-none"
 />
 </div>
 <textarea
 placeholder="Or paste plaintext/LRC here..."
 value={manualLyricsText}
 onChange={(e) => setManualLyricsText(e.target.value)}
 rows={2}
 className="w-full bg-[var(--surface-raised)] border border-zinc-800 rounded px-1.5 py-1 text-[8px] text-[var(--text-primary)] outline-none resize-none"
 />
 <div className="flex justify-between items-center pr-1">
 <button 
 type="button" 
 onClick={() => {
 setShowManualLyricsForm(false);
 setLocalLyricsError(null);
 }} 
 className="text-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
 >
 Cancel
 </button>
 <div className="flex gap-1">
 {manualTitle && manualArtist && (
 <button 
 type="button" 
 onClick={async () => {
 setManualIsLoading(true);
 setLocalLyricsError(null);
 try {
 const res = await fetch(`/api/lyrics?track=${encodeURIComponent(manualTitle)}&artist=${encodeURIComponent(manualArtist)}`);
 const data = await res.json();
 if (data.syncedLyrics || data.plainLyrics) {
 handleSaveCustomLyrics(data.syncedLyrics || '', data.plainLyrics || '');
 setShowManualLyricsForm(false);
 } else {
 setLocalLyricsError("No lyrics found");
 }
 } catch {
 setLocalLyricsError("Lookup failed");
 } finally {
 setManualIsLoading(false);
 }
 }}
 className="bg-blue-600 hover:bg-blue-700 text-[var(--text-primary)] rounded px-1.5 py-0.5 text-[8px] font-bold"
 disabled={manualIsLoading}
 >
 {manualIsLoading ? '...' : 'Search'}
 </button>
 )}
 <button 
 type="button" 
 onClick={() => {
 if (manualLyricsText.trim()) {
 if (manualLyricsText.includes('[')) {
 handleSaveCustomLyrics(manualLyricsText, '');
 } else {
 handleSaveCustomLyrics('', manualLyricsText);
 }
 setShowManualLyricsForm(false);
 }
 }}
 className="bg-emerald-600 hover:bg-emerald-700 text-[var(--text-primary)] rounded px-1.5 py-0.5 text-[8px] font-bold"
 >
 Apply Paste
 </button>
 </div>
 </div>
 {localLyricsError && <div className="text-[7.5px] text-red-400 mt-1">{localLyricsError}</div>}
 </div>
 ) : (
 <div className="flex-1 overflow-y-auto space-y-2 p-0.5 text-left scrollbar-thin relative" ref={lyricsContainerRef}>
 {isLyricsLoading ? (
 <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]"><Loader2 className="w-4 h-4 animate-spin" /></div>
 ) : syncedLyrics ? (
 syncedLyrics.map((lyric, idx) => {
 const isActive = idx === activeLyricIndex;
 return (
 <p 
 key={idx} 
 onClick={() => handleLyricClick(lyric.time)}
 className={`text-[12px] cursor-pointer transition-all duration-300 select-none ${
 isActive 
 ? 'text-[var(--text-primary)] font-bold scale-[1.02] origin-left border-l-2 border-blue-500 pl-1.5'
 : 'text-zinc-600 hover:text-[var(--text-secondary)] font-medium pl-1.5 border-l-2 border-transparent'
 }`}
 >
 {lyric.text}
 </p>
 );
 })
 ) : plainLyrics ? (
 <div className="text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">{plainLyrics}</div>
 ) : (
 <div className="text-[10px] text-[var(--text-muted)] italic h-full flex flex-col items-center justify-center">
 <span>No lyrics mapped automatically yet.</span>
 <button onClick={() => {
 setManualTitle(cleanSongTitle(currentTrack.name));
 const art = Array.isArray(currentTrack.artist) ? currentTrack.artist[0].name : currentTrack.artist?.name || '';
 setManualArtist(art);
 setShowManualLyricsForm(true);
 }} className="text-[var(--accent)] underline mt-1 font-bold text-[9px] hover:text-blue-400 cursor-pointer">Click to Link Manually</button>
 </div>
 )}
 </div>
 )}
 </div>

 {/* Acoustical Preset Selection */}
 <div className="bg-[var(--surface-raised)] border border-zinc-900 rounded-xl p-3 flex flex-col h-36 justify-between text-left">
 <div>
 <span className="text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider block mb-2 flex items-center gap-1">
 <Sliders className="w-2.5 h-2.5 text-[var(--accent)]" /> Premium Acoustical Presets
 </span>
 <div className="grid grid-cols-2 gap-1.5">
 {[
 { name: 'Flat Console', desc: 'Neutral studio response', sub: 50, mid: 50, treble: 50 },
 { name: 'Warm Tape', desc: 'Analogue tape saturation', sub: 70, mid: 45, treble: 40 },
 { name: 'Concert Stage', desc: 'Spacious reverb acoustics', sub: 55, mid: 65, treble: 75 },
 { name: 'Pure Bass Boost', desc: 'Punchy low frequency shelf', sub: 95, mid: 48, treble: 35 }
 ].map((preset) => (
 <button
 key={preset.name}
 type="button"
 onClick={() => {
 setAcousticPreset(preset.name);
 setEqBass(preset.sub);
 setEqMid(preset.mid);
 setEqTreble(preset.treble);
 }}
 className={`p-1 text-[9px] text-left border rounded-lg transition-all cursor-pointer ${
 acousticPreset === preset.name
 ? 'bg-blue-600/10 border-blue-500/30 text-blue-400 font-extrabold'
 : 'bg-zinc-950 border-zinc-800 hover:border-zinc-800 text-[var(--text-secondary)]'
 }`}
 >
 <div className="font-bold">{preset.name}</div>
 <div className="text-[7.5px] text-[var(--text-muted)] leading-tight mt-0.5">{preset.desc}</div>
 </button>
 ))}
 </div>
 </div>
 </div>

 {/* Interactive Parametric Slider deck / Interactive Spectrum Theme */}
 <div className="bg-[var(--surface-raised)] border border-zinc-900 rounded-xl p-3 flex flex-col h-36 justify-between text-left">
 <div className="space-y-1.5">
 <span className="text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider block flex items-center justify-between">
 <span>Equalizer & Visual Settings</span>
 <select 
 value={visualizerTheme} 
 onChange={(e: any) => setVisualizerTheme(e.target.value)}
 className="bg-[var(--surface-raised)] border border-zinc-800 rounded text-[8px] text-zinc-300 font-bold p-0.5 outline-none cursor-pointer"
 >
 <option value="Classic">Classic Wave</option>
 <option value="Cyber">Cyber Neon</option>
 <option value="Sunset">Sunset Sunset</option>
 <option value="Emerald">Gold Emerald</option>
 <option value="Ocean">Deep Ocean</option>
 </select>
 </span>

 <div className="space-y-1">
 <div className="flex items-center justify-between">
 <span className="text-[8px] text-[var(--text-secondary)] uppercase font-mono">Bass Booster</span>
 <span className="text-[8px] text-blue-400 font-bold font-mono">{eqBass}%</span>
 </div>
 <input 
 type="range" 
 min={0} 
 max={100} 
 value={eqBass} 
 onChange={(e) => {
 setEqBass(parseInt(e.target.value));
 setAcousticPreset('Custom');
 }}
 className="w-full h-1 bg-[var(--surface-raised)] rounded appearance-none cursor-pointer accent-[var(--accent)]"
 />

 <div className="flex items-center justify-between">
 <span className="text-[8px] text-[var(--text-secondary)] uppercase font-mono">Vocal Mids</span>
 <span className="text-[8px] text-blue-400 font-bold font-mono">{eqMid}%</span>
 </div>
 <input 
 type="range" 
 min={0} 
 max={100} 
 value={eqMid} 
 onChange={(e) => {
 setEqMid(parseInt(e.target.value));
 setAcousticPreset('Custom');
 }}
 className="w-full h-1 bg-[var(--surface-raised)] rounded appearance-none cursor-pointer accent-[var(--accent)]"
 />

 <div className="flex items-center justify-between">
 <span className="text-[8px] text-[var(--text-secondary)] uppercase font-mono">Bright Treble</span>
 <span className="text-[8px] text-blue-400 font-bold font-mono">{eqTreble}%</span>
 </div>
 <input 
 type="range" 
 min={0} 
 max={100} 
 value={eqTreble} 
 onChange={(e) => {
 setEqTreble(parseInt(e.target.value));
 setAcousticPreset('Custom');
 }}
 className="w-full h-1 bg-[var(--surface-raised)] rounded appearance-none cursor-pointer accent-[var(--accent)]"
 />
 </div>
 </div>
 </div>

 </div>
 )}

 {/* Embedded Seek/Progress Slider bar on the bottom boundary with clear timing blocks */}
 <div className="w-full mt-2 group px-1 flex items-center gap-2.5 min-w-0">
 <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0 w-8 text-left select-none">{formatTime(played)}</span>
 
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
 className="w-full h-1 bg-[var(--border-subtle)] group-hover:h-1.5 rounded-full appearance-none cursor-pointer accent-[var(--accent)] hover:accent-blue-400 transition-all block outline-none"
 style={{ WebkitAppearance: 'none' }}
 />
 </div>

 <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0 w-8 text-right select-none">{formatTime(duration)}</span>
 </div>
 </div>

 {/* FULL SCREEN NOW PLAYING OVERLAY */}
 {isNowPlayingOpen && (
 <div className="fixed inset-0 z-[100] bg-[var(--surface-base)] flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300">
 <div className="absolute top-4 right-4 z-[110]">
 <button 
 onClick={() => setIsNowPlayingOpen(false)}
 className="w-10 h-10 bg-[var(--surface-raised)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] rounded-full flex items-center justify-center transition"
 >
 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
 </button>
 </div>
 
 <div className="flex-1 border-b md:border-b-0 md:border-r border-zinc-900 bg-zinc-950/50 flex flex-col items-center justify-center p-8 relative overflow-hidden">
 <div className="absolute inset-0 -z-10"><img src={currentThumbnail} className="w-full h-full object-cover opacity-30 dark:opacity-20 blur-[100px] scale-150 transform" alt="" /></div>
 <img 
 src={currentThumbnail} 
 alt="artwork" 
 className="w-64 h-64 md:w-96 md:h-96 object-cover rounded-3xl shadow-2xl mb-8 border border-zinc-800/50 mt-12 md:mt-0" 
 />
 <h2 className="text-2xl md:text-4xl font-extrabold text-[var(--text-primary)] text-center max-w-lg mb-2">{cleanSongTitle(currentTrack.name)}</h2>
 <p className="text-[var(--text-secondary)] text-sm md:text-lg text-center">{artistName}</p>
 </div>

 <div className="flex-1 bg-zinc-950 flex flex-col relative">
 <div className="p-6 border-b border-zinc-900 select-none flex flex-row items-center justify-between">
 <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest flex items-center gap-2">
 <Music className="w-4 h-4 text-[var(--accent)]" /> Live Lyrics
 </h3>
 {syncedLyrics && (
 <div className="flex items-center gap-3">
 <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Sync: {lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(1)}s</span>
 <div className="flex bg-[var(--surface-raised)] rounded-lg overflow-hidden border border-zinc-800">
 <button onClick={() => setLyricOffset(p => p - 0.5)} className="px-3 py-1 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition">-0.5s</button>
 <div className="w-[1px] bg-[var(--border-subtle)]"></div>
 <button onClick={() => setLyricOffset(p => p + 0.5)} className="px-3 py-1 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition">+0.5s</button>
 </div>
 </div>
 )}
 </div>
 <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide text-left" ref={fullScreenLyricsContainerRef}>
 {isLyricsLoading ? (
 <div className="h-full flex items-center justify-center text-[var(--text-muted)]"><Loader2 className="w-6 h-6 animate-spin" /></div>
 ) : syncedLyrics ? (
 syncedLyrics.map((lyric, idx) => {
 const isActive = idx === activeLyricIndex;
 return (
 <p 
 key={idx} 
 onClick={() => handleLyricClick(lyric.time)}
 className={`text-2xl md:text-4xl font-bold transition-all duration-300 origin-left cursor-pointer select-none ${
 isActive 
 ? 'text-[var(--text-primary)] scale-[1.02]'
 : 'text-zinc-700 hover:text-[var(--text-muted)] blur-[0.5px] scale-100'
 }`}
 >
 {lyric.text}
 </p>
 );
 })
 ) : plainLyrics ? (
 <div className="text-xl md:text-2xl text-[var(--text-secondary)] font-semibold leading-relaxed whitespace-pre-wrap max-w-3xl">{plainLyrics}</div>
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
 </>
 );
}
