import sample from '../../../data/descents/sample.json';
import type { DescentFile, FullQuestion, PublicQuestion } from '../types/game';

/** Shared descent data. Later this becomes a fetch from the backend. */
const DESCENT = sample as DescentFile;

export function getDescent(): DescentFile {
  return DESCENT;
}

export function getFullQuestions(): FullQuestion[] {
  return DESCENT.questions;
}

export function getFullQuestion(questionId: string): FullQuestion {
  const question = DESCENT.questions.find((q) => q.id === questionId);
  if (!question) {
    throw new Error(`Unknown question id: ${questionId}`);
  }
  return question;
}

/** Strips grading data so UI components never see answers. */
export function toPublicQuestion(question: FullQuestion): PublicQuestion {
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
