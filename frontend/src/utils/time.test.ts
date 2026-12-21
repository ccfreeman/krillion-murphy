import { describe, expect, it } from 'vitest';
import { formatMMSS } from './time';

describe('formatMMSS', () => {
  it('formats zero as 00:00', () => {
    expect(formatMMSS(0)).toBe('00:00');
  });

  it('rounds partial seconds up so the timer never shows 00:00 early', () => {
    expect(formatMMSS(1)).toBe('00:01');
    expect(formatMMSS(1500)).toBe('00:02');
  });

  it('formats minutes and seconds', () => {
    expect(formatMMSS(61_000)).toBe('01:01');
  });

  it('clamps negative values to 00:00', () => {
    expect(formatMMSS(-5000)).toBe('00:00');
  });
});
