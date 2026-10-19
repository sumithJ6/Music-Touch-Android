import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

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
  const [apiReady, setApiReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [videoIds, setVideoIds] = useState<string[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(-1);
  const loadingQueryRef = useRef<string | null>(null);
  const isSwitchingTrackRef = useRef<boolean>(false);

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

  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      }
      window.onYouTubeIframeAPIReady = () => {
        setApiReady(true);
      };
    } else if (window.YT.Player) {
      setApiReady(true);
    }
  }, []);

  // Fetch playable videos for query
  useEffect(() => {
    if (!query) return;
    if (loadingQueryRef.current === query) return;
    
    // Immediate track transition: silence and stop the previous track
    isSwitchingTrackRef.current = true;
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.pauseVideo === 'function') {
          playerRef.current.pauseVideo();
        }
        if (typeof playerRef.current.stopVideo === 'function') {
          playerRef.current.stopVideo();
        }
      } catch (e) {
        console.warn("Error pausing previous video:", e);
      }
    }

    loadingQueryRef.current = query;
    let active = true;
    
    setErrorMsg("Finding audio...");
    
    fetch(`/api/find-playable?q=${encodeURIComponent(query)}`)
      .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : { videos: [] })
      .then(data => {
        if (!active) return;
        if (data?.videos && data.videos.length > 0) {
          setVideoIds(data.videos);
          setCurrentVideoIndex(0);
          setErrorMsg(null);
        } else {
          setErrorMsg("No videos found.");
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg("Failed to search videos.");
      });
      
    return () => { active = false; };
  }, [query]);

  // Load video when we have a video to play
  useEffect(() => {
    if (!apiReady || !containerRef.current || videoIds.length === 0 || currentVideoIndex < 0 || currentVideoIndex >= videoIds.length) return;

    const videoId = videoIds[currentVideoIndex];
    if (playerRef.current) {
      isSwitchingTrackRef.current = false;
      playerRef.current.loadVideoById({ videoId, startSeconds: 0 });
      return;
    }

    const player = new window.YT.Player(containerRef.current, {
      height: '100%',
      width: '100%',
      videoId: videoId,
      playerVars: {
        autoplay: isPlaying ? 1 : 0,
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
          event.target.setVolume(volume * 100);
          if (isPlaying) {
            event.target.playVideo();
          }
        },
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            if (onEndedRef.current) {
              onEndedRef.current();
            }
          }
          if (event.data === window.YT.PlayerState.PLAYING) {
            if (onDurationChangeRef.current && typeof event.target?.getDuration === 'function') {
              const dur = event.target.getDuration();
              if (typeof dur === 'number' && !isNaN(dur) && dur >= 0) {
                onDurationChangeRef.current(dur);
              }
            }
            setErrorMsg(null);
            if (onPlayStateChangeRef.current) {
              onPlayStateChangeRef.current(true);
            }
          }
          if (event.data === window.YT.PlayerState.PAUSED) {
            if (onPlayStateChangeRef.current) {
              onPlayStateChangeRef.current(false);
            }
          }
        },
        onError: (event: any) => {
          console.warn("YouTube Player Error:", event.data);
          setErrorMsg("Embed restricted. Trying alternative...");
          
          setTimeout(() => {
             setCurrentVideoIndex(prev => prev + 1);
          }, 1000);
        }
      }
    });

    return () => {
      // Don't destroy player if changing tracks
    };
  }, [apiReady, videoIds, currentVideoIndex]);

  // Handle exhaustion of playlist
  useEffect(() => {
    if (videoIds.length > 0 && currentVideoIndex >= videoIds.length) {
      setErrorMsg("Failed to play: All results restricted.");
      setTimeout(() => { 
         if (onEndedRef.current) onEndedRef.current();
      }, 2000);
    }
  }, [currentVideoIndex, videoIds]);
  
  // Cleanup player on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (playerRef.current && playerRef.current.getPlayerState) {
      if (isPlaying) {
        if (playerRef.current.getPlayerState() !== window.YT.PlayerState.PLAYING) {
          playerRef.current.playVideo();
        }
      } else {
        if (playerRef.current.getPlayerState() === window.YT.PlayerState.PLAYING) {
          playerRef.current.pauseVideo();
        }
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (playerRef.current && playerRef.current.setVolume) {
      playerRef.current.setVolume(volume * 100);
    }
  }, [volume]);

  useEffect(() => {
    if (isSwitchingTrackRef.current) return;
    if (playerRef.current && playerRef.current.seekTo && seekTo !== undefined) {
      playerRef.current.seekTo(seekTo, true);
    }
  }, [seekTo]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isSwitchingTrackRef.current && playerRef.current && typeof playerRef.current.getCurrentTime === 'function' && onProgressRef.current) {
        const currentTime = playerRef.current.getCurrentTime();
        if (typeof currentTime === 'number' && !isNaN(currentTime) && currentTime >= 0) {
          onProgressRef.current(currentTime);
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full h-full relative bg-black shadow-lg overflow-hidden rounded-md group">
      <div ref={containerRef} className="w-full h-full pointer-events-auto" />
      {errorMsg && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-white text-sm font-medium z-10 text-center shadow-md animate-in fade-in">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
