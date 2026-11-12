import React, { useEffect, useState, useRef } from 'react';
import { Loader2, Music } from 'lucide-react';
import { getApiUrl } from '../config';

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
    __musictouchPrebufferCache?: Map<
      string,
      { videoIds: string[]; previewUrl: string | null; timestamp: number }
    >;
  }
}

export function getPrebufferCache() {
  if (typeof window === 'undefined') {
    return new Map<string, { videoIds: string[]; previewUrl: string | null; timestamp: number }>();
  }
  if (!window.__musictouchPrebufferCache) {
    window.__musictouchPrebufferCache = new Map();
  }
  return window.__musictouchPrebufferCache;
}

export function buildPrebufferKey(trackId?: string, title?: string, artist?: string, query?: string) {
  return `${String(trackId || '').trim().toLowerCase()}::${String(title || '').trim().toLowerCase()}::${String(
    artist || ''
  )
    .trim()
    .toLowerCase()}::${String(query || '').trim().toLowerCase()}`;
}

interface YouTubeEmbedProps {
  trackId?: string;
  trackTitle?: string;
  trackArtist?: string;
  query: string;
  previewUrl?: string;
  isPlaying: boolean;
  onPlayStateChange: (isPlaying: boolean) => void;
  onEnded: () => void;
  volume: number;
  playbackRate?: number;
  seekTo: number | null;
  initialPosition?: number;
  onProgress: (playedSeconds: number, duration: number) => void;
  showVideo?: boolean;
  onAvailabilityChange?: (hasVideo: boolean) => void;
}

const MAX_RETRIES = 2;

