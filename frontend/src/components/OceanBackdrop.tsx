import { DEPTH_TIERS, type DepthTier } from '../types/game';
import { CreatureEmblem } from './CreatureEmblem';

/**
 * Camera stops: 0 is the sunlit surface intro (no creature), 1..5 are the creature depths,
 * and WHALE_STOP is the whale's maw at the bottom.
 */
export const WHALE_STOP = DEPTH_TIERS.length + 1;
export const SCENE_STOPS = WHALE_STOP + 1;
/** Each band is one viewport tall, expressed as a share of the scrolling world container. */
const BAND_HEIGHT = `${100 / SCENE_STOPS}%`;

interface Props {
  stop: number;
}

/** One continuous ocean world. The camera glides down by translating it. */
export function OceanBackdrop({ stop }: Props) {
  return (
    <div
      className="ocean-world absolute left-0 right-0 top-0 w-full"
      style={{
        height: `${SCENE_STOPS * 100}%`,
        transform: `translateY(-${(stop * 100) / SCENE_STOPS}%)`,
      }}
    >
      <SurfaceIntroBand />
      {DEPTH_TIERS.map((tier, index) => (
        <OceanBand key={tier} index={index} creatureDepth={tier} isActive={stop === index + 1} />
      ))}
      <WhaleBand />
    </div>
  );
}

const INTRO_GRADIENT =
  'linear-gradient(to bottom, #4ca3e6 0%, #7ec4f4 12%, #b5e2fa 20%, #2f8fb0 22%, #1f6e90 60%, #185a7a 100%)';

/** Gradient for each creature depth, sunlit at the top and fading to black at the trench. */
const TIER_GRADIENTS = [
  'linear-gradient(to bottom, #2f8fb0 0%, #1f6e90 60%, #185a7a 100%)',
  'linear-gradient(to bottom, #185a7a 0%, #134b6b 100%)',
  'linear-gradient(to bottom, #134b6b 0%, #0c2f4f 100%)',
  'linear-gradient(to bottom, #0c2f4f 0%, #071c33 100%)',
  'linear-gradient(to bottom, #071c33 0%, #03101f 100%)',
] as const;

/** Stop 0: the sunlit surface the player starts on. No creature here. */
function SurfaceIntroBand() {
  return (
    <section className="relative w-full overflow-hidden" style={{ height: BAND_HEIGHT, background: INTRO_GRADIENT }}>
      <WaterTexture upperLayer />
      <SurfaceDetails />
    </section>
  );
}

interface OceanBandProps {
  index: number;
  creatureDepth: DepthTier;
  isActive: boolean;
}

/** Stops 1-5: a creature depth. The creature swims in from the right when the camera arrives. */
function OceanBand({ index, creatureDepth, isActive }: OceanBandProps) {
  return (
    <section className="relative w-full overflow-hidden" style={{ height: BAND_HEIGHT, background: TIER_GRADIENTS[index] }}>
      <WaterTexture upperLayer={index === 0} />
      <DeepDetails />
      <div
        className={`absolute right-[10%] top-[38%] -translate-y-1/2 transition-all duration-1000 ease-out sm:right-[16%] ${
          isActive ? 'translate-x-0 opacity-100' : 'translate-x-[60vw] opacity-0'
        }`}
        style={{ transitionDelay: isActive ? '600ms' : '0ms' }}
      >
        <CreatureEmblem depth={creatureDepth} className="h-24 w-24 sm:h-36 sm:w-36" />
      </div>
    </section>
  );
}

/** Subtle current strata; sunlit upper bands also get swaying light caustics. */
function WaterTexture({ upperLayer }: { upperLayer: boolean }) {
  return (
    <>
      <div className="water-texture pointer-events-none absolute inset-0" />
      {upperLayer && (
        <>
          <div
            className="anim-caustic pointer-events-none absolute -left-[10%] top-[25%] h-[30%] w-[40%] bg-white/10 blur-xl"
            style={{ clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)' }}
          />
          <div
            className="anim-caustic pointer-events-none absolute left-[45%] top-[30%] h-[35%] w-[30%] bg-cyan-100/10 blur-xl [animation-delay:-4s]"
            style={{ clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)' }}
          />
        </>
      )}
    </>
  );
}

/**
 * Three wave layers that all end at the 22% horizon. The boat sits between the mid and
 * front waves so the front crest laps over its hull. Every layer bottoms out at the same
 * color as the ocean body, so there is no flat horizon line.
 */
function SurfaceWaterline() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <WaveRow className="anim-wave-slower top-[17%] h-[5%]" fill="#4ea6c9" />
      <PixelBoat />
      <WaveRow className="anim-wave-slow top-[18%] h-[4%]" fill="#2f8fb0" />
    </div>
  );
}

function WaveRow({ className, fill }: { className: string; fill: string }) {
  const crest =
    'M0 24 Q 150 2 300 24 T 600 24 T 900 24 T 1200 24 L1200 40 L0 40 Z';
  return (
    <div className={`absolute left-0 flex w-[200%] ${className}`}>
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 1200 40" preserveAspectRatio="none" className="h-full w-1/2" aria-hidden="true">
          <path d={crest} fill={fill} />
        </svg>
      ))}
    </div>
  );
}

function SurfaceDetails() {
  return (
    <>
      {/* Sunbeams slanting into the water. */}
      <div className="absolute inset-0 opacity-20" style={{ background: 'linear-gradient(110deg, transparent 20%, #ffffff 30%, transparent 40%, transparent 60%, #ffffff 68%, transparent 76%)' }} />
      <PixelClouds />
      <SurfaceWaterline />
      <BackgroundFish swimmers={SURFACE_FISH} />
    </>
  );
}

