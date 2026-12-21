import { useEffect, useState } from 'react';

export interface VisualViewportBox {
  height: number;
  offsetTop: number;
}

/**
 * Tracks the visible area above an on-screen keyboard. Returns null when the
 * Visual Viewport API is unavailable, so callers can fall back to CSS defaults.
 */
export function useVisualViewport(): VisualViewportBox | null {
  const [box, setBox] = useState<VisualViewportBox | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => setBox({ height: vv.height, offsetTop: vv.offsetTop });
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
