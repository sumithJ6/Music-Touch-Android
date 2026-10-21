import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

// Client-side cache for instant 0ms track resolution on pre-warmed or repeated tracks
const playableCache = new Map<string, string[]>();
const inflightRequests = new Map<string, Promise<string[]>>();

export function fetchPlayableVideos(query: string): Promise<string[]> {
  const normKey = query.trim().toLowerCase();
  if (!normKey) return Promise.resolve([]);

  const cached = playableCache.get(normKey);
  if (cached && cached.length > 0) {
    return Promise.resolve(cached);
  }

  const existing = inflightRequests.get(normKey);
  if (existing) {
    return existing;
  }

  const req = fetch(`/api/find-playable?q=${encodeURIComponent(query.trim())}`)
    .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : { videos: [] })
    .then(data => {
      const vids = Array.isArray(data?.videos) ? data.videos : [];
      if (vids.length > 0) {
        playableCache.set(normKey, vids);
      }
      inflightRequests.delete(normKey);
      return vids;
    })
    .catch(() => {
      inflightRequests.delete(normKey);
      return [];
    });

  inflightRequests.set(normKey, req);
  return req;
}

export function prewarmPlayableQuery(query: string): void {
  if (!query || !query.trim()) return;
  fetchPlayableVideos(query).catch(() => {});
}

