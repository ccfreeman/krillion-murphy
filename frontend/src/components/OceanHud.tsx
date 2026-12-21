import { MAX_ROUND_SCORE } from '../config/game';
import { CREATURES } from '../data/creatures';
import { DEPTH_TIERS } from '../types/game';

interface Props {
  /** Camera stop: 0 for the surface, 1-5 for creature depths, and the last stop for the whale. */
  stop: number;
  /** 1-based prompt number currently in play, or 0 when not descending. */
  promptNumber: number;
  totalPrompts: number;
  score: number;
  maxScore: number;
}

/** Stop 0 is the surface, stops 1-5 map to each creature depth, and the last stop is the whale. */
function depthLabelForStop(stop: number): string {
  if (stop === 0) return '0 m';
  const tier = DEPTH_TIERS[stop - 1];
  return tier ? CREATURES[tier].depthLabel : "Whale's Maw";
}

/** Viewport-pinned HUD: depth, prompt progress, and running insight score. */
export function OceanHud({ stop, promptNumber, totalPrompts, score, maxScore }: Props) {
  const depthLabel = depthLabelForStop(stop);

  return (
    <header className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-start justify-between gap-2 p-2 sm:gap-4 sm:p-4">
      <div className="pixel-box px-2 py-1.5 text-center sm:px-4 sm:py-2">
        <p className="font-pixel text-[8px] tracking-wide text-cyan-200/70">DEPTH</p>
        <p className="font-pixel mt-1 text-xs text-cyan-300">{depthLabel}</p>
      </div>

      <div className="pixel-box px-2 py-1.5 text-center sm:px-4 sm:py-2">
        <div className="flex justify-center gap-1.5">
          {Array.from({ length: totalPrompts }, (_, i) => (
            <span
              key={i}
              className={`h-3 w-3 border-2 border-slate-950 ${
                i < promptNumber ? 'bg-rose-400' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
        <p className="font-pixel mt-1 text-[8px] tracking-wide text-rose-300/80">
          {promptNumber > 0 ? (
            <>
              <span className="sm:hidden">
                {promptNumber}/{totalPrompts}
              </span>
              <span className="hidden sm:inline">
                PROMPT {promptNumber} OF {totalPrompts}
              </span>
            </>
          ) : (
            'SURFACE'
          )}
        </p>
      </div>

      <div className="pixel-box px-2 py-1.5 text-center sm:px-4 sm:py-2">
        <p className="font-pixel text-[8px] tracking-wide text-rose-200/70">SCORE</p>
        <p className="font-pixel mt-1 text-xs text-rose-400">
          {score}
          <span className="text-[8px] text-rose-200/60"> / {maxScore || MAX_ROUND_SCORE * totalPrompts}</span>
        </p>
      </div>
    </header>
  );
}
