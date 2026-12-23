/**
 * coral-reefs
 * Les récifs de corail vus à travers l'eau : le jardin de coraux et la barrière.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { interpolate, type Point, pointBetween, readPoints } from '../ships/ship-surfaces.js';
import { drawFish, drawReefBed } from './reef-bed.js';
import { blob, closedCurve, shifted } from './reef-shapes.js';
import type { CoralColor, ReefTones } from './reef-tones.js';
import { drawGlints, drawShoal, drawUnderwater } from './reef-water.js';
import { type CoralKind, drawCorals, type PlacedCoral } from './submerged-corals.js';

/** Force du voile d'eau sur les coraux, et sur les poissons, plus près de la surface. */
export const CORAL_VEIL = 0.24;
const FISH_VEIL = 0.16;

/** Jardin : trois massifs séparés par des couloirs de sable, et le nombre de leurs bosses. */
const GARDEN_BEDS = [
  {
    outline: '-39,-2 -33,-13 -24,-17 -13,-19 -4,-20 5,-17 7,-11 0,-6 -8,-4 -13,-2 -20,-2 -27,1 -33,6 -38,5',
    bumps: 60,
  },
  { outline: '11,-20 19,-20 25,-17 33,-14 35,-7 41,-3 40,4 31,5 26,-1 18,-2 12,-8 9,-14', bumps: 40 },
  {
    outline: '-24,7 -21,1 -13,0 -6,-3 3,-7 11,-5 15,0 27,2 33,8 28,14 17,13 11,17 1,14 -8,15 -17,12 -26,12',
    bumps: 60,
  },
];
const GARDEN_CORALS: PlacedCoral[] = [
  ['branching', -25, -9, 9, 'red'],
  ['table', -7, -12, 8.4, 'orange'],
  ['tubes', 14, -15, 5.2, 'yellow'],
  ['brain', 24, -10, 7, 'pink'],
  ['lettuce', 3, 1, 9.5, 'violet'],
  ['brain', -17, 4, 6.5, 'yellow'],
  ['branching', 20, 4, 9, 'pink'],
  ['table', 35, -1.5, 5.6, 'violet'],
  ['tubes', -33, 0, 4.6, 'orange'],
  ['brain', -6, 9, 4.4, 'red'],
  ['branching', 9, 10.5, 5.5, 'orange'],
  ['brain', -15, -18, 3.6, 'cream'],
  ['brain', 30, 8, 3.4, 'orange'],
  ['brain', -21, 10, 3, 'pink'],
  ['brain', 17, -6, 3, 'cream'],
  ['brain', -14, -3, 2.8, 'red'],
];
const GARDEN_FISH = [
  [-42, 9, 2.7, 1],
  [-37, 12.5, 2.4, 1],
  [-45, 13.5, 2.2, 1],
  [39, -17, 2.5, -1],
  [44, -14, 2.2, -1],
];
const GARDEN_GLINTS = [
  [-20, -13.5, 6],
  [14, -9, 6.5],
  [-4, 5, 5.5],
  [29, 1.5, 5],
  [-34, -3, 4.5],
  [-46, -10, 5],
  [45, 8, 5],
  [2, 17, 6],
  [-1, -23, 5],
];

/** Jardin de coraux. */
export function drawCoralGarden(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, -4], radiusX: 55, radiusY: 26, unevenness: 0.08 }), 1.1);
  drawUnderwater(pen, tones, CORAL_VEIL, () => {
    for (const { outline, bumps } of GARDEN_BEDS) drawReefBed(pen, tones, closedCurve(outline), bumps);
    drawCorals(pen, GARDEN_CORALS);
  });
  drawUnderwater(pen, tones, FISH_VEIL, () => drawFish(pen, GARDEN_FISH));
  drawGlints(pen, GARDEN_GLINTS);
}

/** Barrière : le tracé de sa crête, et ses deux tronçons, de part et d'autre d'une passe, avec leurs éperons. */
const CREST = '-53,6 -40,-3 -22,-8 -2,-7 16,-3 34,-5 53,-14';
const CREST_STEPS = 10;
const CREST_SECTIONS = [
  { from: 0, to: 0.565, spurs: 9 },
  { from: 0.635, to: 1, spurs: 6 },
];
const CREST_BUMPS = 120;
/** Largeur de la crête côté lagon, puis côté large, au creux et au bout d'un éperon. */
const LAGOON_SIDE = 6;
const GROOVE_REACH = 5;
const SPUR_REACH = 11.5;
/** Rochers noyés dans le lagon. */
const LAGOON_ROCKS = 9;
/** Coraux de la crête : le premier, l'écart entre deux, leur nombre, et la passe où il n'y en a pas. */
const FIRST_CORAL = 0.035;
const CORAL_SPACING = 0.0515;
const CORAL_COUNT = 19;
const PASS = { from: 0.545, to: 0.66 };
const LARGE_KINDS: CoralKind[] = ['branching', 'table', 'brain', 'lettuce', 'brain', 'branching', 'tubes'];
const SMALL_KINDS: CoralKind[] = ['branching', 'brain', 'brain'];
const CREST_COLORS: CoralColor[] = ['red', 'orange', 'yellow', 'pink', 'violet', 'cream'];
/** Fines crêtes d'écume au-dessus des éperons : début, fin, et distance à la crête. */
const BREAKERS = [
  [0.05, 0.2, 11],
  [0.25, 0.44, 13],
  [0.68, 0.82, 12],
  [0.86, 0.96, 11],
];
const BARRIER_GLINTS = [
  [-30, -9, 5.5],
  [-8, -4, 6],
  [26, -6, 5],
  [44, -9, 4.5],
  [-20, -20, 5],
  [14, -19, 6],
  [-43, 17, 5],
  [4, 17, 6],
  [36, 15, 5],
];

