import { API_BASE_URL, MAX_ROUND_DEPTH_M, SCORING_LATENCY_MS } from '../config/game';
import { CREATURES } from '../data/creatures';
import type { FullQuestion, InsightTier, ScoreResult } from '../types/game';
import { normalizeAnswer } from '../utils/normalize';
import { getFullQuestion } from './descent';

/** Meters gained per anchor phrase found in a non-exact answer. */
const METERS_PER_ANCHOR = 600;
/** Partial answers can never earn a full descent; only an exact answer does. */
const PARTIAL_DEPTH_CAP_M = 1800;

/**
 * Scores one answer. With API_BASE_URL set, grading happens on the backend
 * (POST /api/games/{gameSlug}/score). Otherwise the in-browser mock scorer runs
 * against the bundled descent (offline mode).
 */
export async function scoreAnswer(
  gameSlug: string,
  questionId: string,
  guess: string,
  priorGuesses: string[],
  timedOut = false,
): Promise<ScoreResult> {
  if (API_BASE_URL) {
    return scoreRemotely(gameSlug, questionId, guess, priorGuesses, timedOut);
  }
  return scoreLocally(questionId, guess, priorGuesses, timedOut);
}

async function scoreRemotely(
  gameSlug: string,
  questionId: string,
  guess: string,
  priorGuesses: string[],
  timedOut: boolean,
): Promise<ScoreResult> {
  const response = await fetch(`${API_BASE_URL}/api/games/${encodeURIComponent(gameSlug)}/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, guess, priorGuesses, timedOut }),
  });
  if (!response.ok) {
    throw new Error(`Scoring failed: ${response.status}`);
  }
  return (await response.json()) as ScoreResult;
}

async function scoreLocally(
  questionId: string,
  guess: string,
  priorGuesses: string[],
  timedOut: boolean,
): Promise<ScoreResult> {
  await new Promise((resolve) => setTimeout(resolve, SCORING_LATENCY_MS));

  const question = getFullQuestion(questionId);
  const creature = CREATURES[question.depth];
  const normalized = normalizeAnswer(guess);

  const depthGainedM = normalized ? computeDepthGain(question, normalized) : 0;
  const insightTier = tierForDepth(depthGainedM);
  const repeatedPastLifeAnswer = normalized !== '' && priorGuesses.includes(normalized);

  return {
    questionId,
    guess,
    depthGainedM,
    insightTier,
    timedOut,
    repeatedPastLifeAnswer,
    flavorText: timedOut && depthGainedM === 0 ? creature.timeoutReaction : creature.reactions[insightTier],
  };
}

function computeDepthGain(question: FullQuestion, normalized: string): number {
  const exactTargets = [question.canonicalAnswer, ...question.aliases].map(normalizeAnswer);
  if (exactTargets.includes(normalized)) return MAX_ROUND_DEPTH_M;

  // Anchor overlap: each anchor phrase found in the guess carves out a little more depth.
  const padded = ` ${normalized} `;
  const matches = question.anchors
    .map(normalizeAnswer)
    .filter((anchor) => anchor !== '' && padded.includes(` ${anchor} `)).length;
  return Math.min(PARTIAL_DEPTH_CAP_M, matches * METERS_PER_ANCHOR);
}

function tierForDepth(depthM: number): InsightTier {
  if (depthM >= MAX_ROUND_DEPTH_M) return 'awakened_memory';
  if (depthM >= 1200) return 'past_life_echo';
  if (depthM > 0) return 'faint_ripple';
  return 'still_water';
}
