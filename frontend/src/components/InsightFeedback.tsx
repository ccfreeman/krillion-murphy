import { ECHO_MESSAGE } from '../config/game';
import type { CreatureConfig } from '../data/creatures';
import { INSIGHT_META } from '../data/insight';
import type { ScoreResult } from '../types/game';
import { CreatureEmblem } from './CreatureEmblem';

interface Props {
  result: ScoreResult;
  creature: CreatureConfig;
  onDescend: () => void;
}

export function InsightFeedback({ result, creature, onDescend }: Props) {
  return (
    <section className="pixel-box flex w-full max-w-[640px] flex-col items-center gap-4 p-4 sm:p-5 text-center">
      <div className="flex items-center gap-4">
        <CreatureEmblem depth={creature.depth} className="h-20 w-20" animate={false} />
        <div className="text-left">
          <p className="font-pixel text-[8px] tracking-wide text-cyan-200/70">{creature.name.toUpperCase()}</p>
          <p className="font-pixel mt-2 text-sm text-rose-400">+{result.depthGainedM.toLocaleString()} m</p>
          <p className="font-pixel mt-2 text-[8px] tracking-wide text-slate-300">{INSIGHT_META[result.insightTier].label.toUpperCase()}</p>
        </div>
      </div>
      <p className="text-xl italic text-white/85">{result.flavorText}</p>
      {result.timedOut && <p className="font-pixel text-[8px] text-rose-300">THE MOMENT PASSED.</p>}
      {result.repeatedPastLifeAnswer && <p className="text-lg text-amber-200">{ECHO_MESSAGE}</p>}
      <button
        type="button"
        onClick={onDescend}
        className="font-pixel border-4 border-rose-300 bg-rose-500 px-6 py-4 text-xs tracking-wider text-slate-950 transition hover:bg-rose-400"
      >
        DESCEND
      </button>
    </section>
  );
}