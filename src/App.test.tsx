import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getInitialQueue } from './App';

describe('getInitialQueue', () => {
  beforeEach(() => {
    // Clear localStorage mock before each test
    localStorage.clear();
    // Restore any mocked functions to their original implementation
    vi.restoreAllMocks();
  });

  it('returns an empty array when localStorage is empty', () => {
    expect(getInitialQueue()).toEqual([]);
  });

  it('returns parsed array when localStorage contains valid JSON', () => {
    const mockSongs = [{ id: '1', title: 'Song 1' }, { id: '2', title: 'Song 2' }];
    localStorage.setItem('musicQueue', JSON.stringify(mockSongs));

    expect(getInitialQueue()).toEqual(mockSongs);
  });

  it('returns an empty array and handles errors when localStorage contains invalid JSON', () => {
    // Spy on console.error to avoid cluttering test output, if it was logging (not currently logging but good practice)
    localStorage.setItem('musicQueue', 'invalid json {');

    // This should fall into the catch block and return []
    expect(getInitialQueue()).toEqual([]);
  });

  it('returns an empty array when localStorage.getItem throws an error', () => {
    // Sometimes accessing localStorage itself can throw (e.g., SecurityError in sandboxed iframes)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Access denied');
    });

    expect(getInitialQueue()).toEqual([]);
  });
});