// Preload YouTube IFrame API script immediately when module loads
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
  isPlaying,
  volume,
  onEnded,
  onDurationChange,
  onProgress,
  seekTo,
  onPlayStateChange
}: YouTubeEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const isCreatingPlayerRef = useRef<boolean>(false);
  const [apiReady, setApiReady] = useState<boolean>(() => Boolean(typeof window !== 'undefined' && window.YT && window.YT.Player));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [videoIds, setVideoIds] = useState<string[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(-1);

  const isSwitchingTrackRef = useRef<boolean>(false);
  const activeVideoIdRef = useRef<string | null>(null);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const volumeRef = useRef<number>(volume);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  // Keep latest callback references to prevent stale closures inside YT Player events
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

  // Ensure YT IFrame API readiness is detected reliably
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

  // Fetch playable videos when query changes
  useEffect(() => {
    if (!query || !query.trim()) return;

    let cancelled = false;

    // Immediately silence and pause the previous track so the old song NEVER restarts or plays while finding the next song
    isSwitchingTrackRef.current = true;
    activeVideoIdRef.current = null;
    setVideoIds([]);
    setCurrentVideoIndex(-1);

    if (playerRef.current) {
      try {
        if (typeof playerRef.current.mute === 'function') {
          playerRef.current.mute();
        }
        if (typeof playerRef.current.pauseVideo === 'function') {
          playerRef.current.pauseVideo();
        }
      } catch {}
    }

    if (isPlayingRef.current) {
      setErrorMsg("Finding audio...");
    } else {
      setErrorMsg(null);
    }

    fetchPlayableVideos(query).then(videos => {
      if (cancelled) return;
      if (videos.length > 0) {
        setVideoIds(videos);
        setCurrentVideoIndex(0);
        setErrorMsg(null);
      } else {
        isSwitchingTrackRef.current = false;
        setErrorMsg("No playable audio found.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [query]);

  // Load or cue video when we have a resolved videoId and YT API is ready
  useEffect(() => {
    if (!apiReady || !containerRef.current || videoIds.length === 0 || currentVideoIndex < 0 || currentVideoIndex >= videoIds.length) {
      return;
    }

    const videoId = videoIds[currentVideoIndex];
    activeVideoIdRef.current = videoId;

    // If YT player instance already exists and is ready, load or cue the new video directly
    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      try {
        const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
        if (typeof playerRef.current.setVolume === 'function') {
          playerRef.current.setVolume(targetVol);
        }
        if (targetVol > 0 && typeof playerRef.current.unMute === 'function') {
          playerRef.current.unMute();
        }

        if (isPlayingRef.current) {
          isSwitchingTrackRef.current = false;
          playerRef.current.loadVideoById({ videoId, startSeconds: 0 });
        } else if (typeof playerRef.current.cueVideoById === 'function') {
          isSwitchingTrackRef.current = false;
          playerRef.current.cueVideoById({ videoId, startSeconds: 0 });
        }
        setErrorMsg(null);
      } catch {}
      return;
    }

    // Avoid duplicate player creation if one is already initializing
    if (isCreatingPlayerRef.current) {
      return;
    }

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
        controls: 1,
        disablekb: 1,
        fs: 0,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin
      },
      events: {
        onReady: (event: any) => {
          playerRef.current = event.target;
          isCreatingPlayerRef.current = false;
          isSwitchingTrackRef.current = false;

          const latestVideoId = activeVideoIdRef.current || videoId;
          const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));

          try {
            event.target.setVolume(targetVol);
            if (targetVol > 0 && typeof event.target.unMute === 'function') {
              event.target.unMute();
            }

            if (latestVideoId !== videoId) {
              if (isPlayingRef.current) {
                event.target.loadVideoById({ videoId: latestVideoId, startSeconds: 0 });
              } else {
                event.target.cueVideoById({ videoId: latestVideoId, startSeconds: 0 });
              }
            } else if (isPlayingRef.current) {
              event.target.playVideo();
            } else {
              event.target.pauseVideo();
            }
          } catch {}

          setErrorMsg(null);
        },
        onStateChange: (event: any) => {
          // Ignore state events from previous video while switching tracks
          if (isSwitchingTrackRef.current) return;

          if (event.data === window.YT.PlayerState.ENDED) {
            if (onEndedRef.current) {
              onEndedRef.current();
            }
          } else if (event.data === window.YT.PlayerState.PLAYING) {
            if (onDurationChangeRef.current && typeof event.target?.getDuration === 'function') {
              const dur = event.target.getDuration();
              if (typeof dur === 'number' && !isNaN(dur) && dur > 0) {
                onDurationChangeRef.current(dur);
              }
            }
            setErrorMsg(null);
            if (onPlayStateChangeRef.current) {
              onPlayStateChangeRef.current(true);
            }
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            if (onPlayStateChangeRef.current) {
              onPlayStateChangeRef.current(false);
            }
          }
        },
        onError: () => {
          if (isSwitchingTrackRef.current) return;
          setErrorMsg("Trying alternative stream...");
          setTimeout(() => {
            setCurrentVideoIndex(prev => prev + 1);
          }, 400);
        }
      }
    });
  }, [apiReady, videoIds, currentVideoIndex]);

  // Handle exhaustion of fallback videos for a track
  useEffect(() => {
    if (videoIds.length > 0 && currentVideoIndex >= videoIds.length) {
      setErrorMsg("Stream unavailable. Skipping...");
      const timer = setTimeout(() => {
        if (onEndedRef.current) onEndedRef.current();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [currentVideoIndex, videoIds]);

  // Cleanup player on unmount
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

  // Synchronize play/pause state ONLY when not in the middle of switching tracks
  useEffect(() => {
    if (isSwitchingTrackRef.current || !activeVideoIdRef.current) {
      if (isPlaying && !activeVideoIdRef.current) {
        setErrorMsg("Finding audio...");
      }
      return;
    }

    if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
      try {
        const state = playerRef.current.getPlayerState();
        if (isPlaying) {
          const targetVol = Math.max(0, Math.min(100, Math.round(volumeRef.current * 100)));
          if (targetVol > 0 && typeof playerRef.current.unMute === 'function') {
            playerRef.current.unMute();
          }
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
  }, [isPlaying]);

  // Synchronize volume
  useEffect(() => {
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
  }, [volume]);

  // Synchronize user seeking
  useEffect(() => {
    if (isSwitchingTrackRef.current || !activeVideoIdRef.current) return;
    if (playerRef.current && typeof playerRef.current.seekTo === 'function' && seekTo !== undefined) {
      try {
        playerRef.current.seekTo(seekTo, true);
      } catch {}
    }
  }, [seekTo]);

  // Progress reporting interval
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        !isSwitchingTrackRef.current &&
        activeVideoIdRef.current &&
        playerRef.current &&
        typeof playerRef.current.getCurrentTime === 'function' &&
        typeof playerRef.current.getPlayerState === 'function' &&
        onProgressRef.current
      ) {
        try {
          if (playerRef.current.getPlayerState() === window.YT?.PlayerState?.PLAYING) {
            const currentTime = playerRef.current.getCurrentTime();
            if (typeof currentTime === 'number' && !isNaN(currentTime) && currentTime >= 0) {
              onProgressRef.current(currentTime);
            }
          }
        } catch {}
      }
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full h-full relative bg-black shadow-lg overflow-hidden rounded-md group">
      <div ref={containerRef} className="w-full h-full pointer-events-auto" />
      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 text-white text-sm font-medium z-10 text-center px-3 shadow-md animate-in fade-in">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