/** Point de la crête, de 0 (à gauche) à 1 (à droite). */
type CrestLine = (share: number) => Point;

/** Barrière de corail : une longue crête sous l'eau, le lagon clair derrière et la mer profonde devant. */
export function drawBarrierReef(pen: SettlementPen, tones: ReefTones) {
  const crestCorners = readPoints(CREST),
    crest = smoothCurve(crestCorners, CREST_STEPS),
    last = crest.length - 1,
    crestAt: CrestLine = (share) => {
      const i = Math.max(0, Math.min(last - 1, Math.floor(share * last)));
      return pointBetween(crest[i], crest[i + 1], share * last - i);
    },
    lagoonSide = crestCorners.map(([x, y]): Point => [x * 0.98, y - 17]);
  drawShoal(pen, tones, closedCurve([...lagoonSide, ...shifted(crestCorners, 0, 5).reverse()]), 1.25);
  drawUnderwater(pen, tones, CORAL_VEIL, () => {
    for (let i = 0; i < LAGOON_ROCKS; i++) drawLagoonRock(pen, tones, crestAt);
    for (const section of CREST_SECTIONS) drawReefBed(pen, tones, crestOutline(pen, crestAt, section), CREST_BUMPS);
    drawCorals(pen, crestCorals(pen, crestAt));
  });
  for (const breaker of BREAKERS) drawBreaker(pen, crestAt, breaker);
  drawGlints(pen, BARRIER_GLINTS);
}

/** Rocher noyé, côté lagon. */
function drawLagoonRock(pen: SettlementPen, tones: ReefTones, crestAt: CrestLine) {
  const [x, y] = crestAt(pen.random(0.08, 0.92)),
    center: Point = [x, y - pen.random(11, 16)],
    radiusX = pen.random(1.4, 3),
    radiusY = pen.random(0.9, 1.6);
  drawReefBed(pen, tones, blob(pen, { center, radiusX, radiusY, unevenness: 0.2, bumps: 8 }), 3);
}

/** Contour d'un tronçon : presque droit côté lagon, en éperons côté large. */
function crestOutline(pen: SettlementPen, crestAt: CrestLine, { from, to, spurs }: (typeof CREST_SECTIONS)[number]) {
  const lagoonEdge: Point[] = [],
    seaEdge: Point[] = [];
  for (let i = 0; i <= spurs * 2; i++) {
    const share = i / (spurs * 2),
      [x, y] = crestAt(interpolate(from, to, share)),
      taper = Math.sin(Math.PI * (share * 0.94 + 0.03)) ** 0.45,
      isSpur = i % 2 === 1;
    lagoonEdge.push([x, y - LAGOON_SIDE * taper * pen.random(0.85, 1.12)]);
    seaEdge.push([x + (isSpur ? 1.5 : 0), y + (isSpur ? SPUR_REACH : GROOVE_REACH) * taper * pen.random(0.88, 1.12)]);
  }
  return closedCurve([...lagoonEdge, ...seaEdge.reverse()], 6);
}

/** Les coraux de la crête : un grand, puis un petit plus bas, et ainsi de suite, sauf dans la passe. */
function crestCorals(pen: SettlementPen, crestAt: CrestLine): PlacedCoral[] {
  const corals: PlacedCoral[] = [];
  let placed = 0;
  for (let i = 0; i < CORAL_COUNT; i++) {
    const share = FIRST_CORAL + i * CORAL_SPACING,
      isLarge = i % 2 === 0,
      pair = placed >> 1;
    if (share > PASS.from && share < PASS.to) continue;
    const [x, y] = crestAt(share),
      color = CREST_COLORS[(placed * 5 + pair) % CREST_COLORS.length];
    if (isLarge) {
      corals.push([LARGE_KINDS[pair % LARGE_KINDS.length], x, y - 0.6, pen.random(4, 5), color]);
      corals.push(['brain', x + 2.4, y - 4.6, 1.7, CREST_COLORS[(placed + 3) % CREST_COLORS.length]]);
    } else corals.push([SMALL_KINDS[pair % SMALL_KINDS.length], x, y + 3.6, pen.random(2.6, 3.3), color]);
    placed++;
  }
  return corals;
}

/** Fine crête d'écume, là où la houle casse sur les éperons. */
function drawBreaker(pen: SettlementPen, crestAt: CrestLine, [from, to, distance]: number[]) {
  const line = [0, 0.25, 0.5, 0.75, 1].map((share, i): Point => {
    const [x, y] = crestAt(interpolate(from, to, share));
    return [x, y + distance + (i % 2 ? 0.9 : 0)];
  });
  pen.taperedLine(line, 1.7, pen.style.foam, 0.05);
  pen.line(shifted(line.slice(1, 4), 0, 1.3), 0.45, 0.5);
}
