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
}

/**
 * Fetches JSON from a public endpoint directly, falling back through CORS proxies
 * if the WebView or browser blocks cross-origin requests.
 */
async function fetchWithCorsFallback(url: string, timeoutMs: number = 7000): Promise<any> {
  const urlsToTry = [
    url,
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  ];

  for (const candidateUrl of urlsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await nativeFetch(candidateUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const text = await res.text();
        if (text && text.trim()) {
          return JSON.parse(text);
        }
      }
    } catch {
      clearTimeout(timer);
    }
  }
  throw new Error(`All endpoints failed for ${url}`);
}

export function formatItunesTrack(track: any) {
  const artwork = track.artworkUrl100 || track.artworkUrl60 || '';
  return {
    type: 'SONG',
    videoId: track.trackId ? track.trackId.toString() : Math.random().toString(),
    name: track.trackName || track.collectionName || 'Unknown Title',
    artist: { name: track.artistName || 'Unknown Artist', artistId: track.artistId?.toString() },
    album: { name: track.collectionName || '', browseId: track.collectionId?.toString() || '' },
    duration: Math.floor((track.trackTimeMillis || 0) / 1000) || 30,
    thumbnails: [
      { url: artwork, width: 100, height: 100 },
      { url: artwork ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600') : '', width: 600, height: 600 },
    ],
    previewUrl: track.previewUrl || undefined,
  };
}

export function formatItunesRssTrack(entry: any) {
  const trackId = entry?.id?.attributes?.['im:id'] || Math.random().toString();
  const artworkUrl = entry?.['im:image']?.[2]?.label || entry?.['im:image']?.[0]?.label || '';
  const previewLink = Array.isArray(entry?.link)
    ? entry.link.find((l: any) => l?.attributes?.type === 'audio/x-m4a' || l?.attributes?.rel === 'enclosure')?.attributes?.href
    : undefined;

  return {
    type: 'SONG',
    videoId: trackId,
    name: entry?.['im:name']?.label || 'Unknown Title',
    artist: {
      name: entry?.['im:artist']?.label || 'Unknown Artist',
      artistId: entry?.['im:artist']?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1],
    },
    album: {
      name: entry?.['im:collection']?.['im:name']?.label || '',
      browseId: entry?.['im:collection']?.link?.attributes?.href?.match(/\/([0-9]+)(\?|$)/)?.[1] || '',
    },
    duration: 30,
    thumbnails: [
      { url: artworkUrl, width: 170, height: 170 },
      { url: artworkUrl ? artworkUrl.replace('170x170', '600x600') : '', width: 600, height: 600 },
    ],
    previewUrl: previewLink,
  };
}

