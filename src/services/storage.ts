import localforage from 'localforage';
import { YTSong, YTPlaylist, ActivityLogItem } from '../types';

export interface ByokConfig {
  youtubeApiKey?: string;
  invidiousUrl?: string;
  customServerUrl?: string;
}

export type AiProviderType = 'nvidia' | 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom';

export interface UserAiConfig {
  provider: AiProviderType;
  apiKey: string;
  model?: string;
  customEndpoint?: string;
}

const store = localforage.createInstance({
  name: 'MusicTouchDB',
  storeName: 'musictouch_store',
  description: 'Autonomous on-device storage for MusicTouch collections and playback state',
  driver: [localforage.INDEXEDDB, localforage.WEBSQL, localforage.LOCALSTORAGE],
});

const KEYS = {
  PLAYLISTS: 'music_playlists',
  LIKED_SONGS: 'likedSongs',
  HISTORY: 'music_history',
  QUEUE: 'music_queue',
  LAST_TRACK: 'last_played_track',
  LAST_POSITION: 'last_playback_position',
  BYOK_CONFIG: 'byok_config',
  AI_CONFIG: 'userAiConfig',
  MIGRATED_V1: 'idb_migrated_v1',
};

export function normalizeTrack(raw: any): any | null {
  if (!raw || typeof raw !== 'object') return null;
  const base = raw.song && typeof raw.song === 'object' ? { ...raw.song, ...raw } : raw;

  const artistStr =
    typeof base.artist === 'string'
      ? base.artist
      : Array.isArray(base.artist)
      ? base.artist[0]?.name || 'Unknown Artist'
      : base.artist?.name || base.artistName || 'Unknown Artist';

  const artistIdStr =
    typeof base.artistId === 'string'
      ? base.artistId
      : typeof base.artist === 'object' && base.artist && !Array.isArray(base.artist)
      ? String(base.artist.artistId || '')
      : '';

  const albumStr =
    typeof base.album === 'string'
      ? base.album
      : base.album?.name || base.collectionName || 'Single';

  const albumIdStr =
    typeof base.albumId === 'string'
      ? base.albumId
      : typeof base.album === 'object' && base.album
      ? String(base.album.browseId || base.album.albumId || '')
      : String(base.collectionId || '');

  const artworkStr =
    typeof base.artworkUrl === 'string' && base.artworkUrl
      ? base.artworkUrl
      : base.thumbnails?.[1]?.url ||
        base.thumbnails?.[0]?.url ||
        base.artworkUrl100 ||
        'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300&auto=format&fit=crop&q=80';

  const titleStr =
    typeof base.title === 'string' && base.title
      ? base.title
      : typeof base.name === 'string' && base.name
      ? base.name
      : base.trackName || 'Unknown Track';

  const idStr = String(
    base.id || base.videoId || base.trackId || `${titleStr}-${artistStr}`.replace(/\s+/g, '-').toLowerCase()
  );

  const durationNum =
    typeof base.duration === 'number' && !isNaN(base.duration) && base.duration > 0
      ? base.duration
      : typeof base.totalDuration === 'number' && !isNaN(base.totalDuration) && base.totalDuration > 0
      ? base.totalDuration
      : 180;

  return {
    ...base,
    id: idStr,
    videoId: String(base.videoId || idStr),
    title: titleStr,
    name: titleStr,
    artist: String(artistStr || 'Unknown Artist'),
    artistId: artistIdStr || undefined,
    album: String(albumStr || 'Single'),
    albumId: albumIdStr || undefined,
    artworkUrl: artworkStr,
    previewUrl: base.previewUrl || undefined,
    duration: durationNum,
    playedDuration:
      typeof base.playedDuration === 'number' && !isNaN(base.playedDuration)
        ? base.playedDuration
        : undefined,
    totalDuration:
      typeof base.totalDuration === 'number' && !isNaN(base.totalDuration) && base.totalDuration > 0
        ? base.totalDuration
        : durationNum,
  };
}

export function normalizePlaylist(raw: any): any | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawTracks = Array.isArray(raw.tracks)
    ? raw.tracks
    : Array.isArray(raw.songs)
    ? raw.songs
    : [];
  const tracks = rawTracks.map(normalizeTrack).filter(Boolean);
  return {
    ...raw,
    id: String(raw.id || Math.random().toString(36).slice(2)),
    name: String(raw.name || raw.title || 'Untitled Mix'),
    description: String(raw.description || ''),
    tracks,
    createdAt: raw.createdAt || Date.now(),
  };
}

let migrationPromise: Promise<void> | null = null;

