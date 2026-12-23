import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CreatureEmblem } from './components/CreatureEmblem';
import { InsightFeedback } from './components/InsightFeedback';
import { KrillSprite } from './components/KrillSprite';
import { OceanBackdrop, WHALE_STOP } from './components/OceanBackdrop';
import { OceanHud } from './components/OceanHud';
import { QuestionOverlay } from './components/QuestionOverlay';
import { StartScreen } from './components/StartScreen';
import { WhaleApproach } from './components/WhaleApproach';
import { WhaleEnding } from './components/WhaleEnding';
import { CREATURE_ENTRANCE_MS, CREATURE_EXIT_MS, DEFAULT_GAME_SLUG, MAX_ROUND_DEPTH_M } from './config/game';
import { CREATURES } from './data/creatures';
import { useNow } from './hooks/useNow';
import { useVisualViewport } from './hooks/useVisualViewport';
import { fetchTodayDescent, type TodayDescent } from './services/descent';
import { completeLife, loadState, saveState, type StoredState } from './services/persistence';
import { scoreAnswer } from './services/scoring';
import type { GamePhase, LifeRecord, RoundStage, ScoreResult } from './types/game';
import { DEPTH_TIERS } from './types/game';
import { assertNever } from './utils/exhaustive';

const DEPTH_BANDS = DEPTH_TIERS.length;