export async function queryItunesSongs(term: string, limit: number = 40): Promise<any[]> {
  if (!term || !term.trim()) return [];
  const cacheKey = `itunes_songs:${term.trim().toLowerCase()}:${limit}`;
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term.trim())}&entity=song&limit=${limit}`;
  const data = await fetchWithCorsFallback(url);
  const songs = Array.isArray(data?.results) ? data.results.map(formatItunesTrack) : [];
  if (songs.length > 0) setCached(cacheKey, songs);
  return songs;
}

export async function queryItunesTopCharts(): Promise<any[]> {
  const cacheKey = 'itunes_top_charts_rss';
  const cached = getCached<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const data = await fetchWithCorsFallback('https://itunes.apple.com/us/rss/topsongs/limit=50/json');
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
 * Resolves playable YouTube video IDs and/or official iTunes 30s AAC preview streams
 * directly on-device without requiring a backend Node proxy.
 */
export async function resolvePlayableMediaOnDevice(
  rawQuery: string
): Promise<{ videos: string[]; previewUrl?: string }> {
  const cleanQuery = rawQuery.trim().replace(/\s+/g, ' ').replace(/(\baudio\b\s*)+$/i, '').trim();
  if (!cleanQuery) return { videos: [] };

  const searchQuery = `${cleanQuery} audio`;
  const cacheKey = `playable_v2:${searchQuery.toLowerCase()}`;
  const cached = getCached<{ videos: string[]; previewUrl?: string }>(cacheKey);
  if (cached && (cached.videos.length > 0 || cached.previewUrl)) {
    return cached;
  }

  const byok = StorageService.getByokConfigSync();
  const videos: string[] = [];
  let previewUrl: string | undefined;

  // 1. Fetch official iTunes AAC previewUrl in parallel so we always have an instant stream fallback
  const itunesPromise = (async () => {
    try {
      const data = await fetchWithCorsFallback(
        `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=song&limit=3`,
        4500
      );
      const match = data?.results?.find((r: any) => r.previewUrl);
      if (match?.previewUrl) {
        previewUrl = match.previewUrl;
      }
    } catch {}
  })();

  // 2. If user supplied their own YouTube Data API v3 Key (BYOK), query YouTube Data API directly
  if (byok.youtubeApiKey && byok.youtubeApiKey.trim()) {
    try {
      const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoCategoryId=10&maxResults=5&q=${encodeURIComponent(
        searchQuery
      )}&key=${encodeURIComponent(byok.youtubeApiKey.trim())}`;
      const res = await nativeFetch(ytUrl);
      if (res.ok) {
        const data = await res.json();
        for (const item of data?.items || []) {
          if (item?.id?.videoId) videos.push(item.id.videoId);
        }
      }
    } catch {}
  }

  // 3. If no videos yet, try custom or public Invidious / Piped instances
  if (videos.length === 0) {
    const instances = [
      ...(byok.invidiousUrl ? [byok.invidiousUrl.replace(/\/+$/, '')] : []),
      'https://inv.nadeko.net',
      'https://invidious.nerdvpn.de',
      'https://yewtu.be',
    ];

    for (const base of instances) {
      if (videos.length > 0) break;
      try {
        const apiUrl = `${base}/api/v1/search?q=${encodeURIComponent(searchQuery)}&type=video`;
        const data = await fetchWithCorsFallback(apiUrl, 4000);
        if (Array.isArray(data)) {
          for (const item of data) {
            if (item?.videoId && typeof item.videoId === 'string' && item.videoId.length === 11) {
              videos.push(item.videoId);
              if (videos.length >= 5) break;
            }
          }
        }
      } catch {}
    }
  }

  // 4. Also try Piped public API if still empty
  if (videos.length === 0) {
    const pipedApis = ['https://pipedapi.kavin.rocks', 'https://pipedapi.tokhmi.xyz'];
    for (const api of pipedApis) {
      if (videos.length > 0) break;
      try {
        const data = await fetchWithCorsFallback(`${api}/search?q=${encodeURIComponent(searchQuery)}&filter=music_songs`, 4000);
        const items = data?.items || [];
        for (const item of items) {
          const urlStr = String(item?.url || '');
          const match = urlStr.match(/v=([a-zA-Z0-9_-]{11})/);
          if (match?.[1]) {
            videos.push(match[1]);
            if (videos.length >= 5) break;
          }
        }
      } catch {}
    }
  }

  // 5. If running in web preview with local server available, try native `/api/find-playable` as a fast supplement
  if (videos.length === 0) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 3500);
      const localRes = await nativeFetch(`/api/find-playable?q=${encodeURIComponent(cleanQuery)}`, {
        signal: controller.signal,
        headers: { 'x-bypass-interceptor': '1' },
      });
      clearTimeout(t);
      if (localRes.ok && localRes.headers.get('content-type')?.includes('application/json')) {
        const localData = await localRes.json();
        if (Array.isArray(localData?.videos)) {
          videos.push(...localData.videos);
        }
      }
    } catch {}
  }

  await itunesPromise;

  const result = { videos: Array.from(new Set(videos)), previewUrl };
  if (result.videos.length > 0 || result.previewUrl) {
    setCached(cacheKey, result, 1000 * 60 * 60);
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

  // 1. Try exact lrclib.net/api/get if both track & artist are known
  if (cleanTrack && cleanArtist) {
    try {
      const getUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(cleanArtist)}`;
      const exactData = await fetchWithCorsFallback(getUrl, 4500);
      const found = exactData?.syncedLyrics || exactData?.plainLyrics;
      if (found) {
        setCached(cacheKey, found, 1000 * 60 * 60);
        return found;
      }
    } catch {}
  }

  // 2. Fallback to lrclib.net/api/search
  try {
    const searchUrl = cleanTrack
      ? `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(cleanArtist)}`
      : `https://lrclib.net/api/search?q=${encodeURIComponent(cleanQuery)}`;
    const list = await fetchWithCorsFallback(searchUrl, 5000);
    if (Array.isArray(list) && list.length > 0) {
      const synced = list.find((item: any) => item?.syncedLyrics);
      const found = synced?.syncedLyrics || list[0]?.plainLyrics;
      if (found) {
        setCached(cacheKey, found, 1000 * 60 * 60);
        return found;
      }
    }
  } catch {}

  return 'No lyrics found.';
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
  timeoutMs: number = 8500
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
 * Autonomous Multi-Tier AI Text Generator:
 * 0. User BYOK Override (if configured in Settings: nvidia, openai, gemini, groq, openrouter, custom)
 * 1. Tier 1 (Primary AI - NVIDIA NIM: nvidia/nemotron-3.5-super-vl-120b-a12b)
 * 2. Tier 2 (Backup AI - Airforce DeepSeek-V3: deepseek-v3) on 429, timeout, or network error
 */
async function generateMultiTierAiText(
  prompt: string,
  customAi?: { apiKey?: string; model?: string; provider?: string; customEndpoint?: string }
): Promise<{ text: string | null; tier: 'byok' | 'tier1-nvidia' | 'tier2-airforce' | 'tier3-itunes' }> {
  let activeAi = customAi;
  if (!activeAi?.apiKey) {
    const saved = StorageService.getUserAiConfigSync() || (await StorageService.getUserAiConfig());
    if (saved?.apiKey) activeAi = saved;
  }

  // Tier 0: User BYOK Override if present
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
        const byokText = await callOpenAiCompatibleChat(endpoint, userKey, model, prompt, 9000);
        if (byokText) return { text: byokText, tier: 'byok' };
      }
    } catch {}
  }

  // Tier 1: Primary AI - NVIDIA NIM (nvidia/nemotron-3.5-super-vl-120b-a12b)
  const tier1Text = await callOpenAiCompatibleChat(
    TIER_1_NVIDIA_CONFIG.endpoint,
    TIER_1_NVIDIA_CONFIG.apiKey,
    TIER_1_NVIDIA_CONFIG.model,
    prompt,
    7500
  );
  if (tier1Text) {
    return { text: tier1Text, tier: 'tier1-nvidia' };
  }

  // Tier 2: Backup AI - Airforce DeepSeek-V3 (activates automatically on 429, timeout, or network error)
  const tier2Text = await callOpenAiCompatibleChat(
    TIER_2_AIRFORCE_CONFIG.endpoint,
    TIER_2_AIRFORCE_CONFIG.apiKey,
    TIER_2_AIRFORCE_CONFIG.model,
    prompt,
    7500
  );
  if (tier2Text) {
    return { text: tier2Text, tier: 'tier2-airforce' };
  }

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

