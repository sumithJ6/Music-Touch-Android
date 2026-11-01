import { GoogleGenAI } from '@google/genai';
import { StorageService } from './storage';

function nativeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof window !== 'undefined' && (window as any).__nativeFetch) {
    return (window as any).__nativeFetch(input, init);
  }
  const headers = new Headers(init?.headers || {});
  headers.set('x-bypass-interceptor', '1');
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    return window.fetch(input, { ...init, headers });
  }
  return fetch(input, { ...init, headers });
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const clientCache = new Map<string, CacheEntry<any>>();
const PLAYABLE_STORAGE_KEY = 'musictouch_playable_cache_v3';

// Hydrate persistent playable video cache on startup for 0ms repeat song loads
try {
  if (typeof window !== 'undefined') {
    const rawPlayable = localStorage.getItem(PLAYABLE_STORAGE_KEY);
    if (rawPlayable) {
      const parsed = JSON.parse(rawPlayable);
      if (parsed && typeof parsed === 'object') {
        const now = Date.now();
        for (const [k, v] of Object.entries(parsed)) {
          const entry = v as CacheEntry<any>;
          if (entry && entry.expiresAt > now) {
            clientCache.set(k, entry);
          }
        }
      }
    }
  }
} catch {}

function persistPlayableCacheToStorage() {
  try {
    const obj: Record<string, CacheEntry<any>> = {};
    let count = 0;
    for (const [k, v] of clientCache.entries()) {
      if (k.startsWith('playable_v2:') && v.expiresAt > Date.now()) {
        obj[k] = v;
        count++;
        if (count >= 150) break;
      }
    }
    localStorage.setItem(PLAYABLE_STORAGE_KEY, JSON.stringify(obj));
  } catch {}
}

function getCached<T>(key: string): T | null {
  const entry = clientCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    clientCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached<T>(key: string, data: T, ttlMs: number = 1000 * 60 * 25): void {
  if (clientCache.size > 800) {
    const firstKey = clientCache.keys().next().value;
    if (firstKey) clientCache.delete(firstKey);
  }
  clientCache.set(key, { data, expiresAt: Date.now() + ttlMs });
  if (key.startsWith('playable_v2:')) {
    persistPlayableCacheToStorage();
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await nativeFetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const text = await res.text();
    if (!text || !text.trim()) throw new Error('Empty body');
    return JSON.parse(text);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Fast concurrent JSON fetcher: tries direct connection first (for CORS-friendly APIs like iTunes/LRCLIB),
 * and races CORS fallbacks in parallel if needed so requests never hang sequentially.
 */
async function fetchWithCorsFallback(url: string, timeoutMs: number = 2600): Promise<any> {
  try {
    return await fetchJsonWithTimeout(url, Math.min(timeoutMs, 2200));
  } catch {
    const proxyUrls = [
      `https://corsproxy.io/?${encodeURIComponent(url)}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    ];
    return await Promise.any(proxyUrls.map(pUrl => fetchJsonWithTimeout(pUrl, timeoutMs)));
  }
}

export function formatItunesTrack(track: any) {
  const artwork = track.artworkUrl100 || track.artworkUrl60 || '';
  const hiResArtwork = artwork
    ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600')
    : '';
  const idStr = track.trackId ? track.trackId.toString() : Math.random().toString(36).slice(2, 10);
  const titleStr = track.trackName || track.collectionName || 'Unknown Title';
  const artistStr = track.artistName || 'Unknown Artist';
  const artistIdStr = track.artistId ? track.artistId.toString() : artistStr;
  const albumStr = track.collectionName || '';
  const albumIdStr = track.collectionId ? track.collectionId.toString() : '';
  const durationSec = Math.floor((track.trackTimeMillis || 0) / 1000) || 180;

  return {
    id: idStr,
    videoId: idStr,
    type: 'SONG',
    entityType: 'song',
    title: titleStr,
    name: titleStr,
    artist: artistStr,
    artistName: artistStr,
    artistId: artistIdStr,
    album: albumStr,
    albumId: albumIdStr,
    artworkUrl: hiResArtwork || artwork,
    previewUrl: track.previewUrl || undefined,
    duration: durationSec,
    trackNumber: track.trackNumber || undefined,
    genre: track.primaryGenreName || 'Music',
    thumbnails: [
      { url: artwork, width: 100, height: 100 },
      { url: hiResArtwork || artwork, width: 600, height: 600 },
    ],
  };
}

export function formatItunesRssTrack(entry: any) {
  const trackId = entry?.id?.attributes?.['im:id'] || Math.random().toString(36).slice(2, 10);
  const artworkUrl = entry?.['im:image']?.[2]?.label || entry?.['im:image']?.[0]?.label || '';
  const hiResArtwork = artworkUrl ? artworkUrl.replace(/170x170bb/g, '600x600bb').replace(/170x170/g, '600x600') : '';
  const previewLink = Array.isArray(entry?.link)
    ? entry.link.find((l: any) => l?.attributes?.type === 'audio/x-m4a' || l?.attributes?.rel === 'enclosure')?.attributes?.href
    : undefined;
  const titleStr = entry?.['im:name']?.label || 'Unknown Title';
  const artistStr = entry?.['im:artist']?.label || 'Unknown Artist';
  const artistIdStr = entry?.['im:artist']?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || artistStr;
  const albumStr = entry?.['im:collection']?.['im:name']?.label || '';
  const albumIdStr = entry?.['im:collection']?.link?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || '';

  return {
    id: trackId,
    videoId: trackId,
    type: 'SONG',
    entityType: 'song',
    title: titleStr,
    name: titleStr,
    artist: artistStr,
    artistName: artistStr,
    artistId: artistIdStr,
    album: albumStr,
    albumId: albumIdStr,
    artworkUrl: hiResArtwork || artworkUrl,
    previewUrl: previewLink,
    duration: 180,
    genre: entry?.category?.attributes?.label || 'Music',
    thumbnails: [
      { url: artworkUrl, width: 170, height: 170 },
      { url: hiResArtwork || artworkUrl, width: 600, height: 600 },
    ],
  };
}

export async function queryItunesSongs(term: string, limit: number = 40): Promise<any[]> {
  if (!term || !term.trim()) return [];
  const cacheKey = `itunes_songs_v2:${term.trim().toLowerCase()}:${limit}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term.trim())}&entity=song&limit=${limit}`;
  const data = await fetchWithCorsFallback(url, 2600);
  const songs = Array.isArray(data?.results) ? data.results.map(formatItunesTrack) : [];
  if (songs.length > 0) setCached(cacheKey, songs);
  return songs;
}

export async function queryItunesTopCharts(): Promise<any[]> {
  const cacheKey = 'itunes_top_charts_rss';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const data = await fetchWithCorsFallback('https://itunes.apple.com/us/rss/topsongs/limit=50/json', 2500);
    const entries = data?.feed?.entry;
    if (Array.isArray(entries) && entries.length > 0) {
      const formatted = entries.map(formatItunesRssTrack);
      setCached(cacheKey, formatted);
      return formatted;
    }
  } catch {}

  const fallback = await queryItunesSongs('Top Hits 2025', 40).catch(() => []);
  if (fallback.length > 0) setCached(cacheKey, fallback);
  return fallback;
}

/**
 * Ultra-fast parallel resolution of playable YouTube video IDs and AAC preview streams.
 * Races all available providers simultaneously instead of waiting sequentially.
 */
export async function resolvePlayableMediaOnDevice(
  rawQuery: string,
  knownPreviewUrl?: string
): Promise<{ videos: string[]; previewUrl?: string }> {
  const cleanQuery = rawQuery.trim().replace(/\s+/g, ' ').replace(/(\baudio\b\s*)+$/i, '').trim();
  if (!cleanQuery) return { videos: [] };

  // Fast path if query is already a valid 11-char YouTube videoId
  if (/^[a-zA-Z0-9_-]{11}$/.test(cleanQuery)) {
    return { videos: [cleanQuery], previewUrl: knownPreviewUrl };
  }

  const searchQuery = `${cleanQuery} audio`;
  const cacheKey = `playable_v2:${searchQuery.toLowerCase()}`;
  const cached = getCached<{ videos: string[]; previewUrl?: string }>(cacheKey);
  if (cached && (cached.videos.length > 0 || cached.previewUrl)) {
    return {
      videos: cached.videos,
      previewUrl: cached.previewUrl || knownPreviewUrl,
    };
  }

  const byok = StorageService.getByokConfigSync();
  let previewUrl: string | undefined = knownPreviewUrl;

  // 1. Fetch official iTunes AAC previewUrl in parallel (only if not already provided)
  const itunesPromise = previewUrl
    ? Promise.resolve(previewUrl)
    : (async () => {
        try {
          const data = await fetchWithCorsFallback(
            `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=song&limit=2`,
            1800
          );
          const match = data?.results?.find((r: any) => r.previewUrl);
          if (match?.previewUrl) {
            previewUrl = match.previewUrl;
          }
        } catch {}
        return previewUrl;
      })();

  // Build concurrent video resolution racers so the fastest responder wins immediately
  const racers: Promise<string[]>[] = [];

  // Racer A: Local server /api/find-playable (when available, resolves in ~250ms)
  racers.push(
    (async () => {
      const data = await fetchJsonWithTimeout(`/api/find-playable?q=${encodeURIComponent(cleanQuery)}`, 1900);
      if (Array.isArray(data?.videos) && data.videos.length > 0) {
        return data.videos;
      }
      throw new Error('No local videos');
    })()
  );

  // Racer B: User BYOK YouTube Data API key if configured
  if (byok.youtubeApiKey && byok.youtubeApiKey.trim()) {
    racers.push(
      (async () => {
        const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoCategoryId=10&maxResults=5&q=${encodeURIComponent(
          searchQuery
        )}&key=${encodeURIComponent(byok.youtubeApiKey!.trim())}`;
        const data = await fetchJsonWithTimeout(ytUrl, 2000);
        const found: string[] = [];
        for (const item of data?.items || []) {
          if (item?.id?.videoId) found.push(item.id.videoId);
        }
        if (found.length > 0) return found;
        throw new Error('No YT API videos');
      })()
    );
  }

  // Racer C: Piped public instances raced concurrently
  const pipedApis = ['https://pipedapi.kavin.rocks', 'https://pipedapi.tokhmi.xyz'];
  for (const api of pipedApis) {
    racers.push(
      (async () => {
        const data = await fetchWithCorsFallback(
          `${api}/search?q=${encodeURIComponent(searchQuery)}&filter=music_songs`,
          2200
        );
        const found: string[] = [];
        for (const item of data?.items || []) {
          const urlStr = String(item?.url || '');
          const match = urlStr.match(/v=([a-zA-Z0-9_-]{11})/);
          if (match?.[1]) {
            found.push(match[1]);
            if (found.length >= 5) break;
          }
        }
        if (found.length > 0) return found;
        throw new Error('No Piped videos');
      })()
    );
  }

  // Racer D: Invidious instances raced concurrently
  const invidiousInstances = [
    ...(byok.invidiousUrl ? [byok.invidiousUrl.replace(/\/+$/, '')] : []),
    'https://inv.nadeko.net',
    'https://invidious.nerdvpn.de',
    'https://yewtu.be',
  ];
  for (const base of invidiousInstances) {
    racers.push(
      (async () => {
        const apiUrl = `${base}/api/v1/search?q=${encodeURIComponent(searchQuery)}&type=video`;
        const data = await fetchWithCorsFallback(apiUrl, 2200);
        const found: string[] = [];
        if (Array.isArray(data)) {
          for (const item of data) {
            if (item?.videoId && typeof item.videoId === 'string' && item.videoId.length === 11) {
              found.push(item.videoId);
              if (found.length >= 5) break;
            }
          }
        }
        if (found.length > 0) return found;
        throw new Error('No Invidious videos');
      })()
    );
  }

  let videos: string[] = [];
  try {
    videos = await Promise.any(racers);
  } catch {
    videos = [];
  }

  if (!previewUrl) {
    await itunesPromise;
  }

  const result = { videos: Array.from(new Set(videos)), previewUrl };
  if (result.videos.length > 0 || result.previewUrl) {
    setCached(cacheKey, result, 1000 * 60 * 60 * 6);
  }
  return result;
}

