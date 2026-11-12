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
  Mic2,
  Loader2,
  Maximize2,
  Minimize2,
  Move,
  Sliders,
  Timer,
  Gauge,
  Disc
} from 'lucide-react';
import YouTubeEmbed, { getPrebufferCache, buildPrebufferKey } from './YouTubeEmbed';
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

type SoundPresetId = 'flat' | 'bass' | 'vocal' | 'night';

const SOUND_PRESETS: Array<{
  id: SoundPresetId;
  label: string;
  shortLabel: string;
  gainMultiplier: number;
  hint: string;
}> = [
  {
    id: 'flat',
    label: 'Studio Flat',
    shortLabel: 'Flat',
    gainMultiplier: 1.0,
    hint: 'Untouched studio balance'
  },
  {
    id: 'bass',
    label: 'Bass Punch',
    shortLabel: 'Bass+',
    gainMultiplier: 1.12,
    hint: 'Extra low-end punch & drive'
  },
  {
    id: 'vocal',
    label: 'Vocal Spotlight',
    shortLabel: 'Vocal',
    gainMultiplier: 1.05,
    hint: 'Forward vocals & crisp lyrics'
  },
  {
    id: 'night',
    label: 'Late Night Soft',
    shortLabel: 'Night',
    gainMultiplier: 0.72,
    hint: 'Tames loud choruses after midnight'
  }
];

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5];

