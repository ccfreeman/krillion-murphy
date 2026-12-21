import type { InsightTier } from '../types/game';

export interface InsightMeta {
  /** Full label shown on the insight feedback card. */
  label: string;
  /** Compact label used in the whale ending breakdown. */
  shortLabel: string;
  /** Emoji used in the copyable share card. */
  emoji: string;
}

/** Single source of truth for how each insight tier is presented. */
export const INSIGHT_META: Record<InsightTier, InsightMeta> = {
  still_water: { label: 'Still Water', shortLabel: 'Still Water', emoji: '🌑' },
  faint_ripple: { label: 'Faint Ripple', shortLabel: 'Faint Ripple', emoji: '🌊' },
  past_life_echo: { label: 'Echo of a Past Life', shortLabel: 'Past-Life Echo', emoji: '🔮' },
  awakened_memory: { label: 'Awakened Memory', shortLabel: 'Awakened Memory', emoji: '🪷' },
};
