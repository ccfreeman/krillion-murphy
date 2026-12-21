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
      // Nautilus: striped pearly shell on the right, spotted orange hood, pinhole eye, and fanned tentacles to the left.
      return (
        <g>
          {/* Rounded pearly cream shell on the right */}
          <rect x="66" y="18" width="30" height="6" fill="#f4ece1" />
          <rect x="60" y="24" width="42" height="6" fill="#f4ece1" />
          <rect x="54" y="30" width="54" height="6" fill="#f4ece1" />
          <rect x="54" y="36" width="60" height="6" fill="#f4ece1" />
          <rect x="54" y="42" width="60" height="6" fill="#f4ece1" />
          <rect x="60" y="48" width="54" height="6" fill="#f4ece1" />
          <rect x="60" y="54" width="54" height="6" fill="#f4ece1" />
          <rect x="60" y="60" width="48" height="6" fill="#f4ece1" />
          <rect x="54" y="66" width="48" height="6" fill="#f4ece1" />
          <rect x="48" y="72" width="48" height="6" fill="#f4ece1" />
          <rect x="54" y="78" width="36" height="6" fill="#f4ece1" />

          {/* Radiating rust-maroon tiger stripes across the shell */}
          <rect x="72" y="18" width="6" height="12" fill="#9e3a32" />
          <rect x="84" y="20" width="6" height="14" fill="#9e3a32" />
          <rect x="96" y="28" width="6" height="12" fill="#9e3a32" />
          <rect x="102" y="38" width="6" height="12" fill="#9e3a32" />
          <rect x="96" y="50" width="12" height="6" fill="#9e3a32" />
          <rect x="88" y="60" width="14" height="6" fill="#9e3a32" />
          <rect x="76" y="68" width="12" height="6" fill="#9e3a32" />
          <rect x="62" y="74" width="10" height="6" fill="#9e3a32" />
          {/* Dark inner coil center */}
          <rect x="72" y="42" width="12" height="12" fill="#3b1c22" />
          <rect x="76" y="46" width="6" height="6" fill="#f4ece1" />

          {/* Spotted rust-orange hood sloping down-left */}
          <rect x="48" y="24" width="16" height="6" fill="#d65a2a" />
          <rect x="42" y="30" width="22" height="6" fill="#d65a2a" />
          <rect x="36" y="36" width="28" height="6" fill="#d65a2a" />
          <rect x="30" y="42" width="36" height="6" fill="#d65a2a" />
          <rect x="24" y="48" width="38" height="6" fill="#d65a2a" />
          {/* White hood speckles */}
          <rect x="52" y="26" width="3" height="3" fill="#f7ead9" />
          <rect x="44" y="33" width="3" height="3" fill="#f7ead9" />
          <rect x="54" y="36" width="3" height="3" fill="#f7ead9" />
          <rect x="36" y="42" width="3" height="3" fill="#f7ead9" />
          <rect x="46" y="44" width="3" height="3" fill="#f7ead9" />

          {/* Fanned cream & peach tentacles reaching left */}
          <rect x="12" y="54" width="36" height="4" fill="#efe1cf" />
          <rect x="6" y="60" width="48" height="4" fill="#d98c6c" />
          <rect x="10" y="66" width="44" height="4" fill="#efe1cf" />
          <rect x="18" y="72" width="32" height="4" fill="#d98c6c" />
          <rect x="26" y="78" width="16" height="4" fill="#efe1cf" />
          <rect x="32" y="82" width="6" height="8" fill="#efe1cf" />

          {/* Pale round eye with dark pinhole pupil tucked under the hood */}
          <rect x="46" y="48" width="12" height="12" fill="#f4ece1" />
          <rect x="50" y="51" width="4" height="6" fill="#1a1418" />
        </g>
      );
    case 'abyss':
      // Giant oarfish: vertical S-curve silver-blue body, upturned head, sweeping crimson crest and dorsal fin.
      return (
        <g>
          {/* Crimson crown plumes & continuous dorsal fin along outer S-curve */}
          <rect x="48" y="6" width="18" height="6" fill="#ff4f6d" />
          <rect x="42" y="12" width="12" height="6" fill="#ff4f6d" />
          <rect x="66" y="12" width="12" height="4" fill="#ff4f6d" />
          <rect x="82" y="16" width="6" height="4" fill="#ff4f6d" />
          <rect x="48" y="18" width="12" height="6" fill="#ff4f6d" />
          <rect x="54" y="24" width="12" height="6" fill="#ff4f6d" />
          <rect x="60" y="30" width="18" height="6" fill="#ff4f6d" />
          <rect x="72" y="36" width="12" height="6" fill="#ff4f6d" />
          <rect x="84" y="42" width="6" height="6" fill="#ff4f6d" />
          <rect x="90" y="48" width="6" height="12" fill="#ff4f6d" />
          {/* Lower-left outer dorsal fin */}
          <rect x="36" y="60" width="12" height="6" fill="#ff4f6d" />
          <rect x="30" y="66" width="6" height="6" fill="#ff4f6d" />
          <rect x="24" y="72" width="6" height="12" fill="#ff4f6d" />
          {/* Inner tail curve fin & tail streamer */}
          <rect x="54" y="90" width="12" height="4" fill="#ff4f6d" />
          <rect x="90" y="78" width="6" height="6" fill="#ff4f6d" />
          <rect x="96" y="84" width="4" height="6" fill="#ff4f6d" />
          <rect x="100" y="90" width="6" height="4" fill="#ff4f6d" />
          {/* Chin streamers below head */}
          <rect x="30" y="36" width="4" height="12" fill="#ff4f6d" />
          <rect x="34" y="48" width="4" height="6" fill="#ff4f6d" />
          <rect x="38" y="54" width="6" height="4" fill="#ff4f6d" />

          {/* Silver-blue S-curve body */}
          <rect x="24" y="12" width="18" height="6" fill="#7cc8ff" />
          <rect x="18" y="18" width="30" height="6" fill="#7cc8ff" />
          <rect x="18" y="24" width="36" height="6" fill="#7cc8ff" />
          <rect x="24" y="30" width="36" height="6" fill="#7cc8ff" />
          <rect x="36" y="36" width="36" height="6" fill="#7cc8ff" />
          <rect x="48" y="42" width="36" height="6" fill="#7cc8ff" />
          <rect x="60" y="48" width="30" height="6" fill="#7cc8ff" />
          <rect x="54" y="54" width="36" height="6" fill="#7cc8ff" />
          <rect x="48" y="60" width="36" height="6" fill="#7cc8ff" />
          <rect x="36" y="66" width="36" height="6" fill="#7cc8ff" />
          <rect x="30" y="72" width="30" height="6" fill="#7cc8ff" />
          <rect x="30" y="78" width="24" height="6" fill="#7cc8ff" />
          <rect x="30" y="84" width="24" height="6" fill="#7cc8ff" />
          <rect x="30" y="90" width="24" height="6" fill="#7cc8ff" />
          <rect x="36" y="96" width="36" height="6" fill="#7cc8ff" />
          <rect x="42" y="102" width="24" height="6" fill="#7cc8ff" />
          {/* Curled upward tail */}
          <rect x="66" y="90" width="12" height="6" fill="#7cc8ff" />
          <rect x="72" y="84" width="12" height="6" fill="#7cc8ff" />
          <rect x="78" y="78" width="12" height="6" fill="#7cc8ff" />

          {/* Luminous silver-white belly highlight along inner S-curve */}
          <rect x="42" y="36" width="18" height="4" fill="#d4f3ff" />
          <rect x="60" y="48" width="16" height="4" fill="#d4f3ff" />
          <rect x="48" y="66" width="16" height="4" fill="#d4f3ff" />
          <rect x="36" y="84" width="10" height="10" fill="#d4f3ff" />
          <rect x="44" y="96" width="18" height="4" fill="#d4f3ff" />

          {/* Big expressive white-ringed eye */}
          <rect x="26" y="16" width="10" height="10" fill="#ffffff" />
          <rect x="28" y="18" width="6" height="6" fill="#102a5c" />
          <rect x="32" y="18" width="2" height="2" fill="#ffffff" />
        </g>
      );
    case 'trench':
      // Anglerfish: Black Seadevil silhouette with jutting underbite, needle teeth, rayed tail, and glowing esca.
      return (
        <g>
          {/* Thin forward-angled lure stalk and glowing bulb */}
          <rect x="30" y="24" width="3" height="6" fill="#c8dce8" />
          <rect x="33" y="20" width="3" height="5" fill="#c8dce8" />
          <rect x="36" y="16" width="4" height="5" fill="#c8dce8" />
          <rect x="39" y="9" width="9" height="9" fill="#99ffff" />
          <rect x="41" y="11" width="5" height="5" fill="#ffffff" />

          {/* Translucent dorsal fin and rayed fan tail */}
          <rect x="78" y="48" width="12" height="4" fill="#b8cedc" />
          <rect x="96" y="54" width="6" height="12" fill="#9ab4c4" />
          <rect x="102" y="48" width="6" height="24" fill="#b8cedc" />
          <rect x="108" y="45" width="10" height="4" fill="#dcebf5" />
          <rect x="108" y="53" width="10" height="4" fill="#dcebf5" />
          <rect x="108" y="61" width="10" height="4" fill="#dcebf5" />
          <rect x="108" y="69" width="10" height="4" fill="#dcebf5" />

          {/* Domed head, tapering body, and jutting underbite jaw */}
          <rect x="30" y="30" width="30" height="6" fill="#4a3528" />
          <rect x="24" y="36" width="48" height="6" fill="#4a3528" />
          <rect x="30" y="42" width="48" height="6" fill="#4a3528" />
          <rect x="30" y="48" width="54" height="6" fill="#4a3528" />
          <rect x="30" y="54" width="66" height="6" fill="#4a3528" />
          <rect x="30" y="60" width="66" height="6" fill="#4a3528" />
          <rect x="6" y="66" width="66" height="6" fill="#4a3528" />
          <rect x="12" y="72" width="54" height="6" fill="#32231a" />
          <rect x="18" y="78" width="36" height="6" fill="#32231a" />

          {/* Needle teeth along steep upper jaw and jutting lower jaw */}
          <rect x="24" y="43" width="6" height="3" fill="#ffffff" />
          <rect x="24" y="49" width="6" height="3" fill="#ffffff" />
          <rect x="24" y="55" width="6" height="3" fill="#ffffff" />
          <rect x="8" y="60" width="3" height="6" fill="#ffffff" />
          <rect x="15" y="60" width="3" height="6" fill="#ffffff" />
          <rect x="22" y="61" width="3" height="5" fill="#ffffff" />

          {/* Small pale glinting eye */}
          <rect x="36" y="38" width="6" height="6" fill="#e8f4ff" />
          <rect x="36" y="39" width="3" height="3" fill="#0b1420" />
        </g>
      );
    default:
      return assertNever(depth);
  }
}
