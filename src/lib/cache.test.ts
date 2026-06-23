import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as cache from './cache';
import localforage from 'localforage';

// Mock localforage
vi.mock('localforage', () => {
  const mockStore = new Map<string, any>();

  return {
    default: {
      createInstance: vi.fn(() => ({
        setItem: vi.fn(async (key: string, value: any) => {
          mockStore.set(key, value);
          return value;
        }),
        getItem: vi.fn(async (key: string) => {
          return mockStore.get(key) || null;
        }),
        removeItem: vi.fn(async (key: string) => {
          mockStore.delete(key);
        }),
        keys: vi.fn(async () => {
          return Array.from(mockStore.keys());
        }),
        // Clear mock store for testing purposes
        _clearStore: () => mockStore.clear()
      }))
    }
  };
});

describe('Audio Cache', () => {
  const mockVideoId = 'test-video-id';
  const mockBlob = new Blob(['test audio content'], { type: 'audio/mp3' });
  let audioStoreMock: any;

  beforeEach(() => {
    // Get the mocked instance to reset it before each test
    // localforage.createInstance returns an object that our mock returns
    // In our implementation, the cache store is created once at module load time
    // We can reset the internal store of the mock using our custom _clearStore method
    vi.clearAllMocks();

    // The createInstance is called once at module import time.
    // We can get the instance returned from the mock.
    audioStoreMock = (localforage.createInstance as any)();
    if (audioStoreMock._clearStore) {
        audioStoreMock._clearStore();
    }
  });

  describe('cacheAudio', () => {
    it('should save an audio blob with the correct videoId', async () => {
      await cache.cacheAudio(mockVideoId, mockBlob);

      // Since our mock instance tracks items in a Map, we can check getItem
      // Or we could check if setItem was called with correct args if we exposed it properly
      const storedItem = await audioStoreMock.getItem(mockVideoId);
      expect(storedItem).toBe(mockBlob);
    });
  });

  describe('getCachedAudio', () => {
    it('should return the cached audio blob if it exists', async () => {
      await cache.cacheAudio(mockVideoId, mockBlob);

      const result = await cache.getCachedAudio(mockVideoId);
      expect(result).toBe(mockBlob);
    });

    it('should return null if the audio is not cached', async () => {
      const result = await cache.getCachedAudio('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('removeCachedAudio', () => {
    it('should remove the cached audio blob', async () => {
      await cache.cacheAudio(mockVideoId, mockBlob);

      let cached = await cache.getCachedAudio(mockVideoId);
      expect(cached).not.toBeNull();

      await cache.removeCachedAudio(mockVideoId);

      cached = await cache.getCachedAudio(mockVideoId);
      expect(cached).toBeNull();
    });
  });

  describe('isAudioCached', () => {
    it('should return true if the audio is cached', async () => {
      await cache.cacheAudio(mockVideoId, mockBlob);

      const result = await cache.isAudioCached(mockVideoId);
      expect(result).toBe(true);
    });

    it('should return false if the audio is not cached', async () => {
      const result = await cache.isAudioCached('non-existent-id');
      expect(result).toBe(false);
    });
  });

  describe('getCachedVideoIds', () => {
    it('should return an array of cached video IDs', async () => {
      await cache.cacheAudio('id1', mockBlob);
      await cache.cacheAudio('id2', mockBlob);

      const ids = await cache.getCachedVideoIds();

      expect(ids).toHaveLength(2);
      expect(ids).toContain('id1');
      expect(ids).toContain('id2');
    });

    it('should return an empty array if nothing is cached', async () => {
      const ids = await cache.getCachedVideoIds();

      expect(ids).toHaveLength(0);
      expect(Array.isArray(ids)).toBe(true);
    });
  });
});
