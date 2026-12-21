import type { DepthTier } from '../types/game';
import { assertNever } from '../utils/exhaustive';

interface Props {
  depth: DepthTier;
  className?: string;
}

/** Crisp pixel-style creature silhouette. Scales cleanly because edges are not anti-aliased. */
export function CreatureEmblem({ depth, className = 'h-32 w-32' }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={`${className} anim-glow`} shapeRendering="crispEdges" aria-hidden="true">
      {renderShape(depth)}
    </svg>
  );
}

function renderShape(depth: DepthTier) {
  switch (depth) {
    case 'surface':
      // Moon jellyfish: pixel dome with tendrils.
      return (
        <g>
          <rect x="30" y="30" width="60" height="10" fill="#e6fbff" />
          <rect x="22" y="40" width="76" height="12" fill="#cdf5ff" />
          <rect x="26" y="52" width="68" height="8" fill="#a6e9f7" />
          <rect x="34" y="60" width="8" height="30" fill="#a6e9f7" />
          <rect x="50" y="60" width="8" height="40" fill="#a6e9f7" />
          <rect x="66" y="60" width="8" height="36" fill="#a6e9f7" />
          <rect x="80" y="60" width="8" height="28" fill="#a6e9f7" />
          <rect x="40" y="46" width="8" height="8" fill="#0b3a4d" />
          <rect x="66" y="46" width="8" height="8" fill="#0b3a4d" />
        </g>
      );
    case 'twilight':
      // Lanternfish: blocky body with a glowing lure.
      return (
        <g>
          <rect x="36" y="54" width="48" height="24" fill="#5fb8ff" />
          <rect x="84" y="50" width="14" height="32" fill="#5fb8ff" />
          <rect x="24" y="44" width="8" height="8" fill="#fff3a0" />
          <rect x="30" y="52" width="6" height="2" fill="#fff3a0" />
          <rect x="50" y="60" width="6" height="6" fill="#0b2a44" />
        </g>
      );
    case 'midnight':
      // Nautilus: stepped spiral shell.
      return (
        <g fill="none" stroke="#c4b5ff" strokeWidth="8">
          <path d="M20 90 L20 40 L60 40 L60 70 L40 70 L40 56 L52 56" />
          <path d="M60 40 L92 40 L92 90 L30 90" />
        </g>
      );
    case 'abyss':
      // Giant oarfish: stepped ribbon.
      return (
        <g fill="#9fe0ff">
          <rect x="6" y="56" width="10" height="8" />
          <rect x="16" y="48" width="12" height="8" />
          <rect x="28" y="40" width="12" height="8" />
          <rect x="40" y="48" width="12" height="8" />
          <rect x="52" y="56" width="12" height="8" />
          <rect x="64" y="48" width="12" height="8" />
          <rect x="76" y="40" width="12" height="8" />
          <rect x="88" y="48" width="12" height="8" />
          <rect x="100" y="56" width="12" height="8" />
          <rect x="60" y="62" width="4" height="4" fill="#0b2a44" />
        </g>
      );
    case 'trench':
      // Anglerfish: round body with a pixel lure.
      return (
        <g>
          <rect x="44" y="60" width="44" height="36" fill="#2a2a33" />
          <rect x="36" y="68" width="8" height="20" fill="#2a2a33" />
          <rect x="60" y="44" width="4" height="16" fill="#9ff" />
          <rect x="52" y="30" width="12" height="12" fill="#9ff" />
          <rect x="74" y="66" width="6" height="6" fill="#ffb199" />
          <rect x="48" y="84" width="6" height="6" fill="#ffffff" />
        </g>
      );
    default:
      return assertNever(depth);
  }
}
