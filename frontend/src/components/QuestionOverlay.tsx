import { useEffect, useRef, useState } from 'react';
import { ROUND_DURATION_SECONDS } from '../config/game';
import type { CreatureConfig } from '../data/creatures';
import type { PublicQuestion, RoundStage } from '../types/game';

interface Props {
  question: PublicQuestion;
  creature: CreatureConfig;
  promptNumber: number;
  totalPrompts: number;
  stage: Extract<RoundStage, 'answering' | 'submitting'>;
  onSubmit: (guess: string, timedOut: boolean) => void;
}

const ROUND_MS = ROUND_DURATION_SECONDS * 1000;

/**
 * The round UI: a floating prompt box over the ocean and a pinned bottom dock with the
 * countdown dial, answer input, and DIVE button. Auto-submits the draft when time runs out.
 */
export function QuestionOverlay({ question, creature, promptNumber, totalPrompts, stage, onSubmit }: Props) {
  const [draft, setDraft] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [deadline] = useState(() => Date.now() + ROUND_MS);
  const [remainingMs, setRemainingMs] = useState(ROUND_MS);

  const firedRef = useRef(false);
  const draftRef = useRef(draft);
  const onSubmitRef = useRef(onSubmit);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  });

  useEffect(() => {
    if (stage !== 'answering') return;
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
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const percentLeft = (remainingMs / ROUND_MS) * 100;

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-end gap-3 px-3 pb-3 pt-[37dvh] sm:block sm:p-0">
      <section className="pixel-box w-full sm:absolute sm:left-1/2 sm:top-[16vh] sm:z-10 sm:w-[min(92vw,640px)] sm:-translate-x-1/2 p-3.5 sm:p-5">
        <div className="font-pixel flex items-center justify-between text-[8px] tracking-wide text-rose-300">
          <span>
            PROMPT {promptNumber} OF {totalPrompts}
          </span>
          <span className="text-cyan-200/70">{creature.name}</span>
        </div>
        <p className="mt-2 text-lg italic text-white/70">{creature.greeting}</p>
        <p className="mt-3 text-xl leading-snug text-slate-100 sm:mt-4 sm:text-3xl">{question.prompt}</p>
        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="mt-3 text-base tracking-wide text-cyan-200/70 underline-offset-4 hover:underline"
        >
          {showHint ? question.hint : 'Show a hint'}
        </button>
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="pixel-box flex w-full max-w-[820px] flex-col gap-2 p-3 sm:absolute sm:bottom-0 sm:left-0 sm:right-0 sm:z-10 sm:mx-auto sm:mb-4 sm:w-[min(96vw,820px)] sm:max-w-none"
      >
        <div className="flex items-center gap-3">
          <div
            className={`font-pixel flex h-11 w-11 shrink-0 sm:h-14 sm:w-14 items-center justify-center rounded-full border-4 bg-slate-950 text-sm ${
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
            autoFocus
            className="min-w-0 flex-1 border-2 border-cyan-400/70 bg-slate-950 px-3 py-2 text-xl sm:px-4 sm:text-2xl text-cyan-50 outline-none placeholder:text-cyan-200/35 focus:border-cyan-200 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!editable || !draft.trim()}
            className="font-pixel shrink-0 border-4 border-rose-300 bg-rose-500 px-3.5 py-2.5 sm:px-5 sm:py-3 text-xs tracking-wider text-slate-950 transition hover:bg-rose-400 disabled:opacity-40"
          >
            {stage === 'submitting' ? '...' : 'DIVE'}
          </button>
        </div>
        <div className="h-1 w-full bg-slate-800">
          <div className="h-full bg-cyan-300 transition-[width] duration-100" style={{ width: `${percentLeft}%` }} />
        </div>
      </form>
    </div>
  );
}
