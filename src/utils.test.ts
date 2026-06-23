import { describe, it, expect } from 'vitest';
import { cleanSongTitle } from './utils';

describe('cleanSongTitle', () => {
  it('should return empty string if no title is provided', () => {
    expect(cleanSongTitle('')).toBe('');
    expect(cleanSongTitle(null as any)).toBe('');
    expect(cleanSongTitle(undefined as any)).toBe('');
  });

  it('should remove bracketed/parenthesized suffixes (Official Video, Audio, etc)', () => {
    expect(cleanSongTitle('Song Name (Official Video)')).toBe('Song Name');
    expect(cleanSongTitle('Another Song [Official Audio]')).toBe('Another Song');
    expect(cleanSongTitle('Track (Official Music Video)')).toBe('Track');
    expect(cleanSongTitle('Song (Visualizer)')).toBe('Song');
    expect(cleanSongTitle('Cool Song (Remaster)')).toBe('Cool Song');
    expect(cleanSongTitle('High Def (HD)')).toBe('High Def');
    expect(cleanSongTitle('HQ Track [HQ]')).toBe('HQ Track');
    expect(cleanSongTitle('Restored Audio (Restored)')).toBe('Restored Audio');
  });

  it('should remove dash-separated suffixes', () => {
    expect(cleanSongTitle('Song - Remastered 2020')).toBe('Song');
    expect(cleanSongTitle('Track - Live at MSG')).toBe('Track');
    expect(cleanSongTitle('Music - Official Video')).toBe('Music');
    expect(cleanSongTitle('Audio - Restored Version')).toBe('Audio');
    expect(cleanSongTitle('Video - HD')).toBe('Video');
  });

  it('should remove trailing standalone suffixes', () => {
    expect(cleanSongTitle('Song Remastered')).toBe('Song');
    expect(cleanSongTitle('Track Remastered 2024')).toBe('Track');
    expect(cleanSongTitle('Audio HD')).toBe('Audio');
    expect(cleanSongTitle('Video 4K')).toBe('Video');
    expect(cleanSongTitle('Classic Restored')).toBe('Classic');
  });

  it('should keep the title if all text is removed (fallback)', () => {
    expect(cleanSongTitle('(Official Video)')).toBe('(Official Video)');
  });

  it('should correctly handle normal titles without these markers', () => {
    expect(cleanSongTitle('Bohemian Rhapsody')).toBe('Bohemian Rhapsody');
    expect(cleanSongTitle('A Normal Song Title')).toBe('A Normal Song Title');
  });
});
