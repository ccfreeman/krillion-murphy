import { afterEach, describe, expect, it, vi } from 'vitest';
import { CYCLE_DURATION_MS, STORAGE_KEY } from '../config/game';
import { completeLife, loadState, type StoredState } from './persistence';

const EMPTY_STATE: StoredState = {
  incarnationCount: 0,
  nextReincarnationAt: null,
  bestDepthByDescent: {},
  pastAnswersByQuestion: {},
};

function stubStorage(raw: string | null) {
  vi.stubGlobal('localStorage', { getItem: (key: string) => (key === STORAGE_KEY ? raw : null) });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('completeLife', () => {
  it('advances the incarnation and schedules the next cycle', () => {
    const next = completeLife(EMPTY_STATE, {
      descentId: 'd1',
      totalDepthM: 500,
      guessesByQuestion: {},
      now: 1_000,
    });
    expect(next.incarnationCount).toBe(1);
    expect(next.nextReincarnationAt).toBe(1_000 + CYCLE_DURATION_MS);
  });

  it('keeps the deepest descent per descent id', () => {
    const base = { ...EMPTY_STATE, bestDepthByDescent: { d1: 1000 } };
    const shallower = completeLife(base, { descentId: 'd1', totalDepthM: 500, guessesByQuestion: {}, now: 0 });
    const deeper = completeLife(base, { descentId: 'd1', totalDepthM: 2000, guessesByQuestion: {}, now: 0 });
    expect(shallower.bestDepthByDescent.d1).toBe(1000);
    expect(deeper.bestDepthByDescent.d1).toBe(2000);
  });

  it('records normalized, deduplicated past answers and skips blank ones', () => {
    const next = completeLife(EMPTY_STATE, {
      descentId: 'd1',
      totalDepthM: 0,
      guessesByQuestion: { q1: 'Cork!', q2: '   ' },
      now: 0,
    });
    expect(next.pastAnswersByQuestion).toEqual({ q1: ['cork'] });

    const again = completeLife(next, {
      descentId: 'd1',
      totalDepthM: 0,
      guessesByQuestion: { q1: 'cork' },
      now: 0,
    });
    expect(again.pastAnswersByQuestion.q1).toEqual(['cork']);
  });
});

describe('loadState', () => {
  it('returns defaults when nothing is stored', () => {
    stubStorage(null);
    expect(loadState()).toEqual(EMPTY_STATE);
  });

  it('falls back to defaults for unparseable JSON', () => {
    stubStorage('{not json');
    expect(loadState()).toEqual(EMPTY_STATE);
  });

  it('drops mistyped fields and keeps valid ones', () => {
    stubStorage(
      JSON.stringify({
        incarnationCount: 'x',
        nextReincarnationAt: 42,
        bestDepthByDescent: { a: 'no', b: 5 },
        pastAnswersByQuestion: { q1: ['ok', 3] },
      }),
    );
    expect(loadState()).toEqual({
      incarnationCount: 0,
      nextReincarnationAt: 42,
      bestDepthByDescent: { b: 5 },
      pastAnswersByQuestion: {},
    });
  });

  it('falls back to defaults when the stored value is not an object', () => {
    stubStorage('[1, 2, 3]');
    expect(loadState()).toEqual(EMPTY_STATE);
  });
});
