import { memo, type ReactElement } from 'react';

interface Props {
  /** Vertical center of the open-water stage, where Krillion hangs. The whale is centered on the same point. */
  centerY: number | null;
}

/** Whale drawing grid is 120x120; the open maw sits at the exact center so the zoom lands on it. */
const CENTER = 60;

/** Body rows [y, halfWidth] tracing a smooth almond rostrum, widening into the cheeks. */
const BODY_ROWS: [number, number][] = [
  [14, 8], [16, 14], [18, 19], [20, 24], [22, 28], [24, 32], [26, 35], [28, 38],
  [30, 40], [32, 42], [34, 44], [36, 45], [38, 46], [40, 46], [42, 46], [44, 45],
];

const MOTTLE: [number, number, number, number, string][] = [
  [30, 20, 4, 2, '#1e4f73'], [44, 26, 3, 2, '#1e4f73'], [52, 36, 5, 2, '#1e4f73'],
  [40, 22, 2, 1, '#3b78a3'], [36, 16, 6, 1, '#2b5f86'], [70, 28, 3, 2, '#1e4f73'],
  [78, 38, 4, 2, '#0b2236'], [22, 40, 3, 2, '#0b2236'], [64, 22, 2, 1, '#3b78a3'],
  [48, 30, 2, 1, '#0b2236'], [60, 12, 3, 1, '#2b5f86'], [90, 44, 3, 1, '#0b2236'],
];

/** Each body row as a centered rect, mirrored across the midline. */
function symmetricRow(y: number, halfWidth: number, fill: string, key: string) {
  return <rect key={key} x={CENTER - halfWidth} y={y} width={halfWidth * 2} height={2} fill={fill} />;
}

/** A pixel-stepped pectoral flipper hanging off one side and tapering to a tip. */
function flipper(side: 'left' | 'right') {
  const rects = [];
  for (let y = 50; y <= 86; y += 1) {
    const t = y - 50;
    const right = 28 - t * 0.55;
    const width = Math.max(1, 11 - t * 0.28);
    const x = right - width;
    const drawX = side === 'left' ? x : 120 - right;
    rects.push(
      <rect key={`${side}-flip-${y}`} x={drawX} y={y} width={width} height={1} fill={y % 3 === 0 ? '#1e4f73' : '#143854'} />,
    );
  }
  return rects;
}

const BALEEN: ReactElement[] = (() => {
  const plates: ReactElement[] = [];
  for (let x = 18; x <= 102; x += 2) {
    const distFromCenter = Math.abs(x - CENTER) / 42;
    const length = 6 + distFromCenter * 13 + (x % 4 === 0 ? 1 : 0);
    const color = ['#b8ccd8', '#8ea8b8', '#6b8799'][(x / 2) % 3];
    plates.push(<rect key={`baleen-${x}`} x={x} y={50} width={1} height={length} fill={color} />);
  }
  return plates;
})();

const THROAT_PLEATS = [70, 73, 76, 79, 82, 85].map((y, i) => (
  <rect key={`pleat-${y}`} x={CENTER - (20 - i * 1.5)} y={y} width={(20 - i * 1.5) * 2} height={1} fill="#0a1d2e" />
));

const THROAT_ROWS: [number, number][] = [
  [66, 22], [68, 26], [70, 28], [72, 29], [74, 28], [76, 26], [78, 24], [80, 22], [82, 20], [84, 18], [86, 14],
];

/**
 * Head-on blue whale art. Built once at module load and reused, so the App's 1-second
 * cooldown re-renders never reconstruct its ~170 rects during the approach.
 */
const WHALE_ART = (
  <svg viewBox="0 0 120 120" className="h-full w-full" shapeRendering="crispEdges">
    {flipper('left')}
    {flipper('right')}

    {THROAT_ROWS.map(([y, hw]) => symmetricRow(y, hw, '#123049', `throat-${y}`))}
    {THROAT_PLEATS}

    {BODY_ROWS.map(([y, hw]) => symmetricRow(y, hw, '#123049', `body-${y}`))}
    {symmetricRow(14, 6, '#2b5f86', 'sheen-14')}
    {symmetricRow(16, 11, '#2b5f86', 'sheen-16')}
    {symmetricRow(18, 16, '#1e4f73', 'sheen-18')}
    {MOTTLE.map(([x, y, w, h, fill], i) => (
      <rect key={`mottle-${i}`} x={x} y={y} width={w} height={h} fill={fill} />
    ))}

    <rect x="26" y="34" width="4" height="4" fill="#010306" />
    <rect x="27" y="34" width="1" height="1" fill="#cfe9f8" />
    <rect x="90" y="34" width="4" height="4" fill="#010306" />
    <rect x="91" y="34" width="1" height="1" fill="#cfe9f8" />

    <rect x="16" y="46" width="88" height="4" fill="#0d2438" />

    <rect x="34" y="50" width="52" height="6" fill="#010306" />
    <rect x="38" y="56" width="44" height="6" fill="#010306" />
    <rect x="42" y="62" width="36" height="4" fill="#010306" />

    {BALEEN}
  </svg>
);

/**
 * The end-of-day sequence. A dark blue whale rises out of the abyss behind Krillion, grows
 * until its open maw fills the screen, and the screen fades to black behind the score card.
 * Timing lives in the `whale-*` keyframes in index.css.
 */
function WhaleApproachImpl({ centerY }: Props) {
  const top = centerY ?? '50%';
  return (
    <>
      <div
        className="pointer-events-none absolute z-[5] h-[120vmin] w-[120vmin] left-1/2"
        style={{ top, transform: 'translate(-50%, -50%)' }}
        aria-hidden="true"
      >
        <div className="anim-whale-approach h-full w-full">
          <div className="anim-whale-sway h-full w-full">{WHALE_ART}</div>
        </div>
      </div>
      <div className="anim-whale-veil pointer-events-none absolute inset-0 z-[6] bg-black" aria-hidden="true" />
    </>
  );
}

export const WhaleApproach = memo(WhaleApproachImpl);
