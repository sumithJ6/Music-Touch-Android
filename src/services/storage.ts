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
  description: 'Autonomous on-device IndexedDB storage for MusicTouch collections and playback state',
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

let migrationPromise: Promise<void> | null = null;

export const StorageService = {
  /**
   * Transparently migrates large collections from localStorage into IndexedDB on startup,
   * then cleans up bulky localStorage keys to prevent 5MB QuotaExceededError crashes on Android WebViews.
   */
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
          } catch (e) {
            console.warn(`Migration warning for ${lsKey}:`, e);
          }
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
      } catch (err) {
        console.warn('IndexedDB migration error:', err);
      }
    })();

    return migrationPromise;
  },

  async getPlaylists(): Promise<YTPlaylist[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<YTPlaylist[]>(KEYS.PLAYLISTS);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async setPlaylists(playlists: YTPlaylist[]): Promise<void> {
    try {
      await store.setItem(KEYS.PLAYLISTS, playlists);
      localStorage.removeItem('music_playlists');
    } catch (e) {
      console.warn('Failed to save playlists to IndexedDB:', e);
    }
  },

  async getLikedSongs(): Promise<YTSong[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<YTSong[]>(KEYS.LIKED_SONGS);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async setLikedSongs(songs: YTSong[]): Promise<void> {
    try {
      await store.setItem(KEYS.LIKED_SONGS, songs);
      localStorage.removeItem('likedSongs');
    } catch (e) {
      console.warn('Failed to save liked songs to IndexedDB:', e);
    }
  },

  async getHistory(): Promise<ActivityLogItem[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<ActivityLogItem[]>(KEYS.HISTORY);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async setHistory(history: ActivityLogItem[]): Promise<void> {
    try {
      await store.setItem(KEYS.HISTORY, history);
      localStorage.removeItem('music_history');
    } catch (e) {
      console.warn('Failed to save history to IndexedDB:', e);
    }
  },

  async getQueue(): Promise<YTSong[]> {
    await this.migrateFromLocalStorage();
    try {
      const data = await store.getItem<YTSong[]>(KEYS.QUEUE);
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async setQueue(queue: YTSong[]): Promise<void> {
    try {
      await store.setItem(KEYS.QUEUE, queue);
      localStorage.removeItem('music_queue');
    } catch (e) {
      console.warn('Failed to save queue to IndexedDB:', e);
    }
  },

  async getLastTrack(): Promise<YTSong | null> {
    await this.migrateFromLocalStorage();
    try {
      const idbTrack = await store.getItem<YTSong>(KEYS.LAST_TRACK);
      if (idbTrack && (idbTrack.videoId || idbTrack.name)) return idbTrack;
      const lsRaw = localStorage.getItem('last_played_track');
      return lsRaw ? JSON.parse(lsRaw) : null;
    } catch {
      return null;
    }
  },

  async setLastTrack(track: YTSong | null): Promise<void> {
    try {
      if (track) {
        await store.setItem(KEYS.LAST_TRACK, track);
        try {
          localStorage.setItem('last_played_track', JSON.stringify(track));
        } catch {}
      } else {
        await store.removeItem(KEYS.LAST_TRACK);
        localStorage.removeItem('last_played_track');
      }
    } catch (e) {
      console.warn('Failed to save last track:', e);
    }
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
