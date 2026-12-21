interface Props {
  /** Meters descended so far this life. */
  depthM: number;
  /** 1-based prompt number currently in play, or 0 when not descending. */
  promptNumber: number;
  totalPrompts: number;
  /** Slides and fades the HUD up out of view (used while the mobile keyboard is open). */
  collapsed?: boolean;
}

/** Viewport-pinned HUD: meters descended and prompt progress. */
export function OceanHud({ depthM, promptNumber, totalPrompts, collapsed = false }: Props) {
  return (
    <div
      className={`relative z-20 grid shrink-0 transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
        collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
      }`}
    >
      <div
        className={`min-h-0 overflow-hidden transition-transform duration-300 ease-in-out ${
          collapsed ? '-translate-y-4' : 'translate-y-0'
        }`}
      >
        <header className="pointer-events-none flex items-start justify-between gap-2 p-2 sm:gap-4 sm:p-4">
          <div className="pixel-box px-2 py-1.5 text-center sm:px-4 sm:py-2">
            <p className="font-pixel text-[8px] tracking-wide text-cyan-200/70">DEPTH</p>
            <p className="font-pixel mt-1 text-xs text-cyan-300">{depthM.toLocaleString()} m</p>
          </div>

          <div className="pixel-box px-2 py-1.5 text-center sm:px-4 sm:py-2">
            <div className="flex justify-center gap-1.5">
              {Array.from({ length: totalPrompts }, (_, i) => (
                <span
                  key={i}
                  className={`h-3 w-3 border-2 border-slate-950 ${i < promptNumber ? 'bg-rose-400' : 'bg-slate-800'}`}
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
        </header>
      </div>
    </div>
  );
}