// On-device local account & P2P sync store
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
 * Main autonomous on-device API router.
 * Handles all `/api/*` endpoints directly inside the client/WebView.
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

  // 1. /api/explore (AI-Personalized + Top Charts)
  if (path === '/api/explore') {
    const [topCharts, storedHistory, storedLiked] = await Promise.all([
      queryItunesTopCharts().catch(() => []),
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
    ]);

    const favArtists = Array.from(
      new Set(
        [
          ...storedLiked.map((s: any) => (Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name)),
          ...storedHistory
            .filter((h: any) => !h?.skipped)
            .map((h: any) => (Array.isArray(h?.song?.artist) ? h.song.artist[0]?.name : h?.song?.artist?.name)),
        ].filter(Boolean)
      )
    ).slice(0, 3);

    if (favArtists.length > 0) {
      const personalized = await Promise.all(
        favArtists.map(a => queryItunesSongs(String(a), 5).catch(() => []))
      );
      const personalTracks = personalized.flat();
      const seen = new Set<string>();
      const merged: any[] = [];
      for (const t of [...personalTracks, ...topCharts]) {
        if (!t || !t.videoId || seen.has(t.videoId)) continue;
        seen.add(t.videoId);
        merged.push(t);
      }
      return jsonResponse({ results: merged.slice(0, 45) });
    }

    return jsonResponse({ results: topCharts });
  }

  // 2. /api/suggestions
  if (path === '/api/suggestions') {
    const q = (url.searchParams.get('q') || '').trim();
    if (!q || q.length < 2) return jsonResponse([]);
    try {
      const songs = await queryItunesSongs(q, 6);
      const suggestions = Array.from(new Set(songs.map(s => `${s.name} - ${s.artist?.name || ''}`).filter(Boolean))).slice(0, 6);
      return jsonResponse(suggestions);
    } catch {
      return jsonResponse([]);
    }
  }

  // 3. /api/search (AI-Ranked & Categorized Songs, Artists, and Albums in "All")
  if (path === '/api/search') {
    const query = (url.searchParams.get('q') || '').trim();
    if (!query) return jsonResponse([]);

    const encoded = encodeURIComponent(query);
    const [songsData, albumsData, artistsData, storedHistory, storedLiked] = await Promise.all([
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=song&limit=35`).catch(() => ({ results: [] })),
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=18`).catch(() => ({ results: [] })),
      fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=musicArtist&limit=12`).catch(() => ({ results: [] })),
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
    ]);

    let followedArtists: any[] = [];
    try {
      followedArtists = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    } catch {}

    // Build user taste affinity sets
    const likedTrackNames = new Set(storedLiked.map((s: any) => String(s?.name || '').toLowerCase()).filter(Boolean));
    const preferredArtists = new Map<string, number>();
    const skippedTracks = new Set<string>();

    for (const s of storedLiked) {
      const aName = (Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name || '').toLowerCase();
      if (aName) preferredArtists.set(aName, (preferredArtists.get(aName) || 0) + 25);
    }
    for (const f of followedArtists) {
      const aName = String(f?.name || f || '').toLowerCase();
      if (aName) preferredArtists.set(aName, (preferredArtists.get(aName) || 0) + 30);
    }
    for (const h of storedHistory) {
      const aName = (Array.isArray(h?.song?.artist) ? h.song.artist[0]?.name : h?.song?.artist?.name || '').toLowerCase();
      const tName = String(h?.song?.name || '').toLowerCase();
      if (h?.skipped) {
        if (tName) skippedTracks.add(tName);
      } else if (aName) {
        preferredArtists.set(aName, (preferredArtists.get(aName) || 0) + 18);
      }
    }

    const qLower = query.toLowerCase();

    const rawSongs = (songsData?.results || []).map(formatItunesTrack);
    const rawAlbums = (albumsData?.results || []).map((a: any) => {
      const artwork = a.artworkUrl100 || '';
      return {
        type: 'ALBUM',
        albumId: a.collectionId ? a.collectionId.toString() : Math.random().toString(),
        name: a.collectionName || 'Unknown Album',
        artist: { name: a.artistName || 'Various Artists', artistId: a.artistId?.toString() },
        thumbnails: [
          { url: artwork, width: 100, height: 100 },
          { url: artwork ? artwork.replace(/100x100bb/g, '600x600bb').replace(/100x100/g, '600x600') : '', width: 600, height: 600 },
        ],
      };
    });

    const artistArtworkMap = new Map<string, string>();
    for (const s of [...rawSongs, ...rawAlbums]) {
      const artUrl = s.thumbnails?.[1]?.url || s.thumbnails?.[0]?.url;
      if (s.artist?.artistId && artUrl && !artistArtworkMap.has(s.artist.artistId)) {
        artistArtworkMap.set(s.artist.artistId, artUrl);
      }
      if (s.artist?.name && artUrl && !artistArtworkMap.has(s.artist.name.toLowerCase())) {
        artistArtworkMap.set(s.artist.name.toLowerCase(), artUrl);
      }
    }

    const rawArtists = (artistsData?.results || []).map((art: any) => {
      const artIdStr = art.artistId ? art.artistId.toString() : '';
      const artNameLower = (art.artistName || '').toLowerCase();
      const artwork = artistArtworkMap.get(artIdStr) || artistArtworkMap.get(artNameLower) || '';
      return {
        type: 'ARTIST',
        artistId: artIdStr || art.artistName,
        name: art.artistName,
        primaryGenreName: art.primaryGenreName,
        thumbnails: artwork ? [{ url: artwork, width: 600, height: 600 }] : [],
      };
    });

    // Consult 3-Tier AI Engine to rank Songs, Artists, Albums & Category Priority according to user profile
    const topUserArtists = Array.from(preferredArtists.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(e => e[0]);

    let aiPreferredOrder: string[] = [];
    let aiCategoryOrder: ('SONG' | 'ARTIST' | 'ALBUM')[] = ['SONG', 'ARTIST', 'ALBUM'];
    let aiTierUsed: string = 'tier3-itunes';

    // Default intelligent category order before AI override
    const exactArtistHit = rawArtists.some((a: any) => String(a.name || '').toLowerCase() === qLower);
    const exactAlbumHit = rawAlbums.some((al: any) => String(al.name || '').toLowerCase() === qLower);
    if (exactArtistHit) {
      aiCategoryOrder = ['ARTIST', 'SONG', 'ALBUM'];
    } else if (exactAlbumHit) {
      aiCategoryOrder = ['ALBUM', 'SONG', 'ARTIST'];
    } else {
      aiCategoryOrder = ['SONG', 'ARTIST', 'ALBUM'];
    }

    try {
      const candidateSummary = [
        ...rawSongs.slice(0, 8).map((s: any) => `SONG: ${s.name} by ${s.artist?.name}`),
        ...rawArtists.slice(0, 4).map((a: any) => `ARTIST: ${a.name}`),
        ...rawAlbums.slice(0, 4).map((al: any) => `ALBUM: ${al.name} by ${al.artist?.name}`),
      ].join('\n');

      const rankPrompt = `You are the MusicTouch AI Search & Recommendation Ranker.
Search Query: "${query}"
User's Favorite Artists: ${topUserArtists.join(', ') || 'General Pop/Electronic/Indie'}
User's Liked Songs: ${Array.from(likedTrackNames).slice(0, 5).join(', ') || 'None yet'}

Candidates:
${candidateSummary}

Rank which category ("SONG", "ARTIST", "ALBUM") should appear in what order for this user and query, and list the top 5 item names that best match this user's taste.
Return ONLY valid JSON:
{
  "categoryOrder": ["SONG", "ARTIST", "ALBUM"],
  "topMatches": ["Exact Name 1", "Exact Name 2", "Exact Name 3"]
}`;

      const { text: aiRankText, tier } = await generateMultiTierAiText(rankPrompt, undefined);
      aiTierUsed = tier;
      if (aiRankText) {
        const parsed = extractJsonFromText(aiRankText);
        if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.categoryOrder) && parsed.categoryOrder.length === 3) {
            const validCats = parsed.categoryOrder
              .map((c: any) => String(c).toUpperCase())
              .filter((c: string) => ['SONG', 'ARTIST', 'ALBUM'].includes(c)) as ('SONG' | 'ARTIST' | 'ALBUM')[];
            if (validCats.length === 3) {
              aiCategoryOrder = validCats;
            }
          }
          if (Array.isArray(parsed.topMatches)) {
            aiPreferredOrder = parsed.topMatches.map((m: any) => String(m).toLowerCase().trim()).filter(Boolean);
          }
        }
      }
    } catch {}

    const scoreItem = (item: any, idx: number): number => {
      const nameLower = String(item.name || '').toLowerCase();
      const artistLower = String(item.artist?.name || item.name || '').toLowerCase();
      let score = Math.max(0, 50 - idx * 1.5);

      // Query match boost
      if (nameLower === qLower) score += 65;
      else if (nameLower.startsWith(qLower)) score += 35;
      else if (nameLower.includes(qLower)) score += 20;

      if (artistLower === qLower) score += 45;
      else if (artistLower.includes(qLower)) score += 20;

      // User recommendation / taste profile boost
      if (preferredArtists.has(artistLower)) {
        score += preferredArtists.get(artistLower)!;
      }
      if (likedTrackNames.has(nameLower)) {
        score += 40;
      }
      if (skippedTracks.has(nameLower)) {
        score -= 35;
      }

      // AI explicit top-match boost
      const aiIdx = aiPreferredOrder.findIndex(m => nameLower.includes(m) || m.includes(nameLower));
      if (aiIdx !== -1) {
        score += 80 - aiIdx * 12;
      }

      return Math.round(score);
    };

    const rankedSongs = rawSongs
      .map((s: any, i: number) => ({
        ...s,
        aiRankScore: scoreItem(s, i),
        aiCategoryOrder: aiCategoryOrder,
        aiTier: aiTierUsed,
      }))
      .sort((a: any, b: any) => b.aiRankScore - a.aiRankScore);

    const rankedArtists = rawArtists
      .map((a: any, i: number) => ({
        ...a,
        aiRankScore: scoreItem(a, i),
        aiCategoryOrder: aiCategoryOrder,
        aiTier: aiTierUsed,
      }))
      .sort((a: any, b: any) => b.aiRankScore - a.aiRankScore);

    const rankedAlbums = rawAlbums
      .map((al: any, i: number) => ({
        ...al,
        aiRankScore: scoreItem(al, i),
        aiCategoryOrder: aiCategoryOrder,
        aiTier: aiTierUsed,
      }))
      .sort((a: any, b: any) => b.aiRankScore - a.aiRankScore);

    const combined = [...rankedSongs, ...rankedArtists, ...rankedAlbums];
    return jsonResponse(combined);
  }

  // 4. /api/find-playable
  if (path === '/api/find-playable') {
    const q = url.searchParams.get('q') || '';
    const resolved = await resolvePlayableMediaOnDevice(q);
    return jsonResponse(resolved);
  }

  // 5. /api/ytlyrics
  if (path === '/api/ytlyrics') {
    const q = url.searchParams.get('q') || '';
    const track = url.searchParams.get('track') || '';
    const artist = url.searchParams.get('artist') || '';
    const lyrics = await queryLrcLibLyrics(track, artist, q);
    return jsonResponse({ lyrics });
  }

  // 6. /api/radio (AI-Powered Queue & Radio Generator)
  if (path === '/api/radio') {
    const track = (url.searchParams.get('track') || '').trim();
    const artist = (url.searchParams.get('artist') || '').trim();
    const seedQuery = artist && artist !== 'Unknown Artist' ? artist : track || 'Top Hits';

    const [storedHistory, storedLiked] = await Promise.all([
      StorageService.getHistory().catch(() => []),
      StorageService.getLikedSongs().catch(() => []),
    ]);

    const userFavs = Array.from(
      new Set(
        [
          ...storedLiked.slice(0, 4).map((s: any) => `${s.name} by ${s.artist?.name || ''}`),
          ...storedHistory
            .filter((h: any) => !h?.skipped)
            .slice(0, 5)
            .map((h: any) => `${h?.song?.name || ''} by ${h?.song?.artist?.name || ''}`),
        ].filter(Boolean)
      )
    );

    let aiRadioTracks: any[] = [];
    try {
      const radioPrompt = `Generate an 8-song radio queue starting from "${track || seedQuery}" by "${artist || seedQuery}", tailored to a listener who loves: ${userFavs.join('; ') || 'Modern hits'}.
Return ONLY a JSON array of strings: ["Song Name - Artist Name", ...]`;
      const { text: aiText } = await generateMultiTierAiText(radioPrompt, undefined);
      if (aiText) {
        const parsed = extractJsonFromText(aiText);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const resolved = await Promise.all(
            parsed.slice(0, 8).map(async (q: any) => {
              const qStr = typeof q === 'string' ? q : q?.title || '';
              if (!qStr) return null;
              const res = await queryItunesSongs(qStr, 1).catch(() => []);
              return res[0] || null;
            })
          );
          aiRadioTracks = resolved.filter(Boolean);
        }
      }
    } catch {}

    const artistSongs = await queryItunesSongs(seedQuery, 20).catch(() => []);
    const favArtistSeed =
      storedLiked[0]?.artist?.name ||
      storedHistory.find((h: any) => !h?.skipped)?.song?.artist?.name ||
      'Pop Hits';
    const tasteSongs = await queryItunesSongs(String(favArtistSeed), 15).catch(() => []);
    const combined = [...aiRadioTracks, ...artistSongs, ...tasteSongs];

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
      .slice(0, 4)
      .map((s: any) => `${s?.name} by ${s?.artist?.name || ''}`)
      .filter(Boolean)
      .join(', ');

    if (aiEnabled !== false) {
      const context = (Array.isArray(recentActions) ? recentActions : [])
        .slice(0, 12)
        .map((a: any) => {
          if (a?.type === 'play') return `Played: ${a.data?.name} by ${a.data?.artistName}`;
          if (a?.type === 'skip') return `Skipped (avoid similar): ${a.data?.name} by ${a.data?.artistName}`;
          return null;
        })
        .filter(Boolean)
        .join('\n');

      const currentDesc = currentTrack ? `${currentTrack.name} by ${currentTrack.artist?.name || ''}` : '';

      const { text: aiText } = await generateMultiTierAiText(
        `Recommend ONE song to queue next based on:
Current Track: ${currentDesc || 'None'}
Liked Songs: ${likedSummary || 'Modern Pop & Indie'}
Recent Activity:
${context || 'Trending modern hits'}
Reply ONLY with "Artist Name - Song Name".`,
        userAi
      );
      if (aiText) query = aiText.replace(/['"]/g, '').trim();
    }

    if (!query) {
      const seed = queue?.[0] || currentTrack || history?.[0]?.song || history?.[0] || storedLiked?.[0];
      const artistName = Array.isArray(seed?.artist) ? seed.artist[0]?.name : seed?.artist?.name;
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

  // 8. /api/ai/recommendations (3-Tier AI Recommendation Engine with 10-Track Full Mixes)
  if (path === '/api/ai/recommendations' && method === 'POST') {
    const {
      activityLog = [],
      likedSongs = [],
      followedArtists = [],
      topGenres = [],
      timeOfDay = getTimeOfDayLabel(),
      customConfig,
      customAi,
    } = bodyData;
    const userAi = customAi || customConfig;

    const storedLiked = Array.isArray(likedSongs) && likedSongs.length > 0 ? likedSongs : await StorageService.getLikedSongs();
    const storedHistory = Array.isArray(activityLog) && activityLog.length > 0 ? activityLog : await StorageService.getHistory();

    const likedList = storedLiked
      .slice(0, 6)
      .map((s: any) => `${s?.name || ''} by ${Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name || ''}`)
      .filter(Boolean);

    const listenedArtists = Array.from(
      new Set(
        [
          ...storedHistory
            .filter((a: any) => !a?.skipped)
            .map((a: any) => (Array.isArray(a?.song?.artist) ? a.song.artist[0]?.name : a?.song?.artist?.name)),
          ...(Array.isArray(followedArtists) ? followedArtists.map((f: any) => f?.name || f) : []),
          ...storedLiked.map((s: any) => (Array.isArray(s?.artist) ? s.artist[0]?.name : s?.artist?.name)),
        ].filter(Boolean)
      )
    ).slice(0, 8);

    const inferredGenres = Array.isArray(topGenres) && topGenres.length > 0 ? topGenres : ['Pop', 'Electronic', 'Indie', 'R&B'];
    const seedArtist = listenedArtists[0] || 'The Weeknd';

    const aiPrompt = `You are the MusicTouch AI Recommendation Engine.
User Profile:
- Liked Songs: ${likedList.length > 0 ? likedList.join('; ') : 'Modern Pop & Indie Favorites'}
- Top Genres: ${inferredGenres.join(', ')}
- Listened Artists: ${listenedArtists.length > 0 ? listenedArtists.join(', ') : 'Trending Global Artists'}
- Time of Day: ${timeOfDay}

Return ONLY a valid JSON array of 3 curated playlists, where each item has 8 song queries:
[
  {
    "title": "Playlist Title",
    "description": "Concise 1-sentence vibe description",
    "searchQueries": ["Song 1 - Artist 1", "Song 2 - Artist 2", "Song 3 - Artist 3", "Song 4 - Artist 4", "Song 5 - Artist 5", "Song 6 - Artist 6", "Song 7 - Artist 7", "Song 8 - Artist 8"]
  }
]`;

    const { text: aiText, tier } = await generateMultiTierAiText(aiPrompt, userAi);

    if (aiText) {
      const parsed = extractJsonFromText(aiText);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (typeof parsed[0] === 'object' && parsed[0] !== null) {
          const curatedPlaylists = await Promise.all(
            parsed.slice(0, 3).map(async (pl: any, idx: number) => {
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
              let tracks = tracksNested.filter(Boolean);
              // Ensure every Curated Mix has at least 10 tracks so replacing the queue fills it completely
              if (tracks.length < 10) {
                const supplementSeed =
                  tracks[0]?.artist?.name || listenedArtists[idx % Math.max(1, listenedArtists.length)] || seedArtist;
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
                title: String(pl.title || `${timeOfDay} Mix`),
                description: String(pl.description || `Curated for your ${timeOfDay.toLowerCase()} session.`),
                searchQueries: queries,
                tracks,
              };
            })
          );

          const allSongs = curatedPlaylists.flatMap(p => p.tracks);
          if (allSongs.length > 0) {
            return jsonResponse({
              tier,
              playlists: curatedPlaylists,
              songs: allSongs.slice(0, 10),
            });
          }
        } else if (typeof parsed[0] === 'string') {
          const resolved = await Promise.all(
            parsed.slice(0, 10).map(async (q: string) => {
              const res = await queryItunesSongs(q, 1).catch(() => []);
              return res[0] || null;
            })
          );
          const valid = resolved.filter(Boolean);
          if (valid.length > 0) {
            return jsonResponse({
              tier,
              playlists: [
                {
                  title: `${timeOfDay} Frequency`,
                  description: `Personalized tracks curated around ${seedArtist}.`,
                  searchQueries: parsed.slice(0, 10),
                  tracks: valid,
                },
              ],
              songs: valid,
            });
          }
        }
      }
    }

    // Tier 3 (Zero-Key Offline / Autonomous Apple iTunes Fallback with 10 tracks per mix)
    const fallbackSeeds = [
      {
        title: `${timeOfDay} Rotation`,
        description: `Autonomous discovery inspired by ${seedArtist}.`,
        query: String(seedArtist),
      },
      {
        title: 'High-Fidelity Essentials',
        description: 'Top-performing tracks matched to your listening cadence.',
        query: String(listenedArtists[1] || 'Daft Punk'),
      },
      {
        title: 'Deep Focus & Flow',
        description: 'Curated electronic and melodic cuts tailored to your taste.',
        query: String(listenedArtists[2] || 'Tame Impala'),
      },
    ];

    const fallbackPlaylists = await Promise.all(
      fallbackSeeds.map(async item => {
        const tracks = await queryItunesSongs(item.query, 10).catch(() => []);
        return {
          title: item.title,
          description: item.description,
          searchQueries: tracks.map((t: any) => `${t.name} - ${t.artist?.name || ''}`),
          tracks,
        };
      })
    );

    const fallbackSongs = fallbackPlaylists.flatMap(p => p.tracks);
    return jsonResponse({
      tier: 'tier3-itunes',
      playlists: fallbackPlaylists,
      songs: fallbackSongs.slice(0, 10),
    });
  }

  // 8b. /api/ai/insights (3-Tier AI Listening & Taste Insights)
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
          .map((a: any) => (Array.isArray(a?.song?.artist) ? a.song.artist[0]?.name : a?.song?.artist?.name))
          .filter(Boolean)
      )
    ).slice(0, 5);

    const insightPrompt = `Analyze this listener's MusicTouch telemetry:
- Tracks Logged: ${totalTracks}
- Completion Rate: ${completionRate}%
- Top Artists: ${topArtists.join(', ') || 'Eclectic Discovery'}
- Liked Tracks Count: ${storedLiked.length}
- Time of Day: ${timeOfDay}

Return ONLY a valid JSON object:
{
  "headline": "Short 4-6 word sonic signature title",
  "summary": "2-sentence analytical summary of listening habits and sonic preferences.",
  "recommendedQuery": "Artist or genre search query"
}`;

    const { text: aiText, tier } = await generateMultiTierAiText(insightPrompt, userAi);
    if (aiText) {
      const parsed = extractJsonFromText(aiText);
      if (parsed && typeof parsed === 'object' && parsed.headline && parsed.summary) {
        return jsonResponse({
          tier,
          headline: String(parsed.headline),
          summary: String(parsed.summary),
          recommendedQuery: String(parsed.recommendedQuery || topArtists[0] || 'Synthwave Classics'),
          completionRate,
          topArtists,
        });
      }
    }

    // Tier 3 Autonomous Fallback
    return jsonResponse({
      tier: 'tier3-itunes',
      headline: `${timeOfDay} High-Retention Listener`,
      summary:
        topArtists.length > 0
          ? `Your ${completionRate}% track completion rate centers on ${topArtists.slice(0, 3).join(', ')}. Ready for deep-cut catalog exploration.`
          : `Autonomous on-device telemetry initialized (${completionRate}% completion). Play tracks to calibrate your sonic signature.`,
      recommendedQuery: topArtists[0] || 'Indie Electronic',
      completionRate,
      topArtists,
    });
  }

  // 9. /api/ytmusic/ai-playlist
  if (path === '/api/ytmusic/ai-playlist' && method === 'POST') {
    const { prompt = '', customAi, customConfig } = bodyData;
    const userAi = customAi || customConfig;
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) return jsonResponse({ error: 'Please enter a playlist prompt' }, 400);

    const { text: aiText, tier } = await generateMultiTierAiText(
      `Create a 12-song playlist for: "${cleanPrompt}". Return ONLY a JSON array of strings ["Song Name - Artist Name", ...].`,
      userAi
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
        if (valid.length > 0) return jsonResponse({ tier, songs: valid });
      }
    }

    const fallbackSongs = await queryItunesSongs(cleanPrompt, 15).catch(() => []);
    return jsonResponse({ tier: 'tier3-itunes', songs: fallbackSongs });
  }

  // 10. /api/album/:id
  if (path.startsWith('/api/album/')) {
    const id = decodeURIComponent(path.replace('/api/album/', '').split('/')[0]);
    const title = url.searchParams.get('title') || id;
    const artist = url.searchParams.get('artist') || '';

    if (/^\d+$/.test(id)) {
      try {
        const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${id}&entity=song`);
        const albumInfo = data?.results?.find((r: any) => r.wrapperType === 'collection');
        const songs = (data?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
        if (albumInfo) {
          return jsonResponse({
            title: albumInfo.collectionName,
            name: albumInfo.collectionName,
            type: 'ALBUM',
            year: albumInfo.releaseDate ? new Date(albumInfo.releaseDate).getFullYear().toString() : '2024',
            artist: { name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() },
            thumbnails: [
              {
                url: albumInfo.artworkUrl100 ? albumInfo.artworkUrl100.replace('100x100bb', '600x600bb') : '',
                width: 600,
                height: 600,
              },
            ],
            artists: [{ name: albumInfo.artistName || 'Various Artists', artistId: albumInfo.artistId?.toString() }],
            songs,
          });
        }
      } catch {}
    }

    const fallbackSongs = await queryItunesSongs(`${title} ${artist}`.trim(), 20).catch(() => []);
    if (fallbackSongs.length > 0) {
      return jsonResponse({
        title,
        name: title,
        type: 'ALBUM',
        year: '2024',
        artist: { name: artist || fallbackSongs[0]?.artist?.name || 'Various Artists' },
        thumbnails: fallbackSongs[0]?.thumbnails || [],
        artists: [{ name: artist || fallbackSongs[0]?.artist?.name || 'Various Artists' }],
        songs: fallbackSongs,
      });
    }
    return jsonResponse({ error: 'Album not found' }, 404);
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
          const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${rawId}&entity=song&limit=50`);
          const songs = (data?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
          if (songs.length > 0) return jsonResponse(songs);
        } catch {}
      }
      const songs = await queryItunesSongs(queryName, 50).catch(() => []);
      return jsonResponse(songs);
    }

    if (subRoute === 'albums') {
      if (isNumeric) {
        try {
          const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${rawId}&entity=album&limit=40`);
          const albums = (data?.results || [])
            .filter((r: any) => r.wrapperType === 'collection')
            .map((c: any) => ({
              albumId: c.collectionId.toString(),
              title: c.collectionName,
              type: 'ALBUM',
              year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
              artists: [{ name: c.artistName, artistId: c.artistId?.toString() }],
              thumbnails: [{ url: (c.artworkUrl100 || '').replace('100x100bb', '300x300bb'), width: 300, height: 300 }],
            }));
          if (albums.length > 0) return jsonResponse(albums);
        } catch {}
      }
      const encoded = encodeURIComponent(queryName);
      const data = await fetchWithCorsFallback(`https://itunes.apple.com/search?term=${encoded}&entity=album&limit=25`).catch(() => ({
        results: [],
      }));
      const albums = (data?.results || []).map((c: any) => ({
        albumId: c.collectionId?.toString() || Math.random().toString(),
        title: c.collectionName,
        type: 'ALBUM',
        year: c.releaseDate ? new Date(c.releaseDate).getFullYear().toString() : '2024',
        artists: [{ name: c.artistName, artistId: c.artistId?.toString() }],
        thumbnails: [{ url: (c.artworkUrl100 || '').replace('100x100bb', '300x300bb'), width: 300, height: 300 }],
      }));
      return jsonResponse(albums);
    }

    // Root artist profile
    let artistName = queryName;
    let resolvedId = rawId;
    let topSongs: any[] = [];

    if (isNumeric) {
      try {
        const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${rawId}&entity=song&limit=25`);
        const artistObj = data?.results?.find((r: any) => r.wrapperType === 'artist');
        if (artistObj?.artistName) artistName = artistObj.artistName;
        if (artistObj?.artistId) resolvedId = artistObj.artistId.toString();
        topSongs = (data?.results || []).filter((r: any) => r.wrapperType === 'track').map(formatItunesTrack);
      } catch {}
    }

    if (topSongs.length === 0) {
      topSongs = await queryItunesSongs(artistName, 25).catch(() => []);
    }

    const thumb = topSongs[0]?.thumbnails?.[1]?.url || topSongs[0]?.thumbnails?.[0]?.url || '';
    return jsonResponse({
      name: artistName,
      artistId: resolvedId,
      thumbnails: thumb ? [{ url: thumb, width: 600, height: 600 }] : [],
      topSongs,
    });
  }

  // 12. /api/song/:id
  if (path.startsWith('/api/song/')) {
    const id = decodeURIComponent(path.replace('/api/song/', ''));
    if (/^\d+$/.test(id)) {
      try {
        const data = await fetchWithCorsFallback(`https://itunes.apple.com/lookup?id=${id}`);
        if (data?.results?.[0]) {
          return jsonResponse(formatItunesTrack(data.results[0]));
        }
      } catch {}
    }
    const found = await queryItunesSongs(id, 1).catch(() => []);
    if (found[0]) return jsonResponse(found[0]);
    return jsonResponse({ error: 'Song not found' }, 404);
  }

  // 13. On-Device Auth (/api/auth/*)
  if (path === '/api/auth/register' && method === 'POST') {
    const { username, pin, fullName, followedArtists } = bodyData;
    const cleanUsername = String(username || '').trim();
    const cleanPin = String(pin || '').trim();
    if (!cleanUsername || cleanUsername.length < 2) {
      return jsonResponse({ error: 'Username must be at least 2 characters.' }, 400);
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return jsonResponse({ error: 'PIN must be 4 digits.' }, 400);
    }
    const users = getLocalUsers();
    if (users.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return jsonResponse({ error: `Username @${cleanUsername} is already taken on this device.` }, 400);
    }
    const newUser = {
      username: cleanUsername,
      pin: cleanPin,
      fullName: String(fullName || '').trim(),
      followedArtists: Array.isArray(followedArtists) ? followedArtists : [],
      registrationNumber: 'MT-' + Math.floor(100000 + Math.random() * 900000),
      createdAt: Date.now(),
      sessionToken: btoa(`${cleanUsername}:${Date.now()}`),
    };
    users.push(newUser);
    saveLocalUsers(users);
    const { pin: _p, ...safeUser } = newUser;
    return jsonResponse({
      success: true,
      message: `Local account @${cleanUsername} created`,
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
      return jsonResponse({ error: 'Account not found on this device.' }, 404);
    }
    if (String(user.pin) !== cleanPin) {
      return jsonResponse({ error: 'Incorrect 4-digit PIN.' }, 401);
    }
    const { pin: _p, ...safeUser } = user;
    return jsonResponse({
      success: true,
      message: `Signed in as @${user.username}`,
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
      return jsonResponse({ success: true, message: 'Profile updated locally.', userProfile: fallbackProfile });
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
      message: 'Profile updated locally.',
      userProfile: safeUser,
    });
  }

  if (path === '/api/auth/delete' && method === 'POST') {
    const { username } = bodyData;
    const users = getLocalUsers().filter(u => u.username.toLowerCase() !== String(username || '').toLowerCase());
    saveLocalUsers(users);
    return jsonResponse({ success: true, message: 'Local account deleted.' });
  }

  // 14. On-Device Sync (/api/sync/*)
  if (path === '/api/sync/create' && method === 'POST') {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    localSyncStore.set(pin, bodyData?.data || {});
    try {
      localStorage.setItem(`sync_pin_${pin}`, JSON.stringify(bodyData?.data || {}));
    } catch {}
    return jsonResponse({ pin });
  }

  if (path === '/api/sync/fetch' && method === 'POST') {
    const pin = String(bodyData?.pin || '').trim();
    let data = localSyncStore.get(pin);
    if (!data) {
      try {
        const raw = localStorage.getItem(`sync_pin_${pin}`);
        if (raw) data = JSON.parse(raw);
      } catch {}
    }
    if (!data) return jsonResponse({ error: 'Sync code not found or expired' }, 404);
    localSyncStore.delete(pin);
    localStorage.removeItem(`sync_pin_${pin}`);
    return jsonResponse({ data });
  }

  if (path === '/api/sync/deactivate' && method === 'POST') {
    const pin = String(bodyData?.pin || '').trim();
    localSyncStore.delete(pin);
    localStorage.removeItem(`sync_pin_${pin}`);
    return jsonResponse({ success: true });
  }

  return jsonResponse({ results: [], songs: [], song: null });
}
