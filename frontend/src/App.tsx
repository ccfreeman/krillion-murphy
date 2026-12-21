import { useState } from 'react';
import { InsightFeedback } from './components/InsightFeedback';
import { KrillSprite } from './components/KrillSprite';
import { OceanBackdrop, WHALE_STOP } from './components/OceanBackdrop';
import { OceanHud } from './components/OceanHud';
import { QuestionOverlay } from './components/QuestionOverlay';
import { StartScreen } from './components/StartScreen';
import { WhaleEnding } from './components/WhaleEnding';
import { MAX_ROUND_SCORE } from './config/game';
import { CREATURES } from './data/creatures';
import { CreatureEmblem } from './components/CreatureEmblem';
import { useNow } from './hooks/useNow';
import { useVisualViewport } from './hooks/useVisualViewport';
import { getDescent, getPublicQuestions } from './services/descent';
import { completeLife, loadState, saveState, type StoredState } from './services/persistence';
import { scoreAnswer } from './services/scoring';
import type { GamePhase, LifeRecord, RoundStage, ScoreResult } from './types/game';
import { DEPTH_TIERS } from './types/game';
import { assertNever } from './utils/exhaustive';

const DESCENT_ID = getDescent().descentId;
const QUESTIONS = getPublicQuestions();
const LAST_INDEX = QUESTIONS.length - 1;
const MAX_LIFE_SCORE = QUESTIONS.length * MAX_ROUND_SCORE;

export function App() {
  const now = useNow(1000);
  const viewport = useVisualViewport();
  const [store, setStore] = useState<StoredState>(loadState);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [roundIndex, setRoundIndex] = useState(0);
  const [stage, setStage] = useState<RoundStage>('answering');
  const [results, setResults] = useState<ScoreResult[]>([]);
  const [lastLife, setLastLife] = useState<LifeRecord | null>(null);

  const cooldownEndsAt = store.nextReincarnationAt;
  const bestScore = store.bestScoreByDescent[DESCENT_ID] ?? null;
  const incarnationNumber = store.incarnationCount + 1;

  const runningScore = results.reduce((sum, r) => sum + r.score, 0);

  // Camera stop: 0 at the surface intro, the current prompt's depth while playing, the whale at the end.
  const cameraStop = phase === 'playing' ? roundIndex + 1 : phase === 'eaten' ? WHALE_STOP : 0;
  // The creature shown in the stage row: one per depth tier, none on the surface or at the whale.
  const activeTier = cameraStop >= 1 && cameraStop <= DEPTH_TIERS.length ? DEPTH_TIERS[cameraStop - 1] : null;

  const startDescent = () => {
    setResults([]);
    setRoundIndex(0);
    setStage('answering');
    setPhase('playing');
  };

  const handleSubmit = async (guess: string, timedOut: boolean) => {
    const question = QUESTIONS[roundIndex];
    setStage('submitting');
    const prior = store.pastAnswersByQuestion[question.id] ?? [];
    const result = await scoreAnswer(question.id, guess, prior, timedOut);
    setResults((previous) => [...previous, result]);
    setStage('feedback');
  };

  const handleDescend = () => {
    if (roundIndex < LAST_INDEX) {
      setRoundIndex((index) => index + 1);
      setStage('answering');
      return;
    }
    finishLife();
  };

  const finishLife = () => {
    const finishedAt = Date.now();
    const guessesByQuestion = Object.fromEntries(results.map((r) => [r.questionId, r.guess]));
    const nextState = completeLife(store, {
      descentId: DESCENT_ID,
      totalScore: runningScore,
      guessesByQuestion,
      now: finishedAt,
    });
    saveState(nextState);
    setStore(nextState);
    setLastLife({
      incarnationNumber: nextState.incarnationCount,
      descentId: DESCENT_ID,
      completedAt: finishedAt,
      totalScore: runningScore,
      maxScore: MAX_LIFE_SCORE,
      results,
    });
    setPhase('eaten');
  };

  return (
    <main
      className="scanlines fixed inset-0 overflow-hidden text-slate-100"
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { height: '100dvh' }}
    >
      <OceanBackdrop stop={cameraStop} />
      <div className="relative z-10 flex h-full flex-col">
        <OceanHud
          stop={cameraStop}
          promptNumber={phase === 'playing' ? roundIndex + 1 : 0}
          totalPrompts={QUESTIONS.length}
          score={runningScore}
          maxScore={MAX_LIFE_SCORE}
        />
        <div className="relative min-h-0 flex-1">
          <KrillSprite />
          {activeTier && (
            <div key={activeTier} className="absolute right-[10%] top-1/2 -translate-y-1/2 sm:right-[16%]">
              <div className="anim-creature-enter">
                <CreatureEmblem depth={activeTier} className="h-24 w-24 sm:h-36 sm:w-36" />
              </div>
            </div>
          )}
        </div>
        {renderPhase()}
      </div>
    </main>
  );

  function renderPhase() {
    switch (phase) {
      case 'intro':
        return (
          <div className="shrink-0 flex w-full justify-center px-3 pb-5 sm:px-6 sm:pb-8">
            <StartScreen
              incarnationNumber={incarnationNumber}
              bestScore={bestScore}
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
              bestScore={bestScore}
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
      case 'answering':
      case 'submitting':
        return (
          <QuestionOverlay
            key={question.id}
            question={question}
            creature={creature}
            stage={stage}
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
              isFinalDepth={roundIndex === LAST_INDEX}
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