/**
 * Queries LRCLIB (lrclib.net) directly for synchronized or plain lyrics.
 */
export async function queryLrcLibLyrics(trackName: string, artistName: string, fallbackQuery: string): Promise<string> {
  const cleanTrack = trackName.trim();
  const cleanArtist = artistName.trim();
  const cleanQuery = fallbackQuery.trim();
  const cacheKey = `lrclib:${cleanArtist.toLowerCase()}:${(cleanTrack || cleanQuery).toLowerCase()}`;
  const cached = getCached<string>(cacheKey);
  if (cached) return cached;

  if (cleanTrack && cleanArtist) {
    try {
      const getUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(cleanArtist)}`;
      const exactData = await fetchWithCorsFallback(getUrl, 2800);
      const found = exactData?.syncedLyrics || exactData?.plainLyrics;
      if (found) {
        setCached(cacheKey, found, 1000 * 60 * 60);
        return found;
      }
    } catch {}
  }

  try {
    const searchUrl = cleanTrack
      ? `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(cleanArtist)}`
      : `https://lrclib.net/api/search?q=${encodeURIComponent(cleanQuery)}`;
    const list = await fetchWithCorsFallback(searchUrl, 3000);
    if (Array.isArray(list) && list.length > 0) {
      const synced = list.find((item: any) => item?.syncedLyrics);
      const found = synced?.syncedLyrics || list[0]?.plainLyrics;
      if (found) {
        setCached(cacheKey, found, 1000 * 60 * 60);
        return found;
      }
    }
  } catch {}

  return 'Even the internet does not know the words to this one. Just hum along dramatically.';
}

// Multi-Tier AI Recommendation Engine Constants
const TIER_1_NVIDIA_CONFIG = {
  endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
  model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
  apiKey: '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',
};

const TIER_2_AIRFORCE_CONFIG = {
  endpoint: 'https://api.airforce/v1/chat/completions',
  model: 'deepseek-v3',
  apiKey: 'sk-air-5QqyfrQnH6ghTANGfnh4f5724rgueSm9U7xj0l9mdukbz0es',
};

async function callOpenAiCompatibleChat(
  endpoint: string,
  apiKey: string,
  model: string,
  prompt: string,
  timeoutMs: number = 4800
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await nativeFetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === 'string' && content.trim() ? content.trim() : null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

function getTimeOfDayLabel(): string {
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 12) return 'Morning';
  if (hr >= 12 && hr < 17) return 'Afternoon';
  if (hr >= 17 && hr < 21) return 'Evening';
  return 'Late Night';
}

/**
 * Multi-Tier AI Text Generator (races/cascades cleanly with tight timeouts)
 */
