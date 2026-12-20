/** Length of one incarnation cycle. 5 minutes for POC testing; swap to daily UTC rollover later. */
export const CYCLE_DURATION_MS = 5 * 60 * 1000;

/** Seconds allowed to answer each creature's question. */
export const ROUND_DURATION_SECONDS = 20;

/** Max insight points for a single question. */
export const MAX_ROUND_SCORE = 100;

/** Simulated latency for the mock scorer so loading states get exercised. */
export const SCORING_LATENCY_MS = 200;

/** Backend base URL for the future Cloud Run scoring service. Empty = same origin. */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

export const STORAGE_KEY = 'krillion-murphy:v1';

export const ECHO_MESSAGE =
  'You have said that before; you retain memory of your previous Krillion Murphy lives, but not of your true self.';
