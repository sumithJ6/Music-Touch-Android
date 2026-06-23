import { describe, it, expect, vi, beforeEach } from 'vitest';
import localforage from 'localforage';
import {
  cacheAudio,
  getCachedAudio,
  removeCachedAudio,
  isAudioCached,
  getCachedVideoIds
} from './cache';

// Mock localforage
vi.mock('localforage', () => {
  const mockStore = {
    setItem: vi.fn(),
    getItem: vi.fn(),
    removeItem: vi.fn(),
    keys: vi.fn(),
  };

  return {
    default: {
      createInstance: vi.fn(() => mockStore),
    },
  };
});

describe('cacheAudio', () => {
  const mockStore = localforage.createInstance({ name: 'mock' });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('cacheAudio', () => {
    it('should store the audio blob with the given videoId', async () => {
      const mockVideoId = 'test-video-id';
      const mockBlob = new Blob(['audio data'], { type: 'audio/mpeg' });

      await cacheAudio(mockVideoId, mockBlob);

      // Verify setItem was called correctly on the mock store
      expect(mockStore.setItem).toHaveBeenCalledTimes(1);
      expect(mockStore.setItem).toHaveBeenCalledWith(mockVideoId, mockBlob);
    });
  });

  describe('getCachedAudio', () => {
    it('should retrieve the audio blob for a given videoId', async () => {
      const mockVideoId = 'test-video-id';
      const mockBlob = new Blob(['audio data'], { type: 'audio/mpeg' });

      // Setup mock to return the blob
      vi.mocked(mockStore.getItem).mockResolvedValueOnce(mockBlob);

      const result = await getCachedAudio(mockVideoId);

      expect(mockStore.getItem).toHaveBeenCalledTimes(1);
      expect(mockStore.getItem).toHaveBeenCalledWith(mockVideoId);
      expect(result).toBe(mockBlob);
    });

    it('should return null if the audio blob is not found', async () => {
      const mockVideoId = 'missing-video-id';

      // Setup mock to return null
      vi.mocked(mockStore.getItem).mockResolvedValueOnce(null);

      const result = await getCachedAudio(mockVideoId);

      expect(mockStore.getItem).toHaveBeenCalledTimes(1);
      expect(mockStore.getItem).toHaveBeenCalledWith(mockVideoId);
      expect(result).toBeNull();
    });
  });

  describe('removeCachedAudio', () => {
    it('should remove the audio blob for a given videoId', async () => {
      const mockVideoId = 'test-video-id';

      await removeCachedAudio(mockVideoId);

      expect(mockStore.removeItem).toHaveBeenCalledTimes(1);
      expect(mockStore.removeItem).toHaveBeenCalledWith(mockVideoId);
    });
  });

  describe('isAudioCached', () => {
    it('should return true if the videoId is in the cache keys', async () => {
      const mockVideoId = 'cached-video-id';

      // Mock keys returning an array that includes the target ID
      vi.mocked(mockStore.keys).mockResolvedValueOnce(['other-id', mockVideoId]);

      const result = await isAudioCached(mockVideoId);

      expect(mockStore.keys).toHaveBeenCalledTimes(1);
      expect(result).toBe(true);
    });

    it('should return false if the videoId is not in the cache keys', async () => {
      const mockVideoId = 'missing-video-id';

      // Mock keys returning an array without the target ID
      vi.mocked(mockStore.keys).mockResolvedValueOnce(['other-id-1', 'other-id-2']);

      const result = await isAudioCached(mockVideoId);

      expect(mockStore.keys).toHaveBeenCalledTimes(1);
      expect(result).toBe(false);
    });
  });

  describe('getCachedVideoIds', () => {
    it('should return all keys from the cache', async () => {
      const expectedKeys = ['video-1', 'video-2', 'video-3'];

      // Mock keys returning the array of keys
      vi.mocked(mockStore.keys).mockResolvedValueOnce(expectedKeys);

      const result = await getCachedVideoIds();

      expect(mockStore.keys).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expectedKeys);
    });
  });
});