function parseLyricsPayload(data: any): {
  syncedLyrics: { time: number; text: string }[] | null;
  plainLyrics: string | null;
} | null {
  if (!data) return null;
  if (data.syncedLyrics && typeof data.syncedLyrics === 'string') {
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
      .filter(Boolean) as { time: number; text: string }[];
    if (parsed.length > 0) {
      return { syncedLyrics: parsed, plainLyrics: data.plainLyrics || null };
    }
  }
  if (data.plainLyrics && typeof data.plainLyrics === 'string') {
    return { syncedLyrics: null, plainLyrics: data.plainLyrics };
  }
  return null;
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
  const [volume, setVolume] = useState(85);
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

  // Theater Fullscreen right-hand stage defaults to Live Karaoke Lyrics
  const [theaterSideTab, setTheaterSideTab] = useState<'lyrics' | 'queue'>('lyrics');
  const [hasVideo, setHasVideo] = useState(true);
  const [lyricsData, setLyricsData] = useState<{
    syncedLyrics: { time: number; text: string }[] | null;
    plainLyrics: string | null;
  } | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  // Studio Audio Controls: Sound Presets, Playback Speed, Sleep Timer
  const [soundPreset, setSoundPreset] = useState<SoundPresetId>(() => {
    try {
      const saved = localStorage.getItem('musictouch_sound_preset') as SoundPresetId;
      if (saved && ['flat', 'bass', 'vocal', 'night'].includes(saved)) return saved;
    } catch {}
    return 'flat';
  });
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [sleepTimerMode, setSleepTimerMode] = useState<null | 'eot' | number>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);
  const [studioStatusMsg, setStudioStatusMsg] = useState<string | null>(null);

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
  const lyricsCacheRef = useRef<
    Map<
      string,
      {
        syncedLyrics: { time: number; text: string }[] | null;
        plainLyrics: string | null;
      } | null
    >
  >(new Map());
  const lastReportedSecRef = useRef<number>(-1);

  const flashStudioStatus = (msg: string) => {
    setStudioStatusMsg(msg);
    setTimeout(() => {
      setStudioStatusMsg(prev => (prev === msg ? null : prev));
    }, 2600);
  };

  // Sleep Timer countdown loop
  useEffect(() => {
    if (typeof sleepTimerMode !== 'number' || sleepRemainingSec <= 0) return;
    const timer = setInterval(() => {
      setSleepRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setSleepTimerMode(null);
          if (isPlaying) {
            onPlayPause();
          }
          flashStudioStatus('Sleep timer finished — paused your music gently.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepTimerMode, sleepRemainingSec, isPlaying, onPlayPause]);

  const handleSelectSleepTimer = (mode: null | 'eot' | number) => {
    setSleepTimerMode(mode);
    if (typeof mode === 'number') {
      setSleepRemainingSec(mode * 60);
      flashStudioStatus(`Sleep timer set for ${mode} minutes`);
    } else if (mode === 'eot') {
      setSleepRemainingSec(0);
      flashStudioStatus('Music will pause when this song finishes');
    } else {
      setSleepRemainingSec(0);
      flashStudioStatus('Sleep timer turned off');
    }
  };

  const handleSelectSoundPreset = (presetId: SoundPresetId) => {
    setSoundPreset(presetId);
    try {
      localStorage.setItem('musictouch_sound_preset', presetId);
    } catch {}
    const found = SOUND_PRESETS.find(p => p.id === presetId);
    if (found) {
      flashStudioStatus(`${found.label}: ${found.hint}`);
    }
  };

  const cyclePlaybackSpeed = () => {
    const nextIdx = (PLAYBACK_SPEEDS.indexOf(playbackRate) + 1) % PLAYBACK_SPEEDS.length;
    const nextSpeed = PLAYBACK_SPEEDS[nextIdx];
    setPlaybackRate(nextSpeed);
    flashStudioStatus(`Playback speed set to ${nextSpeed}x`);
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

  // Fetch or load pre-cached lyrics for activeTrack
  useEffect(() => {
    setPlayed(initialPosition || 0);
    setDuration(activeTrack?.duration ? Math.round(activeTrack.duration / 1000) : 0);
    setSeekTo(null);
    lastReportedSecRef.current = -1;

    if (activeTrack?.title && activeTrack?.artist) {
      const lrcKey = `${String(activeTrack.artist).toLowerCase().trim()}::${String(
        activeTrack.title
      )
        .toLowerCase()
        .trim()}`;

      if (lyricsCacheRef.current.has(lrcKey)) {
        setLyricsData(lyricsCacheRef.current.get(lrcKey) || null);
        setLoadingLyrics(false);
        return;
      }

      setLoadingLyrics(true);
      setLyricsData(null);
      fetch(
        getApiUrl(
          `/api/lyrics?artist=${encodeURIComponent(activeTrack.artist)}&title=${encodeURIComponent(
            activeTrack.title
          )}`
        )
      )
        .then(res => res.json())
        .then(data => {
          const parsed = parseLyricsPayload(data);
          lyricsCacheRef.current.set(lrcKey, parsed);
          setLyricsData(parsed);
          setLoadingLyrics(false);
        })
        .catch(() => {
          setLyricsData(null);
          setLoadingLyrics(false);
        });
    }
  }, [activeTrack?.id, activeTrack?.title, activeTrack?.artist]);

  // Pre-buffer the next 2 songs in queue (video IDs + synchronized lyrics) for instant 0ms track switching
  useEffect(() => {
    if (!queue || queue.length <= 1) return;
    const currentIdx = queue.findIndex(t => t && t.id === activeTrack?.id);
    const upcoming =
      currentIdx !== -1
        ? queue.slice(currentIdx + 1, currentIdx + 3)
        : queue.slice(0, 2);

    if (upcoming.length === 0) return;

    const timer = setTimeout(() => {
      const cache = getPrebufferCache();
      upcoming.forEach(nextTrack => {
        if (!nextTrack || !nextTrack.title || !nextTrack.artist) return;
        const nextQuery = `${nextTrack.artist} - ${nextTrack.title} official audio`;
        const exactKey = buildPrebufferKey(
          String(nextTrack.id || ''),
          String(nextTrack.title),
          String(nextTrack.artist),
          nextQuery
        );
        const titleArtistKey = buildPrebufferKey(
          '',
          String(nextTrack.title),
          String(nextTrack.artist),
          ''
        );

        if (!cache.has(exactKey) && !cache.has(titleArtistKey)) {
          const previewParam = nextTrack.previewUrl
            ? `&previewUrl=${encodeURIComponent(nextTrack.previewUrl)}`
            : '';
          fetch(
            getApiUrl(
              `/api/find-playable?q=${encodeURIComponent(nextQuery)}&title=${encodeURIComponent(
                nextTrack.title
              )}&artist=${encodeURIComponent(nextTrack.artist)}${previewParam}`
            )
          )
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
              if (!data) return;
              const resolvedIds: string[] =
                Array.isArray(data.videoIds) && data.videoIds.length > 0
                  ? data.videoIds
                  : Array.isArray(data.videos) && data.videos.length > 0
                  ? data.videos
                  : data.videoId
                  ? [data.videoId]
                  : [];
              if (resolvedIds.length > 0) {
                const entry = {
                  videoIds: resolvedIds,
                  previewUrl: data.previewUrl || nextTrack.previewUrl || null,
                  timestamp: Date.now()
                };
                cache.set(exactKey, entry);
                cache.set(titleArtistKey, entry);
              }
            })
            .catch(() => {});
        }

        // Also pre-warm lyrics for the next track
        const lrcKey = `${String(nextTrack.artist).toLowerCase().trim()}::${String(nextTrack.title)
          .toLowerCase()
          .trim()}`;
        if (!lyricsCacheRef.current.has(lrcKey)) {
          fetch(
            getApiUrl(
              `/api/lyrics?artist=${encodeURIComponent(
                nextTrack.artist
              )}&title=${encodeURIComponent(nextTrack.title)}`
            )
          )
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
              if (data) {
                lyricsCacheRef.current.set(lrcKey, parseLyricsPayload(data));
              }
            })
            .catch(() => {});
        }
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [activeTrack?.id, queue]);

  const activeLyricIndex = React.useMemo(() => {
    if (!lyricsData?.syncedLyrics) return -1;
    for (let i = lyricsData.syncedLyrics.length - 1; i >= 0; i--) {
      if (played + 0.18 >= lyricsData.syncedLyrics[i].time) {
        return i;
      }
    }
    return -1;
  }, [played, lyricsData]);

  // Smooth container-local scroll for karaoke lyrics (never jumps outer window)
  useEffect(() => {
    if (
      isExpanded &&
      theaterSideTab === 'lyrics' &&
      activeLyricIndex !== -1 &&
      lyricsContainerRef.current
    ) {
      const container = lyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement | undefined;
      if (activeEl) {
        const targetTop =
          activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
        container.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });
      }
    }
  }, [activeLyricIndex, isExpanded, theaterSideTab]);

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

  const rawTrackDuration = activeTrack?.duration ? Number(activeTrack.duration) : 0;
  const normalizedTrackDurationSec =
    rawTrackDuration > 1000 ? Math.round(rawTrackDuration / 1000) : Math.round(rawTrackDuration);

  const effectiveDuration =
    duration > 0 ? duration : normalizedTrackDurationSec > 0 ? normalizedTrackDurationSec : 180;

  const activePresetObj =
    SOUND_PRESETS.find(p => p.id === soundPreset) || SOUND_PRESETS[0];
  const effectiveVolume = isMuted
    ? 0
    : Math.max(0, Math.min(100, Math.round(volume * activePresetObj.gainMultiplier)));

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

  const handleTrackEnded = () => {
    if (sleepTimerMode === 'eot') {
      setSleepTimerMode(null);
      if (isPlaying) {
        onPlayPause();
      }
      flashStudioStatus('End-of-song sleep timer reached — playback paused.');
      return;
    }
    onNext();
  };

  const displayedFullscreenTime = isScrubbing ? scrubTime : played;
  const displayedDockTime = isDockScrubbing ? dockScrubTime : played;
  const dockPercentage =
    effectiveDuration > 0 ? Math.min(100, (displayedDockTime / effectiveDuration) * 100) : 0;

  // Find next track in queue for display
  const currentQueueIdx = queue.findIndex(t => t && t.id === activeTrack?.id);
  const nextQueuedTrack =
    currentQueueIdx !== -1 && currentQueueIdx + 1 < queue.length
      ? queue[currentQueueIdx + 1]
      : null;

  return (
    <>
      {/* Unified Persistent Video & Theater Fullscreen Container (Never Unmounts) */}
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
            ? 'fixed inset-0 bg-[var(--surface-base)] z-50 flex flex-col justify-between p-4 sm:p-6 md:p-8 overflow-y-auto'
            : 'fixed bottom-36 md:bottom-20 right-3 md:right-6 z-[45] w-60 sm:w-68 md:w-76 aspect-video rounded-xl overflow-hidden shadow-2xl border border-[var(--border-str)] bg-black'
        }
      >
        {/* Top Studio Bar (Visible in Theater Fullscreen Mode) */}
        <div
          className={
            isExpanded && !isVideoFullscreen
              ? 'flex items-center justify-between w-full max-w-6xl mx-auto shrink-0 pb-4 border-b border-[var(--border-subtle)]'
              : 'hidden'
          }
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsExpanded(false)}
              className="p-2 rounded-lg bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              title="Minimize to Dock"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <div>
              <span className="text-xs font-semibold text-[var(--text-primary)] block">
                Theater Studio Stage
              </span>
              <span className="text-xs text-[var(--text-secondary)] truncate max-w-[240px] block">
                {activeTrack.album || 'Studio Master'} · {activePresetObj.label} · {playbackRate}x
              </span>
            </div>
          </div>

          {studioStatusMsg && (
            <div className="hidden md:flex items-center px-3 py-1 rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--accent)]">
              {studioStatusMsg}
            </div>
          )}

          {/* Segmented Switcher for Right Stage: Live Karaoke Lyrics vs Up Next Queue */}
          <div className="flex items-center gap-1 p-1 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg">
            <button
              onClick={() => setTheaterSideTab('lyrics')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                theaterSideTab === 'lyrics'
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Mic2 className="w-3.5 h-3.5" />
              <span>Karaoke Lyrics</span>
            </button>
            <button
              onClick={() => setTheaterSideTab('queue')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                theaterSideTab === 'queue'
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span>Up Next ({queue.length})</span>
            </button>
          </div>
        </div>

        {/* Main Theater Split Stage */}
        <div
          className={
            isVideoFullscreen
              ? 'w-full h-full'
              : isExpanded
              ? 'flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch my-auto py-4 w-full max-w-6xl mx-auto'
              : 'w-full h-full'
          }
        >
          {/* Left Column (7 cols): Persistent Video Stage + Transport + Studio Audio Deck */}
          <div
            className={
              isVideoFullscreen
                ? 'w-full h-full'
                : isExpanded
                ? 'lg:col-span-7 flex flex-col justify-between'
                : 'w-full h-full'
            }
          >
            {/* Video Player Stage */}
            <div
              className={
                isVideoFullscreen
                  ? 'relative w-full h-full bg-black overflow-hidden'
                  : isExpanded
                  ? 'relative w-full aspect-video rounded-xl overflow-hidden shadow-xl mb-4 border border-[var(--border-str)] bg-black shrink-0'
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
                className={`absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-black/85 via-black/45 to-transparent z-20 flex items-center justify-between px-3 ${
                  !isExpanded && !isVideoFullscreen ? 'cursor-move' : ''
                }`}
              >
                <div className="flex items-center space-x-1.5 text-white/90">
                  {!isExpanded && !isVideoFullscreen && (
                    <Move className="w-3.5 h-3.5 text-[var(--accent)]" />
                  )}
                  <span className="text-[11px] font-medium tracking-tight select-none">
                    {isVideoFullscreen
                      ? 'Fullscreen Video'
                      : isExpanded
                      ? 'Live Video Stage'
                      : 'Drag Video'}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5">
                  {!isExpanded && !isVideoFullscreen && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setIsExpanded(true);
                      }}
                      title="Open Theater View with Karaoke Lyrics"
                      className="text-white/85 hover:text-white px-2 py-0.5 rounded bg-black/55 hover:bg-black/80 text-[10px] font-medium transition-colors"
                    >
                      Theater
                    </button>
                  )}
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      setIsVideoFullscreen(!isVideoFullscreen);
                    }}
                    title={isVideoFullscreen ? 'Exit Fullscreen Video' : 'Fullscreen Video'}
                    className="text-white/85 hover:text-white p-1 rounded bg-black/55 hover:bg-black/80 transition-colors"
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
                  onEnded={handleTrackEnded}
                  volume={effectiveVolume}
                  playbackRate={playbackRate}
                  seekTo={seekTo}
                  initialPosition={initialPosition}
                  onProgress={handleProgressUpdate}
                  showVideo={true}
                  onAvailabilityChange={setHasVideo}
                />
              </div>
            </div>

            {/* Fullscreen Track Info, Scrubber, Transport & Studio Deck Controls */}
            <div className={isExpanded && !isVideoFullscreen ? 'w-full space-y-4' : 'hidden'}>
              {/* Track Title, Artist, Album & Like */}
              <div className="w-full flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] truncate tracking-tight">
                    {activeTrack.title}
                  </h2>
                  <div className="flex items-center gap-2 mt-1 text-sm text-[var(--text-secondary)]">
                    <span
                      onClick={() => {
                        const targetArtist = activeTrack.artistId || activeTrack.artist;
                        if (targetArtist && onSelectArtist) {
                          setIsExpanded(false);
                          onSelectArtist(String(targetArtist));
                        }
                      }}
                      className={`truncate ${
                        (activeTrack.artistId || activeTrack.artist) && onSelectArtist
                          ? 'hover:text-[var(--accent)] hover:underline cursor-pointer font-medium'
                          : ''
                      }`}
                    >
                      {activeTrack.artist}
                    </span>
                    {activeTrack.album && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          onClick={() => {
                            const targetAlbum = activeTrack.albumId || activeTrack.album;
                            if (targetAlbum && onSelectAlbum) {
                              setIsExpanded(false);
                              onSelectAlbum(String(targetAlbum));
                            }
                          }}
                          className={`truncate ${
                            (activeTrack.albumId || activeTrack.album) && onSelectAlbum
                              ? 'hover:text-[var(--accent)] hover:underline cursor-pointer'
                              : ''
                          }`}
                        >
                          {activeTrack.album}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {nextQueuedTrack && (
                  <div
                    onClick={() => onNext()}
                    className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] cursor-pointer transition-colors max-w-[220px]"
                    title="Pre-buffered & ready — click to skip straight to next song"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-[var(--accent)] block">
                        Ready Next
                      </span>
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate block">
                        {nextQueuedTrack.title}
                      </span>
                    </div>
                    <SkipForward className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                  </div>
                )}

                <button
                  onClick={() => onToggleLike(activeTrack)}
                  className={`p-2.5 rounded-lg bg-[var(--surface-raised)] border border-[var(--border-subtle)] transition-colors ${
                    isLiked
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Scrubber */}
              <div className="w-full">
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
                  className="w-full h-1.5 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                />
                <div className="flex justify-between text-xs font-mono tabular-nums text-[var(--text-secondary)] mt-1.5">
                  <span className={isScrubbing ? 'text-[var(--accent)] font-bold' : ''}>
                    {formatTime(displayedFullscreenTime)}
                  </span>
                  <span>{formatTime(effectiveDuration)}</span>
                </div>
              </div>

              {/* Transport & Volume Row */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <button
                    onClick={onPrev}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-2 rounded-lg hover:bg-[var(--surface-raised)]"
                  >
                    <SkipBack className="w-6 h-6 fill-current" />
                  </button>
                  <button
                    onClick={onPlayPause}
                    className="w-12 h-12 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center hover:opacity-95 transition-all shadow-md"
                  >
                    {isPlaying ? (
                      <Pause className="w-6 h-6 fill-current" />
                    ) : (
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    onClick={onNext}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-2 rounded-lg hover:bg-[var(--surface-raised)]"
                  >
                    <SkipForward className="w-6 h-6 fill-current" />
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex items-center gap-2.5 bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3 py-2 rounded-lg w-48">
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
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] w-8 text-right">
                    {isMuted ? 0 : volume}%
                  </span>
                </div>
              </div>

              {/* Studio Audio Deck: Sound Presets, Playback Speed & Sleep Timer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                {/* Sound Presets */}
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1.5">
                    <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Sound Preset
                    </span>
                    <span className="font-mono text-[10px]">{activePresetObj.shortLabel}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {SOUND_PRESETS.map(preset => (
                      <button
                        key={preset.id}
                        onClick={() => handleSelectSoundPreset(preset.id)}
                        className={`py-1 px-1.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                          soundPreset === preset.id
                            ? 'bg-[var(--accent)] text-white'
                            : 'bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title={preset.hint}
                      >
                        {preset.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Playback Speed */}
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1.5">
                    <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <Gauge className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Speed
                    </span>
                    <span className="font-mono tabular-nums text-[10px]">{playbackRate}x</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {PLAYBACK_SPEEDS.map(spd => (
                      <button
                        key={spd}
                        onClick={() => {
                          setPlaybackRate(spd);
                          flashStudioStatus(`Playback speed set to ${spd}x`);
                        }}
                        className={`py-1 px-1.5 rounded text-[11px] font-mono tabular-nums transition-colors ${
                          playbackRate === spd
                            ? 'bg-[var(--accent)] text-white font-semibold'
                            : 'bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sleep Timer */}
                <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-lg p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1.5">
                    <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <Timer className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Sleep Timer
                    </span>
                    <span className="font-mono tabular-nums text-[10px] text-[var(--accent)]">
                      {typeof sleepTimerMode === 'number' && sleepRemainingSec > 0
                        ? formatTime(sleepRemainingSec)
                        : sleepTimerMode === 'eot'
                        ? 'End of Song'
                        : 'Off'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { label: 'Off', val: null },
                        { label: '15m', val: 15 },
                        { label: '30m', val: 30 },
                        { label: 'Song', val: 'eot' as const }
                      ] as const
                    ).map(opt => (
                      <button
                        key={String(opt.label)}
                        onClick={() => handleSelectSleepTimer(opt.val)}
                        className={`py-1 px-1.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                          sleepTimerMode === opt.val
                            ? 'bg-[var(--accent)] text-white'
                            : 'bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Live Synchronized Karaoke Lyrics OR Up Next Queue */}
          {isExpanded && !isVideoFullscreen && (
            <div className="lg:col-span-5 h-[42vh] lg:h-[64vh] flex flex-col bg-[var(--surface-raised)] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
              {theaterSideTab === 'lyrics' ? (
                <>
                  <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mic2 className="w-4 h-4 text-[var(--accent)]" />
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Live Karaoke Lyrics
                      </h3>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {lyricsData?.syncedLyrics ? 'Synced to video · Tap any line to jump' : 'Lyrics'}
                    </span>
                  </div>
                  <div
                    ref={lyricsContainerRef}
                    className="flex-1 overflow-y-auto px-5 py-8 space-y-4 text-left scrollbar-thin relative"
                  >
                    {loadingLyrics ? (
                      <div className="flex flex-col items-center justify-center h-full text-[var(--text-secondary)]">
                        <Loader2 className="w-6 h-6 animate-spin mb-2 text-[var(--accent)]" />
                        <p className="text-xs font-mono">
                          Deciphering what the singer is mumbling...
                        </p>
                      </div>
                    ) : lyricsData?.syncedLyrics ? (
                      lyricsData.syncedLyrics.map((line, idx) => {
                        const isActive = idx === activeLyricIndex;
                        const isPast = idx < activeLyricIndex;
                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              setPlayed(line.time);
                              setSeekTo(line.time);
                              if (onPositionChange) onPositionChange(line.time, effectiveDuration);
                            }}
                            className={`py-1.5 px-3 rounded-lg transition-all duration-200 cursor-pointer flex items-baseline justify-between gap-3 ${
                              isActive
                                ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-bold text-lg md:text-xl'
                                : isPast
                                ? 'text-sm text-[var(--text-secondary)]/50 hover:text-[var(--text-primary)]'
                                : 'text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span>{line.text || '♪'}</span>
                            <span className="text-[10px] font-mono tabular-nums opacity-60 shrink-0">
                              {formatTime(line.time)}
                            </span>
                          </div>
                        );
                      })
                    ) : lyricsData?.plainLyrics ? (
                      <div className="whitespace-pre-wrap text-[var(--text-primary)] text-sm leading-relaxed">
                        {lyricsData.plainLyrics}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-[var(--text-secondary)] text-center px-4">
                        <Mic2 className="w-7 h-7 mb-2 opacity-30" />
                        <p className="text-xs font-mono">
                          Even the internet doesn't know the words to this one. Just hum along dramatically.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ListMusic className="w-4 h-4 text-[var(--accent)]" />
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Up Next in Studio Queue
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                      {queue.length} tracks
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3">
                    <QueueList
                      queue={queue}
                      currentTrack={activeTrack}
                      isPlaying={isPlaying}
                      onPlayTrack={onPlayTrack}
                      onRemoveFromQueue={onRemoveFromQueue}
                      onReorderQueue={onReorderQueue}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* High-Density Studio Dock Mini-Player Bar */}
      <div
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-14 md:bottom-0 left-0 right-0 h-16 bg-[var(--surface-raised)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] px-4 md:px-6 flex items-center justify-between z-40 cursor-pointer hover:bg-[var(--surface-elevated)] transition-colors select-none shadow-lg"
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

          {isDockScrubbing && (
            <div
              style={{ left: `clamp(24px, ${dockPercentage}%, calc(100% - 24px))` }}
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[var(--surface-base)] border border-[var(--accent)]/50 text-[10px] font-mono tabular-nums text-[var(--accent)] shadow-lg pointer-events-none"
            >
              {formatTime(dockScrubTime)}
            </div>
          )}
        </div>

        {/* Left: Track Info */}
        <div className="flex items-center space-x-3 flex-1 md:w-1/3 min-w-0 pr-3">
          <div className="w-10 h-10 rounded-lg overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
            {activeTrack.artworkUrl ? (
              <img
                src={activeTrack.artworkUrl}
                alt={activeTrack.title}
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
            ) : (
              <Disc className="w-5 h-5 text-[var(--text-secondary)]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
              {activeTrack.title}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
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
              <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                · {formatTime(displayedDockTime)} / {formatTime(effectiveDuration)}
              </span>
            </div>
          </div>
          <button
            onClick={e => {
              e.stopPropagation();
              onToggleLike(activeTrack);
            }}
            className={`hidden sm:block p-1.5 rounded-lg transition-colors ${
              isLiked
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center: Transport Controls */}
        <div
          className="flex items-center space-x-2 sm:space-x-4 md:w-1/3 justify-end md:justify-center"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={onPrev}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors hidden sm:block p-1.5"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>
          <button
            onClick={onPlayPause}
            className="w-9 h-9 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center hover:opacity-95 transition-all shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            onClick={onNext}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1.5"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>

        {/* Right: Quick Studio Controls (Lyrics, Speed, Preset, Sleep Timer, Volume) */}
        <div
          className="hidden md:flex items-center justify-end space-x-2 w-1/3"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setTheaterSideTab('lyrics');
              setIsExpanded(true);
            }}
            className="px-2.5 py-1 rounded-md bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap"
            title="Open Theater View with Live Karaoke Lyrics"
          >
            <Mic2 className="w-3 h-3 text-[var(--accent)]" />
            <span>Lyrics</span>
          </button>

          <button
            onClick={cyclePlaybackSpeed}
            className="px-2 py-1 rounded-md bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
            title="Cycle Playback Speed"
          >
            {playbackRate}x
          </button>

          <button
            onClick={() => {
              const idx = SOUND_PRESETS.findIndex(p => p.id === soundPreset);
              const nextPreset = SOUND_PRESETS[(idx + 1) % SOUND_PRESETS.length];
              handleSelectSoundPreset(nextPreset.id);
            }}
            className="px-2 py-1 rounded-md bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
            title={`Sound Preset: ${activePresetObj.label}`}
          >
            {activePresetObj.shortLabel}
          </button>

          {sleepTimerMode && (
            <button
              onClick={() => handleSelectSleepTimer(null)}
              className="px-2 py-1 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[11px] font-mono tabular-nums whitespace-nowrap"
              title="Cancel Sleep Timer"
            >
              {typeof sleepTimerMode === 'number' ? formatTime(sleepRemainingSec) : 'EoT'}
            </button>
          )}

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors p-1"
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
            className="w-20 h-1 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
          />
        </div>
      </div>
    </>
  );
}

