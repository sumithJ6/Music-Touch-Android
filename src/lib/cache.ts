import localforage from 'localforage';

// Initialize a specific store for audio blobs
const audioStore = localforage.createInstance({
  name: 'music-player',
  storeName: 'audio_cache'
});

export const cacheAudio = async (videoId: string, blob: Blob) => {
  await audioStore.setItem(videoId, blob);
};

export const getCachedAudio = async (videoId: string): Promise<Blob | null> => {
  return await audioStore.getItem<Blob>(videoId);
};

export const removeCachedAudio = async (videoId: string) => {
  await audioStore.removeItem(videoId);
};

export const isAudioCached = async (videoId: string): Promise<boolean> => {
  const keys = await audioStore.keys();
  return keys.includes(videoId);
};

export const getCachedVideoIds = async (): Promise<string[]> => {
  return await audioStore.keys();
};

export const clearAudioCache = async (): Promise<void> => {
  await audioStore.clear();
};
