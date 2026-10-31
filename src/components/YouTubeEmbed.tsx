import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface PlayableResolution {
  videos: string[];
  previewUrl?: string;
}

const playableCache = new Map<string, PlayableResolution>();
const inflightRequests = new Map<string, Promise<PlayableResolution>>();

export function fetchPlayableMedia(query: string): Promise<PlayableResolution> {
  const normKey = query.trim().toLowerCase();
  if (!normKey) return Promise.resolve({ videos: [] });

  const cached = playableCache.get(normKey);
  if (cached && (cached.videos.length > 0 || cached.previewUrl)) {
    return Promise.resolve(cached);
  }

  const existing = inflightRequests.get(normKey);
  if (existing) {
    return existing;
  }

  const req = fetch(`/api/find-playable?q=${encodeURIComponent(query.trim())}`)
    .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json') ? res.json() : { videos: [] }))
    .then(data => {
      const vids = Array.isArray(data?.videos) ? data.videos : [];
      const previewUrl = typeof data?.previewUrl === 'string' ? data.previewUrl : undefined;
      const result: PlayableResolution = { videos: vids, previewUrl };
      if (vids.length > 0 || previewUrl) {
        playableCache.set(normKey, result);
      }
      inflightRequests.delete(normKey);
      return result;
    })
    .catch(() => {
      inflightRequests.delete(normKey);
      return { videos: [] };
    });

  inflightRequests.set(normKey, req);
  return req;
}

export function fetchPlayableVideos(query: string): Promise<string[]> {
  return fetchPlayableMedia(query).then(r => r.videos);
}

export function prewarmPlayableQuery(query: string): void {
  if (!query || !query.trim()) return;
  fetchPlayableMedia(query).catch(() => {});
}

const ytReadyListeners = new Set<() => void>();
let isYtApiLoaded = false;

function ensureYouTubeIframeApi() {
  if (typeof window === 'undefined') return;
  if (window.YT && window.YT.Player) {
    isYtApiLoaded = true;
    return;
  }

  const prevCallback = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (typeof prevCallback === 'function') prevCallback();
    isYtApiLoaded = true;
    ytReadyListeners.forEach(cb => cb());
  };

  if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  }
}

ensureYouTubeIframeApi();

interface YouTubeEmbedProps {
  query: string;
  previewUrl?: string;
  initialPosition?: number;
  isPlaying: boolean;
  volume: number;
  onEnded: () => void;
  onDurationChange: (duration: number) => void;
  onProgress: (progress: number) => void;
  seekTo?: number;
  onPlayStateChange?: (isPlaying: boolean) => void;
}

