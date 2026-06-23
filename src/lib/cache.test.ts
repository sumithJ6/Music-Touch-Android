import { describe, it, expect, vi, beforeEach } from 'vitest';

// 1. Create variables for the spies inside the same scope we use vi.mock
// However, since vi.mock is hoisted, we can't cleanly share variables this way.
// Instead, we can mock localforage and then import it and mock its methods directly.

vi.mock('localforage', () => ({
  default: {
    createInstance: vi.fn(),
  },
}));

import localforage from 'localforage';
import * as cache from './cache'; // this will trigger createInstance, but we can re-evaluate or use the instance

// We need to make createInstance return our mock object, but since the import
// happens before we can set the mock return value (due to hoisting),
// let's do this:

describe('cache.ts', () => {
  let storeMock: any;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();

    storeMock = {
      setItem: vi.fn(),
      getItem: vi.fn(),
      removeItem: vi.fn(),
      keys: vi.fn(),
    };

    vi.mocked(localforage.createInstance).mockReturnValue(storeMock);
  });

  describe('operations', () => {
    // We import cache inside the test or beforeEach after setting the mock return value
    it('should call audioStore.removeItem with the correct videoId', async () => {
        // dynamic import ensures it runs after we setup the mock return value
        const cacheModule = await import('./cache');
        const videoId = 'test-video-id';
        await cacheModule.removeCachedAudio(videoId);

        expect(storeMock.removeItem).toHaveBeenCalledTimes(1);
        expect(storeMock.removeItem).toHaveBeenCalledWith(videoId);
    });

    it('should propagate errors from audioStore.removeItem', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-error-id';
        const testError = new Error('Removal failed');
        storeMock.removeItem.mockRejectedValueOnce(testError);

        await expect(cacheModule.removeCachedAudio(videoId)).rejects.toThrow('Removal failed');

        expect(storeMock.removeItem).toHaveBeenCalledTimes(1);
        expect(storeMock.removeItem).toHaveBeenCalledWith(videoId);
    });

    it('should call audioStore.getItem and return the blob', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-video-id';
        const mockBlob = new Blob(['test']);
        storeMock.getItem.mockResolvedValueOnce(mockBlob);

        const result = await cacheModule.getCachedAudio(videoId);

        expect(storeMock.getItem).toHaveBeenCalledTimes(1);
        expect(storeMock.getItem).toHaveBeenCalledWith(videoId);
        expect(result).toBe(mockBlob);
    });

    it('should return null if the audio is not found', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-missing-id';
        storeMock.getItem.mockResolvedValueOnce(null);

        const result = await cacheModule.getCachedAudio(videoId);

        expect(storeMock.getItem).toHaveBeenCalledTimes(1);
        expect(storeMock.getItem).toHaveBeenCalledWith(videoId);
        expect(result).toBeNull();
    });

    it('should return true if videoId is in keys', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-video-id';
        storeMock.keys.mockResolvedValueOnce(['other-id', videoId]);

        const result = await cacheModule.isAudioCached(videoId);

        expect(storeMock.keys).toHaveBeenCalledTimes(1);
        expect(result).toBe(true);
    });

    it('should return false if videoId is not in keys', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-video-id';
        storeMock.keys.mockResolvedValueOnce(['other-id']);

        const result = await cacheModule.isAudioCached(videoId);

        expect(storeMock.keys).toHaveBeenCalledTimes(1);
        expect(result).toBe(false);
    });

    it('should call audioStore.setItem with videoId and blob', async () => {
        const cacheModule = await import('./cache');
        const videoId = 'test-video-id';
        const mockBlob = new Blob(['test']);

        await cacheModule.cacheAudio(videoId, mockBlob);

        expect(storeMock.setItem).toHaveBeenCalledTimes(1);
        expect(storeMock.setItem).toHaveBeenCalledWith(videoId, mockBlob);
    });

    it('should return the list of cached video IDs', async () => {
        const cacheModule = await import('./cache');
        const mockKeys = ['id1', 'id2'];
        storeMock.keys.mockResolvedValueOnce(mockKeys);

        const result = await cacheModule.getCachedVideoIds();

        expect(storeMock.keys).toHaveBeenCalledTimes(1);
        expect(result).toEqual(mockKeys);
    });
  });
});