export function App() {
  const viewport = useVisualViewport();
  const keyboardOpen = viewport?.keyboardOpen ?? false;
  const [store, setStore] = useState<StoredState>(loadState);
  const now = useNow(store.nextReincarnationAt);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [roundIndex, setRoundIndex] = useState(0);
  const [stage, setStage] = useState<RoundStage>('answering');
  const [results, setResults] = useState<ScoreResult[]>([]);
  const [lastLife, setLastLife] = useState<LifeRecord | null>(null);
  // The depth the krill has actually sunk to. Only advances when the player clicks DESCEND.
  const [visualDepthM, setVisualDepthM] = useState(0);
  // Retry state after a failed submission: the draft to restore and the overlay remount key.
  const [failedDraft, setFailedDraft] = useState('');
  const [overlayAttempt, setOverlayAttempt] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Today's descent is fetched from the backend on mount (or read from the bundled sample offline).
  const [descent, setDescent] = useState<TodayDescent | null>(null);
  const [descentError, setDescentError] = useState<string | null>(null);
  const [descentAttempt, setDescentAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setDescentError(null);
    fetchTodayDescent(DEFAULT_GAME_SLUG)
      .then((loaded) => {
        if (!cancelled) setDescent(loaded);
      })
      .catch(() => {
        if (!cancelled) setDescentError('The waters are too murky to read. Try again.');
      });
    return () => {
      cancelled = true;
    };
  }, [descentAttempt]);

  const DESCENT_ID = descent?.descentId ?? '';
  const QUESTIONS = descent?.questions ?? [];
  const LAST_INDEX = QUESTIONS.length - 1;
  const MAX_LIFE_DEPTH_M = QUESTIONS.length * MAX_ROUND_DEPTH_M;

  // Vertical center of the open-water slot above the bottom card, measured relative to <main>.
  const mainRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageCenterY, setStageCenterY] = useState<number | null>(null);

  useLayoutEffect(() => {
    const main = mainRef.current;
    const stage = stageRef.current;
    if (!main || !stage) return;
    const measure = () => {
      const m = main.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      setStageCenterY(s.top - m.top + s.height / 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // A creature swims in first; only then does its question card appear and the timer start.
  useEffect(() => {
    if (stage !== 'entering') return;
    const id = setTimeout(() => setStage('answering'), CREATURE_ENTRANCE_MS);
    return () => clearTimeout(id);
  }, [stage]);

  // After the krill sinks, the old creature has exited: bring in the next one, or end the life.
  // The handler is read through a ref so the timer depends only on `stage` and is not restarted by re-renders.
  const advanceAfterExitRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    advanceAfterExitRef.current = () => {
      if (roundIndex < LAST_INDEX) {
        setRoundIndex((index) => index + 1);
        setStage('entering');
      } else {
        finishLife();
      }
    };
  });
  useEffect(() => {
    if (stage !== 'descending') return;
    const id = setTimeout(() => advanceAfterExitRef.current(), CREATURE_EXIT_MS);
    return () => clearTimeout(id);
  }, [stage]);

  const cooldownEndsAt = store.nextReincarnationAt;
  const bestDepth = store.bestDepthByDescent[DESCENT_ID] ?? null;
  const incarnationNumber = store.incarnationCount + 1;

  const runningDepthM = results.reduce((sum, r) => sum + r.depthGainedM, 0);

  // Camera stop: 0 at the surface intro, the visual depth while playing, the whale at the end.
  // The camera sinks in proportion to the meters earned, so better answers reach darker water.
  const cameraStop =
    phase === 'playing'
      ? 1 + (visualDepthM / MAX_LIFE_DEPTH_M) * (DEPTH_BANDS - 1)
      : phase === 'eaten'
        ? WHALE_STOP
        : 0;
  // The creature shown in the stage row: one per depth tier, none on the surface or at the whale.
  const activeTier = phase === 'playing' ? DEPTH_TIERS[roundIndex] : null;

  const startDescent = () => {
    if (!descent) return;
    setResults([]);
    setFailedDraft('');
    setSubmitError(null);
    setRoundIndex(0);
    setVisualDepthM(0);
    setStage('entering');
    setPhase('playing');
  };

  const handleSubmit = async (guess: string, timedOut: boolean) => {
    const question = QUESTIONS[roundIndex];
    setStage('submitting');
    setSubmitError(null);
    try {
      const prior = store.pastAnswersByQuestion[question.id] ?? [];
      const result = await scoreAnswer(DEFAULT_GAME_SLUG, question.id, guess, prior, timedOut);
      setResults((previous) => [...previous, result]);
      setStage('feedback');
    } catch {
      // Remount the overlay with the draft restored so the player can retry.
      setFailedDraft(guess);
      setSubmitError('The currents scattered your words. Try again.');
      setOverlayAttempt((count) => count + 1);
      setStage('answering');
    }
  };

  // DESCEND: the krill sinks to the new depth while the current creature exits.
  // The next creature (or the whale) follows once the exit finishes.
  const handleDescend = () => {
    setVisualDepthM(runningDepthM);
    setStage('descending');
  };

  const finishLife = () => {
    const finishedAt = Date.now();
    const guessesByQuestion = Object.fromEntries(results.map((r) => [r.questionId, r.guess]));
    const nextState = completeLife(store, {
      descentId: DESCENT_ID,
      totalDepthM: runningDepthM,
      guessesByQuestion,
      now: finishedAt,
    });
    saveState(nextState);
    setStore(nextState);
    setLastLife({
      incarnationNumber: nextState.incarnationCount,
      descentId: DESCENT_ID,
      completedAt: finishedAt,
      totalDepthM: runningDepthM,
      maxDepthM: MAX_LIFE_DEPTH_M,
      results,
    });
    setPhase('eaten');
  };

  return (
    <main
      ref={mainRef}
      className="scanlines fixed inset-0 overflow-hidden overscroll-none text-slate-100"
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { height: '100dvh' }}
    >
      <OceanBackdrop stop={cameraStop} />
      {phase === 'eaten' && <WhaleApproach centerY={stageCenterY} />}
      <div className="relative z-10 flex h-full flex-col">
        <OceanHud
          depthM={visualDepthM}
          promptNumber={phase === 'playing' ? roundIndex + 1 : 0}
          totalPrompts={QUESTIONS.length}
          collapsed={keyboardOpen}
        />
        <div
          ref={stageRef}
          className="relative min-h-0 flex-1"
          onPointerDown={() => {
            // Tapping the open ocean while typing dismisses the on-screen keyboard.
            if (keyboardOpen && document.activeElement instanceof HTMLElement) document.activeElement.blur();
          }}
        />
        {renderPhase()}
      </div>
      {/* Characters ride a zero-height track whose top glides to the open-water center as cards change. */}
      <div
        className="pointer-events-none absolute inset-x-0 z-10 h-0 transition-[top] duration-500 ease-in-out"
        style={{ top: stageCenterY ?? '50%' }}
      >
        <KrillSprite engulfed={phase === 'eaten'} />
        {activeTier && (
          <div key={activeTier} className="absolute right-[10%] top-1/2 -translate-y-1/2 sm:right-[16%]">
            <div className={stage === 'descending' ? 'anim-creature-exit' : 'anim-creature-enter'}>
              <div className="anim-bob">
                <CreatureEmblem depth={activeTier} className="h-24 w-24 sm:h-36 sm:w-36" />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );

  function renderPhase() {
    switch (phase) {
      case 'intro':
        if (!descent) {
          return (
            <div className="shrink-0 flex w-full flex-col items-center gap-3 px-3 pb-5 text-center text-sm text-slate-200 sm:px-6 sm:pb-8">
              {descentError ? (
                <>
                  <p>{descentError}</p>
                  <button
                    type="button"
                    className="rounded border border-slate-400 px-4 py-2"
                    onClick={() => setDescentAttempt((count) => count + 1)}
                  >
                    Try again
                  </button>
                </>
              ) : (
                <p>Gathering the currents...</p>
              )}
            </div>
          );
        }
        return (
          <div className="shrink-0 flex w-full justify-center px-3 pb-5 sm:px-6 sm:pb-8">
            <StartScreen
              incarnationNumber={incarnationNumber}
              bestDepthM={bestDepth}
              cooldownEndsAt={cooldownEndsAt}
              now={now}
              onDescend={startDescent}
            />
          </div>
        );
      case 'playing':
        return renderRound();
      case 'eaten':
        if (!lastLife) return null;
        return (
          <div className="shrink-0 flex w-full justify-center px-3 pb-5 sm:px-6 sm:pb-8">
            <WhaleEnding
              life={lastLife}
              bestDepthM={bestDepth}
              cooldownEndsAt={cooldownEndsAt}
              now={now}
              onReincarnate={() => setPhase('intro')}
            />
          </div>
        );
      default:
        return assertNever(phase);
    }
  }

  function renderRound() {
    const question = QUESTIONS[roundIndex];
    const creature = CREATURES[DEPTH_TIERS[roundIndex]];
    switch (stage) {
      case 'descending':
        // The bottom card is cleared while the krill sinks and the old creature exits.
        return null;
      case 'entering':
      case 'answering':
      case 'submitting':
        return (
          <QuestionOverlay
            key={`${question.id}-${overlayAttempt}`}
            question={question}
            creature={creature}
            stage={stage}
            initialDraft={failedDraft}
            errorMessage={submitError ?? undefined}
            onSubmit={handleSubmit}
          />
        );
      case 'feedback': {
        const result = results[results.length - 1];
        return (
          <div className="shrink-0 flex w-full justify-center px-3 pb-5 sm:px-6 sm:pb-8">
            <InsightFeedback
              result={result}
              creature={creature}
              onDescend={handleDescend}
            />
          </div>
        );
      }
      default:
        return assertNever(stage);
    }
  }
}
