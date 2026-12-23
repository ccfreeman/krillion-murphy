import { API_BASE_URL } from '../config/game';
import sample from '../../../data/descents/sample.json';
import type { DescentFile, FullQuestion, PublicQuestion } from '../types/game';

/** Bundled descent. Used for grading in offline mode and as the fallback when no API is configured. */
const DESCENT = sample as DescentFile;

export interface TodayDescent {
  descentId: string;
  questions: PublicQuestion[];
}

export function getDescent(): DescentFile {
  return DESCENT;
}

/**
 * Loads today's public questions for a game. Uses the backend when API_BASE_URL is set,
 * otherwise the bundled sample descent.
 */
export async function fetchTodayDescent(gameSlug: string): Promise<TodayDescent> {
  if (!API_BASE_URL) {
    return { descentId: DESCENT.descentId, questions: getPublicQuestions() };
  }
  const response = await fetch(`${API_BASE_URL}/api/games/${encodeURIComponent(gameSlug)}/descent/today`);
  if (!response.ok) {
    throw new Error(`Failed to load descent for ${gameSlug}: ${response.status}`);
  }
  return (await response.json()) as TodayDescent;
}

export function getFullQuestion(questionId: string): FullQuestion {
  const question = DESCENT.questions.find((q) => q.id === questionId);
  if (!question) {
    throw new Error(`Unknown question id: ${questionId}`);
  }
  return question;
}

/** Strips grading data so UI components never see answers. */
function toPublicQuestion(question: FullQuestion): PublicQuestion {
  return {
    id: question.id,
    depth: question.depth,
    difficulty: question.difficulty,
    prompt: question.prompt,
    hint: question.hint,
  };
}

export function getPublicQuestions(): PublicQuestion[] {
  return DESCENT.questions.map(toPublicQuestion);
}
