import { MAX_ROUND_SCORE, SCORING_LATENCY_MS } from '../config/game';
import { CREATURES } from '../data/creatures';
import type { FullQuestion, InsightTier, ScoreResult } from '../types/game';
import { normalizeAnswer } from '../utils/normalize';
import { getFullQuestion } from './descent';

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

  const score = normalized ? computeScore(question, normalized) : 0;
  const insightTier = tierForScore(score);
  const repeatedPastLifeAnswer = normalized !== '' && priorGuesses.includes(normalized);

  return {
    questionId,
    guess,
    score,
    insightTier,
    timedOut,
    repeatedPastLifeAnswer,
    flavorText: timedOut && score === 0 ? creature.timeoutReaction : creature.reactions[insightTier],
  };
}

function computeScore(question: FullQuestion, normalized: string): number {
  const exactTargets = [question.canonicalAnswer, ...question.aliases].map(normalizeAnswer);
  if (exactTargets.includes(normalized)) return MAX_ROUND_SCORE;

  // Anchor overlap: each anchor phrase found in the guess is worth partial insight.
  const padded = ` ${normalized} `;
  const matches = question.anchors
    .map(normalizeAnswer)
    .filter((anchor) => anchor !== '' && padded.includes(` ${anchor} `)).length;
  return Math.min(90, matches * 30);
}

function tierForScore(score: number): InsightTier {
  if (score >= MAX_ROUND_SCORE) return 'awakened_memory';
  if (score >= 60) return 'past_life_echo';
  if (score > 0) return 'faint_ripple';
  return 'still_water';
}