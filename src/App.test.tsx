import { render } from '@testing-library/react';
import App from './App';
import { describe, it, expect, beforeEach } from 'vitest';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('handles invalid JSON in localStorage for musicHistory gracefully', () => {
    // Set invalid JSON in localStorage to trigger the JSON.parse error
    localStorage.setItem('musicHistory', '{invalid-json]');

    // Render the App component
    // If it fails to catch the error, render will throw and the test will fail
    expect(() => render(<App />)).not.toThrow();
  });
});
