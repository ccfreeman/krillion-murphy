import { describe, expect, it } from 'vitest';
import { normalizeAnswer } from './normalize';

describe('normalizeAnswer', () => {
  it('lowercases and strips diacritics', () => {
    expect(normalizeAnswer('Café Ñandú')).toBe('cafe nandu');
  });

  it('replaces punctuation and collapses whitespace', () => {
    expect(normalizeAnswer('  Hello,   World!  ')).toBe('hello world');
    expect(normalizeAnswer("Tommy-Shelby's")).toBe('tommy shelby s');
  });

  it('returns an empty string for blank input', () => {
    expect(normalizeAnswer('   ')).toBe('');
    expect(normalizeAnswer('')).toBe('');
  });
});