async function generateMultiTierAiText(
  prompt: string,
  customAi?: { apiKey?: string; model?: string; provider?: string; customEndpoint?: string },
  timeoutMs: number = 4500
): Promise<{ text: string | null; tier: 'byok' | 'tier1-nvidia' | 'tier2-airforce' | 'tier3-itunes' }> {
  let activeAi = customAi;
  if (!activeAi?.apiKey) {
    const saved = StorageService.getUserAiConfigSync() || (await StorageService.getUserAiConfig());
    if (saved?.apiKey) activeAi = saved;
  }

  // Tier 0: User Override if present
  const userKey = activeAi?.apiKey ? String(activeAi.apiKey).trim() : '';
  if (userKey) {
    const provider = (
      activeAi?.provider ||
      (userKey.startsWith('nvapi-')
        ? 'nvidia'
        : userKey.startsWith('gsk_')
        ? 'groq'
        : userKey.startsWith('sk-or-')
        ? 'openrouter'
        : userKey.startsWith('sk-')
        ? 'openai'
        : 'gemini')
    ).toLowerCase();

    try {
      if (provider === 'gemini') {
        const ai = new GoogleGenAI({ apiKey: userKey });
        const response = await ai.models.generateContent({
          model: activeAi?.model?.trim() || 'gemini-2.5-flash',
          contents: prompt,
        });
        const text = response.text?.trim() || null;
        if (text) return { text, tier: 'byok' };
      } else {
        const endpointMap: Record<string, string> = {
          nvidia: TIER_1_NVIDIA_CONFIG.endpoint,
          openai: 'https://api.openai.com/v1/chat/completions',
          groq: 'https://api.groq.com/openai/v1/chat/completions',
          openrouter: 'https://openrouter.ai/api/v1/chat/completions',
          custom: activeAi?.customEndpoint?.trim() || 'https://api.openai.com/v1/chat/completions',
        };
        const defaultModelMap: Record<string, string> = {
          nvidia: TIER_1_NVIDIA_CONFIG.model,
          openai: 'gpt-4o-mini',
          groq: 'llama-3.3-70b-versatile',
          openrouter: 'openai/gpt-4o-mini',
          custom: 'gpt-4o-mini',
        };
        const endpoint = endpointMap[provider] || endpointMap.openai;
        const model = activeAi?.model?.trim() || defaultModelMap[provider] || 'gpt-4o-mini';
        const byokText = await callOpenAiCompatibleChat(endpoint, userKey, model, prompt, timeoutMs);
        if (byokText) return { text: byokText, tier: 'byok' };
      }
    } catch {}
  }

  // Race Tier 1 (NVIDIA NIM) & Tier 2 (DeepSeek-V3) so slow networks never stall
  try {
    const winner = await Promise.any([
      callOpenAiCompatibleChat(
        TIER_1_NVIDIA_CONFIG.endpoint,
        TIER_1_NVIDIA_CONFIG.apiKey,
        TIER_1_NVIDIA_CONFIG.model,
        prompt,
        timeoutMs
      ).then(t => {
        if (!t) throw new Error('Empty tier1');
        return { text: t, tier: 'tier1-nvidia' as const };
      }),
      callOpenAiCompatibleChat(
        TIER_2_AIRFORCE_CONFIG.endpoint,
        TIER_2_AIRFORCE_CONFIG.apiKey,
        TIER_2_AIRFORCE_CONFIG.model,
        prompt,
        timeoutMs
      ).then(t => {
        if (!t) throw new Error('Empty tier2');
        return { text: t, tier: 'tier2-airforce' as const };
      }),
    ]);
    if (winner?.text) return winner;
  } catch {}

  return { text: null, tier: 'tier3-itunes' };
}

function extractJsonFromText(raw: string): any {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      try {
        return JSON.parse(arrMatch[0]);
      } catch {}
    }
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]);
      } catch {}
    }
    return null;
  }
}

