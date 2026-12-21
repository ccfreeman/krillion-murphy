import { CYCLE_DURATION_MS, STORAGE_KEY } from '../config/game';
import { normalizeAnswer } from '../utils/normalize';

export interface StoredState {
  /** Number of completed incarnations. The next life is this + 1. */
  incarnationCount: number;
  /** Timestamp when the next incarnation unlocks, or null if none is pending. */
  nextReincarnationAt: number | null;
  /** Deepest descent (in meters) reached per descent id. */
  bestDepthByDescent: Record<string, number>;
  /** Normalized guesses from prior lives, keyed by question id. */
  pastAnswersByQuestion: Record<string, string[]>;
}

const DEFAULT_STATE: StoredState = {
  incarnationCount: 0,
  nextReincarnationAt: null,
  bestDepthByDescent: {},
  pastAnswersByQuestion: {},
};

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    return sanitizeState(JSON.parse(raw));
  } catch {
    return DEFAULT_STATE;
  }
}

/** Keeps only well-typed fields so corrupted or hand-edited storage cannot crash the app. */
function sanitizeState(value: unknown): StoredState {
  if (!isRecord(value)) return DEFAULT_STATE;
  return {
    incarnationCount:
      isFiniteNumber(value.incarnationCount) && value.incarnationCount >= 0
        ? Math.floor(value.incarnationCount)
        : DEFAULT_STATE.incarnationCount,
    nextReincarnationAt: isFiniteNumber(value.nextReincarnationAt) ? value.nextReincarnationAt : null,
    bestDepthByDescent: pickRecord(value.bestDepthByDescent, isFiniteNumber),
    pastAnswersByQuestion: pickRecord(value.pastAnswersByQuestion, isStringArray),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function pickRecord<T>(value: unknown, isValue: (entry: unknown) => entry is T): Record<string, T> {
  if (!isRecord(value)) return {};
  const picked: Record<string, T> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isValue(entry)) picked[key] = entry;
  }
  return picked;
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode, quota); the game still runs without persistence.
  }
}

export interface CompleteLifeInput {
  descentId: string;
  totalDepthM: number;
  /** Raw guess text per question id from the life that just ended. */
  guessesByQuestion: Record<string, string>;
  now: number;
}

/** Pure: returns the state after a life ends. Records deepest descent and past answers. */
export function completeLife(state: StoredState, input: CompleteLifeInput): StoredState {
  const previousBest = state.bestDepthByDescent[input.descentId] ?? 0;

  const pastAnswersByQuestion = { ...state.pastAnswersByQuestion };
  for (const [questionId, guess] of Object.entries(input.guessesByQuestion)) {
    const normalized = normalizeAnswer(guess);
    if (!normalized) continue;
    const existing = pastAnswersByQuestion[questionId] ?? [];
    if (!existing.includes(normalized)) {
      pastAnswersByQuestion[questionId] = [...existing, normalized];
    }
  }

  return {
    incarnationCount: state.incarnationCount + 1,
    nextReincarnationAt: input.now + CYCLE_DURATION_MS,
    bestDepthByDescent: {
      ...state.bestDepthByDescent,
      [input.descentId]: Math.max(previousBest, input.totalDepthM),
    },
    pastAnswersByQuestion,
  };
}
