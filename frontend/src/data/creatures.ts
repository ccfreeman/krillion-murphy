import type { DepthTier, InsightTier } from '../types/game';

export interface CreatureConfig {
  depth: DepthTier;
  name: string;
  depthLabel: string;
  greeting: string;
  /** Reaction line keyed by the insight tier the guess earned. */
  reactions: Record<InsightTier, string>;
  timeoutReaction: string;
  /** Tailwind gradient classes for the background while at this depth. */
  gradient: string;
}

export const CREATURES: Record<DepthTier, CreatureConfig> = {
  surface: {
    depth: 'surface',
    name: 'Moon Jellyfish',
    depthLabel: '10 m',
    greeting: 'Still fresh from the surface.',
    reactions: {
      still_water: 'Nothing there.',
      faint_ripple: 'A faint stir.',
      past_life_echo: 'Almost clear.',
      awakened_memory: 'Clear as glass.',
    },
    timeoutReaction: 'The tide turns.',
    gradient: 'from-cyan-500 via-sky-600 to-sky-800',
  },
  twilight: {
    depth: 'twilight',
    name: 'Lanternfish',
    depthLabel: '200 m',
    greeting: 'Look closer into the dark.',
    reactions: {
      still_water: 'Only shadow.',
      faint_ripple: 'A flicker of light.',
      past_life_echo: 'The lure brightens.',
      awakened_memory: 'The deep blazes.',
    },
    timeoutReaction: 'The light dims.',
    gradient: 'from-sky-600 via-blue-700 to-blue-900',
  },
  midnight: {
    depth: 'midnight',
    name: 'Nautilus',
    depthLabel: '1,000 m',
    greeting: 'You have been here before.',
    reactions: {
      still_water: 'The spiral is silent.',
      faint_ripple: 'A chamber opens.',
      past_life_echo: 'The cycle turns.',
      awakened_memory: 'You return to yourself.',
    },
    timeoutReaction: 'The spiral moves on.',
    gradient: 'from-indigo-700 via-indigo-800 to-indigo-950',
  },
  abyss: {
    depth: 'abyss',
    name: 'Giant Oarfish',
    depthLabel: '4,000 m',
    greeting: 'Few sink this far.',
    reactions: {
      still_water: 'The fragment dissolves.',
      faint_ripple: 'A fragment glimmers.',
      past_life_echo: 'The fragment holds.',
      awakened_memory: 'The fragment is yours.',
    },
    timeoutReaction: 'The fragment sinks.',
    gradient: 'from-slate-800 via-blue-950 to-slate-950',
  },
  trench: {
    depth: 'trench',
    name: 'Anglerfish',
    depthLabel: '10,000 m',
    greeting: 'One last memory before the Whale.',
    reactions: {
      still_water: 'The lure goes dark.',
      faint_ripple: 'Almost, but not yet.',
      past_life_echo: 'The lure blazes.',
      awakened_memory: 'The trench lights up.',
    },
    timeoutReaction: 'The Whale rises.',
    gradient: 'from-neutral-950 via-slate-950 to-black',
  },
};
