import { logAction } from '../tracking';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2, Minimize2, Heart, Expand, FileText, Video } from 'lucide-react';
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
  isNowPlayingOpen?: boolean;
  onSetNowPlayingOpen?: (open: boolean) => void;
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
  volume,
  onVolumeChange,
  onPositionChange,
  onArtistClick,
  onToggleLike,
  isLiked,
  queue = [],
  initialPosition = 0,
  handedness = 'right',
  isNowPlayingOpen: controlledNowPlayingOpen,
  onSetNowPlayingOpen,
}: PlayerProps) {
  const [internalNowPlayingOpen, setInternalNowPlayingOpen] = useState(false);
  const isNowPlayingOpen =
    controlledNowPlayingOpen !== undefined ? controlledNowPlayingOpen : internalNowPlayingOpen;
  const setIsNowPlayingOpen = (open: boolean) => {
    setInternalNowPlayingOpen(open);
    onSetNowPlayingOpen?.(open);
  };

  const [played, setPlayed] = useState<number>(() =>
    typeof initialPosition === 'number' && !isNaN(initialPosition) && initialPosition > 0 ? initialPosition : 0
  );
  const isFirstMount = useRef(true);
  const [duration, setDuration] = useState<number>(currentTrack?.duration || 0);
  const [isMuted, setIsMuted] = useState(false);
  const [seekTo, setSeekTo] = useState<number | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<'video' | 'lyrics'>('video');
  const [lyrics, setLyrics] = useState<string>('');
  const [lyricsLoading, setLyricsLoading] = useState(false);

  // Smooth fullscreen scrubbing state (ignores incoming onProgress ticks while dragging)
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [scrubTime, setScrubTime] = useState<number>(0);
  const isScrubbingRef = useRef<boolean>(false);

  // Interactive mini-player dock scrubber state (pointer capture + floating timestamp tooltip)
  const dockScrubberRef = useRef<HTMLDivElement>(null);
  const [isDockScrubbing, setIsDockScrubbing] = useState<boolean>(false);
  const [dockScrubTime, setDockScrubTime] = useState<number>(0);
  const [dockScrubPercent, setDockScrubPercent] = useState<number>(0);

  const onPositionChangeRef = useRef(onPositionChange);
  useEffect(() => {
    onPositionChangeRef.current = onPositionChange;
  }, [onPositionChange]);

  useEffect(() => {
    isScrubbingRef.current = isScrubbing || isDockScrubbing;
  }, [isScrubbing, isDockScrubbing]);

  useEffect(() => {
    if (typeof played === 'number' && !isNaN(played)) {
      onPositionChangeRef.current(played, duration);
    }
  }, [played, duration]);

  const parsedLyrics = useMemo(() => {
    if (!lyrics) return [];
    const lines = lyrics.split('\n');
    const result: { time: number; text: string }[] = [];
    lines.forEach(line => {
      const match = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
      if (match) {
        const mins = parseInt(match[1], 10);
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
      const activeEl = lyricContainerRef.current.querySelector(`[data-index="${activeLyricIndex}"]`) as HTMLElement | null;
      if (activeEl) {
        lyricContainerRef.current.scrollTo({
          top: activeEl.offsetTop - lyricContainerRef.current.clientHeight / 2 + activeEl.clientHeight / 2,
          behavior: 'smooth',
        });
      }
    }
  }, [activeLyricIndex]);

  const [isVideoFullscreen, setIsVideoFullscreen] = useState(false);

  // Sync initialPosition if restored asynchronously from IndexedDB on startup
  useEffect(() => {
    if (!isPlaying && typeof initialPosition === 'number' && !isNaN(initialPosition) && initialPosition > 0 && played === 0) {
      setPlayed(initialPosition);
    }
  }, [initialPosition, isPlaying]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (typeof initialPosition === 'number' && !isNaN(initialPosition) && initialPosition > 0) {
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
        artwork:
          currentTrack.thumbnails?.map(t => ({
            src: t.url,
            sizes: `${t.width}x${t.height}`,
            type: 'image/jpeg',
          })) || [],
      });
    }
  }, [currentTrack?.videoId]);

  // Pre-warm next tracks in queue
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
      navigator.mediaSession.setActionHandler('seekto', details => {
        if (details.seekTime !== undefined) {
          setPlayed(details.seekTime);
          setSeekTo(details.seekTime);
          onPositionChange(details.seekTime, duration);
          setTimeout(() => setSeekTo(undefined), 100);
        }
      });
    }

    return () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
        navigator.mediaSession.setActionHandler('seekto', null);
      }
    };
  }, [onSetIsPlaying, onPrevious, onNext, duration]);

  useEffect(() => {
    if (activeTab === 'lyrics' && !lyrics && currentTrack) {
      setLyricsLoading(true);
      const artistName = getArtistName(currentTrack.artist);
      fetch(
        `/api/ytlyrics?track=${encodeURIComponent(currentTrack.name)}&artist=${encodeURIComponent(artistName)}&q=${encodeURIComponent(
          `${currentTrack.name} ${artistName}`
        )}`
      )
        .then(r => r.json())
        .then(d => {
          setLyrics(d.lyrics || 'No lyrics found.');
          setLyricsLoading(false);
        })
        .catch(() => {
          setLyrics('Error loading lyrics.');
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
  const effectiveDuration = duration > 0 ? duration : currentTrack.duration > 0 ? currentTrack.duration : 180;

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Fullscreen scrubber handlers
  const handleFullscreenScrubStart = () => {
    setIsScrubbing(true);
    setScrubTime(played);
  };

  const handleFullscreenScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (!isScrubbing) setIsScrubbing(true);
    setScrubTime(val);
  };

  const handleFullscreenScrubCommit = (valToCommit?: number) => {
    const finalTime = typeof valToCommit === 'number' && !isNaN(valToCommit) ? valToCommit : scrubTime;
    setIsScrubbing(false);
    setPlayed(finalTime);
    setSeekTo(finalTime);
    onPositionChange(finalTime, effectiveDuration);
    setTimeout(() => setSeekTo(undefined), 100);
  };

  // Interactive Dock Scrubber (Pointer Down / Move / Up with Pointer Capture)
  const computeDockTimeFromClientX = (clientX: number): { time: number; pct: number } => {
    const rect = dockScrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return { time: played, pct: 0 };
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return {
      time: ratio * effectiveDuration,
      pct: ratio * 100,
    };
  };

  const handleDockScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { time, pct } = computeDockTimeFromClientX(e.clientX);
    setIsDockScrubbing(true);
    setDockScrubTime(time);
    setDockScrubPercent(pct);
  };

  const handleDockScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDockScrubbing) return;
    e.stopPropagation();
    const { time, pct } = computeDockTimeFromClientX(e.clientX);
    setDockScrubTime(time);
    setDockScrubPercent(pct);
  };

  const handleDockScrubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDockScrubbing) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    const { time } = computeDockTimeFromClientX(e.clientX);
    setIsDockScrubbing(false);
    setPlayed(time);
    setSeekTo(time);
    onPositionChange(time, effectiveDuration);
    setTimeout(() => setSeekTo(undefined), 100);
  };

  // Draggable PIP container
  const [miniPos, setMiniPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);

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
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const albumArtUrl =
    currentTrack.thumbnails?.[1]?.url ||
    currentTrack.thumbnails?.[0]?.url ||
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&q=80&w=100&h=100';

  const displayedTime = isScrubbing ? scrubTime : isDockScrubbing ? dockScrubTime : played;
  const dockProgressPct = isDockScrubbing
    ? dockScrubPercent
    : effectiveDuration > 0
    ? Math.min(100, Math.max(0, (played / effectiveDuration) * 100))
    : 0;

  return (
    <>
      {/* PERSISTENT YOUTUBE / AUDIO EMBED CONTAINER */}
      <div
        className={`fixed transition-all ${isDragging ? 'duration-0' : 'duration-150'} ${
          isNowPlayingOpen
            ? activeTab === 'video'
              ? isVideoFullscreen
                ? 'inset-0 w-full h-full z-[60] bg-[#121214]'
                : 'top-16 md:top-20 left-1/2 -translate-x-1/2 w-[90%] sm:w-[72%] md:w-[50%] max-w-xl max-h-[34vh] md:max-h-[38vh] aspect-video rounded-md opacity-100 z-[55] overflow-hidden border border-white/[0.08]'
              : 'opacity-0 pointer-events-none fixed -left-[9999px] w-[240px] aspect-video z-[-1]'
            : `bottom-28 md:bottom-24 ${handedness === 'left' ? 'left-4' : 'right-4'} w-[240px] max-w-[calc(100vw-32px)] aspect-video rounded-md opacity-100 pointer-events-auto border border-white/[0.08] bg-[#121214] overflow-hidden z-40 group/pip`
        }`}
        style={!isNowPlayingOpen ? { transform: `translate(${miniPos.x}px, ${miniPos.y}px)`, touchAction: 'none' } : {}}
      >
        {!isNowPlayingOpen && (
          <>
            <div
              className="absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent z-[62] flex items-center justify-center cursor-grab active:cursor-grabbing opacity-60 hover:opacity-100 transition-opacity duration-150"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              title="Drag PIP video"
            >
              <div className="w-8 h-1 bg-white/50 rounded-sm" />
            </div>
            <button
              onClick={() => {
                setIsNowPlayingOpen(true);
                setActiveTab('video');
              }}
              className="absolute top-1.5 right-1.5 p-1 bg-[#121214]/80 hover:bg-[#121214] border border-white/[0.08] rounded-sm text-white/80 hover:text-white transition duration-150 opacity-0 group-hover/pip:opacity-100 z-[63]"
              title="Expand to Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
        <YouTubeEmbed
          query={`${getArtistName(currentTrack.artist)} ${currentTrack.name}`}
          previewUrl={currentTrack.previewUrl}
          initialPosition={initialPosition}
          isPlaying={isPlaying}
          volume={activeVolume}
          onEnded={() => {
            if (onTrackEnded) onTrackEnded();
            else if (onNext) onNext();
          }}
          onDurationChange={d => {
            if (typeof d === 'number' && !isNaN(d) && d > 0) setDuration(d);
          }}
          onProgress={p => {
            if (!isScrubbingRef.current && typeof p === 'number' && !isNaN(p) && p >= 0) {
              setPlayed(p);
            }
          }}
          seekTo={seekTo}
          onPlayStateChange={onPlayStateChange}
        />
        {isNowPlayingOpen && activeTab === 'video' && (
          <button
            onClick={() => setIsVideoFullscreen(!isVideoFullscreen)}
            className="absolute top-3 right-3 p-2 bg-[#121214]/80 hover:bg-[#121214] border border-white/[0.08] rounded-sm text-white transition duration-150 z-[61]"
          >
            {isVideoFullscreen ? <Minimize2 className="w-4 h-4" /> : <Expand className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* FULL SCREEN NOW PLAYING DRAWER */}
      {isNowPlayingOpen && (
        <div className="fixed inset-0 z-[50] bg-[#121214] flex flex-col animate-in fade-in duration-150">
          <div className="flex justify-between items-center px-6 py-4 relative z-10 shrink-0 border-b border-white/[0.08]">
            <button
              onClick={() => {
                setIsNowPlayingOpen(false);
                setIsVideoFullscreen(false);
              }}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#18181b] border border-white/[0.08] rounded-md hover:bg-[#222226] transition duration-150 text-[var(--text-primary)] cursor-pointer"
              title="Collapse to Mini-Player"
            >
              <Minimize2 className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1 bg-[#18181b] border border-white/[0.08] p-1 rounded-md">
              <button
                onClick={() => setActiveTab('video')}
                className={`px-3 py-1.5 rounded-sm text-xs font-bold flex items-center gap-1.5 transition duration-150 cursor-pointer ${
                  activeTab === 'video'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                Video
              </button>
              <button
                onClick={() => setActiveTab('lyrics')}
                className={`px-3 py-1.5 rounded-sm text-xs font-bold flex items-center gap-1.5 transition duration-150 cursor-pointer ${
                  activeTab === 'lyrics'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Lyrics (LRCLIB)
              </button>
            </div>

            {onToggleLike ? (
              <button
                onClick={() => onToggleLike(currentTrack)}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md border transition duration-150 cursor-pointer ${
                  isLiked
                    ? 'text-[var(--accent)] bg-[var(--accent)]/10 border-[var(--accent)]/30'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[#18181b] border-white/[0.08]'
                }`}
                title={isLiked ? 'Unlike' : 'Like'}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              </button>
            ) : (
              <div className="w-11" />
            )}
          </div>

          {/* Center Media or Synchronized LRCLIB Lyrics */}
          <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-0 overflow-hidden">
            {activeTab === 'video' ? (
              <div className="w-[90%] sm:w-[72%] md:w-[50%] max-w-xl max-h-[34vh] md:max-h-[38vh] aspect-video rounded-md mx-auto shrink-0" />
            ) : (
              <div
                ref={lyricContainerRef}
                className="w-full max-w-xl h-full overflow-y-auto px-4 py-6 space-y-3 text-center scrollbar-thin"
              >
                {lyricsLoading ? (
                  <div className="text-xs font-mono text-[var(--text-muted)] py-12">Querying LRCLIB synchronized lyrics...</div>
                ) : parsedLyrics.length > 0 ? (
                  parsedLyrics.map((line, i) => (
                    <div
                      key={i}
                      data-index={i}
                      onClick={() => {
                        setPlayed(line.time);
                        setSeekTo(line.time);
                        onPositionChange(line.time, effectiveDuration);
                        setTimeout(() => setSeekTo(undefined), 100);
                      }}
                      className={`cursor-pointer py-1 transition duration-150 ${
                        i === activeLyricIndex
                          ? 'text-[var(--accent)] font-bold text-base sm:text-lg'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] text-sm'
                      }`}
                    >
                      {line.text || '♪'}
                    </div>
                  ))
                ) : (
                  <pre className="whitespace-pre-wrap font-sans text-sm text-[var(--text-secondary)] leading-relaxed">
                    {lyrics || 'No synchronized lyrics available for this track.'}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* Fullscreen Transport & Smooth Scrubber */}
          <div className="w-full max-w-xl mx-auto shrink-0 flex flex-col gap-4 px-6 pb-8 pt-2">
            <div className="text-center flex flex-col items-center">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] mb-0.5 line-clamp-1">
                {cleanSongTitle(currentTrack.name)}
              </h2>
              <p
                className="text-sm text-[var(--text-secondary)] font-medium cursor-pointer hover:text-[var(--accent)] transition duration-150 line-clamp-1"
                onClick={() => {
                  setIsNowPlayingOpen(false);
                  if (onArtistClick && currentTrack.artist) {
                    const aName = getArtistName(currentTrack.artist);
                    const aId = Array.isArray(currentTrack.artist)
                      ? currentTrack.artist[0]?.artistId
                      : currentTrack.artist.artistId;
                    onArtistClick(aId || aName, aName);
                  }
                }}
              >
                {getArtistName(currentTrack.artist)}
              </p>
            </div>

            <div className="flex items-center gap-3 tabular-nums">
              <span className="text-xs font-mono text-[var(--text-muted)] w-11 text-right tabular-nums">
                {formatTime(displayedTime)}
              </span>
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={typeof displayedTime === 'number' && !isNaN(displayedTime) ? displayedTime : 0}
                onPointerDown={handleFullscreenScrubStart}
                onTouchStart={handleFullscreenScrubStart}
                onChange={handleFullscreenScrubChange}
                onPointerUp={e => handleFullscreenScrubCommit(parseFloat((e.target as HTMLInputElement).value))}
                onTouchEnd={e => handleFullscreenScrubCommit(parseFloat((e.target as HTMLInputElement).value))}
                onMouseUp={e => handleFullscreenScrubCommit(parseFloat((e.target as HTMLInputElement).value))}
                className="flex-1 h-2 rounded-sm appearance-none bg-[#222226] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer touch-none"
              />
              <span className="text-xs font-mono text-[var(--text-muted)] w-11 tabular-nums">
                {effectiveDuration > 0 ? formatTime(effectiveDuration) : '--:--'}
              </span>
            </div>

            <div className="flex items-center justify-center gap-6 sm:gap-8 pt-1">
              <button
                onClick={() => {
                  logAction('click', 'prev_track');
                  onPrevious?.();
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
                title="Previous"
              >
                <SkipBack className="w-6 h-6 fill-current" />
              </button>
              <button
                onClick={() => {
                  logAction('click', 'play_pause');
                  onPlayPause();
                }}
                className="w-14 h-14 bg-[var(--accent)] text-white rounded-md flex items-center justify-center hover:bg-[var(--accent-hover)] transition duration-150 cursor-pointer"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
              </button>
              <button
                onClick={() => {
                  logAction('click', 'next_track');
                  onNext?.();
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
                title="Next"
              >
                <SkipForward className="w-6 h-6 fill-current" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || activeVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={typeof activeVolume === 'number' && !isNaN(activeVolume) ? activeVolume : 1}
                onChange={e => onVolumeChange(parseFloat(e.target.value))}
                className="w-28 sm:w-36 h-1.5 rounded-sm appearance-none bg-[#222226] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:bg-[var(--accent)] cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM MINI-PLAYER DOCK WITH POINTER-CAPTURED INTERACTIVE SCRUBBER */}
      <div
        className={`h-16 md:h-20 bg-[#18181b] border border-white/[0.08] md:border-l-0 md:border-r-0 md:border-b-0 flex items-center px-3 md:px-5 justify-between fixed md:relative bottom-[calc(68px+env(safe-area-inset-bottom))] md:bottom-auto left-2 right-2 md:left-auto md:right-auto z-[45] rounded-md md:rounded-none select-none ${
          handedness === 'left' ? 'flex-row-reverse md:flex-row' : ''
        }`}
      >
        {/* Interactive Dock Scrubber Bar (onPointerDown / onPointerMove / onPointerUp + Floating Tooltip) */}
        <div
          ref={dockScrubberRef}
          onPointerDown={handleDockScrubPointerDown}
          onPointerMove={handleDockScrubPointerMove}
          onPointerUp={handleDockScrubPointerUp}
          onPointerCancel={handleDockScrubPointerUp}
          className="absolute -top-2 left-0 right-0 h-4 flex items-center cursor-pointer touch-none group/scrub z-20"
          title="Drag to scrub playback position"
        >
          <div className="w-full h-1 group-hover/scrub:h-1.5 bg-white/[0.08] relative transition-all duration-150">
            <div
              className="h-full bg-[var(--accent)] relative"
              style={{ width: `${dockProgressPct}%` }}
            >
              <div
                className={`w-2.5 h-2.5 rounded-sm bg-[var(--accent)] absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 transition-opacity duration-150 ${
                  isDockScrubbing ? 'opacity-100 scale-110' : 'opacity-0 group-hover/scrub:opacity-100'
                }`}
              />
            </div>
          </div>

          {/* Floating Timestamp Tooltip while dragging */}
          {isDockScrubbing && (
            <div
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-sm bg-[#121214] border border-white/[0.14] text-[11px] font-mono font-bold text-[var(--text-primary)] tabular-nums pointer-events-none whitespace-nowrap"
              style={{ left: `${Math.min(94, Math.max(6, dockScrubPercent))}%` }}
            >
              {formatTime(dockScrubTime)}
            </div>
          )}
        </div>

        {/* Left: Artwork & Track Info */}
        <div
          className={`flex items-center gap-3 w-2/5 sm:w-1/3 min-w-[150px] ${
            handedness === 'left' ? 'justify-end md:justify-start' : 'justify-start'
          }`}
        >
          <div className="relative group cursor-pointer shrink-0" onClick={() => setIsNowPlayingOpen(true)}>
            <img
              src={albumArtUrl}
              alt="Album Art"
              className={`w-11 h-11 md:w-12 md:h-12 rounded-sm object-cover border border-white/[0.08] transition duration-150 ${
                isNowPlayingOpen ? 'opacity-0' : 'opacity-100 group-hover:brightness-75'
              }`}
            />
            {!isNowPlayingOpen && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                <Maximize2 className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
          <div className={`flex flex-col min-w-0 ${handedness === 'left' ? 'text-right md:text-left' : 'text-left'}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate cursor-pointer hover:text-[var(--accent)] transition duration-150"
                onClick={() => setIsNowPlayingOpen(true)}
              >
                {cleanSongTitle(currentTrack.name)}
              </div>
              {isPlaying && (
                <div className="flex items-end space-x-0.5 h-3 shrink-0" title="Now playing">
                  <div className="w-0.5 bg-[var(--accent)] animate-[bounce_1s_infinite] h-full" />
                  <div className="w-0.5 bg-[var(--accent)] animate-[bounce_1s_infinite_200ms] h-2/3" />
                  <div className="w-0.5 bg-[var(--accent)] animate-[bounce_1s_infinite_400ms] h-4/5" />
                </div>
              )}
            </div>
            <div
              className="text-[11px] text-[var(--text-secondary)] truncate hover:text-[var(--text-primary)] cursor-pointer transition duration-150"
              onClick={() => {
                if (onArtistClick && currentTrack.artist) {
                  const aName = getArtistName(currentTrack.artist);
                  const aId = Array.isArray(currentTrack.artist)
                    ? currentTrack.artist[0]?.artistId
                    : currentTrack.artist.artistId;
                  onArtistClick(aId || aName, aName);
                }
              }}
            >
              {getArtistName(currentTrack.artist)}
            </div>
            <div className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
              {formatTime(displayedTime)} / {formatTime(effectiveDuration)}
            </div>
          </div>
          {onToggleLike && (
            <button
              onClick={() => onToggleLike(currentTrack)}
              className="ml-1 hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center shrink-0 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              />
            </button>
          )}
        </div>

        {/* Center: Transport Controls */}
        <div className="flex flex-col items-center px-2">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => {
                logAction('click', 'prev_track');
                onPrevious?.();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              onClick={() => {
                logAction('click', 'play_pause');
                onPlayPause();
              }}
              className="w-10 h-10 bg-[var(--accent)] text-white rounded-md flex items-center justify-center hover:bg-[var(--accent-hover)] transition duration-150 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button
              onClick={() => {
                logAction('click', 'next_track');
                onNext?.();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>

        {/* Right: Volume */}
        <div
          className={`hidden sm:flex items-center justify-end gap-3 w-1/3 min-w-[110px] ${
            handedness === 'left' ? 'order-first md:order-last justify-start md:justify-end' : ''
          }`}
        >
          <div className="flex items-center gap-2 w-24">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition duration-150 cursor-pointer"
            >
              {activeVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={typeof activeVolume === 'number' && !isNaN(activeVolume) ? activeVolume : 1}
              onChange={e => onVolumeChange(parseFloat(e.target.value))}
              className="w-full h-1 bg-[#222226] rounded-sm appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:bg-[var(--text-primary)] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </>
  );
}
