const DEFAULT_CYCLE_DURATION_MS = 5 * 1000;

/**
 * Length of one incarnation cycle in ms. Override per environment with VITE_CYCLE_DURATION_MS.
 * Defaults to 5 seconds for POC testing; swap to daily UTC rollover later.
 */
export const CYCLE_DURATION_MS = parsePositiveNumber(
  import.meta.env.VITE_CYCLE_DURATION_MS,
  DEFAULT_CYCLE_DURATION_MS,
);

function parsePositiveNumber(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return raw && Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Time for a creature to swim in before its question card appears. Matches the entrance animation. */
export const CREATURE_ENTRANCE_MS = 1200;

/** Time for the departing creature to glide off to the right while the krill sinks. */
export const CREATURE_EXIT_MS = 850;

/** Seconds allowed to answer each creature's question. */
export const ROUND_DURATION_SECONDS = 20;

/** Max meters a single correct answer can descend. */
export const MAX_ROUND_DEPTH_M = 2000;

/** Simulated latency for the mock scorer so loading states get exercised. */
export const SCORING_LATENCY_MS = 200;

/**
 * Backend base URL for the Cloud Run API. Empty = offline mode: the bundled descent and
 * the in-browser mock scorer are used instead.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

/** Game the frontend plays. Must match a slug in backend/games/. */
export const DEFAULT_GAME_SLUG = 'krillion-murphy';

export const STORAGE_KEY = 'krillion-murphy:v1';

export const ECHO_MESSAGE =
  'You have said that before. You access memories of your previous lives, but not yet of your true self.';
