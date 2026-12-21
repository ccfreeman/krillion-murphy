export const DEPTH_TIERS = ['surface', 'twilight', 'midnight', 'abyss', 'trench'] as const;
export type DepthTier = (typeof DEPTH_TIERS)[number];

export const INSIGHT_TIERS = ['still_water', 'faint_ripple', 'past_life_echo', 'awakened_memory'] as const;
export type InsightTier = (typeof INSIGHT_TIERS)[number];

export type GamePhase = 'intro' | 'playing' | 'eaten';
export type RoundStage = 'entering' | 'answering' | 'submitting' | 'feedback' | 'descending';

/** Client-safe question: never contains answers, aliases, or anchors. */
export interface PublicQuestion {
  id: string;
  depth: DepthTier;
  difficulty: string;
  prompt: string;
  hint: string;
}

/** Grading data: only read by the scoring service. */
export interface FullQuestion extends PublicQuestion {
  canonicalAnswer: string;
  aliases: string[];
  anchors: string[];
}

export interface DescentFile {
  descentId: string;
  questions: FullQuestion[];
}

export interface ScoreResult {
  questionId: string;
  guess: string;
  depthGainedM: number;
  insightTier: InsightTier;
  flavorText: string;
  timedOut: boolean;
  repeatedPastLifeAnswer: boolean;
}

export interface LifeRecord {
  incarnationNumber: number;
  descentId: string;
  completedAt: number;
  totalDepthM: number;
  maxDepthM: number;
  results: ScoreResult[];
}