export default function YouTubeEmbed({
  trackId,
  trackTitle,
  trackArtist,
  query,
  previewUrl: propPreviewUrl,
  isPlaying,
  onPlayStateChange,
  onEnded,
  volume,
  playbackRate = 1,
  seekTo,
  initialPosition = 0,
  onProgress,
  showVideo = false,
  onAvailabilityChange
}: YouTubeEmbedProps) {
  const [videoIds, setVideoIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(propPreviewUrl || null);
  const [usePreview, setUsePreview] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [apiReady, setApiReady] = useState<boolean>(false);

  const playerRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressInterval = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef<number>(0);
  const retryCountRef = useRef<number>(0);
  const hasAppliedInitialSeekRef = useRef<boolean>(false);
  const loadedVideoTrackKeyRef = useRef<string>('');

  const isPlayingRef = useRef(isPlaying);
  const volumeRef = useRef(volume);
  const playbackRateRef = useRef(playbackRate);
  const initialPositionRef = useRef(initialPosition);
  const videoIdsRef = useRef<string[]>(videoIds);
  const previewUrlRef = useRef<string | null>(previewUrl);
  const propPreviewUrlRef = useRef<string | undefined>(propPreviewUrl);
  const queryRef = useRef<string>(query);
  const trackKeyRef = useRef<string>(`${trackId || ''}:::${query}`);
  const onPlayStateChangeRef = useRef(onPlayStateChange);
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef(onProgress);
  const onAvailabilityChangeRef = useRef(onAvailabilityChange);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);
  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);
  useEffect(() => {
    initialPositionRef.current = initialPosition;
  }, [initialPosition]);
  useEffect(() => {
    videoIdsRef.current = videoIds;
  }, [videoIds]);
  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);
  useEffect(() => {
    propPreviewUrlRef.current = propPreviewUrl;
  }, [propPreviewUrl]);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);
  useEffect(() => {
    trackKeyRef.current = `${trackId || ''}:::${trackTitle || ''}:::${trackArtist || ''}:::${query}`;
  }, [trackId, trackTitle, trackArtist, query]);
  useEffect(() => {
    onPlayStateChangeRef.current = onPlayStateChange;
  }, [onPlayStateChange]);
  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);
  useEffect(() => {
    onAvailabilityChangeRef.current = onAvailabilityChange;
  }, [onAvailabilityChange]);

  const currentVideoId = videoIds[currentIndex] || null;

  useEffect(() => {
    if (onAvailabilityChangeRef.current) {
      onAvailabilityChangeRef.current(true);
    }
  }, [currentVideoId, usePreview]);

  useEffect(() => {
    if (window.YT && window.YT.Player) {
      setApiReady(true);
      return;
    }

    const existingScript = document.getElementById('youtube-iframe-api');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      setApiReady(true);
    };

    const checkInterval = setInterval(() => {
      if (window.YT && window.YT.Player) {
        setApiReady(true);
        clearInterval(checkInterval);
      }
    }, 100);

    return () => clearInterval(checkInterval);
  }, []);

  const fetchPlayableMedia = async (
    searchQuery: string,
    fallbackPreview: string | undefined,
    reqId: number
  ) => {
    if (reqId !== activeRequestIdRef.current) return;

    // 0ms Instant Pre-Buffer Check
    const cache = getPrebufferCache();
    const exactKey = buildPrebufferKey(trackId, trackTitle, trackArtist, searchQuery);
    const titleArtistKey = buildPrebufferKey('', trackTitle, trackArtist, '');
    const cachedHit = cache.get(exactKey) || (trackTitle && trackArtist ? cache.get(titleArtistKey) : undefined);

    if (cachedHit && cachedHit.videoIds.length > 0 && retryCountRef.current === 0) {
      setPreviewUrl(cachedHit.previewUrl || fallbackPreview || null);
      setVideoIds(cachedHit.videoIds);
      setCurrentIndex(0);
      setUsePreview(false);
      setLoading(false);
      setError(null);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const previewParam = fallbackPreview ? `&previewUrl=${encodeURIComponent(fallbackPreview)}` : '';
      const titleParam = trackTitle ? `&title=${encodeURIComponent(trackTitle)}` : '';
      const artistParam = trackArtist ? `&artist=${encodeURIComponent(trackArtist)}` : '';
      const res = await fetch(
        getApiUrl(
          `/api/find-playable?q=${encodeURIComponent(searchQuery)}${titleParam}${artistParam}${previewParam}`
        ),
        { signal: controller.signal }
      );
      const data = await res.json();

      if (reqId !== activeRequestIdRef.current) return;

      if (!res.ok) {
        throw new Error(data.error || 'Could not locate audio for this song');
      }

      const resolvedPreview = data.previewUrl || fallbackPreview || null;
      setPreviewUrl(resolvedPreview);

      const resolvedIds: string[] =
        Array.isArray(data.videoIds) && data.videoIds.length > 0
          ? data.videoIds
          : Array.isArray(data.videos) && data.videos.length > 0
          ? data.videos
          : data.videoId
          ? [data.videoId]
          : [];

      if (resolvedIds.length > 0) {
        cache.set(exactKey, {
          videoIds: resolvedIds,
          previewUrl: resolvedPreview,
          timestamp: Date.now()
        });
        if (trackTitle && trackArtist) {
          cache.set(titleArtistKey, {
            videoIds: resolvedIds,
            previewUrl: resolvedPreview,
            timestamp: Date.now()
          });
        }
        setVideoIds(resolvedIds);
        setCurrentIndex(0);
        setUsePreview(false);
        setLoading(false);
      } else if (retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current += 1;
        const fallbackQuery =
          retryCountRef.current === 1
            ? `${trackTitle || ''} ${trackArtist || ''} official audio`.trim() ||
              searchQuery.replace(/official audio|lyric video|audio/gi, '').trim() + ' official audio'
            : searchQuery.replace(/official audio|lyric video|audio/gi, '').trim();
        retryTimeoutRef.current = setTimeout(() => {
          fetchPlayableMedia(fallbackQuery, fallbackPreview, reqId);
        }, 160);
      } else if (resolvedPreview) {
        setVideoIds([]);
        setUsePreview(true);
        setLoading(false);
      } else {
        throw new Error('This track is playing hide and seek right now');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || reqId !== activeRequestIdRef.current) return;

      if (retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current += 1;
        let fallbackQuery = searchQuery;
        if (retryCountRef.current === 1) {
          fallbackQuery =
            `${trackTitle || ''} ${trackArtist || ''} topic`.trim() ||
            searchQuery.replace(/official audio|lyric video|audio/gi, '').trim() + ' topic';
        } else if (retryCountRef.current === 2) {
          fallbackQuery =
            `${trackTitle || ''} ${trackArtist || ''}`.trim() ||
            searchQuery.split('-')[0].trim() + ' song';
        }
        retryTimeoutRef.current = setTimeout(() => {
          fetchPlayableMedia(fallbackQuery, fallbackPreview, reqId);
        }, 180);
      } else if (fallbackPreview) {
        setPreviewUrl(fallbackPreview);
        setVideoIds([]);
        setUsePreview(true);
        setLoading(false);
      } else {
        setError('This song refused to show up to work today.');
        setLoading(false);
        retryTimeoutRef.current = setTimeout(() => {
          if (reqId === activeRequestIdRef.current) {
            onEndedRef.current();
          }
        }, 1200);
      }
    }
  };

  // Authoritative sync whenever the user clicks a song or advances to the next track in queue
  useEffect(() => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const nextReqId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = nextReqId;

    if (!query) {
      setVideoIds([]);
      setCurrentIndex(0);
      setPreviewUrl(null);
      setUsePreview(false);
      return;
    }

    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {}
    }

    hasAppliedInitialSeekRef.current = false;
    setVideoIds([]);
    setCurrentIndex(0);
    setPreviewUrl(propPreviewUrl || null);
    setUsePreview(false);
    retryCountRef.current = 0;

    fetchPlayableMedia(query, propPreviewUrl, nextReqId);
  }, [trackId, trackTitle, trackArtist, query, propPreviewUrl]);

  useEffect(() => {
    if (!usePreview || !previewUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
      return;
    }

    if (playerRef.current && typeof playerRef.current.stopVideo === 'function') {
      try {
        playerRef.current.stopVideo();
      } catch (e) {}
    }

    const audio = new Audio(previewUrl);
    audio.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
    audio.playbackRate = playbackRateRef.current || 1;
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (
        !hasAppliedInitialSeekRef.current &&
        initialPositionRef.current > 0 &&
        initialPositionRef.current < audio.duration
      ) {
        audio.currentTime = initialPositionRef.current;
        hasAppliedInitialSeekRef.current = true;
      }
    };

    const handlePlay = () => onPlayStateChangeRef.current(true);
    const handlePause = () => onPlayStateChangeRef.current(false);
    const handleEnded = () => {
      onPlayStateChangeRef.current(false);
      onEndedRef.current();
    };
    const handleTimeUpdate = () => {
      if (audio.duration) {
        onProgressRef.current(audio.currentTime, audio.duration);
      }
    };
    const handleError = () => {
      setError('Audio stream ghosted us.');
      setTimeout(() => onEndedRef.current(), 1200);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('error', handleError);

    if (isPlayingRef.current) {
      audio.play().catch(() => {
        onPlayStateChangeRef.current(false);
      });
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('error', handleError);
      audio.pause();
      audio.src = '';
    };
  }, [usePreview, previewUrl]);

  useEffect(() => {
    if (!apiReady || !currentVideoId || usePreview) return;

    const startSec =
      !hasAppliedInitialSeekRef.current && initialPositionRef.current > 0
        ? Math.floor(initialPositionRef.current)
        : 0;

    loadedVideoTrackKeyRef.current = `${trackKeyRef.current}:::${currentVideoId}`;

    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      if (isPlayingRef.current) {
        playerRef.current.loadVideoById({ videoId: currentVideoId, startSeconds: startSec });
      } else {
        playerRef.current.cueVideoById({ videoId: currentVideoId, startSeconds: startSec });
      }
      try {
        if (typeof playerRef.current.setPlaybackRate === 'function') {
          playerRef.current.setPlaybackRate(playbackRateRef.current || 1);
        }
      } catch {}
      hasAppliedInitialSeekRef.current = true;
      return;
    }

    if (containerRef.current) {
      containerRef.current.innerHTML = '<div id="yt-player-frame"></div>';
    }

    playerRef.current = new window.YT.Player('yt-player-frame', {
      height: '100%',
      width: '100%',
      videoId: currentVideoId,
      playerVars: {
        autoplay: isPlayingRef.current ? 1 : 0,
        start: startSec,
        controls: 1,
        modestbranding: 1,
        rel: 0,
        showinfo: 0,
        iv_load_policy: 3,
        origin: window.location.origin
      },
      events: {
        onReady: (event: any) => {
          event.target.setVolume(volumeRef.current);
          try {
            if (typeof event.target.setPlaybackRate === 'function') {
              event.target.setPlaybackRate(playbackRateRef.current || 1);
            }
          } catch {}
          if (!hasAppliedInitialSeekRef.current && initialPositionRef.current > 0) {
            try {
              event.target.seekTo(initialPositionRef.current, true);
              hasAppliedInitialSeekRef.current = true;
            } catch (e) {}
          }
          const latestVideoId = videoIdsRef.current[0];
          if (latestVideoId && latestVideoId !== currentVideoId) {
            event.target.loadVideoById({ videoId: latestVideoId, startSeconds: 0 });
            return;
          }
          if (isPlayingRef.current) {
            event.target.playVideo();
          } else if (initialPositionRef.current > 0) {
            event.target.pauseVideo();
          }
        },
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.PLAYING) {
            try {
              const playingUrl = event.target?.getVideoUrl?.() || '';
              const activeIds = videoIdsRef.current;
              if (
                activeIds.length > 0 &&
                playingUrl &&
                !activeIds.some((id: string) => playingUrl.includes(id))
              ) {
                event.target.loadVideoById({ videoId: activeIds[0], startSeconds: 0 });
                return;
              }
              if (typeof event.target.setPlaybackRate === 'function') {
                event.target.setPlaybackRate(playbackRateRef.current || 1);
              }
            } catch {}

            onPlayStateChangeRef.current(true);
            setError(null);
            if (progressInterval.current) clearInterval(progressInterval.current);
            // 250ms high-precision progress loop for smooth karaoke lyric highlighting
            progressInterval.current = setInterval(() => {
              if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                const current = playerRef.current.getCurrentTime();
                const duration = playerRef.current.getDuration();
                if (duration > 0) {
                  onProgressRef.current(current, duration);
                }
              }
            }, 250);
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            onPlayStateChangeRef.current(false);
            if (progressInterval.current) clearInterval(progressInterval.current);
          } else if (event.data === window.YT.PlayerState.ENDED) {
            onPlayStateChangeRef.current(false);
            if (progressInterval.current) clearInterval(progressInterval.current);
            onEndedRef.current();
          }
        },
        onError: () => {
          const reqIdAtError = activeRequestIdRef.current;
          setCurrentIndex(prevIndex => {
            const latestIds = videoIdsRef.current;
            const latestPreview = previewUrlRef.current;
            const latestQuery = queryRef.current;
            const latestPropPreview = propPreviewUrlRef.current;

            if (prevIndex + 1 < latestIds.length) {
              return prevIndex + 1;
            } else if (retryCountRef.current < MAX_RETRIES) {
              retryCountRef.current += 1;
              const fallbackQuery =
                retryCountRef.current === 1
                  ? latestQuery.replace(/official audio|lyric video|audio/gi, '').trim() + ' video'
                  : latestQuery.split('-')[0].trim() + ' audio';
              retryTimeoutRef.current = setTimeout(
                () => fetchPlayableMedia(fallbackQuery, latestPropPreview, reqIdAtError),
                180
              );
              return prevIndex;
            } else if (latestPreview) {
              setUsePreview(true);
              setError(null);
              return prevIndex;
            } else {
              setError('Video decided to take a personal day. Moving on...');
              retryTimeoutRef.current = setTimeout(() => {
                if (reqIdAtError === activeRequestIdRef.current) {
                  onEndedRef.current();
                }
              }, 1200);
              return prevIndex;
            }
          });
        }
      }
    });

    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current);
    };
  }, [apiReady, currentVideoId, usePreview]);

  useEffect(() => {
    if (usePreview && audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => onPlayStateChangeRef.current(false));
      } else {
        audioRef.current.pause();
      }
      return;
    }

    if (!playerRef.current || typeof playerRef.current.getPlayerState !== 'function') return;
    try {
      const state = playerRef.current.getPlayerState();
      if (
        isPlaying &&
        state !== window.YT?.PlayerState?.PLAYING &&
        state !== window.YT?.PlayerState?.BUFFERING
      ) {
        playerRef.current.playVideo();
      } else if (!isPlaying && state === window.YT?.PlayerState?.PLAYING) {
        playerRef.current.pauseVideo();
      }
    } catch (e) {}
  }, [isPlaying, usePreview]);

  useEffect(() => {
    if (usePreview && audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
      return;
    }
    if (!playerRef.current || typeof playerRef.current.setVolume !== 'function') return;
    try {
      playerRef.current.setVolume(volume);
    } catch (e) {}
  }, [volume, usePreview]);

  useEffect(() => {
    if (usePreview && audioRef.current) {
      audioRef.current.playbackRate = playbackRate || 1;
      return;
    }
    if (!playerRef.current || typeof playerRef.current.setPlaybackRate !== 'function') return;
    try {
      playerRef.current.setPlaybackRate(playbackRate || 1);
    } catch (e) {}
  }, [playbackRate, usePreview]);

  useEffect(() => {
    if (seekTo === null) return;
    if (usePreview && audioRef.current) {
      audioRef.current.currentTime = seekTo;
      return;
    }
    if (!playerRef.current || typeof playerRef.current.seekTo !== 'function') return;
    try {
      playerRef.current.seekTo(seekTo, true);
    } catch (e) {}
  }, [seekTo, usePreview]);

  useEffect(() => {
    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current);
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
          playerRef.current = null;
        } catch (e) {}
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--surface-base)]/90 z-10 backdrop-blur-sm">
          <Loader2 className="h-6 w-6 text-[var(--accent)] animate-spin mb-2" />
          <span className="text-[11px] font-mono text-[var(--text-secondary)]">
            {retryCountRef.current > 0 ? 'Bribing the drummer...' : 'Summoning the video...'}
          </span>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface-base)]/95 z-10 p-4 text-center">
          <span className="text-xs font-mono text-red-500">{error}</span>
        </div>
      )}
      {usePreview && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--surface-base)] z-10 p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center mb-3">
            <Music className="w-7 h-7 text-[var(--accent)]" />
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            30-Second Studio Teaser
          </p>
          <p className="text-xs text-[var(--text-secondary)] max-w-xs">
            The full video is acting like a diva right now, so here is the studio preview instead.
          </p>
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:border-0"
      />
    </div>
  );
}

