import { formatMMSS } from '../utils/time';

interface Props {
  incarnationNumber: number;
  bestScore: number | null;
  cooldownEndsAt: number | null;
  now: number;
  onDescend: () => void;
}

export function StartScreen({ incarnationNumber, bestScore, cooldownEndsAt, now, onDescend }: Props) {
  const remainingMs = cooldownEndsAt !== null ? Math.max(0, cooldownEndsAt - now) : 0;
  const waiting = remainingMs > 0;

  return (
    <section className="pixel-box flex w-[min(92vw,520px)] flex-col items-center gap-4 p-5 sm:gap-5 sm:p-8 text-center">
      <p className="font-pixel text-[9px] tracking-[0.2em] text-cyan-200/70">INCARNATION #{incarnationNumber}</p>
      <h1 className="font-pixel text-xl leading-relaxed text-slate-100 md:text-2xl">KRILLION MURPHY</h1>
      <p className="text-xl leading-relaxed text-white/75">
        You are Krillion Murphy. Descend into your past. Seek enlightenment.
      </p>
      {bestScore !== null && <p className="font-pixel text-[9px] text-cyan-200/70">DEEPEST INSIGHT: {bestScore}</p>}
      {waiting && <p className="text-xl text-cyan-200">THE WHEEL TURNS AGAIN IN {formatMMSS(remainingMs)}</p>}
      <button
        type="button"
        onClick={onDescend}
        disabled={waiting}
        className="font-pixel border-4 border-rose-300 bg-rose-500 px-8 py-4 text-sm tracking-wider text-slate-950 transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        DESCEND
      </button>
    </section>
  );
}