export function YouTubeEmbed({
  query,
  previewUrl: propPreviewUrl,
  initialPosition = 0,
  isPlaying,
  volume,
  onEnded,
  onDurationChange,
  onProgress,
  seekTo,
  onPlayStateChange,
}: YouTubeEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isCreatingPlayerRef = useRef<boolean>(false);

  const [apiReady, setApiReady] = useState<boolean>(() =>
    Boolean(typeof window !== 'undefined' && window.YT && window.YT.Player)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [videoIds, setVideoIds] = useState<string[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(-1);
  const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState<string | undefined>(propPreviewUrl);
  const [usingPreviewStream, setUsingPreviewStream] = useState<boolean>(false);

  const isSwitchingTrackRef = useRef<boolean>(false);
  const activeVideoIdRef = useRef<string | null>(null);
  const lastResolvedQueryRef = useRef<string>('');
  const lastSeekValueRef = useRef<number | undefined>(undefined);
  const lastReportedTimeRef = useRef<number>(-1);
  const lastReportedDurationRef = useRef<number>(-1);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const volumeRef = useRef<number>(volume);
  const pendingInitialSeekRef = useRef<number>(
    typeof initialPosition === 'number' && !isNaN(initialPosition) && initialPosition > 0 ? initialPosition : 0
  );
  const isFirstTrackMountRef = useRef<boolean>(true);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  const onEndedRef = useRef(onEnded);
  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  const onDurationChangeRef = useRef(onDurationChange);
  useEffect(() => {
    onDurationChangeRef.current = onDurationChange;
  }, [onDurationChange]);

  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const onPlayStateChangeRef = useRef(onPlayStateChange);
  useEffect(() => {
    onPlayStateChangeRef.current = onPlayStateChange;
  }, [onPlayStateChange]);

  useEffect(() => {
    ensureYouTubeIframeApi();
    if (isYtApiLoaded || (window.YT && window.YT.Player)) {
      setApiReady(true);
      return;
    }

    const onReady = () => setApiReady(true);
    ytReadyListeners.add(onReady);

    const poll = setInterval(() => {
      if (window.YT && window.YT.Player) {
        isYtApiLoaded = true;
        setApiReady(true);
        clearInterval(poll);
      }
    }, 100);

    return () => {
      ytReadyListeners.delete(onReady);
      clearInterval(poll);
    };
  }, []);

  // Resolve playable videoIds and previewUrl only when the song query actually changes
  useEffect(() => {
    const cleanQ = (query || '').trim();
    if (!cleanQ) return;

    // Never interrupt or reload the stream if the query is already loaded
    if (lastResolvedQueryRef.current === cleanQ) {
      return;
    }
    lastResolvedQueryRef.current = cleanQ;
    lastReportedTimeRef.current = -1;
    lastReportedDurationRef.current = -1;

    let cancelled = false;
    if (isFirstTrackMountRef.current) {
      isFirstTrackMountRef.current = false;
      pendingInitialSeekRef.current =
        typeof initialPosition === 'number' && !isNaN(initialPosition) && initialPosition > 0 ? initialPosition : 0;
    } else {
      pendingInitialSeekRef.current = 0;
    }

    isSwitchingTrackRef.current = true;
    activeVideoIdRef.current = null;
    setVideoIds([]);
    setCurrentVideoIndex(-1);
    setUsingPreviewStream(false);
    setResolvedPreviewUrl(propPreviewUrl);

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {}
    }

    if (playerRef.current) {
      try {
        playerRef.current.mute?.();
        playerRef.current.pauseVideo?.();
      } catch {}
    }

    if (isPlayingRef.current) {
      setErrorMsg('Finding audio...');
    } else {
      setErrorMsg(null);
    }

    fetchPlayableMedia(cleanQ).then(({ videos, previewUrl }) => {
      if (cancelled) return;
      const finalPreview = propPreviewUrl || previewUrl;
      setResolvedPreviewUrl(finalPreview);

      if (videos.length > 0) {
        setVideoIds(videos);
        setCurrentVideoIndex(0);
        setErrorMsg(null);
      } else if (finalPreview) {
        isSwitchingTrackRef.current = false;
        setUsingPreviewStream(true);
        setErrorMsg(null);
      } else {
        isSwitchingTrackRef.current = false;
        setErrorMsg('No playable audio found.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [query, propPreviewUrl]);

  // Load or cue YouTube video when videoId is available
  useEffect(() => {
    if (
      usingPreviewStream ||
      !apiReady ||
      !containerRef.current ||
      videoIds.length === 0 ||
      currentVideoIndex < 0 ||
      currentVideoIndex >= videoIds.length
    ) {
      return;
    }

    const videoId = videoIds[currentVideoIndex];
    if (activeVideoIdRef.current === videoId && playerRef.current) {
      return;
    }
    activeVideoIdRef.current = videoId;
    const startSec = pendingInitialSeekRef.current > 0 ? pendingInitialSeekRef.current : 0;

    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      try {
        const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
        playerRef.current.setVolume?.(targetVol);
        if (targetVol > 0) playerRef.current.unMute?.();

        isSwitchingTrackRef.current = false;
        if (isPlayingRef.current) {
          playerRef.current.loadVideoById({ videoId, startSeconds: startSec });
        } else if (typeof playerRef.current.cueVideoById === 'function') {
          playerRef.current.cueVideoById({ videoId, startSeconds: startSec });
        }
        pendingInitialSeekRef.current = 0;
        setErrorMsg(null);
      } catch {}
      return;
    }

    if (isCreatingPlayerRef.current) return;

    isCreatingPlayerRef.current = true;
    containerRef.current.innerHTML = '';
    const mountNode = document.createElement('div');
    mountNode.style.width = '100%';
    mountNode.style.height = '100%';
    containerRef.current.appendChild(mountNode);

    new window.YT.Player(mountNode, {
      height: '100%',
      width: '100%',
      videoId,
      playerVars: {
        autoplay: isPlayingRef.current ? 1 : 0,
        start: Math.floor(startSec),
        controls: 1,
        disablekb: 1,
        fs: 0,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event: any) => {
          playerRef.current = event.target;
          isCreatingPlayerRef.current = false;
          isSwitchingTrackRef.current = false;

          const latestVideoId = activeVideoIdRef.current || videoId;
          const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
          const initialStart = pendingInitialSeekRef.current > 0 ? pendingInitialSeekRef.current : 0;
          pendingInitialSeekRef.current = 0;

          try {
            event.target.setVolume(targetVol);
            if (targetVol > 0 && typeof event.target.unMute === 'function') {
              event.target.unMute();
            }

            if (latestVideoId !== videoId) {
              if (isPlayingRef.current) {
                event.target.loadVideoById({ videoId: latestVideoId, startSeconds: initialStart });
              } else {
                event.target.cueVideoById({ videoId: latestVideoId, startSeconds: initialStart });
              }
            } else if (isPlayingRef.current) {
              if (initialStart > 0) event.target.seekTo(initialStart, true);
              event.target.playVideo();
            } else {
              if (initialStart > 0) {
                event.target.cueVideoById({ videoId: latestVideoId, startSeconds: initialStart });
              } else {
                event.target.pauseVideo();
              }
            }
          } catch {}

          setErrorMsg(null);
        },
        onStateChange: (event: any) => {
          if (isSwitchingTrackRef.current) return;

          try {
            if (typeof event.target?.getDuration === 'function') {
              const dur = event.target.getDuration();
              if (typeof dur === 'number' && !isNaN(dur) && dur > 0 && Math.abs(dur - lastReportedDurationRef.current) >= 1) {
                lastReportedDurationRef.current = dur;
                onDurationChangeRef.current?.(dur);
              }
            }
            if (typeof event.target?.getCurrentTime === 'function') {
              const ct = event.target.getCurrentTime();
              if (typeof ct === 'number' && !isNaN(ct) && ct >= 0) {
                lastReportedTimeRef.current = ct;
                onProgressRef.current?.(ct);
              }
            }
          } catch {}

          if (event.data === window.YT.PlayerState.ENDED) {
            onEndedRef.current?.();
          } else if (event.data === window.YT.PlayerState.PLAYING) {
            setErrorMsg(null);
            onPlayStateChangeRef.current?.(true);
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            onPlayStateChangeRef.current?.(false);
          }
        },
        onError: () => {
          if (isSwitchingTrackRef.current) return;
          setErrorMsg('Trying alternative stream...');
          setTimeout(() => {
            setCurrentVideoIndex(prev => prev + 1);
          }, 350);
        },
      },
    });
  }, [apiReady, videoIds, currentVideoIndex, usingPreviewStream]);

  // Fallback to official AAC previewUrl stream if all YT videoIds fail
  useEffect(() => {
    if (videoIds.length > 0 && currentVideoIndex >= videoIds.length) {
      if (resolvedPreviewUrl) {
        isSwitchingTrackRef.current = false;
        activeVideoIdRef.current = null;
        setUsingPreviewStream(true);
        setErrorMsg(null);
      } else {
        setErrorMsg('Stream unavailable. Skipping...');
        const timer = setTimeout(() => {
          onEndedRef.current?.();
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [currentVideoIndex, videoIds, resolvedPreviewUrl]);

  // Manage AAC preview stream playback when usingPreviewStream is active
  useEffect(() => {
    if (!usingPreviewStream || !resolvedPreviewUrl || !audioRef.current) return;
    const audio = audioRef.current;
    audio.src = resolvedPreviewUrl;
    audio.volume = Math.max(0, Math.min(1, volumeRef.current));
    const startSec = pendingInitialSeekRef.current > 0 ? pendingInitialSeekRef.current : 0;
    pendingInitialSeekRef.current = 0;

    const handleLoaded = () => {
      if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
        lastReportedDurationRef.current = audio.duration;
        onDurationChangeRef.current?.(audio.duration);
      }
      if (startSec > 0 && startSec < (audio.duration || 30)) {
        try {
          audio.currentTime = startSec;
        } catch {}
      }
      if (isPlayingRef.current) {
        audio.play().catch(() => {});
      }
    };

    audio.addEventListener('loadedmetadata', handleLoaded);
    return () => {
      audio.removeEventListener('loadedmetadata', handleLoaded);
    };
  }, [usingPreviewStream, resolvedPreviewUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isCreatingPlayerRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }
    };
  }, []);

  // Synchronize play/pause state without interrupting active playback
  useEffect(() => {
    if (usingPreviewStream && audioRef.current) {
      if (isPlaying) {
        if (audioRef.current.paused) audioRef.current.play().catch(() => {});
      } else {
        if (!audioRef.current.paused) audioRef.current.pause();
      }
      return;
    }

    if (isSwitchingTrackRef.current || !activeVideoIdRef.current) {
      if (isPlaying && !activeVideoIdRef.current) {
        setErrorMsg('Finding audio...');
      }
      return;
    }

    if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
      try {
        const state = playerRef.current.getPlayerState();
        if (isPlaying) {
          const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
          if (targetVol > 0) playerRef.current.unMute?.();
          if (state !== window.YT?.PlayerState?.PLAYING && state !== window.YT?.PlayerState?.BUFFERING) {
            playerRef.current.playVideo();
          }
        } else {
          if (state === window.YT?.PlayerState?.PLAYING || state === window.YT?.PlayerState?.BUFFERING) {
            playerRef.current.pauseVideo();
          }
        }
      } catch {}
    }
  }, [isPlaying, usingPreviewStream]);

  // Synchronize volume
  useEffect(() => {
    if (usingPreviewStream && audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume));
      return;
    }

    if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
      try {
        const targetVol = Math.max(0, Math.min(100, Math.round(volume * 100)));
        playerRef.current.setVolume(targetVol);
        if (!isSwitchingTrackRef.current) {
          if (targetVol === 0) {
            playerRef.current.mute?.();
          } else {
            playerRef.current.unMute?.();
          }
        }
      } catch {}
    }
  }, [volume, usingPreviewStream]);

  // Synchronize explicit user seeking only when seekTo changes
  useEffect(() => {
    if (seekTo === undefined) {
      lastSeekValueRef.current = undefined;
      return;
    }
    if (lastSeekValueRef.current !== undefined && Math.abs(lastSeekValueRef.current - seekTo) < 0.05) {
      return;
    }
    lastSeekValueRef.current = seekTo;

    if (usingPreviewStream && audioRef.current) {
      try {
        audioRef.current.currentTime = seekTo;
        lastReportedTimeRef.current = seekTo;
      } catch {}
      return;
    }

    if (isSwitchingTrackRef.current || !activeVideoIdRef.current) return;
    if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
      try {
        playerRef.current.seekTo(seekTo, true);
        lastReportedTimeRef.current = seekTo;
      } catch {}
    }
  }, [seekTo, usingPreviewStream]);

  // Passive 1-second video-to-player synchronization check (never interrupts or seeks the video)
  useEffect(() => {
    const syncFromMedia = () => {
      if (usingPreviewStream && audioRef.current) {
        const dur = audioRef.current.duration;
        if (typeof dur === 'number' && !isNaN(dur) && dur > 0 && Math.abs(dur - lastReportedDurationRef.current) >= 1) {
          lastReportedDurationRef.current = dur;
          onDurationChangeRef.current?.(dur);
        }
        const ct = audioRef.current.currentTime;
        if (typeof ct === 'number' && !isNaN(ct) && ct >= 0 && Math.abs(ct - lastReportedTimeRef.current) >= 0.2) {
          lastReportedTimeRef.current = ct;
          onProgressRef.current?.(ct);
        }
        return;
      }

      if (
        !isSwitchingTrackRef.current &&
        activeVideoIdRef.current &&
        playerRef.current &&
        typeof playerRef.current.getCurrentTime === 'function' &&
        typeof playerRef.current.getPlayerState === 'function'
      ) {
        try {
          const state = playerRef.current.getPlayerState();
          // Sync duration from actual video stream if not yet synced or changed
          if (typeof playerRef.current.getDuration === 'function') {
            const dur = playerRef.current.getDuration();
            if (typeof dur === 'number' && !isNaN(dur) && dur > 0 && Math.abs(dur - lastReportedDurationRef.current) >= 1) {
              lastReportedDurationRef.current = dur;
              onDurationChangeRef.current?.(dur);
            }
          }

          // Passively read current video timestamp every 1s (whether playing or scrubbed while paused)
          if (
            state === window.YT?.PlayerState?.PLAYING ||
            state === window.YT?.PlayerState?.PAUSED ||
            state === window.YT?.PlayerState?.BUFFERING
          ) {
            const currentTime = playerRef.current.getCurrentTime();
            if (
              typeof currentTime === 'number' &&
              !isNaN(currentTime) &&
              currentTime >= 0 &&
              Math.abs(currentTime - lastReportedTimeRef.current) >= 0.2
            ) {
              lastReportedTimeRef.current = currentTime;
              onProgressRef.current?.(currentTime);
            }
          }
        } catch {}
      }
    };

    const interval = setInterval(syncFromMedia, 1000);
    return () => clearInterval(interval);
  }, [usingPreviewStream]);

  return (
    <div className="w-full h-full relative bg-[#121214] overflow-hidden rounded-md group">
      <div ref={containerRef} className="w-full h-full pointer-events-auto" />
      <audio
        ref={audioRef}
        className="hidden"
        onEnded={() => onEndedRef.current?.()}
        onPlay={() => onPlayStateChangeRef.current?.(true)}
        onPause={() => onPlayStateChangeRef.current?.(false)}
      />
      {usingPreviewStream && !errorMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121214]/90 text-[var(--text-secondary)] text-xs font-mono gap-1.5 px-4 text-center pointer-events-none">
          <span className="px-2 py-0.5 rounded-sm bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent)] text-[10px] font-bold uppercase tracking-wider">
            AAC Preview Stream
          </span>
          <span>Playing official 30s catalog preview</span>
        </div>
      )}
      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#121214]/90 text-[var(--text-primary)] text-xs font-mono z-10 text-center px-3">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
