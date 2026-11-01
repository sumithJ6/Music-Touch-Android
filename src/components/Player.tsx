import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Heart,
  ChevronDown,
  ListMusic,
  Video,
  Mic2,
  Loader2,
  Maximize2,
  Minimize2,
  Move
} from 'lucide-react';
import YouTubeEmbed from './YouTubeEmbed';
import QueueList from './QueueList';
import { getApiUrl } from '../config';

interface PlayerProps {
  currentTrack: any;
  isPlaying: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleLike: (track: any) => void;
  isLiked: boolean;
  onSelectArtist?: (artistId: string) => void;
  onSelectAlbum?: (albumId: string) => void;
  queue: any[];
  onPlayTrack: (track: any) => void;
  onRemoveFromQueue: (index: number) => void;
  onReorderQueue?: (startIndex: number, endIndex: number) => void;
  initialPosition?: number;
  onPositionChange?: (playedSeconds: number, duration: number) => void;
  isExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

export default function Player({
  currentTrack,
  isPlaying,
  onPlayPause,
  onNext,
  onPrev,
  onToggleLike,
  isLiked,
  onSelectArtist,
  onSelectAlbum,
  queue,
  onPlayTrack,
  onRemoveFromQueue,
  onReorderQueue,
  initialPosition = 0,
  onPositionChange,
  isExpanded: controlledExpanded,
  onExpandedChange
}: PlayerProps) {
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [played, setPlayed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekTo, setSeekTo] = useState<number | null>(null);
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
  const setIsExpanded = (val: boolean) => {
    setInternalExpanded(val);
    if (onExpandedChange) onExpandedChange(val);
  };

  const [showQueue, setShowQueue] = useState(false);
  const [hasVideo, setHasVideo] = useState(true);
  const [showLyrics, setShowLyrics] = useState(false);
  const [lyricsData, setLyricsData] = useState<{
    syncedLyrics: { time: number; text: string }[] | null;
    plainLyrics: string | null;
  } | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const isScrubbingRef = useRef(false);

  const [isDockScrubbing, setIsDockScrubbing] = useState(false);
  const [dockScrubTime, setDockScrubTime] = useState(0);
  const dockBarRef = useRef<HTMLDivElement>(null);

  const [videoPos, setVideoPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isVideoFullscreen, setIsVideoFullscreen] = useState(false);

  const lyricsContainerRef = useRef<HTMLDivElement>(null);
  const lastReportedSecRef = useRef<number>(-1);

  useEffect(() => {
    setPlayed(initialPosition || 0);
    setDuration(currentTrack?.duration ? Math.round(currentTrack.duration / 1000) : 0);
    setSeekTo(null);
    lastReportedSecRef.current = -1;

    if (currentTrack) {
      setLoadingLyrics(true);
      setLyricsData(null);
      fetch(
        getApiUrl(
          `/api/lyrics?artist=${encodeURIComponent(currentTrack.artist)}&title=${encodeURIComponent(
            currentTrack.title
          )}`
        )
      )
        .then(res => res.json())
        .then(data => {
          if (data.syncedLyrics) {
            const lines = data.syncedLyrics.split('\n');
            const parsed = lines
              .map((line: string) => {
                const match = line.match(/\[(\d{2}):(\d{2}\.\d{2,3})\](.*)/);
                if (match) {
                  const minutes = parseInt(match[1], 10);
                  const seconds = parseFloat(match[2]);
                  const text = match[3].trim();
                  return { time: minutes * 60 + seconds, text };
                }
                return null;
              })
              .filter(Boolean);
            setLyricsData({ syncedLyrics: parsed, plainLyrics: data.plainLyrics });
          } else if (data.plainLyrics) {
            setLyricsData({ syncedLyrics: null, plainLyrics: data.plainLyrics });
          } else {
            setLyricsData(null);
          }
          setLoadingLyrics(false);
        })
        .catch(() => {
          setLyricsData(null);
          setLoadingLyrics(false);
        });
    }
  }, [currentTrack?.id]);

  const activeLyricIndex = React.useMemo(() => {
    if (!lyricsData?.syncedLyrics) return -1;
    for (let i = lyricsData.syncedLyrics.length - 1; i >= 0; i--) {
      if (played >= lyricsData.syncedLyrics[i].time) {
        return i;
      }
    }
    return -1;
  }, [played, lyricsData]);

  useEffect(() => {
    if (showLyrics && activeLyricIndex !== -1 && lyricsContainerRef.current) {
      const activeEl = lyricsContainerRef.current.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeLyricIndex, showLyrics]);

  const clampVideoOffset = (dx: number, dy: number) => {
    if (typeof window === 'undefined') return { x: dx, y: dy };
    const maxLeftShift = -Math.max(0, window.innerWidth - 340);
    const maxRightShift = 16;
    const maxUpShift = -Math.max(0, window.innerHeight - 280);
    const maxDownShift = 80;
    return {
      x: Math.max(maxLeftShift, Math.min(maxRightShift, dx)),
      y: Math.max(maxUpShift, Math.min(maxDownShift, dy))
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setVideoPos(clampVideoOffset(e.clientX - dragStart.x, e.clientY - dragStart.y));
    };
    const handleMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.touches[0].clientX - videoPos.x,
      y: e.touches[0].clientY - videoPos.y
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    setVideoPos(
      clampVideoOffset(
        e.touches[0].clientX - dragStart.x,
        e.touches[0].clientY - dragStart.y
      )
    );
  };

  // Always trust the user's clicked song (currentTrack) or the active/next song in queue
  const activeTrack = React.useMemo(() => {
    const base =
      currentTrack ||
      queue[0] || {
        id: 'standby-blinding-lights',
        title: 'Blinding Lights',
        artist: 'The Weeknd',
        album: 'After Hours',
        artworkUrl:
          'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/6f/2d/c0/6f2dc02c-c094-414b-a1a7-1c074a57c705/20UMGIM11048.rgb.jpg/600x600bb.jpg',
        duration: 200000
      };

    const matchedInQueue = queue.find(
      t =>
        t &&
        (t.id === base.id ||
          (t.title &&
            t.artist &&
            String(t.title).toLowerCase() === String(base.title).toLowerCase() &&
            String(t.artist).toLowerCase() === String(base.artist).toLowerCase()))
    );

    if (matchedInQueue) {
      return {
        ...matchedInQueue,
        ...base,
        title: base.title || matchedInQueue.title,
        artist: base.artist || matchedInQueue.artist,
        artworkUrl: base.artworkUrl || matchedInQueue.artworkUrl,
        previewUrl: base.previewUrl || matchedInQueue.previewUrl
      };
    }
    return base;
  }, [currentTrack, queue]);

  const rawTrackDuration = activeTrack?.duration ? Number(activeTrack.duration) : 0;
  const normalizedTrackDurationSec =
    rawTrackDuration > 1000 ? Math.round(rawTrackDuration / 1000) : Math.round(rawTrackDuration);

  const effectiveDuration =
    duration > 0 ? duration : normalizedTrackDurationSec > 0 ? normalizedTrackDurationSec : 180;

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const calcDockSeekTime = (clientX: number) => {
    if (!dockBarRef.current) return 0;
    const rect = dockBarRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * effectiveDuration;
  };

  const handleDockPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const time = calcDockSeekTime(e.clientX);
    setIsDockScrubbing(true);
    isScrubbingRef.current = true;
    setDockScrubTime(time);
  };

  const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDockScrubbing) return;
    e.stopPropagation();
    const time = calcDockSeekTime(e.clientX);
    setDockScrubTime(time);
  };

  const handleDockPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDockScrubbing) return;
    e.stopPropagation();
    const time = calcDockSeekTime(e.clientX);
    setIsDockScrubbing(false);
    isScrubbingRef.current = false;
    setPlayed(time);
    setSeekTo(time);
    if (onPositionChange) onPositionChange(time, effectiveDuration);
  };

  const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setIsScrubbing(true);
    isScrubbingRef.current = true;
    setScrubTime(val);
  };

  const commitRangeSeek = () => {
    if (!isScrubbingRef.current) return;
    setIsScrubbing(false);
    isScrubbingRef.current = false;
    setPlayed(scrubTime);
    setSeekTo(scrubTime);
    if (onPositionChange) onPositionChange(scrubTime, effectiveDuration);
  };

  const searchQuery = `${activeTrack.artist} - ${activeTrack.title} official audio`;

  const handleProgressUpdate = (p: number, d: number) => {
    if (!isScrubbingRef.current) {
      setPlayed(p);
    }
    if (d > 0) {
      setDuration(d);
    }
    const secFloor = Math.floor(p);
    if (onPositionChange && secFloor !== lastReportedSecRef.current) {
      lastReportedSecRef.current = secFloor;
      onPositionChange(p, d > 0 ? d : effectiveDuration);
    }
  };

  const displayedFullscreenTime = isScrubbing ? scrubTime : played;
  const displayedDockTime = isDockScrubbing ? dockScrubTime : played;
  const dockPercentage =
    effectiveDuration > 0 ? Math.min(100, (displayedDockTime / effectiveDuration) * 100) : 0;

  return (
    <>
      {/* Unified Persistent Video & Fullscreen Player Container (Never Unmounts) */}
      <div
        style={{
          transform:
            !isExpanded && !isVideoFullscreen
              ? `translate(${videoPos.x}px, ${videoPos.y}px)`
              : 'none'
        }}
        className={
          isVideoFullscreen
            ? 'fixed inset-0 z-[70] bg-black flex flex-col justify-center items-center'
            : isExpanded
            ? 'fixed inset-0 bg-[var(--surface-base)] z-50 flex flex-col justify-between p-4 sm:p-6 md:p-10 overflow-y-auto animate-in slide-in-from-bottom-full duration-200'
            : 'fixed bottom-40 md:bottom-24 right-4 md:right-8 z-[45] w-64 sm:w-72 md:w-80 aspect-video rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-str)] bg-black transition-shadow'
        }
      >
        {/* Top Bar (Visible in Fullscreen Player Mode) */}
        <div
          className={
            isExpanded && !isVideoFullscreen
              ? 'flex items-center justify-between w-full max-w-5xl mx-auto shrink-0'
              : 'hidden'
          }
        >
          <button
            onClick={() => setIsExpanded(false)}
            className="p-2 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          <div className="text-center">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--accent)] block font-semibold">
              Now Playing
            </span>
            <span className="text-xs text-[var(--text-secondary)] truncate max-w-[200px] block">
              {activeTrack.album || 'Single'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setShowLyrics(!showLyrics);
                if (!showLyrics) setShowQueue(false);
              }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                showLyrics
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <Mic2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lyrics</span>
            </button>
            <button
              onClick={() => {
                setShowQueue(!showQueue);
                if (!showQueue) setShowLyrics(false);
              }}
              className={`p-2 rounded-lg transition-colors ${
                showQueue
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div
          className={
            isVideoFullscreen
              ? 'w-full h-full'
              : isExpanded
              ? 'flex-1 flex flex-col lg:flex-row items-center justify-center gap-6 md:gap-10 my-auto py-4 w-full max-w-5xl mx-auto'
              : 'w-full h-full'
          }
        >
          {/* Video Stage & Track Controls Column (Never hidden so video never disappears) */}
          <div
            className={
              isVideoFullscreen
                ? 'w-full h-full'
                : isExpanded
                ? `flex flex-col items-center w-full transition-all duration-300 ${
                    showQueue || showLyrics ? 'lg:w-1/2 max-w-lg' : 'max-w-lg'
                  }`
                : 'w-full h-full'
            }
          >
            {/* Video Player Stage (Replaces Album Cover in Fullscreen Mode & Acts as PiP in Dock Mode) */}
            <div
              className={
                isVideoFullscreen
                  ? 'relative w-full h-full bg-black overflow-hidden'
                  : isExpanded
                  ? 'relative w-full aspect-video rounded-2xl overflow-hidden shadow-2xl mb-5 border border-[var(--border-str)] bg-black shrink-0'
                  : 'relative w-full h-full bg-black overflow-hidden'
              }
            >
              <div
                onMouseDown={e => {
                  if (isExpanded || isVideoFullscreen) return;
                  setIsDragging(true);
                  setDragStart({ x: e.clientX - videoPos.x, y: e.clientY - videoPos.y });
                }}
                onTouchStart={e => {
                  if (isExpanded || isVideoFullscreen) return;
                  handleTouchStart(e);
                }}
                onTouchMove={e => {
                  if (isExpanded || isVideoFullscreen) return;
                  handleTouchMove(e);
                }}
                onTouchEnd={() => setIsDragging(false)}
                className={`absolute top-0 left-0 right-0 h-9 bg-gradient-to-b from-black/85 via-black/50 to-transparent z-20 flex items-center justify-between px-3 ${
                  !isExpanded && !isVideoFullscreen ? 'cursor-move' : ''
                }`}
              >
                <div className="flex items-center space-x-1.5 text-white/85">
                  {!isExpanded && !isVideoFullscreen && (
                    <Move className="w-3.5 h-3.5 text-[var(--accent)]" />
                  )}
                  <span className="text-[10px] font-mono uppercase tracking-wider select-none">
                    {isVideoFullscreen
                      ? 'Fullscreen Video'
                      : isExpanded
                      ? 'Live Video Stage'
                      : 'Drag Video Player'}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      setIsVideoFullscreen(!isVideoFullscreen);
                    }}
                    title={isVideoFullscreen ? 'Exit Fullscreen Video' : 'Fullscreen Video'}
                    className="text-white/85 hover:text-white p-1 rounded bg-black/50 hover:bg-black/75 transition-colors"
                  >
                    {isVideoFullscreen ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="w-full h-full">
                <YouTubeEmbed
                  trackId={String(activeTrack.id || '')}
                  trackTitle={String(activeTrack.title || '')}
                  trackArtist={String(activeTrack.artist || '')}
                  query={searchQuery}
                  previewUrl={activeTrack.previewUrl}
                  isPlaying={isPlaying}
                  onPlayStateChange={() => {}}
                  onEnded={onNext}
                  volume={isMuted ? 0 : volume}
                  seekTo={seekTo}
                  initialPosition={initialPosition}
                  onProgress={handleProgressUpdate}
                  showVideo={true}
                  onAvailabilityChange={setHasVideo}
                />
              </div>
            </div>

            {/* Fullscreen Track Info, Scrubber, Transport & Volume Controls */}
            <div className={isExpanded && !isVideoFullscreen ? 'w-full flex flex-col items-center' : 'hidden'}>
              {/* Track Info */}
              <div className="w-full flex items-center justify-between mb-5">
                <div className="min-w-0 flex-1 pr-4">
                  <h2 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] truncate tracking-tight">
                    {activeTrack.title}
                  </h2>
                  <div className="flex items-center space-x-2 mt-1">
                    <p
                      onClick={() => {
                        const targetArtist = activeTrack.artistId || activeTrack.artist;
                        if (targetArtist && onSelectArtist) {
                          setIsExpanded(false);
                          onSelectArtist(String(targetArtist));
                        }
                      }}
                      className={`text-sm text-[var(--text-secondary)] truncate ${
                        (activeTrack.artistId || activeTrack.artist) && onSelectArtist
                          ? 'hover:text-[var(--accent)] hover:underline cursor-pointer'
                          : ''
                      }`}
                    >
                      {activeTrack.artist}
                    </p>
                    {activeTrack.album && (
                      <>
                        <span className="text-[var(--text-secondary)]">•</span>
                        <p
                          onClick={() => {
                            const targetAlbum = activeTrack.albumId || activeTrack.album;
                            if (targetAlbum && onSelectAlbum) {
                              setIsExpanded(false);
                              onSelectAlbum(String(targetAlbum));
                            }
                          }}
                          className={`text-sm text-[var(--text-secondary)] truncate ${
                            (activeTrack.albumId || activeTrack.album) && onSelectAlbum
                              ? 'hover:text-[var(--accent)] hover:underline cursor-pointer'
                              : ''
                          }`}
                        >
                          {activeTrack.album}
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onToggleLike(activeTrack)}
                  className={`p-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] transition-colors ${
                    isLiked ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Fullscreen Smooth Scrubber */}
              <div className="w-full mb-6">
                <div className="relative flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step="0.1"
                    value={displayedFullscreenTime}
                    onChange={handleRangeChange}
                    onMouseUp={commitRangeSeek}
                    onTouchEnd={commitRangeSeek}
                    onKeyUp={commitRangeSeek}
                    className="w-full h-2 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                  />
                </div>
                <div className="flex justify-between text-xs font-mono text-[var(--text-secondary)] mt-2">
                  <span className={isScrubbing ? 'text-[var(--accent)] font-bold' : ''}>
                    {formatTime(displayedFullscreenTime)}
                  </span>
                  <span>{formatTime(effectiveDuration)}</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="w-full flex items-center justify-between max-w-xs mb-6">
                <button
                  onClick={onPrev}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-2"
                >
                  <SkipBack className="w-7 h-7 fill-current" />
                </button>
                <button
                  onClick={onPlayPause}
                  className="w-16 h-16 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center hover:opacity-95 transition-all shadow-lg"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-1" />
                  )}
                </button>
                <button
                  onClick={onNext}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-2"
                >
                  <SkipForward className="w-7 h-7 fill-current" />
                </button>
              </div>

              {/* Volume Control */}
              <div className="w-full max-w-xs flex items-center space-x-3 bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3.5 py-2 rounded-xl">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : volume}
                  onChange={e => {
                    setVolume(parseInt(e.target.value, 10));
                    setIsMuted(false);
                  }}
                  className="flex-1 h-1.5 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                />
                <span className="text-[11px] font-mono text-[var(--text-secondary)] w-7 text-right">
                  {isMuted ? 0 : volume}%
                </span>
              </div>
            </div>
          </div>

          {/* Queue Drawer inside Fullscreen */}
          {isExpanded && !isVideoFullscreen && showQueue && (
            <div className="w-full lg:w-1/2 h-[45vh] lg:h-[55vh] flex flex-col bg-[var(--surface-raised)] rounded-2xl p-5 border border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)] mb-3 flex items-center">
                <ListMusic className="w-4 h-4 mr-2 text-[var(--accent)]" />
                Up Next
              </h3>
              <div className="flex-1 overflow-y-auto pr-1">
                <QueueList
                  queue={queue}
                  currentTrack={activeTrack}
                  isPlaying={isPlaying}
                  onPlayTrack={onPlayTrack}
                  onRemoveFromQueue={onRemoveFromQueue}
                  onReorderQueue={onReorderQueue}
                />
              </div>
            </div>
          )}

          {/* Synchronized Lyrics Drawer inside Fullscreen */}
          {isExpanded && !isVideoFullscreen && showLyrics && (
            <div className="w-full lg:w-1/2 h-[45vh] lg:h-[55vh] flex flex-col bg-[var(--surface-raised)] rounded-2xl p-5 border border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)] mb-3 flex items-center">
                <Mic2 className="w-4 h-4 mr-2 text-[var(--accent)]" />
                Sing-Along Words
              </h3>
              <div
                ref={lyricsContainerRef}
                className="flex-1 overflow-y-auto pr-2 space-y-5 text-center py-8 scrollbar-none"
              >
                {loadingLyrics ? (
                  <div className="flex flex-col items-center justify-center h-full text-[var(--text-secondary)]">
                    <Loader2 className="w-6 h-6 animate-spin mb-2 text-[var(--accent)]" />
                    <p className="text-xs font-mono">Deciphering what the singer is mumbling...</p>
                  </div>
                ) : lyricsData?.syncedLyrics ? (
                  lyricsData.syncedLyrics.map((line, idx) => {
                    const isActive = idx === activeLyricIndex;
                    const isPast = idx < activeLyricIndex;
                    return (
                      <p
                        key={idx}
                        onClick={() => {
                          setPlayed(line.time);
                          setSeekTo(line.time);
                          if (onPositionChange) onPositionChange(line.time, effectiveDuration);
                        }}
                        className={`transition-all duration-300 cursor-pointer hover:text-[var(--text-primary)] px-4 ${
                          isActive
                            ? 'text-xl md:text-2xl font-bold text-[var(--accent)] scale-105'
                            : isPast
                            ? 'text-base text-[var(--text-secondary)]/50'
                            : 'text-base text-[var(--text-secondary)]'
                        }`}
                      >
                        {line.text || '♪'}
                      </p>
                    );
                  })
                ) : lyricsData?.plainLyrics ? (
                  <div className=" whitespace-pre-wrap text-[var(--text-primary)] text-sm leading-relaxed">
                    {lyricsData.plainLyrics}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-[var(--text-secondary)]">
                    <Mic2 className="w-8 h-8 mb-2 opacity-30" />
                    <p className="text-xs font-mono">Even the internet doesn't know the words to this one. Just hum along.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dock Mini-Player with Interactive Drag Scrubber */}
      <div
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-16 md:bottom-0 left-0 right-0 h-20 bg-[var(--surface-raised)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] px-4 md:px-8 flex items-center justify-between z-40 cursor-pointer hover:bg-[var(--surface-elevated)] transition-colors select-none shadow-lg"
      >
        {/* Interactive Dock Progress Scrubber Bar */}
        <div
          ref={dockBarRef}
          onClick={e => e.stopPropagation()}
          onPointerDown={handleDockPointerDown}
          onPointerMove={handleDockPointerMove}
          onPointerUp={handleDockPointerUp}
          onPointerCancel={handleDockPointerUp}
          className="absolute -top-2.5 left-0 right-0 h-5 flex items-center cursor-ew-resize group z-50 touch-none"
        >
          <div className="w-full h-1 group-hover:h-1.5 bg-[var(--surface-elevated)] relative transition-all">
            <div
              className="h-full bg-[var(--accent)] relative transition-none"
              style={{ width: `${dockPercentage}%` }}
            >
              <div
                className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 rounded-full bg-[var(--accent)] shadow transition-transform ${
                  isDockScrubbing ? 'scale-125' : 'scale-0 group-hover:scale-100'
                }`}
              />
            </div>
          </div>

          {/* Floating Timestamp Tooltip While Dragging */}
          {isDockScrubbing && (
            <div
              style={{ left: `clamp(24px, ${dockPercentage}%, calc(100% - 24px))` }}
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[var(--surface-base)] border border-[var(--accent)]/50 text-[10px] font-mono text-[var(--accent)] shadow-lg pointer-events-none"
            >
              {formatTime(dockScrubTime)}
            </div>
          )}
        </div>

        {/* Left: Track Info */}
        <div className="flex items-center space-x-3.5 flex-1 md:w-1/3 min-w-0 pr-3">
          <img
            src={activeTrack.artworkUrl}
            alt={activeTrack.title}
            className="w-12 h-12 rounded-xl object-cover shadow-md border border-[var(--border-subtle)] flex-shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{activeTrack.title}</p>
            <div className="flex items-center space-x-2 text-xs text-[var(--text-secondary)]">
              <span
                onClick={e => {
                  e.stopPropagation();
                  const targetArtist = activeTrack.artistId || activeTrack.artist;
                  if (targetArtist && onSelectArtist) {
                    setIsExpanded(false);
                    onSelectArtist(String(targetArtist));
                  }
                }}
                className="truncate hover:text-[var(--accent)] hover:underline cursor-pointer"
                title={`Open ${activeTrack.artist}'s profile`}
              >
                {activeTrack.artist}
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-secondary)]">
                • {formatTime(displayedDockTime)} / {formatTime(effectiveDuration)}
              </span>
            </div>
          </div>
          <button
            onClick={e => {
              e.stopPropagation();
              onToggleLike(activeTrack);
            }}
            className={`hidden sm:block p-2 rounded-lg transition-colors ${
              isLiked ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center/Right: Transport Controls */}
        <div
          className="flex items-center space-x-2 sm:space-x-5 md:w-1/3 justify-end md:justify-center"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={onPrev}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors hidden sm:block p-1.5"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>
          <button
            onClick={onPlayPause}
            className="w-10 h-10 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center hover:opacity-95 transition-all shadow-md"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
          <button
            onClick={onNext}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1.5"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>
        </div>

        {/* Right: Desktop Volume & Time */}
        <div
          className="hidden md:flex items-center justify-end space-x-3 w-1/3"
          onClick={e => e.stopPropagation()}
        >
          <span className="text-xs font-mono text-[var(--text-secondary)] mr-2">
            {formatTime(displayedDockTime)} / {formatTime(effectiveDuration)}
          </span>
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={isMuted ? 0 : volume}
            onChange={e => {
              setVolume(parseInt(e.target.value, 10));
              setIsMuted(false);
            }}
            className="w-24 h-1 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
          />
        </div>
      </div>
    </>
  );
}
