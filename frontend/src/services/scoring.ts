import { MAX_ROUND_DEPTH_M, SCORING_LATENCY_MS } from '../config/game';
import { CREATURES } from '../data/creatures';
import type { FullQuestion, InsightTier, ScoreResult } from '../types/game';
import { normalizeAnswer } from '../utils/normalize';
import { getFullQuestion } from './descent';

/** Meters gained per anchor phrase found in a non-exact answer. */
const METERS_PER_ANCHOR = 600;
/** Partial answers can never earn a full descent; only an exact answer does. */
const PARTIAL_DEPTH_CAP_M = 1800;

/**
 * Mock scorer. Runs entirely in the browser for the POC.
 *
 * TODO(backend): replace the body with
 *   fetch(`${API_BASE_URL}/api/score`, { method: 'POST', body: JSON.stringify({ questionId, guess, timedOut }) })
 * Prior-life guesses will then be matched server-side, keyed by user/session.
 */
export async function scoreAnswer(
  questionId: string,
  guess: string,
  priorGuesses: string[],
  timedOut = false,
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
