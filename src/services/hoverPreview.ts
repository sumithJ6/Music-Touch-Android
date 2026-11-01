import { useState, useEffect } from 'react';

let hoverAudio: HTMLAudioElement | null = null;
let hoverTimer: ReturnType<typeof setTimeout> | null = null;
let activePreviewTrackId: string | null = null;
let isMainPlayerPlaying = false;
const listeners = new Set<(trackId: string | null) => void>();
const previewUrlCache = new Map<string, string>();

/**
 * Updates whether the main player is currently playing a song.
 * When a song is playing in the main player, hover-to-play is disabled and any active hover preview is stopped immediately.
 */
export function setMainPlayerPlaying(playing: boolean) {
  isMainPlayerPlaying = Boolean(playing);
  if (isMainPlayerPlaying) {
    stopHoverPreview();
  }
}

function notifyListeners(id: string | null) {
  activePreviewTrackId = id;
  listeners.forEach((fn) => {
    try {
      fn(id);
    } catch {}
  });
}

async function resolvePreviewUrlForTrack(track: any): Promise<string | null> {
  if (!track) return null;
  if (typeof track.previewUrl === 'string' && track.previewUrl.startsWith('http')) {
    return track.previewUrl;
  }

  const title = String(track.title || track.name || '').trim();
  const artist = String(
    typeof track.artist === 'string'
      ? track.artist
      : track.artist?.name || track.artistName || ''
  ).trim();

  if (!title) return null;
  const cacheKey = `${artist.toLowerCase()}:::${title.toLowerCase()}`;
  if (previewUrlCache.has(cacheKey)) {
    return previewUrlCache.get(cacheKey)!;
  }

  try {
    const q = encodeURIComponent(`${artist} ${title}`.trim());
    const res = await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=5`);
    if (!res.ok) return null;
    const data = await res.json();
    const results = Array.isArray(data?.results) ? data.results : [];
    const match =
      results.find(
        (r: any) =>
          r?.previewUrl &&
          String(r.trackName || '').toLowerCase().includes(title.toLowerCase())
      ) || results.find((r: any) => r?.previewUrl);

    if (match?.previewUrl) {
      previewUrlCache.set(cacheKey, match.previewUrl);
      track.previewUrl = match.previewUrl;
      return match.previewUrl;
    }
  } catch {}

  return null;
}

/**
 * Starts playing the 30-second song preview when hovering over a song item.
 * Strictly disabled whenever a song is actively playing in the main Player.
 */
export function startHoverPreview(track: any) {
  if (!track || isMainPlayerPlaying) return;
  const trackId = String(track.id || track.videoId || track.title || '');
  if (!trackId) return;

  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }

  hoverTimer = setTimeout(async () => {
    if (isMainPlayerPlaying) return;
    const url = await resolvePreviewUrlForTrack(track);
    if (!url || isMainPlayerPlaying) return;

    // Ensure user is still hovering this track
    if (hoverTimer === null) return;

    try {
      if (!hoverAudio) {
        hoverAudio = new Audio();
        hoverAudio.preload = 'auto';
        hoverAudio.addEventListener('ended', () => {
          notifyListeners(null);
        });
        hoverAudio.addEventListener('pause', () => {
          if (activePreviewTrackId === trackId) {
            notifyListeners(null);
          }
        });
      } else {
        hoverAudio.pause();
      }

      hoverAudio.src = url;
      hoverAudio.volume = 0.65;
      hoverAudio.currentTime = 0;
      await hoverAudio.play();
      notifyListeners(trackId);
    } catch {
      notifyListeners(null);
    }
  }, 150);
}

/**
 * Stops any active hover preview immediately (on mouseLeave or when clicking a song to play full track).
 */
export function stopHoverPreview() {
  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }
  if (hoverAudio) {
    try {
      hoverAudio.pause();
      hoverAudio.currentTime = 0;
    } catch {}
  }
  if (activePreviewTrackId !== null) {
    notifyListeners(null);
  }
}

export function useHoverPreviewId(): string | null {
  const [previewId, setPreviewId] = useState<string | null>(activePreviewTrackId);

  useEffect(() => {
    const handler = (id: string | null) => setPreviewId(id);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  return previewId;
}
