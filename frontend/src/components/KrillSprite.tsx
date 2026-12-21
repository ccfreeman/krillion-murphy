/** The player's krill. Fixed in the viewport while the ocean world scrolls past it. */
export function KrillSprite() {
  return (
    <div className="pointer-events-none absolute left-[10%] top-[28dvh] -translate-y-1/2 sm:left-[16%] sm:top-[32dvh]">
      <div className="anim-bob relative">
        <svg viewBox="0 0 48 36" className="anim-glow h-14 w-18 sm:h-20 sm:w-24" shapeRendering="crispEdges" aria-label="Your krill">
          <rect x="10" y="14" width="26" height="10" fill="#ff5a6e" />
          <rect x="34" y="12" width="6" height="14" fill="#ff5a6e" />
          <rect x="36" y="8" width="4" height="4" fill="#ff8c9b" />
          <rect x="4" y="12" width="6" height="6" fill="#ff8c9b" />
          <rect x="2" y="6" width="4" height="4" fill="#ff8c9b" />
          <rect x="30" y="16" width="3" height="3" fill="#1a0810" />
          <rect x="12" y="24" width="2" height="8" fill="#ff8c9b" />
          <rect x="20" y="24" width="2" height="8" fill="#ff8c9b" />
          <rect x="28" y="24" width="2" height="8" fill="#ff8c9b" />
        </svg>
        <span className="anim-rise absolute left-2 top-0 h-2 w-2 rounded-full border border-cyan-100/70" />
        <span className="anim-rise absolute left-8 top-2 h-1.5 w-1.5 rounded-full border border-cyan-100/70 [animation-delay:1.7s]" />
        <span className="anim-rise absolute left-4 top-4 h-1 w-1 rounded-full border border-cyan-100/70 [animation-delay:3.2s]" />
      </div>
    </div>
  );
}
