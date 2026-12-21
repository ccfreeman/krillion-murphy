import { useState } from 'react';
import type { InsightTier, LifeRecord } from '../types/game';
import { assertNever } from '../utils/exhaustive';
import { formatMMSS } from '../utils/time';

interface Props {
  life: LifeRecord;
  bestDepthM: number | null;
  cooldownEndsAt: number | null;
  now: number;
  onReincarnate: () => void;
}

export function WhaleEnding({ life, bestDepthM, cooldownEndsAt, now, onReincarnate }: Props) {
  const [copied, setCopied] = useState(false);
  const remainingMs = cooldownEndsAt !== null ? Math.max(0, cooldownEndsAt - now) : 0;
  const ready = remainingMs === 0;

  const copyShareText = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText(life));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="pixel-box flex w-[min(92vw,560px)] flex-col items-center max-h-[60dvh] gap-4 overflow-y-auto p-5 sm:max-h-none sm:p-7 text-center">
      <h2 className="font-pixel text-xs leading-relaxed text-slate-100">
        KRILLION MURPHY #{life.incarnationNumber} HAS LEFT THIS MORTAL COIL.
      </h2>
      <p className="text-xl text-cyan-200">
        {ready ? 'THE WHEEL HAS TURNED. YOU MAY RETURN.' : `RETURN IN ${formatMMSS(remainingMs)}`}
      </p>

      <p className="font-pixel text-3xl text-rose-400">
        {life.totalDepthM.toLocaleString()} m{' '}
        <span className="text-xs text-rose-200/60">/ {life.maxDepthM.toLocaleString()} m</span>
      </p>
      {bestDepthM !== null && (
        <p className="font-pixel text-[8px] text-cyan-200/70">DEEPEST DESCENT: {bestDepthM.toLocaleString()} m</p>
      )}

      <ul className="w-full space-y-2 border-2 border-slate-800 bg-slate-950/80 p-4 text-left text-lg">
        {life.results.map((result) => (
          <li key={result.questionId} className="flex justify-between gap-4">
            <span>
              {insightEmoji(result.insightTier)} {insightShortLabel(result.insightTier)}
            </span>
            <span className="text-slate-300">
              {result.depthGainedM} m
              {result.repeatedPastLifeAnswer ? ' (ECHOED)' : ''}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={copyShareText}
          className="font-pixel border-2 border-cyan-300 px-4 py-3 text-[9px] tracking-wide text-cyan-200 transition hover:bg-cyan-300/10"
        >
          {copied ? 'COPIED' : 'COPY SHARE CARD'}
        </button>
        <button
          type="button"
          onClick={onReincarnate}
          disabled={!ready}
          className="font-pixel border-4 border-rose-300 bg-rose-500 px-5 py-3 text-[9px] tracking-wide text-slate-950 transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          REINCARNATE
        </button>
      </div>
    </section>
  );
}

function buildShareText(life: LifeRecord): string {
  const grid = life.results.map((r) => insightEmoji(r.insightTier)).join('');
  return `Krillion Murphy #${life.incarnationNumber}: ${life.totalDepthM} m / ${life.maxDepthM} m\n${grid}`;
}

function insightEmoji(tier: InsightTier): string {
  switch (tier) {
    case 'still_water':
      return '🌑';
    case 'faint_ripple':
      return '🌊';
    case 'past_life_echo':
      return '🔮';
    case 'awakened_memory':
      return '🪷';
    default:
      return assertNever(tier);
  }
}

function insightShortLabel(tier: InsightTier): string {
  switch (tier) {
    case 'still_water':
      return 'Still Water';
    case 'faint_ripple':
      return 'Faint Ripple';
    case 'past_life_echo':
      return 'Past-Life Echo';
    case 'awakened_memory':
      return 'Awakened Memory';
    default:
      return assertNever(tier);
  }
}