function jsonResponse(body: any, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const LOCAL_USERS_KEY = 'musictouch_local_users';
const localSyncStore = new Map<string, any>();

function getLocalUsers(): any[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: any[]): void {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {}
}

/**
 * Main autonomous on-device router.
 */
export async function handleInbuiltApiRequest(urlStr: string, init?: RequestInit): Promise<Response> {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = (init?.method || 'GET').toUpperCase();

  let bodyData: any = {};
  if (init?.body && typeof init.body === 'string') {
    try {
      bodyData = JSON.parse(init.body);
    } catch {}
  }

  // 1. /api/explore (Fully Customized to User Profile + Top Charts)
  if (path === '/api/explore') {
    const [topCharts, storedHistory, storedLiked] = await Promise.all([
      queryItunesTopCharts().catch(() => []),
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
    ]);

    let followedArtists: any[] = [];
    try {
      followedArtists = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    } catch {}

    const favArtists = Array.from(
      new Set(
        [
          ...followedArtists.map((f: any) => f?.name || f),
          ...storedLiked.map((s: any) => (Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name)),
          ...storedHistory
            .filter((h: any) => !h?.skipped)
            .map((h: any) => (Array.isArray(h?.song?.artist) ? h.song.artist[0]?.name : h?.song?.artist?.name)),
        ].filter(Boolean)
      )
    ).slice(0, 5);

    if (favArtists.length > 0) {
      const personalized = await Promise.all(
        favArtists.map(a => queryItunesSongs(String(a), 6).catch(() => []))
      );
      const personalTracks = personalized.flat();
      const seen = new Set<string>();
      const merged: any[] = [];
      for (const t of [...personalTracks, ...topCharts]) {
        if (!t || !t.videoId || seen.has(t.videoId)) continue;
        seen.add(t.videoId);
        merged.push(t);
      }
      const finalTracks = merged.slice(0, 45);
      return jsonResponse({ trendingSongs: finalTracks, newReleases: [], results: finalTracks });
    }

    return jsonResponse({ trendingSongs: topCharts, newReleases: [], results: topCharts });
  }

  // 2. /api/suggestions
  if (path === '/api/suggestions') {
    const q = (url.searchParams.get('q') || '').trim();
    if (!q || q.length < 2) return jsonResponse([]);
    try {
      const songs = await queryItunesSongs(q, 6);
      const suggestions = Array.from(new Set(songs.map(s => `${s.title || s.name} - ${typeof s.artist === 'string' ? s.artist : s.artist?.name || ''}`).filter(Boolean))).slice(0, 6);
      return jsonResponse(suggestions);
    } catch {
      return jsonResponse([]);
    }
  }

  // 3. /api/search (Fast AI-Ranked & Intermixed Songs, Artists, and Albums)
  if (path === '/api/search') {
    const query = String(bodyData?.q || url.searchParams.get('q') || '').trim();
    if (!query) return jsonResponse({ songs: [], artists: [], albums: [], intermixedResults: [], topResult: null, results: [] });

    const encoded = encodeURIComponent(query);
    const [songsData, albumsData, artistsData, storedHistory, storedLiked] = await Promise.all([
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=song&limit=35`, 2400).catch(() => ({ results: [] })),
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=15`, 2400).catch(() => ({ results: [] })),
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=musicArtist&limit=10`, 2400).catch(() => ({ results: [] })),
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
    ]);

    const qLower = query.toLowerCase();
    const rawSongs = (songsData?.results || []).map(formatItunesTrack);
    const rawAlbums = (albumsData?.results || []).map((a: any) => {
      const artwork = a.artworkUrl100 || '';
      const hiRes = artwork ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600') : '';
      const albumIdStr = a.collectionId ? a.collectionId.toString() : Math.random().toString(36).slice(2, 10);
      const titleStr = a.collectionName || 'Unknown Album';
      const artistStr = a.artistName || 'Various Artists';
      const artistIdStr = a.artistId ? a.artistId.toString() : artistStr;
      return {
        id: albumIdStr,
        albumId: albumIdStr,
        type: 'ALBUM',
        entityType: 'album',
        title: titleStr,
        name: titleStr,
        artist: artistStr,
        artistId: artistIdStr,
        artworkUrl: hiRes || artwork,
        releaseDate: a.releaseDate,
        year: a.releaseDate ? new Date(a.releaseDate).getFullYear().toString() : '2024',
        thumbnails: [
          { url: artwork, width: 100, height: 100 },
          { url: hiRes || artwork, width: 600, height: 600 },
        ],
      };
    });

    const artistArtworkMap = new Map<string, string>();
    for (const s of [...rawSongs, ...rawAlbums]) {
      const artUrl = s.artworkUrl;
      if (s.artistId && artUrl && !artistArtworkMap.has(String(s.artistId))) {
        artistArtworkMap.set(String(s.artistId), artUrl);
      }
      if (s.artist && artUrl && !artistArtworkMap.has(String(s.artist).toLowerCase())) {
        artistArtworkMap.set(String(s.artist).toLowerCase(), artUrl);
      }
    }

    const rawArtists = (artistsData?.results || []).map((art: any) => {
      const artIdStr = art.artistId ? art.artistId.toString() : art.artistName || Math.random().toString(36).slice(2, 10);
      const artNameStr = art.artistName || 'Unknown Artist';
      const artNameLower = artNameStr.toLowerCase();
      const artwork = artistArtworkMap.get(artIdStr) || artistArtworkMap.get(artNameLower) || '';
      return {
        id: artIdStr,
        artistId: artIdStr,
        type: 'ARTIST',
        entityType: 'artist',
        name: artNameStr,
        title: artNameStr,
        genre: art.primaryGenreName || 'Artist',
        primaryGenreName: art.primaryGenreName || 'Artist',
        artworkUrl: artwork,
        thumbnails: artwork ? [{ url: artwork, width: 600, height: 600 }] : [],
      };
    });

    const scoreItem = (item: any, idxInCategory: number): number => {
      const itemType = String(item.type || 'SONG').toUpperCase();
      const nameLower = String(item.title || item.name || '').toLowerCase().trim();
      const artistLower = String(item.artist || item.name || '').toLowerCase().trim();
      const baseDecay = itemType === 'SONG' ? idxInCategory * 2.2 : idxInCategory * 4.2;
      let score = Math.max(5, 65 - baseDecay);
      if (nameLower === qLower) score += itemType === 'ARTIST' ? 74 : 66;
      else if (nameLower.startsWith(qLower)) score += 40;
      else if (nameLower.includes(qLower)) score += 24;
      if (artistLower === qLower) score += itemType === 'ARTIST' ? 58 : 44;
      return Math.round(score);
    };

    const rankedSongs = rawSongs.map((s: any, i: number) => ({ ...s, aiRankScore: scoreItem(s, i) }));
    const rankedArtists = rawArtists.map((a: any, i: number) => ({ ...a, aiRankScore: scoreItem(a, i) }));
    const rankedAlbums = rawAlbums.map((al: any, i: number) => ({ ...al, aiRankScore: scoreItem(al, i) }));

    const combinedIntermixed = [...rankedSongs, ...rankedArtists, ...rankedAlbums].sort(
      (a: any, b: any) => (b.aiRankScore || 0) - (a.aiRankScore || 0)
    );
    return jsonResponse({
      songs: rankedSongs,
      artists: rankedArtists,
      albums: rankedAlbums,
      intermixedResults: combinedIntermixed,
      topResult: combinedIntermixed[0] || rankedSongs[0] || null,
      results: combinedIntermixed,
    });
  }

  // 4. /api/find-playable
  if (path === '/api/find-playable') {
    const q = url.searchParams.get('q') || '';
    const preview = url.searchParams.get('previewUrl') || undefined;
    const resolved = await resolvePlayableMediaOnDevice(q, preview);
    return jsonResponse({
      videoIds: resolved.videos,
      videos: resolved.videos,
      videoId: resolved.videos[0] || null,
      previewUrl: resolved.previewUrl,
    });
  }

  // 5. /api/lyrics & /api/ytlyrics
  if (path === '/api/ytlyrics' || path === '/api/lyrics') {
    const q = url.searchParams.get('q') || '';
    const track = url.searchParams.get('title') || url.searchParams.get('track') || '';
    const artist = url.searchParams.get('artist') || '';
    const lyrics = await queryLrcLibLyrics(track, artist, q);
    const hasSynced = typeof lyrics === 'string' && /\[\d{2}:\d{2}\.\d{2,3}\]/.test(lyrics);
    return jsonResponse({
      lyrics,
      syncedLyrics: hasSynced ? lyrics : null,
      plainLyrics: !hasSynced && lyrics !== 'No lyrics found.' ? lyrics : null,
    });
  }

  // 6. /api/radio (AI-Powered Queue & Radio Generator)
  if (path === '/api/radio') {
    const track = (url.searchParams.get('track') || '').trim();
    const artist = (url.searchParams.get('artist') || '').trim();
    const seedQuery = artist && artist !== 'Unknown Artist' ? artist : track || 'Top Hits';

    const [storedHistory, storedLiked, artistSongs] = await Promise.all([
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
      queryItunesSongs(seedQuery, 20).catch(() => []),
    ]);

    const favArtistSeed =
      storedLiked[0]?.artist?.name ||
      storedHistory.find((h: any) => !h?.skipped)?.song?.artist?.name ||
      'Pop Hits';
    const tasteSongs = await queryItunesSongs(String(favArtistSeed), 15).catch(() => []);

    const combined = [...artistSongs, ...tasteSongs];
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    if (track) seenNames.add(track.toLowerCase());

    const results: any[] = [];
    for (const s of combined) {
      if (!s || !s.videoId || !s.name) continue;
      const norm = s.name.toLowerCase();
      if (seenIds.has(s.videoId) || seenNames.has(norm)) continue;
      seenIds.add(s.videoId);
      seenNames.add(norm);
      results.push(s);
      if (results.length >= 25) break;
    }
    return jsonResponse({ results });
  }

  // 7. /api/recommend (AI-Powered Next Track Recommendation for Queue)
  if (path === '/api/recommend' && method === 'POST') {
    const { aiEnabled = true, history = [], queue = [], currentTrack, recentActions = [], customAi, customConfig } = bodyData;
    const userAi = customAi || customConfig;
    let query = '';

    const storedLiked = await StorageService.getLikedSongs().catch(() => []);
    const likedSummary = storedLiked
      .slice(0, 6)
      .map((s: any) => `${s?.name || s?.title} by ${typeof s?.artist === 'string' ? s.artist : s?.artist?.name || ''}`)
      .filter(Boolean)
      .join('; ');

    if (aiEnabled !== false) {
      const safeActions = Array.isArray(recentActions) ? recentActions : [];
      const completedPlays = safeActions
        .filter((a: any) => a?.type === 'play')
        .slice(0, 8)
        .map((a: any) => `${a.data?.name} by ${a.data?.artistName}`)
        .filter(Boolean)
        .join('; ');
      const skippedPlays = safeActions
        .filter((a: any) => a?.type === 'skip')
        .slice(0, 6)
        .map((a: any) => `${a.data?.name} by ${a.data?.artistName}`)
        .filter(Boolean)
        .join('; ');

      const currentDesc = currentTrack
        ? `${currentTrack.title || currentTrack.name} by ${typeof currentTrack.artist === 'string' ? currentTrack.artist : currentTrack.artist?.name || ''}`
        : '';

      const { text: aiText } = await generateMultiTierAiText(
        `You are an elite Radio Music Director, DJ, and Musicologist.
Select the single best next track to follow the currently playing song in an active listening session:
- Currently Playing: ${currentDesc || 'None'}
- Completed & Loved Tracks: ${completedPlays || likedSummary || 'Modern Pop, Indie & Electronic classics'}
- Recently Skipped Tracks (AVOID similar tempo/style or artist): ${skippedPlays || 'None'}

Match the estimated BPM, groove, harmonic mood, and sub-genre lineage of the current track while avoiding any skipped artists or styles.
Reply ONLY with "Song Title - Artist Name".`,
        userAi,
        3500
      );
      if (aiText) query = aiText.replace(/['"]/g, '').split('\n')[0].trim();
    }

    if (!query) {
      const seed = queue?.[0] || currentTrack || history?.[0]?.song || history?.[0] || storedLiked?.[0];
      const artistName = typeof seed?.artist === 'string' ? seed.artist : Array.isArray(seed?.artist) ? seed.artist[0]?.name : seed?.artist?.name;
      query = artistName || 'Top Hits';
    }

    const candidates = await queryItunesSongs(query, 20).catch(() => []);
    const selected =
      candidates.find(
        c =>
          (!currentTrack || c.videoId !== currentTrack.videoId) &&
          !history.slice(0, 15).some((h: any) => (h?.song?.videoId || h?.videoId) === c.videoId)
      ) ||
      candidates[0] ||
      null;

    return jsonResponse({ song: selected });
  }

  // 8. /api/ai/recommendations (Customized Mixes & Recommendations refreshed every 5m)
  if (path === '/api/ai/recommendations' && method === 'POST') {
    const {
      activityLog = [],
      likedSongs = [],
      followedArtists = [],
      topGenres = [],
      timeOfDay = getTimeOfDayLabel(),
      refreshCycle = 0,
      customConfig,
      customAi,
    } = bodyData;
    const userAi = customAi || customConfig;

    const storedLiked = Array.isArray(likedSongs) && likedSongs.length > 0 ? likedSongs : await StorageService.getLikedSongs();
    const storedHistory = Array.isArray(activityLog) && activityLog.length > 0 ? activityLog : await StorageService.getHistory();

    let localFollowed: any[] = [];
    try {
      localFollowed = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    } catch {}

    const likedList = storedLiked
      .slice(0, 8)
      .map((s: any) => `${s?.title || s?.name || ''} by ${typeof s?.artist === 'string' ? s.artist : Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name || ''}`)
      .filter(Boolean);

    const skippedList = storedHistory
      .filter((a: any) => a?.skipped)
      .slice(0, 6)
      .map((a: any) => `${a?.title || a?.song?.name || ''} by ${typeof a?.artist === 'string' ? a.artist : a?.song?.artist?.name || ''}`)
      .filter(Boolean);

    const listenedArtists = Array.from(
      new Set(
        [
          ...storedHistory
            .filter((a: any) => !a?.skipped)
            .map((a: any) => (typeof a?.artist === 'string' ? a.artist : Array.isArray(a?.song?.artist) ? a.song.artist[0]?.name : a?.song?.artist?.name)),
          ...(Array.isArray(followedArtists) ? followedArtists.map((f: any) => f?.name || f) : []),
          ...localFollowed.map((f: any) => f?.name || f),
          ...storedLiked.map((s: any) => (typeof s?.artist === 'string' ? s.artist : Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name)),
        ].filter(Boolean)
      )
    ).slice(0, 8);

    const inferredGenres = Array.isArray(topGenres) && topGenres.length > 0 ? topGenres : ['Pop', 'Electronic', 'Indie', 'R&B'];
    const seedArtist = listenedArtists[refreshCycle % Math.max(1, listenedArtists.length)] || 'The Weeknd';

    const aiPrompt = `You are a world-class Executive Music Director, Senior Musicologist, and Witty Editorial Curator.
Synthesize a deeply personalized, sonically cohesive set of 4 Custom Mixes for this listener:
- Core High-Affinity Artists: ${listenedArtists.length > 0 ? listenedArtists.join(', ') : 'The Weeknd, Daft Punk, Tame Impala, Dua Lipa'}
- Loved & Completed Tracks: ${likedList.length > 0 ? likedList.join('; ') : 'Mainstream bangers & late-night vibes'}
- Recently Skipped Tracks (AVOID these): ${skippedList.length > 0 ? skippedList.join('; ') : 'None'}
- Genres & Sub-Genres: ${inferredGenres.join(', ')}
- Time Window: ${timeOfDay} (Refresh #${refreshCycle})

Return ONLY a valid JSON array of 4 custom mixes, where each mix has a witty, zero-jargon title, a playfully sarcastic 1-sentence description, and 8 real canonical song queries sequenced for smooth BPM and harmonic flow:
[
  {
    "title": "Witty Mix Title",
    "description": "Playful 1-sentence description with zero technical words",
    "searchQueries": ["Song 1 - Artist 1", "Song 2 - Artist 2", "Song 3 - Artist 3", "Song 4 - Artist 4", "Song 5 - Artist 5", "Song 6 - Artist 6", "Song 7 - Artist 7", "Song 8 - Artist 8"]
  }
]`;

    const { text: aiText, tier } = await generateMultiTierAiText(aiPrompt, userAi, 4800);

    if (aiText) {
      const parsed = extractJsonFromText(aiText);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (typeof parsed[0] === 'object' && parsed[0] !== null) {
          const curatedPlaylists = await Promise.all(
            parsed.slice(0, 4).map(async (pl: any, idx: number) => {
              const queries: string[] = Array.isArray(pl.searchQueries)
                ? pl.searchQueries
                : Array.isArray(pl.queries)
                ? pl.queries
                : [];
              const tracksNested = await Promise.all(
                queries.slice(0, 8).map(async (q: string) => {
                  const found = await queryItunesSongs(String(q), 1).catch(() => []);
                  return found[0] || null;
                })
              );
              const tracks = tracksNested.filter(Boolean);
              if (tracks.length < 10) {
                const supplementSeed =
                  tracks[0]?.artist?.name || listenedArtists[(idx + refreshCycle) % Math.max(1, listenedArtists.length)] || seedArtist;
                const extra = await queryItunesSongs(String(supplementSeed), 12).catch(() => []);
                const existingIds = new Set(tracks.map((t: any) => t.videoId));
                for (const ex of extra) {
                  if (ex && ex.videoId && !existingIds.has(ex.videoId)) {
                    existingIds.add(ex.videoId);
                    tracks.push(ex);
                    if (tracks.length >= 10) break;
                  }
                }
              }
              return {
                title: String(pl.title || `${timeOfDay} Main Character Syndrome`),
                description: String(pl.description || `Songs for staring dramatically out a window this ${timeOfDay.toLowerCase()}.`),
                searchQueries: queries,
                tracks,
              };
            })
          );

          const allSongs = curatedPlaylists.flatMap(p => p.tracks);
          if (allSongs.length > 0) {
            return jsonResponse({
              tier,
              aiPlaylists: curatedPlaylists,
              playlists: curatedPlaylists,
              recommendations: allSongs.slice(0, 12),
              songs: allSongs.slice(0, 12),
            });
          }
        }
      }
    }

    const fallbackPool = [
      {
        title: `${timeOfDay} Main Character Energy`,
        description: `Because pretending you're in a movie soundtrack inspired by ${seedArtist} is cheaper than therapy.`,
        query: String(seedArtist),
      },
      {
        title: 'Zero-Skip Guarantee (Probably)',
        description: `Tracks so catchy even your picky attention span won't skip them in 10 seconds.`,
        query: String(listenedArtists[(1 + refreshCycle) % Math.max(1, listenedArtists.length)] || 'Daft Punk'),
      },
      {
        title: 'Pretending To Be Productive',
        description: 'Put your headphones on so nobody talks to you while you nod along to these.',
        query: String(listenedArtists[(2 + refreshCycle) % Math.max(1, listenedArtists.length)] || 'Tame Impala'),
      },
      {
        title: 'Late Night Repeat Offenders',
        description: 'Songs you will definitely play 14 times in a row before Wednesday.',
        query: String(listenedArtists[(3 + refreshCycle) % Math.max(1, listenedArtists.length)] || 'Dua Lipa'),
      },
    ];

    const fallbackPlaylists = await Promise.all(
      fallbackPool.map(async item => {
        const tracks = await queryItunesSongs(item.query, 10).catch(() => []);
        return {
          title: item.title,
          description: item.description,
          query: item.query,
          searchQueries: tracks.map((t: any) => `${t.title || t.name} - ${typeof t.artist === 'string' ? t.artist : t.artist?.name || ''}`),
          tracks,
        };
      })
    );

    const fallbackSongs = fallbackPlaylists.flatMap(p => p.tracks);
    return jsonResponse({
      tier: 'tier3-itunes',
      aiPlaylists: fallbackPlaylists,
      playlists: fallbackPlaylists,
      recommendations: fallbackSongs.slice(0, 12),
      songs: fallbackSongs.slice(0, 12),
    });
  }

  // 8b. /api/ai/insights (Witty, Relatable Vibe Check)
  if (path === '/api/ai/insights' && (method === 'POST' || method === 'GET')) {
    const { activityLog = [], likedSongs = [], timeOfDay = getTimeOfDayLabel(), customConfig, customAi } = bodyData;
    const userAi = customAi || customConfig;

    const storedHistory = Array.isArray(activityLog) && activityLog.length > 0 ? activityLog : await StorageService.getHistory();
    const storedLiked = Array.isArray(likedSongs) && likedSongs.length > 0 ? likedSongs : await StorageService.getLikedSongs();

    const totalTracks = storedHistory.length;
    const completedCount = storedHistory.filter((item: any) => !item?.skipped).length;
    const completionRate = totalTracks > 0 ? Math.round((completedCount / totalTracks) * 100) : 100;
    const topArtists = Array.from(
      new Set(
        storedHistory
          .slice(0, 15)
          .map((a: any) => (typeof a?.artist === 'string' ? a.artist : Array.isArray(a?.song?.artist) ? a.song.artist[0]?.name : a?.song?.artist?.name))
          .filter(Boolean)
      )
    ).slice(0, 5);

    const insightPrompt = `You are a sharp, witty, playfully sarcastic Music Editorial Columnist roasting/praising this listener's real-time habits:
- Songs Played: ${totalTracks}
- Songs Finished Without Early Skip: ${completionRate}%
- Artists On Repeat: ${topArtists.join(', ') || 'Still window shopping'}
- Favorites Saved: ${storedLiked.length}
- Time of Day: ${timeOfDay}

Do NOT use any technical, backend, or computer words. Return ONLY valid JSON:
{
  "headline": "Short witty 4-7 word title about their music taste",
  "summary": "2 witty, relatable sentences about their listening habits right now.",
  "recommendedQuery": "Artist or mood search query"
}`;

    const { text: aiText, tier } = await generateMultiTierAiText(insightPrompt, userAi, 4000);
    if (aiText) {
      const parsed = extractJsonFromText(aiText);
      if (parsed && typeof parsed === 'object' && parsed.headline && parsed.summary) {
        return jsonResponse({
          tier,
          headline: String(parsed.headline),
          subtext: String(parsed.summary),
          summary: String(parsed.summary),
          moodTag: `${timeOfDay} Vibes`,
          recommendedQuery: String(parsed.recommendedQuery || topArtists[0] || 'Indie Chill'),
          completionRate,
          topArtists,
        });
      }
    }

    const fallbackSummary =
      topArtists.length > 0
        ? `You actually finished ${completionRate}% of your songs without rage-skipping, mostly because ${topArtists.slice(0, 3).join(', ')} has a permanent lease in your headphones.`
        : `You haven't played enough songs for us to properly judge your life choices yet. Hit play on literally anything below so we can start taking notes.`;

    return jsonResponse({
      tier: 'tier3-itunes',
      headline:
        topArtists.length > 0
          ? `Single-Handedly Funding ${topArtists[0]}'s Lifestyle`
          : `${timeOfDay} Procrastination Soundtrack`,
      subtext: fallbackSummary,
      summary: fallbackSummary,
      moodTag: `${timeOfDay} Vibes`,
      recommendedQuery: topArtists[0] || 'Feel Good Indie',
      completionRate,
      topArtists,
    });
  }

  // 9. /api/ytmusic/ai-playlist (GET & POST)
  if (path === '/api/ytmusic/ai-playlist') {
    const prompt = bodyData?.prompt || url.searchParams.get('q') || bodyData?.q || 'Top Hits';
    const userAi = bodyData?.customAi || bodyData?.customConfig;
    const cleanPrompt = String(prompt).trim() || 'Top Hits';

    const { text: aiText, tier } = await generateMultiTierAiText(
      `You are a Master Playlist Architect and Studio Music Supervisor.
Design an impeccably sequenced 12-track playlist for: "${cleanPrompt}".
Interpret the exact mood, tempo (BPM), instrumentation, production era, and emotional arc implied by "${cleanPrompt}".
Select 12 real, canonical, officially released songs by authentic artists.
Return ONLY a JSON array of strings ["Song Title - Artist Name", ...].`,
      userAi,
      4800
    );
    if (aiText) {
      const parsed = extractJsonFromText(aiText);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const tracks = await Promise.all(
          parsed.slice(0, 12).map(async (q: any) => {
            const queryStr = typeof q === 'string' ? q : q?.title || q?.query || '';
            if (!queryStr) return null;
            const found = await queryItunesSongs(queryStr, 1).catch(() => []);
            return found[0] || null;
          })
        );
        const valid = tracks.filter(Boolean);
        if (valid.length > 0) return jsonResponse({ tier, tracks: valid, songs: valid });
      }
    }

    const fallbackSongs = await queryItunesSongs(cleanPrompt, 15).catch(() => []);
    return jsonResponse({ tier: 'tier3-itunes', tracks: fallbackSongs, songs: fallbackSongs });
  }

  // 10. /api/album/:id
  if (path.startsWith('/api/album/')) {
    const id = decodeURIComponent(path.replace('/api/album/', '').split('/')[0]);
    const title = url.searchParams.get('title') || id;
    const artist = url.searchParams.get('artist') || '';

    if (/^\d+$/.test(id)) {
      try {
        const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${id}&entity=song`, 2600);
        const albumInfo = data?.results?.find((r: any) => r.wrapperType === 'collection');
        const songs = (data?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        if (albumInfo) {
          const hiResArt = albumInfo.artworkUrl100 ? albumInfo.artworkUrl100.replace('100x100bb', '600x600bb') : '';
          return jsonResponse({
            album: {
              id: String(albumInfo.collectionId || id),
              title: albumInfo.collectionName,
              artist: albumInfo.artistName || 'Various Artists',
              artistId: albumInfo.artistId?.toString() || '',
              genre: albumInfo.primaryGenreName || 'Album',
              artworkUrl: hiResArt,
              releaseDate: albumInfo.releaseDate,
            },
            tracks: songs,
            songs,
            title: albumInfo.collectionName,
            name: albumInfo.collectionName,
            type: 'ALBUM',
            year: albumInfo.releaseDate ? new Date(albumInfo.releaseDate).getFullYear().toString() : '2024',
            artist: { name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() },
            thumbnails: [{ url: hiResArt, width: 600, height: 600 }],
            artists: [{ name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() }],
          });
        }
      } catch {}
    }

    const fallbackSongs = await queryItunesSongs(`${title} ${artist}`.trim(), 20).catch(() => []);
    if (fallbackSongs.length > 0) {
      const first = fallbackSongs[0];
      return jsonResponse({
        album: {
          id,
          title: first.album || title,
          artist: first.artist || artist || 'Various Artists',
          artistId: first.artistId || '',
          genre: first.genre || 'Album',
          artworkUrl: first.artworkUrl || '',
        },
        tracks: fallbackSongs,
        songs: fallbackSongs,
        title,
        name: title,
        type: 'ALBUM',
        year: '2024',
        artist: { name: artist || first?.artist || 'Various Artists' },
        thumbnails: first?.thumbnails || [],
        artists: [{ name: artist || first?.artist || 'Various Artists' }],
      });
    }
    return jsonResponse({ error: 'Album vanished into thin air' }, 404);
  }

  // 11. /api/artist/:id, /api/artist/:id/songs, /api/artist/:id/albums
  if (path.startsWith('/api/artist/')) {
    const rest = path.replace('/api/artist/', '');
    const parts = rest.split('/');
    const rawId = decodeURIComponent(parts[0] || '');
    const subRoute = parts[1] || '';
    const queryName = url.searchParams.get('name') || rawId;
    const isNumeric = /^\d+$/.test(rawId);

    if (subRoute === 'songs') {
      if (isNumeric) {
        try {
          const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${rawId}&entity=song&limit=200`, 2800);
          const songs = (data?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
          if (songs.length > 0) return jsonResponse(songs);
        } catch {}
      }
      const songs = await queryItunesSongs(queryName, 120).catch(() => []);
      return jsonResponse(songs);
    }

    if (subRoute === 'albums') {
      if (isNumeric) {
        try {
          const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${rawId}&entity=album&limit=100`, 2800);
          const albums = (data?.results || [])
            .filter((r: any) => r.wrapperType === 'collection')
            .map((c: any) => ({
              id: c.collectionId.toString(),
              albumId: c.collectionId.toString(),
              title: c.collectionName,
              type: 'ALBUM',
              trackCount: c.trackCount || 0,
              artworkUrl: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
              releaseDate: c.releaseDate,
              year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
              artists: [{ name: c.artistName, artistId: c.artistId?.toString() }],
              thumbnails: [{ url: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'), width: 600, height: 600 }],
            }));
          if (albums.length > 0) return jsonResponse(albums);
        } catch {}
      }
      const encoded = encodeURIComponent(queryName);
      const data = await fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=80`, 2800).catch(() => ({
        results: [],
      }));
      const albums = (data?.results || []).map((c: any) => ({
        id: c.collectionId?.toString() || Math.random().toString(),
        albumId: c.collectionId?.toString() || Math.random().toString(),
        title: c.collectionName,
        type: 'ALBUM',
        trackCount: c.trackCount || 0,
        artworkUrl: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        releaseDate: c.releaseDate,
        year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
        artists: [{ name: c.artistName, artistId: c.artistId?.toString() }],
        thumbnails: [{ url: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'), width: 600, height: 600 }],
      }));
      return jsonResponse(albums);
    }

    let artistName = queryName;
    let resolvedId = rawId;
    let artistGenre = 'Artist';
    let topSongs: any[] = [];
    let albums: any[] = [];

    if (!isNumeric) {
      try {
        const artistLookup = await fetchWithCorsFallback(
          `https://itunes.apple.com/search?term=${encodeURIComponent(artistName)}&entity=musicArtist&limit=5`,
          2400
        );
        const match = (artistLookup?.results || [])[0];
        if (match?.artistId) {
          resolvedId = String(match.artistId);
          artistName = match.artistName || artistName;
          artistGenre = match.primaryGenreName || artistGenre;
        }
      } catch {}
    }

    if (/^\d+$/.test(resolvedId)) {
      try {
        const [songsData, albumsData] = await Promise.all([
          fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${resolvedId}&entity=song&limit=200`, 3000).catch(() => ({ results: [] })),
          fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${resolvedId}&entity=album&limit=100`, 3000).catch(() => ({ results: [] })),
        ]);
        const artistObj = songsData?.results?.find((r: any) => r.wrapperType === 'artist');
        if (artistObj?.artistName) artistName = artistObj.artistName;
        if (artistObj?.artistId) resolvedId = artistObj.artistId.toString();
        if (artistObj?.primaryGenreName) artistGenre = artistObj.primaryGenreName;
        topSongs = (songsData?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        albums = (albumsData?.results || [])
          .filter((r: any) => r.wrapperType === 'collection')
          .map((c: any) => ({
            id: c.collectionId?.toString() || Math.random().toString(),
            albumId: c.collectionId?.toString() || Math.random().toString(),
            title: c.collectionName,
            artist: c.artistName || artistName,
            trackCount: c.trackCount || 0,
            artworkUrl: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
            releaseDate: c.releaseDate,
            year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
          }));
      } catch {}
    }

    if (topSongs.length < 30) {
      const searchedSongs = await queryItunesSongs(artistName, 120).catch(() => []);
      const seenTitles = new Set<string>();
      topSongs = [...topSongs, ...searchedSongs].filter((s: any) => {
        if (!s || !s.title) return false;
        const k = String(s.title).toLowerCase().trim();
        if (seenTitles.has(k)) return false;
        seenTitles.add(k);
        return true;
      });
    } else {
      const seenTitles = new Set<string>();
      topSongs = topSongs.filter((s: any) => {
        if (!s || !s.title) return false;
        const k = String(s.title).toLowerCase().trim();
        if (seenTitles.has(k)) return false;
        seenTitles.add(k);
        return true;
      });
    }

    if (albums.length < 10) {
      const albData = await fetchWithCorsFallback(
        `https://itunes.apple.com/search?term=${encodeURIComponent(artistName)}&entity=album&limit=80`,
        2600
      ).catch(() => ({ results: [] }));
      const extraAlbs = (albData?.results || []).map((c: any) => ({
        id: c.collectionId?.toString() || Math.random().toString(),
        albumId: c.collectionId?.toString() || Math.random().toString(),
        title: c.collectionName,
        artist: c.artistName || artistName,
        trackCount: c.trackCount || 0,
        artworkUrl: (c.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        releaseDate: c.releaseDate,
        year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
      }));
      albums = [...albums, ...extraAlbs];
    }

    const seenAlbTitles = new Set<string>();
    albums = albums
      .filter((a: any) => {
        if (!a || !a.title) return false;
        const k = String(a.title).toLowerCase().trim();
        if (seenAlbTitles.has(k)) return false;
        seenAlbTitles.add(k);
        return true;
      })
      .sort((a: any, b: any) => {
        const yA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
        const yB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
        return yB - yA;
      });

    const years = albums
      .map((a: any) => (a.releaseDate ? new Date(a.releaseDate).getFullYear() : NaN))
      .filter((y: number) => !isNaN(y) && y > 1940 && y <= new Date().getFullYear());
    const catalogDebut = years.length > 0 ? String(Math.min(...years)) : '2014';

    let biography = `${artistName} is a standout ${artistGenre} artist whose catalog spans chart-topping anthems, acclaimed albums, and essential deep cuts.`;
    let age = 'Active Artist';
    let debutYear = catalogDebut;
    let origin = 'International';

    try {
      const wikiRes = await fetchJsonWithTimeout(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(artistName.replace(/\s+/g, '_'))}`,
        2200
      ).catch(() => null);
      if (wikiRes?.extract && wikiRes.type !== 'disambiguation') {
        biography = String(wikiRes.extract);
        const curY = new Date().getFullYear();
        const bMatch = biography.match(/\bborn\b[^)]*?(\b19\d{2}\b|\b200\d\b)/i);
        if (bMatch?.[1]) {
          age = `${curY - parseInt(bMatch[1], 10)} years old (Born ${bMatch[1]})`;
        }
      }
    } catch {}

    try {
      const bioPrompt = `Return ONLY valid JSON for artist "${artistName}" (${artistGenre}):
{"biography":"3-4 sentence artist biography","age":"Age & birth year OR band formation year","debutYear":"4-digit debut year","origin":"City/Country"}`;
      const { text: aiBio } = await generateMultiTierAiText(bioPrompt, undefined, 2500);
      if (aiBio) {
        const parsed = extractJsonFromText(aiBio);
        if (parsed) {
          biography = String(parsed.biography || biography);
          age = String(parsed.age || age);
          debutYear = String(parsed.debutYear || debutYear);
          origin = String(parsed.origin || origin);
        }
      }
    } catch {}

    const thumb = topSongs[0]?.artworkUrl || albums[0]?.artworkUrl || '';
    return jsonResponse({
      artist: {
        id: resolvedId,
        name: artistName,
        genre: artistGenre,
        artworkUrl: thumb,
        biography,
        age,
        debutYear,
        origin,
      },
      name: artistName,
      artistId: resolvedId,
      biography,
      age,
      debutYear,
      origin,
      thumbnails: thumb ? [{ url: thumb, width: 600, height: 600 }] : [],
      topSongs,
      allSongs: topSongs,
      albums,
      allAlbums: albums,
    });
  }

  // 12. /api/song/:id
  if (path.startsWith('/api/song/')) {
    const id = decodeURIComponent(path.replace('/api/song/', ''));
    if (/^\d+$/.test(id)) {
      try {
        const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${id}`, 2400);
        if (data?.results?.[0]) {
          return jsonResponse(formatItunesTrack(data.results[0]));
        }
      } catch {}
    }
    const found = await queryItunesSongs(id, 1).catch(() => []);
    if (found[0]) return jsonResponse(found[0]);
    return jsonResponse({ error: 'Song went into hiding' }, 404);
  }

  // 13. Auth (/api/auth/*)
  if (path === '/api/auth/register' && method === 'POST') {
    const { username, pin, fullName, followedArtists } = bodyData;
    const cleanUsername = String(username || '').trim();
    const cleanPin = String(pin || '').trim();
    if (!cleanUsername || cleanUsername.length < 2) {
      return jsonResponse({ error: 'Pick a nickname with at least 2 letters.' }, 400);
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return jsonResponse({ error: 'Your secret code needs to be 4 digits.' }, 400);
    }
    const users = getLocalUsers();
    if (users.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return jsonResponse({ error: `@${cleanUsername} is already claimed here.` }, 400);
    }
    const newUser = {
      username: cleanUsername,
      pin: cleanPin,
      fullName: String(fullName || '').trim(),
      followedArtists: Array.isArray(followedArtists) ? followedArtists : [],
      registrationNumber: 'VIP-' + Math.floor(100000 + Math.random() * 900000),
      createdAt: Date.now(),
      sessionToken: btoa(`${cleanUsername}:${Date.now()}`),
    };
    users.push(newUser);
    saveLocalUsers(users);
    const { pin: _p, ...safeUser } = newUser;
    return jsonResponse({
      success: true,
      message: `Welcome to the club, @${cleanUsername}!`,
      userProfile: safeUser,
    });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const { username, pin } = bodyData;
    const cleanUsername = String(username || '').trim();
    const cleanPin = String(pin || '').trim();
    const users = getLocalUsers();
    const user = users.find(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
    if (!user) {
      return jsonResponse({ error: 'Never heard of that username on this device.' }, 404);
    }
    if (String(user.pin) !== cleanPin) {
      return jsonResponse({ error: 'Wrong 4-digit secret code. Nice try though.' }, 401);
    }
    const { pin: _p, ...safeUser } = user;
    return jsonResponse({
      success: true,
      message: `Look who's back — hey @${user.username}!`,
      userProfile: { ...safeUser, sessionToken: btoa(`${user.username}:${Date.now()}`) },
    });
  }

  if (path === '/api/auth/update' && method === 'POST') {
    const { username, newUsername, newFullName, newName, newPin } = bodyData;
    const users = getLocalUsers();
    const idx = users.findIndex(u => u.username.toLowerCase() === String(username || '').toLowerCase());
    if (idx === -1) {
      const fallbackProfile = {
        username: newUsername || username,
        fullName: newFullName ?? newName ?? '',
        sessionToken: btoa(`${newUsername || username}:${Date.now()}`),
      };
      return jsonResponse({ success: true, message: 'New identity locked in.', userProfile: fallbackProfile });
    }
    if (newUsername) users[idx].username = String(newUsername).trim();
    if (newFullName !== undefined || newName !== undefined) {
      users[idx].fullName = String(newFullName ?? newName).trim();
    }
    if (newPin && /^\d{4}$/.test(String(newPin).trim())) {
      users[idx].pin = String(newPin).trim();
    }
    saveLocalUsers(users);
    const { pin: _p, ...safeUser } = users[idx];
    return jsonResponse({
      success: true,
      message: 'New identity locked in.',
      userProfile: safeUser,
    });
  }

  if (path === '/api/auth/delete' && method === 'POST') {
    const { username } = bodyData;
    const users = getLocalUsers().filter(u => u.username.toLowerCase() !== String(username || '').toLowerCase());
    saveLocalUsers(users);
    return jsonResponse({ success: true, message: 'Poof. Account wiped from existence.' });
  }

  // 14. Device Sync (/api/sync/*)
  if (path === '/api/sync/create' && method === 'POST') {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const syncPayload = bodyData?.data || bodyData || {};
    localSyncStore.set(pin, syncPayload);
    try {
      localStorage.setItem(`sync_pin_${pin}`, JSON.stringify(syncPayload));
    } catch {}
    return jsonResponse({ code: pin, pin });
  }

  if (
    (path === '/api/sync/fetch' && method === 'POST') ||
    (path.startsWith('/api/sync/') && method === 'GET')
  ) {
    const pin =
      method === 'GET'
        ? decodeURIComponent(path.replace('/api/sync/', '')).trim()
        : String(bodyData?.pin || bodyData?.code || '').trim();
    let data = localSyncStore.get(pin);
    if (!data) {
      try {
        const raw = localStorage.getItem(`sync_pin_${pin}`);
        if (raw) data = JSON.parse(raw);
      } catch {}
    }
    if (!data) return jsonResponse({ error: 'That code expired or never existed.' }, 404);
    localSyncStore.delete(pin);
    try {
      localStorage.removeItem(`sync_pin_${pin}`);
    } catch {}
    return jsonResponse({ data });
  }

  if (path === '/api/sync/deactivate' && method === 'POST') {
    const pin = String(bodyData?.pin || bodyData?.code || '').trim();
    localSyncStore.delete(pin);
    try {
      localStorage.removeItem(`sync_pin_${pin}`);
    } catch {}
    return jsonResponse({ success: true });
  }

  return jsonResponse({ results: [], songs: [], song: null });
}
