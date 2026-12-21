import { useEffect, useRef, useState } from 'react';
import { ROUND_DURATION_SECONDS } from '../config/game';
import type { CreatureConfig } from '../data/creatures';
import type { PublicQuestion, RoundStage } from '../types/game';

interface Props {
  question: PublicQuestion;
  creature: CreatureConfig;
  stage: Extract<RoundStage, 'entering' | 'answering' | 'submitting'>;
  /** Draft text to restore, e.g. after a failed submission. */
  initialDraft?: string;
  /** Inline message shown above the answer row, e.g. after a failed submission. */
  errorMessage?: string;
  onSubmit: (guess: string, timedOut: boolean) => void;
}

const ROUND_MS = ROUND_DURATION_SECONDS * 1000;

/**
 * The round UI: one compact pixel panel holding the prompt, answer input, countdown dial,
 * and DIVE button. Auto-submits the draft when time runs out.
 */
export function QuestionOverlay({ question, creature, stage, initialDraft = '', errorMessage, onSubmit }: Props) {
  const [draft, setDraft] = useState(initialDraft);
  const [showHint, setShowHint] = useState(false);
  // Set when the question becomes answerable, so the 20-second clock starts with the card.
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(ROUND_MS);

  const firedRef = useRef(false);
  const draftRef = useRef(initialDraft);
  const onSubmitRef = useRef(onSubmit);
  const inputRef = useRef<HTMLInputElement>(null);

  // Only focus the answer box automatically on fine-pointer (mouse) devices so touch
  // keyboards stay closed until the player taps the input.
  useEffect(() => {
    if (stage !== 'answering') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    inputRef.current?.focus();
  }, [stage]);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  });

  useEffect(() => {
    if (stage === 'answering') setDeadline(Date.now() + ROUND_MS);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'answering' || deadline === null) return;
    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (left === 0 && !firedRef.current) {
        firedRef.current = true;
        onSubmitRef.current(draftRef.current.trim(), true);
      }
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [stage, deadline]);

  const submit = () => {
    if (firedRef.current || stage !== 'answering' || !draft.trim()) return;
    firedRef.current = true;
    onSubmit(draft.trim(), false);
  };

  const editable = stage === 'answering';
  const isEntering = stage === 'entering';
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const percentLeft = (remainingMs / ROUND_MS) * 100;

  return (
    <div className="shrink-0 flex w-full flex-col items-center px-2.5 pb-2.5 sm:px-6 sm:pb-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        aria-hidden={isEntering}
        className={`pixel-box flex w-full max-w-[680px] flex-col p-2.5 transition-all duration-500 ease-out sm:p-4 ${
          isEntering ? 'pointer-events-none translate-y-3 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="font-pixel flex items-center justify-between gap-3 text-[8px] tracking-wide">
          <span className="text-cyan-200/70">{creature.name}</span>
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="text-rose-300/80 underline-offset-4 hover:underline"
          >
            {showHint ? 'HIDE' : 'HINT'}
          </button>
        </div>
        <p className="mt-1.5 text-lg leading-snug text-slate-100 sm:mt-2 sm:text-2xl">{question.prompt}</p>
        {showHint && <p className="mt-1.5 text-sm text-cyan-200/70 sm:text-base">{question.hint}</p>}

        <div className="mt-2.5 flex items-center gap-2 border-t border-cyan-500/25 pt-2.5 sm:mt-3 sm:gap-3 sm:pt-3">
          <div
            className={`font-pixel flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 bg-slate-950 text-[10px] sm:h-11 sm:w-11 sm:border-4 sm:text-xs ${
              secondsLeft <= 5 ? 'border-rose-400 text-rose-300' : 'border-cyan-300 text-cyan-300'
            } shadow-[0_0_14px_rgba(103,232,249,0.6)]`}
            aria-label={`${secondsLeft} seconds remaining`}
          >
            {secondsLeft}
          </div>
          <input
            type="text"
            value={draft}
            disabled={!editable}
            onChange={(event) => {
              draftRef.current = event.target.value;
              setDraft(event.target.value);
            }}
            placeholder="type one answer..."
            aria-label="Your answer"
            autoComplete="off"
            spellCheck={false}
            ref={inputRef}
            className="min-w-0 flex-1 border-2 border-cyan-400/70 bg-slate-950 px-2.5 py-1 text-base text-cyan-50 outline-none placeholder:text-cyan-200/35 focus:border-cyan-200 disabled:opacity-60 sm:px-3 sm:py-1.5 sm:text-xl"
          />
          <button
            type="submit"
            disabled={!editable || !draft.trim()}
            className="font-pixel shrink-0 border-2 bg-rose-500 px-3 py-1.5 text-[10px] tracking-wider text-slate-950 transition border-rose-300 hover:bg-rose-400 disabled:opacity-40 sm:border-4 sm:px-4 sm:py-2 sm:text-xs"
          >
            {stage === 'submitting' ? '...' : 'DIVE'}
          </button>
        </div>
        {errorMessage && (
          <p role="alert" className="mt-2 text-base text-rose-300">
            {errorMessage}
          </p>
        )}
        <div className="mt-2 h-1 w-full overflow-hidden bg-slate-800">
          <div
            className="h-full w-full origin-left bg-cyan-300 transition-transform duration-100 linear will-change-transform"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, percentLeft / 100))})` }}
          />
        </div>
      </form>
    </div>
  );
}
