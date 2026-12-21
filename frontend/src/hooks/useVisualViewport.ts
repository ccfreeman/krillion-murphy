import { useEffect, useState } from 'react';

export interface VisualViewportBox {
  height: number;
  offsetTop: number;
  /** True when an on-screen keyboard is covering a meaningful part of the layout viewport. */
  keyboardOpen: boolean;
}

/** Ignores mobile browser chrome changes; anything taller than this is treated as a keyboard. */
const KEYBOARD_THRESHOLD_PX = 120;

/**
 * Tracks the visible area above an on-screen keyboard. Returns null when the
 * Visual Viewport API is unavailable, so callers can fall back to CSS defaults.
 */
export function useVisualViewport(): VisualViewportBox | null {
  const [box, setBox] = useState<VisualViewportBox | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () =>
      setBox({
        height: vv.height,
        offsetTop: vv.offsetTop,
        keyboardOpen: window.innerHeight - vv.height > KEYBOARD_THRESHOLD_PX,
      });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return box;
}