function DeepDetails() {
  return (
    <>
      <BackgroundFish swimmers={DEEP_FISH} />
      <div className="anim-drift absolute left-[30%] top-[60%] h-1 w-1 rounded-full bg-cyan-100/60" />
      <div className="anim-drift absolute left-[55%] top-[25%] h-1 w-1 rounded-full bg-cyan-100/50" />
      <div className="anim-drift absolute left-[70%] top-[75%] h-1.5 w-1.5 rounded-full bg-cyan-200/40" />
      <div className="anim-drift absolute left-[18%] top-[82%] h-1 w-1 rounded-full bg-cyan-100/50" />
    </>
  );
}

interface FishSwimmer {
  top: string;
  /** Round-trip fish turn around at each edge; one-way fish loop back off-screen. */
  turns: boolean;
  duration: number;
  delay: number;
  width: string;
}

/** Slow, evenly spaced background swimmers. Some turn around, some keep one heading. */
const SURFACE_FISH: FishSwimmer[] = [
  { top: '30%', turns: true, duration: 80, delay: -4, width: 'w-10' },
  { top: '42%', turns: false, duration: 70, delay: -18, width: 'w-8' },
  { top: '56%', turns: true, duration: 95, delay: -30, width: 'w-12' },
  { top: '70%', turns: false, duration: 75, delay: -9, width: 'w-9' },
  { top: '84%', turns: true, duration: 65, delay: -22, width: 'w-10' },
];

const DEEP_FISH: FishSwimmer[] = [
  { top: '16%', turns: false, duration: 85, delay: -6, width: 'w-10' },
  { top: '30%', turns: true, duration: 72, delay: -20, width: 'w-8' },
  { top: '44%', turns: true, duration: 100, delay: -12, width: 'w-12' },
  { top: '58%', turns: false, duration: 68, delay: -26, width: 'w-9' },
  { top: '72%', turns: true, duration: 90, delay: -2, width: 'w-10' },
  { top: '86%', turns: false, duration: 78, delay: -34, width: 'w-8' },
];

function BackgroundFish({ swimmers }: { swimmers: FishSwimmer[] }) {
  return (
    <>
      {swimmers.map((fish, i) => (
        <div
          key={i}
          className={`absolute left-0 opacity-30 ${fish.turns ? 'anim-fish-round-trip' : 'anim-fish-one-way'}`}
          style={{ top: fish.top, animationDuration: `${fish.duration}s`, animationDelay: `${fish.delay}s` }}
        >
          <PixelFish className={fish.width} />
        </div>
      ))}
    </>
  );
}

/** Minimal 9x5 pixel fish silhouette: triangle tail, 1px pinch, oval body. */
function PixelFish({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 9 5" className={`h-auto ${className}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="1" height="5" fill="#04182a" />
      <rect x="1" y="1" width="1" height="3" fill="#04182a" />
      <rect x="0" y="2" width="9" height="1" fill="#04182a" />
      <rect x="3" y="1" width="5" height="3" fill="#04182a" />
      <rect x="4" y="0" width="3" height="5" fill="#04182a" />
    </svg>
  );
}

/** A few stepped pixel clouds drifting lazily across the blue sky. */
function PixelClouds() {
  return (
    <>
      <PixelCloud className="anim-cloud left-[8%] top-[4%] h-10 w-28" />
      <PixelCloud className="anim-cloud left-[55%] top-[7%] h-8 w-20 [animation-delay:-12s]" />
      <PixelCloud className="anim-cloud left-[76%] top-[2%] h-12 w-32 [animation-delay:-24s]" />
    </>
  );
}

function PixelCloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 12" className={`absolute ${className}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="6" width="20" height="4" fill="#eaf7ff" />
      <rect x="2" y="8" width="28" height="4" fill="#cfe9f8" />
      <rect x="10" y="2" width="8" height="4" fill="#f7fcff" />
      <rect x="18" y="4" width="6" height="2" fill="#f7fcff" />
    </svg>
  );
}

/** Pixel boat sitting on the waterline, bobbing and rocking with the swell. */
function PixelBoat() {
  return (
    <div className="anim-boat-float absolute left-[18%] top-[calc(20%-4.4rem)] h-28 w-44">
      <svg viewBox="0 0 120 70" className="h-full w-full" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="40" y="6" width="3" height="34" fill="#0b2433" />
        <rect x="43" y="6" width="14" height="8" fill="#ff5a6e" />
        <rect x="36" y="28" width="60" height="8" fill="#0b2433" />
        <rect x="26" y="36" width="80" height="12" fill="#0b2433" />
        <rect x="50" y="18" width="16" height="10" fill="#0b2433" />
        <rect x="70" y="22" width="12" height="6" fill="#0b2433" />
      </svg>
    </div>
  );
}

function WhaleBand() {
  return (
    <section className="relative w-full overflow-hidden" style={{ height: BAND_HEIGHT, background: TIER_GRADIENTS[4] }}>
      <WaterTexture upperLayer={false} />
      <div className="anim-drift absolute left-[20%] top-[18%] w-[60vw] max-w-[560px]">
        <svg viewBox="0 0 200 100" className="w-full" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="10" y="40" width="150" height="30" fill="#0a1626" />
          <rect x="40" y="30" width="110" height="10" fill="#0a1626" />
          <rect x="160" y="34" width="30" height="22" fill="#0a1626" />
          <rect x="170" y="20" width="24" height="10" fill="#0a1626" />
          <rect x="176" y="70" width="20" height="10" fill="#0a1626" />
          <rect x="60" y="48" width="4" height="4" fill="#ffffff" />
        </svg>
      </div>
    </section>
  );
}