export const StorageService = {
  async migrateFromLocalStorage(): Promise<void> {
    if (migrationPromise) return migrationPromise;

    migrationPromise = (async () => {
      try {
        const alreadyMigrated = await store.getItem<boolean>(KEYS.MIGRATED_V1);

        const migrateJsonKey = async <T>(lsKey: string, idbKey: string, removeAfter: boolean) => {
          try {
            const raw = localStorage.getItem(lsKey);
            if (raw !== null) {
              const parsed = JSON.parse(raw) as T;
              const existing = await store.getItem<T>(idbKey);
              if (existing === null || existing === undefined || (Array.isArray(existing) && existing.length === 0)) {
                await store.setItem(idbKey, parsed);
              }
              if (removeAfter) {
                localStorage.removeItem(lsKey);
              }
            }
          } catch {}
        };

        await Promise.all([
          migrateJsonKey<YTPlaylist[]>('music_playlists', KEYS.PLAYLISTS, true),
          migrateJsonKey<YTSong[]>('likedSongs', KEYS.LIKED_SONGS, true),
          migrateJsonKey<ActivityLogItem[]>('music_history', KEYS.HISTORY, true),
          migrateJsonKey<YTSong[]>('music_queue', KEYS.QUEUE, true),
          migrateJsonKey<YTSong>('last_played_track', KEYS.LAST_TRACK, false),
          migrateJsonKey<UserAiConfig>('userAiConfig', KEYS.AI_CONFIG, false),
        ]);

        const rawPos = localStorage.getItem('last_playback_position');
        if (rawPos !== null) {
          const numPos = parseFloat(rawPos);
          if (!isNaN(numPos) && numPos >= 0) {
            const existingPos = await store.getItem<number>(KEYS.LAST_POSITION);
            if (existingPos === null || existingPos === undefined) {
              await store.setItem(KEYS.LAST_POSITION, numPos);
            }
          }
        }

        if (!alreadyMigrated) {
          await store.setItem(KEYS.MIGRATED_V1, true);
        }
      } catch {}
    })();

    return migrationPromise;
  },

  async getPlaylists(): Promise<any[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<any[]>(KEYS.PLAYLISTS);
      return Array.isArray(data) ? data.map(normalizePlaylist).filter(Boolean) : [];
    } catch {
      return [];
    }
  },

  async setPlaylists(playlists: any[]): Promise<void> {
    try {
      const clean = Array.isArray(playlists) ? playlists.map(normalizePlaylist).filter(Boolean) : [];
      await store.setItem(KEYS.PLAYLISTS, clean);
      localStorage.removeItem('music_playlists');
    } catch {}
  },

  async getLikedSongs(): Promise<any[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<any[]>(KEYS.LIKED_SONGS);
      return Array.isArray(data) ? data.map(normalizeTrack).filter(Boolean) : [];
    } catch {
      return [];
    }
  },

  async setLikedSongs(songs: any[]): Promise<void> {
    try {
      const clean = Array.isArray(songs) ? songs.map(normalizeTrack).filter(Boolean) : [];
      await store.setItem(KEYS.LIKED_SONGS, clean);
      localStorage.removeItem('likedSongs');
    } catch {}
  },

  async getHistory(): Promise<any[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<any[]>(KEYS.HISTORY);
      return Array.isArray(data) ? data.map(normalizeTrack).filter(Boolean) : [];
    } catch {
      return [];
    }
  },

  async setHistory(history: any[]): Promise<void> {
    try {
      const clean = Array.isArray(history) ? history.map(normalizeTrack).filter(Boolean) : [];
      await store.setItem(KEYS.HISTORY, clean);
      localStorage.removeItem('music_history');
    } catch {}
  },

  async getQueue(): Promise<any[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<any[]>(KEYS.QUEUE);
      return Array.isArray(data) ? data.map(normalizeTrack).filter(Boolean) : [];
    } catch {
      return [];
    }
  },

  async setQueue(queue: any[]): Promise<void> {
    try {
      const clean = Array.isArray(queue) ? queue.map(normalizeTrack).filter(Boolean) : [];
      await store.setItem(KEYS.QUEUE, clean);
      localStorage.removeItem('music_queue');
    } catch {}
  },

  async getLastTrack(): Promise<any | null> {
    await this.migrateFromLocalStorage();
    try {
      const idbTrack = await store.getItem<any>(KEYS.LAST_TRACK);
      if (idbTrack && (idbTrack.id || idbTrack.videoId || idbTrack.title || idbTrack.name)) {
        return normalizeTrack(idbTrack);
      }
      const lsRaw = localStorage.getItem('last_played_track');
      return lsRaw ? normalizeTrack(JSON.parse(lsRaw)) : null;
    } catch {
      return null;
    }
  },

  async setLastTrack(track: any | null): Promise<void> {
    try {
      const clean = track ? normalizeTrack(track) : null;
      if (clean) {
        await store.setItem(KEYS.LAST_TRACK, clean);
        try {
          localStorage.setItem('last_played_track', JSON.stringify(clean));
        } catch {}
      } else {
        await store.removeItem(KEYS.LAST_TRACK);
        localStorage.removeItem('last_played_track');
      }
    } catch {}
  },

  async getLastPosition(): Promise<number> {
    await this.migrateFromLocalStorage();
    try {
      const idbPos = await store.getItem<number>(KEYS.LAST_POSITION);
      if (typeof idbPos === 'number' && !isNaN(idbPos) && idbPos >= 0) {
        return idbPos;
      }
      const lsPos = parseFloat(localStorage.getItem('last_playback_position') || '0');
      return !isNaN(lsPos) && lsPos >= 0 ? lsPos : 0;
    } catch {
      return 0;
    }
  },

  async setLastPosition(position: number): Promise<void> {
    const safePos = typeof position === 'number' && !isNaN(position) && position >= 0 ? position : 0;
    try {
      await store.setItem(KEYS.LAST_POSITION, safePos);
      try {
        localStorage.setItem('last_playback_position', safePos.toString());
      } catch {}
    } catch {}
  },

  getByokConfigSync(): ByokConfig {
    try {
      const raw = localStorage.getItem(KEYS.BYOK_CONFIG);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async setByokConfig(config: ByokConfig): Promise<void> {
    try {
      localStorage.setItem(KEYS.BYOK_CONFIG, JSON.stringify(config));
      await store.setItem(KEYS.BYOK_CONFIG, config);
    } catch {}
  },

  getUserAiConfigSync(): UserAiConfig | null {
    try {
      const raw = localStorage.getItem(KEYS.AI_CONFIG);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.apiKey ? parsed : null;
    } catch {
      return null;
    }
  },

  async getUserAiConfig(): Promise<UserAiConfig | null> {
    await this.migrateFromLocalStorage();
    try {
      const idbCfg = await store.getItem<UserAiConfig>(KEYS.AI_CONFIG);
      if (idbCfg && idbCfg.apiKey) return idbCfg;
      return this.getUserAiConfigSync();
    } catch {
      return this.getUserAiConfigSync();
    }
  },

  async setUserAiConfig(config: UserAiConfig | null): Promise<void> {
    try {
      if (config && config.apiKey?.trim()) {
        localStorage.setItem(KEYS.AI_CONFIG, JSON.stringify(config));
        await store.setItem(KEYS.AI_CONFIG, config);
      } else {
        localStorage.removeItem(KEYS.AI_CONFIG);
        await store.removeItem(KEYS.AI_CONFIG);
      }
    } catch {}
  },
};

export async function hydrateStorage(): Promise<{
  likedSongs: any[];
  playlists: any[];
  history: any[];
  queue: any[];
  lastTrack: any | null;
  lastPosition: number;
}> {
  const [likedSongs, playlists, history, queue, lastTrack, lastPosition] = await Promise.all([
    StorageService.getLikedSongs(),
    StorageService.getPlaylists(),
    StorageService.getHistory(),
    StorageService.getQueue(),
    StorageService.getLastTrack(),
    StorageService.getLastPosition(),
  ]);
  return { likedSongs, playlists, history, queue, lastTrack, lastPosition };
}

export async function saveStorageItem(
  key: 'likedSongs' | 'playlists' | 'history' | 'queue' | 'lastTrack' | 'lastPosition',
  value: any
): Promise<void> {
  switch (key) {
    case 'likedSongs':
      await StorageService.setLikedSongs(value);
      break;
    case 'playlists':
      await StorageService.setPlaylists(value);
      break;
    case 'history':
      await StorageService.setHistory(value);
      break;
    case 'queue':
      await StorageService.setQueue(value);
      break;
    case 'lastTrack':
      await StorageService.setLastTrack(value);
      break;
    case 'lastPosition':
      await StorageService.setLastPosition(value);
      break;
  }
}

export function saveExitPlaybackSnapshot(
  track: any | null,
  position: number,
  queue: any[]
): void {
  try {
    const cleanTrack = track ? normalizeTrack(track) : null;
    if (cleanTrack) {
      localStorage.setItem('last_played_track', JSON.stringify(cleanTrack));
      StorageService.setLastTrack(cleanTrack);
    }
    const safePos = typeof position === 'number' && !isNaN(position) && position >= 0 ? position : 0;
    localStorage.setItem('last_playback_position', String(safePos));
    StorageService.setLastPosition(safePos);
    if (Array.isArray(queue)) {
      StorageService.setQueue(queue);
    }
  } catch {}
}

export function getExitPlaybackSnapshot(): {
  lastTrack: any | null;
  lastPosition: number;
} {
  try {
    const rawTrack = localStorage.getItem('last_played_track');
    const lastTrack = rawTrack ? normalizeTrack(JSON.parse(rawTrack)) : null;
    const rawPos = localStorage.getItem('last_playback_position');
    const lastPosition = rawPos ? parseFloat(rawPos) || 0 : 0;
    return { lastTrack, lastPosition };
  } catch {
    return { lastTrack: null, lastPosition: 0 };
  }
}

export async function clearAllAppStorage(): Promise<void> {
  try {
    await store.clear();
    localStorage.removeItem('music_playlists');
    localStorage.removeItem('likedSongs');
    localStorage.removeItem('music_history');
    localStorage.removeItem('music_queue');
    localStorage.removeItem('last_played_track');
    localStorage.removeItem('last_playback_position');
    localStorage.removeItem('musictouch_user_session_v1');
  } catch {}
}
