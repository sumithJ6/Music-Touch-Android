import { describe, it, expect } from 'vitest';
import { getArtistName } from './utils';

describe('getArtistName', () => {
  it('handles falsy inputs', () => {
    expect(getArtistName(null)).toBe('Unknown Artist');
    expect(getArtistName(undefined)).toBe('Unknown Artist');
    expect(getArtistName('')).toBe('Unknown Artist');
  });

  it('handles string inputs', () => {
    expect(getArtistName('Taylor Swift')).toBe('Taylor Swift');
  });

  it('handles array inputs', () => {
    // Empty array
    expect(getArtistName([])).toBe('Unknown Artist');

    // Array of strings
    expect(getArtistName(['Taylor Swift', 'Ed Sheeran'])).toBe('Taylor Swift,Ed Sheeran');

    // Array of objects with name property
    expect(getArtistName([{ name: 'Taylor Swift' }, { name: 'Ed Sheeran' }])).toBe('Taylor Swift,Ed Sheeran');

    // Mixed arrays with some invalid elements
    expect(getArtistName([
      { name: 'Taylor Swift' },
      null,
      undefined,
      '',
      'Ed Sheeran',
      { otherProp: 'value' } // object without name
    ])).toBe('Taylor Swift,Ed Sheeran');

    // Array of completely invalid elements
    expect(getArtistName([null, undefined, '', { otherProp: 'value' }])).toBe('Unknown Artist');
  });

  it('handles single object inputs', () => {
    expect(getArtistName({ name: 'Taylor Swift' })).toBe('Taylor Swift');
    expect(getArtistName({ otherProp: 'value' })).toBe('Unknown Artist');
  });

  it('handles unexpected types', () => {
    expect(getArtistName(123)).toBe('Unknown Artist');
    expect(getArtistName(true)).toBe('Unknown Artist');
  });
});
