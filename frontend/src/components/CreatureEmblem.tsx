import type { DepthTier } from '../types/game';
import { assertNever } from '../utils/exhaustive';

interface Props {
  depth: DepthTier;
  className?: string;
  /** Idle motion (jellyfish sway, anglerfish lure). The glow always applies. */
  animate?: boolean;
}

/** Crisp pixel-style creature silhouette. Scales cleanly because edges are not anti-aliased. */
export function CreatureEmblem({ depth, className = 'h-32 w-32', animate = true }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={`${className} anim-glow`} shapeRendering="crispEdges" aria-hidden="true">
      {renderShape(depth, animate)}
    </svg>
  );
}

function renderShape(depth: DepthTier, animate: boolean) {
  const swayClass = animate ? 'anim-jelly-sway' : undefined;
  const lureClass = animate ? 'anim-angler-lure' : undefined;

  switch (depth) {
    case 'surface':
      // Moon / Crystal jellyfish: clear glass dome, luminous ribbed saucer collar, ivory rim, and sweeping curtain of fine tendrils drifting down-left.
      return (
        <g>
          {/* Ultra-clear glass upper dome */}
          <rect x="34" y="16" width="52" height="4" fill="#dff2ff" fillOpacity="0.18" />
          <rect x="24" y="20" width="72" height="6" fill="#dff2ff" fillOpacity="0.16" />
          <rect x="18" y="26" width="84" height="10" fill="#dff2ff" fillOpacity="0.14" />
          {/* Delicate glowing upper dome rim */}
          <rect x="40" y="14" width="40" height="2" fill="#ffffff" fillOpacity="0.7" />
          <rect x="28" y="16" width="12" height="2" fill="#cfeaff" fillOpacity="0.55" />
          <rect x="80" y="16" width="12" height="2" fill="#cfeaff" fillOpacity="0.55" />
          <rect x="20" y="20" width="8" height="2" fill="#cfeaff" fillOpacity="0.45" />
          <rect x="92" y="20" width="8" height="2" fill="#cfeaff" fillOpacity="0.45" />
          <rect x="16" y="24" width="4" height="12" fill="#cfeaff" fillOpacity="0.4" />
          <rect x="100" y="24" width="4" height="12" fill="#cfeaff" fillOpacity="0.4" />

          {/* Luminous ribbed horizontal saucer collar */}
          <rect x="18" y="34" width="84" height="12" fill="#d8eeff" fillOpacity="0.28" />
          {/* Soft glowing inner saucer disc */}
          <rect x="38" y="38" width="44" height="6" fill="#fff6e5" fillOpacity="0.45" />
          {/* Crisp radial silver-white ribs across the collar */}
          <rect x="24" y="34" width="2" height="12" fill="#ffffff" fillOpacity="0.75" />
          <rect x="34" y="33" width="2" height="13" fill="#ffffff" fillOpacity="0.85" />
          <rect x="44" y="32" width="2" height="14" fill="#ffffff" fillOpacity="0.9" />
          <rect x="54" y="32" width="2" height="14" fill="#ffffff" fillOpacity="0.9" />
          <rect x="64" y="32" width="2" height="14" fill="#ffffff" fillOpacity="0.9" />
          <rect x="74" y="32" width="2" height="14" fill="#ffffff" fillOpacity="0.9" />
          <rect x="84" y="33" width="2" height="13" fill="#ffffff" fillOpacity="0.85" />
          <rect x="94" y="34" width="2" height="12" fill="#ffffff" fillOpacity="0.75" />

          {/* Bright glowing ivory-white lower rim */}
          <rect x="20" y="46" width="80" height="4" fill="#ffffff" fillOpacity="0.95" />
          <rect x="26" y="50" width="68" height="2" fill="#fff6e5" fillOpacity="0.8" />

          {/* Soft translucent central mist beneath the bell */}
          <rect x="44" y="52" width="28" height="18" fill="#d8eeff" fillOpacity="0.2" />
          <rect x="38" y="70" width="26" height="20" fill="#cfeaff" fillOpacity="0.14" />

          {/* Sweeping curtain of ultra-fine silver-white tendrils drifting down-left */}
          {/* Tendrils move as three horizontal tiers; each lower tier trails the one above it. */}
          <g className={swayClass} style={{ animationDelay: '0s' }}>
            <rect x="24" y="50" width="2" height="14" fill="#ffffff" fillOpacity="0.8" />
            <rect x="34" y="52" width="2" height="16" fill="#ffffff" fillOpacity="0.85" />
            <rect x="46" y="52" width="2" height="18" fill="#ffffff" fillOpacity="0.85" />
            <rect x="58" y="52" width="2" height="20" fill="#ffffff" fillOpacity="0.9" />
            <rect x="70" y="52" width="2" height="18" fill="#ffffff" fillOpacity="0.85" />
            <rect x="82" y="52" width="2" height="16" fill="#ffffff" fillOpacity="0.8" />
            <rect x="92" y="50" width="2" height="14" fill="#ffffff" fillOpacity="0.75" />
          </g>

          <g className={swayClass} style={{ animationDelay: '-0.6s' }}>
            <rect x="20" y="64" width="2" height="14" fill="#d8eeff" fillOpacity="0.55" />
            <rect x="30" y="68" width="2" height="16" fill="#d8eeff" fillOpacity="0.6" />
            <rect x="42" y="70" width="2" height="18" fill="#d8eeff" fillOpacity="0.6" />
            <rect x="54" y="72" width="2" height="18" fill="#d8eeff" fillOpacity="0.6" />
            <rect x="66" y="70" width="2" height="18" fill="#d8eeff" fillOpacity="0.6" />
            <rect x="78" y="68" width="2" height="16" fill="#d8eeff" fillOpacity="0.55" />
            <rect x="88" y="64" width="2" height="14" fill="#d8eeff" fillOpacity="0.5" />
          </g>

          <g className={swayClass} style={{ animationDelay: '-1.2s' }}>
            <rect x="14" y="78" width="2" height="14" fill="#cfeaff" fillOpacity="0.3" />
            <rect x="24" y="84" width="2" height="16" fill="#cfeaff" fillOpacity="0.35" />
            <rect x="36" y="88" width="2" height="18" fill="#cfeaff" fillOpacity="0.35" />
            <rect x="48" y="90" width="2" height="18" fill="#cfeaff" fillOpacity="0.35" />
            <rect x="60" y="88" width="2" height="16" fill="#cfeaff" fillOpacity="0.3" />
            <rect x="72" y="84" width="2" height="14" fill="#cfeaff" fillOpacity="0.3" />
            <rect x="82" y="78" width="2" height="12" fill="#cfeaff" fillOpacity="0.25" />
          </g>

          {/* Tiny golden-white bioluminescent flecks drifting in the tendrils */}
          <rect x="38" y="66" width="2" height="2" fill="#fff6cc" />
          <rect x="64" y="78" width="2" height="2" fill="#fff6cc" />
          <rect x="46" y="92" width="2" height="2" fill="#fff6cc" />
        </g>
      );
    case 'twilight':
      // Lanternfish: sleek, translucent bioluminescent ice-blue fish with flowing gentle tail wave, luminous flank photophores, and glowing lantern eye.
      return (
        <g>
          {/* Smoothly connected translucent dorsal fin along the arched back */}
          <rect x="44" y="38" width="28" height="4" fill="#3a86b7" />
          <rect x="48" y="34" width="20" height="4" fill="#bfe9ff" />
          <rect x="72" y="42" width="14" height="4" fill="#3a86b7" />

          {/* Smoothly connected translucent ventral fin along the belly */}
          <rect x="48" y="76" width="24" height="4" fill="#3a86b7" />
          <rect x="52" y="80" width="16" height="4" fill="#bfe9ff" />

          {/* Delicate translucent forked tail fin on the right */}
          <rect x="96" y="42" width="10" height="4" fill="#bfe9ff" />
          <rect x="94" y="46" width="14" height="4" fill="#5da9db" />
          <rect x="92" y="50" width="12" height="4" fill="#3a86b7" />
          <rect x="92" y="58" width="12" height="4" fill="#3a86b7" />
          <rect x="94" y="62" width="14" height="4" fill="#5da9db" />
          <rect x="96" y="66" width="10" height="4" fill="#bfe9ff" />

          {/* Sleek, smoothly contoured translucent ice-blue fish body */}
          {/* Top dorsal contour */}
          <rect x="34" y="42" width="40" height="6" fill="#74c0f0" />
          <rect x="24" y="46" width="58" height="6" fill="#8ad0ff" />
          {/* Mid body & gently rising tail stalk */}
          <rect x="16" y="52" width="80" height="8" fill="#74c0f0" />
          <rect x="12" y="56" width="10" height="6" fill="#5da9db" />
          <rect x="18" y="60" width="74" height="8" fill="#5da9db" />
          {/* Smooth rounded belly contour */}
          <rect x="26" y="68" width="52" height="6" fill="#4b8fbf" />
          <rect x="38" y="74" width="32" height="4" fill="#3a7aa8" />
          {/* Subtle mouth line on left snout */}
          <rect x="12" y="62" width="12" height="2" fill="#0d2238" />

          {/* Luminous inner translucent spine sheen */}
          <rect x="34" y="50" width="44" height="4" fill="#c7f0ff" />
          <rect x="74" y="54" width="18" height="4" fill="#c7f0ff" />

          {/* Delicate glowing golden bioluminescent photophores along the flank */}
          <rect x="36" y="62" width="4" height="4" fill="#fff3a0" />
          <rect x="46" y="64" width="4" height="4" fill="#fff3a0" />
          <rect x="56" y="64" width="4" height="4" fill="#fff3a0" />
          <rect x="66" y="62" width="4" height="4" fill="#fff3a0" />
          <rect x="76" y="60" width="4" height="4" fill="#fff3a0" />

          {/* Pearlescent pectoral fin tucked behind the gill */}
          <rect x="36" y="68" width="10" height="6" fill="#bfe9ff" />
          <rect x="38" y="72" width="8" height="6" fill="#e8f9ff" />

          {/* Expressive glowing lantern eye nestled into the head */}
          <rect x="22" y="50" width="10" height="10" fill="#fff3a0" />
          <rect x="24" y="52" width="6" height="6" fill="#ffffff" />
          <rect x="24" y="53" width="4" height="4" fill="#0d2238" />
          <rect x="27" y="52" width="2" height="2" fill="#ffffff" />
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
          <g className={lureClass} style={{ transformOrigin: '31px 30px' }}>
            <rect x="28" y="25" width="2" height="5" fill="#c8dce8" />
            <rect x="26" y="20" width="2" height="5" fill="#c8dce8" />
            <rect x="23" y="16" width="3" height="4" fill="#c8dce8" />
            <rect x="18" y="14" width="5" height="2" fill="#c8dce8" />
            <rect x="13" y="16" width="5" height="2" fill="#c8dce8" />
            <rect x="8" y="19" width="5" height="7" fill="#99ffff" />
            <rect x="10" y="21" width="3" height="3" fill="#ffffff" />
          </g>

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
