import type { DepthTier, InsightTier } from '../types/game';

/** Per-depth creature flavor. Background colors live in `components/OceanBackdrop.tsx`. */
export interface CreatureConfig {
  depth: DepthTier;
  name: string;
  /** Reaction line keyed by the insight tier the guess earned. */
  reactions: Record<InsightTier, string>;
  timeoutReaction: string;
}

export const CREATURES: Record<DepthTier, CreatureConfig> = {
  surface: {
    depth: 'surface',
    name: 'Moon Jellyfish',
    reactions: {
      still_water: 'Nothing there.',
      faint_ripple: 'A faint stir.',
      past_life_echo: 'Almost clear.',
      awakened_memory: 'Clear as glass.',
    },
    timeoutReaction: 'The tide turns.',
  },
  twilight: {
    depth: 'twilight',
    name: 'Lanternfish',
    reactions: {
      still_water: 'Only shadow.',
      faint_ripple: 'A flicker of light.',
      past_life_echo: 'The lure brightens.',
      awakened_memory: 'The deep blazes.',
    },
    timeoutReaction: 'The light dims.',
  },
  midnight: {
    depth: 'midnight',
    name: 'Nautilus',
    reactions: {
      still_water: 'The spiral is silent.',
      faint_ripple: 'A chamber opens.',
      past_life_echo: 'The cycle turns.',
      awakened_memory: 'You return to yourself.',
    },
    timeoutReaction: 'The spiral moves on.',
  },
  abyss: {
    depth: 'abyss',
    name: 'Giant Oarfish',
    reactions: {
      still_water: 'The fragment dissolves.',
      faint_ripple: 'A fragment glimmers.',
      past_life_echo: 'The fragment holds.',
      awakened_memory: 'The fragment is yours.',
    },
    timeoutReaction: 'The fragment sinks.',
  },
  trench: {
    depth: 'trench',
    name: 'Anglerfish',
    reactions: {
      still_water: 'The lure goes dark.',
      faint_ripple: 'Almost, but not yet.',
      past_life_echo: 'The lure blazes.',
      awakened_memory: 'The trench lights up.',
    },
    timeoutReaction: 'The Whale rises.',
  },
};
