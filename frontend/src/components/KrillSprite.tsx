interface Props {
  /** When true, the krill is swallowed by the whale. */
  engulfed?: boolean;
}

/** The player's krill. Fixed in the viewport while the ocean world scrolls past it. */
export function KrillSprite({ engulfed = false }: Props) {
  return (
    <div
      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 transition-[left,translate] duration-1000 ease-in-out ${
        engulfed ? 'left-1/2 -translate-x-1/2 anim-krill-engulf' : 'left-[10%] sm:left-[16%]'
      }`}
    >
      <div className="anim-bob relative">
        <svg
          viewBox="0 0 64 46"
          className="anim-glow h-11 w-16 sm:h-14 sm:w-20"
          shapeRendering="crispEdges"
          aria-label="Your krill"
        >
          {/* Upper sweeping antenna (curving up-right then arching back) */}
          <rect x="48" y="16" width="2" height="4" fill="#e01e4a" />
          <rect x="50" y="12" width="2" height="4" fill="#ff2e55" />
          <rect x="52" y="8" width="2" height="4" fill="#ff4d6d" />
          <rect x="50" y="4" width="2" height="4" fill="#ff5c7c" />
          <rect x="44" y="2" width="6" height="2" fill="#ff758f" />
          <rect x="40" y="2" width="4" height="2" fill="#ff8fa3" />

          {/* Lower forward whisker */}
          <rect x="52" y="18" width="4" height="2" fill="#ff2e55" />
          <rect x="56" y="16" width="4" height="2" fill="#ff4d6d" />
          <rect x="60" y="14" width="4" height="2" fill="#ff758f" />

          {/* Segment 1 — Head & carapace (facing right) */}
          <rect x="36" y="14" width="12" height="10" fill="#ff2e55" />
          <rect x="48" y="16" width="6" height="8" fill="#ff2e55" />
          <rect x="54" y="20" width="4" height="2" fill="#e01e4a" />
          <rect x="38" y="14" width="8" height="2" fill="#ff758f" />
          <rect x="40" y="16" width="8" height="2" fill="#ff5c7c" />
          <rect x="38" y="24" width="12" height="2" fill="#c9184a" />

          {/* Glossy black krill eye */}
          <rect x="45" y="16" width="5" height="5" fill="#120c14" />
          <rect x="48" y="17" width="2" height="2" fill="#ffffff" />

          {/* Segment 2 — Gently arched upper back */}
          <rect x="26" y="12" width="12" height="10" fill="#ff2e55" />
          <rect x="28" y="12" width="8" height="2" fill="#ff758f" />
          <rect x="28" y="14" width="8" height="4" fill="#ff5c7c" />
          <rect x="36" y="12" width="2" height="10" fill="#c9184a" />

          {/* Segment 3 — Gentle slope back-left */}
          <rect x="18" y="16" width="10" height="9" fill="#ff2e55" />
          <rect x="20" y="16" width="6" height="2" fill="#ff758f" />
          <rect x="20" y="18" width="6" height="4" fill="#ff5c7c" />
          <rect x="26" y="16" width="2" height="9" fill="#c9184a" />

          {/* Segment 4 — Streamlined abdomen tapering left */}
          <rect x="12" y="21" width="8" height="8" fill="#ff2e55" />
          <rect x="14" y="23" width="4" height="4" fill="#ff5c7c" />
          <rect x="18" y="21" width="2" height="8" fill="#c9184a" />

          {/* Segment 5 — Straightened tail stalk trailing down-left */}
          <rect x="6" y="26" width="8" height="6" fill="#ff2e55" />
          <rect x="8" y="28" width="4" height="2" fill="#ff758f" />
          <rect x="12" y="26" width="2" height="6" fill="#c9184a" />

          {/* Sleek 2-lobe fanned tail extending down-left */}
          <rect x="2" y="30" width="6" height="4" fill="#ff2e55" />
          <rect x="0" y="32" width="4" height="4" fill="#ff4d6d" />
          <rect x="2" y="34" width="6" height="4" fill="#ff758f" />
          <rect x="6" y="32" width="4" height="4" fill="#e01e4a" />
          <rect x="8" y="34" width="4" height="4" fill="#ff4d6d" />

          {/* 4 neat curved legs tucked under the arch */}
          <g className="anim-krill-leg" style={{ transformOrigin: '45px 26px', animationDelay: '0s' }}>
            <rect x="44" y="26" width="2" height="2" fill="#c9184a" />
            <rect x="46" y="28" width="2" height="4" fill="#ff4d6d" />
          </g>

          <g className="anim-krill-leg" style={{ transformOrigin: '39px 26px', animationDelay: '0.35s' }}>
            <rect x="38" y="26" width="2" height="4" fill="#c9184a" />
            <rect x="40" y="30" width="2" height="4" fill="#ff2e55" />
          </g>

          <g className="anim-krill-leg" style={{ transformOrigin: '33px 22px', animationDelay: '0.7s' }}>
            <rect x="32" y="22" width="2" height="4" fill="#c9184a" />
            <rect x="34" y="26" width="2" height="4" fill="#ff2e55" />
          </g>

          <g className="anim-krill-leg" style={{ transformOrigin: '27px 22px', animationDelay: '1.05s' }}>
            <rect x="26" y="22" width="2" height="4" fill="#c9184a" />
            <rect x="28" y="26" width="2" height="4" fill="#ff2e55" />
          </g>
        </svg>
        <span className="anim-rise absolute left-2 top-0 h-1.5 w-1.5 rounded-full border border-cyan-100/70" />
        <span className="anim-rise absolute left-6 top-1 h-1 w-1 rounded-full border border-cyan-100/70 [animation-delay:1.7s]" />
        <span className="anim-rise absolute left-4 top-3 h-1 w-1 rounded-full border border-cyan-100/70 [animation-delay:3.2s]" />
      </div>
    </div>
  );
}
