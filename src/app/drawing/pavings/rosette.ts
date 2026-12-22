/**
 * rosette
 * Le pavage en rosace : une étoile au milieu de la place, puis des anneaux de dalles rayonnantes jusqu'aux bords.
 */
import { TAU } from '../../core/constants.js';
import { shadeColor } from '../plazas/plaza-colors.js';
import { polarPoint } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { type PavingArea, PavingPen, randomForStone } from './paving-pen.js';

const ROSETTE_SEED = 55;
/** Rayon du médaillon qui porte l'étoile. */
const MEDALLION_RADIUS = 11;
/** Branches de l'étoile : longues et courtes en alternance, et leur largeur au pied. */
const STAR_BRANCHES = 16;
const LONG_BRANCH = 10.2;
const SHORT_BRANCH = 6.5;
const BRANCH_FOOT = 3.6;
/** Un anneau sur quatre est un cordon étroit de pierre sombre. */
const RINGS_PER_CORDON = 4;
const CORDON = { depth: 3, stoneLength: 5 };
const RING = { depth: 6.2, stoneLength: 8.5 };
/** Ce qu'un tirage ajoute à la largeur d'un anneau ordinaire. */
const RING_DEPTH_SPREAD = 1.2;
/** Jeu entre deux dalles. */
const STONE_GAP = 0.3;

/** Rosace centrée sur `center` ; seules les dalles proches de la partie à dessiner sont posées. */
export function drawRosette(pen: PavingPen, area: PavingArea, center: Point) {
  const darkStone = pen.accentStone('#a9785a', 0.42),
    farthest = Math.max(
      ...[area.left, area.right].flatMap((x) =>
        [area.top, area.bottom].map((y) => Math.hypot(x - center[0], y - center[1])),
      ),
    );
  pen.fillBed(area, pen.shadeGround(-0.12));
  let radius = MEDALLION_RADIUS;
  for (let ring = 0; radius < farthest; ring++) {
    const random = randomForStone(ring, 0, ROSETTE_SEED),
      isCordon = ring % RINGS_PER_CORDON === RINGS_PER_CORDON - 1,
      depth = isCordon ? CORDON.depth : RING.depth + random() * RING_DEPTH_SPREAD;
    drawRing(pen, area, center, { ring, radius, depth, turn: random(), cordonColor: isCordon ? darkStone : '' });
    radius += depth;
  }
  drawStar(pen, center, darkStone);
  pen.wear(area, 0.45, ROSETTE_SEED);
}

/** Un anneau : son rang, son rayon intérieur, sa largeur, le départ de ses dalles, et sa couleur si c'est un cordon. */
interface RosetteRing {
  ring: number;
  radius: number;
  depth: number;
  turn: number;
  cordonColor: string;
}

/** Les dalles d'un anneau, courbées comme lui. */
function drawRing(pen: PavingPen, area: PavingArea, [centerX, centerY]: Point, rosetteRing: RosetteRing) {
  const { ring, radius, depth, turn, cordonColor } = rosetteRing,
    count = Math.round((TAU * radius) / (cordonColor ? CORDON.stoneLength : RING.stoneLength)),
    margin = RING.stoneLength;
  for (let i = 0; i < count; i++) {
    const from = ((i + turn) / count) * TAU + STONE_GAP / radius,
      to = ((i + 1 + turn) / count) * TAU - STONE_GAP / radius,
      middle = (from + to) / 2,
      [x, y] = polarPoint(middle, radius, centerX, centerY);
    if (x < area.left - margin || x > area.right + margin || y < area.top - margin || y > area.bottom + margin)
      continue;
    const outer = radius + depth - STONE_GAP,
      random = randomForStone(i, ring + 1, ROSETTE_SEED),
      color = cordonColor ? shadeColor(cordonColor, (random() - 0.5) * 0.1) : pen.stoneColor(random, 0.08, 0.1),
      corners = [
        ...[from, middle, to].map((angle) => polarPoint(angle, radius, centerX, centerY)),
        ...[to, middle, from].map((angle) => polarPoint(angle, outer, centerX, centerY)),
      ];
    pen.stone(corners, color, random, 0.34);
  }
}

/** Le médaillon du milieu et son étoile à facettes. */
function drawStar(pen: PavingPen, center: Point, darkStone: string) {
  const [x, y] = center,
    random = randomForStone(0, 0, ROSETTE_SEED + 1);
  pen.fillEllipse(x, y, MEDALLION_RADIUS, MEDALLION_RADIUS, 0, pen.shadeGround(0.05));
  const rim = Array.from({ length: 25 }, (_, i) => polarPoint((i / 24) * TAU, MEDALLION_RADIUS, x, y));
  pen.curve(rim, 0.6, pen.jointColor, 0.6);
  for (let i = 0; i < STAR_BRANCHES; i++) {
    const angle = (i * TAU) / STAR_BRANCHES,
      isShort = i % 2 === 1,
      halfWidth = TAU / STAR_BRANCHES / 2,
      color = isShort ? pen.shadeGround(-0.12) : darkStone,
      tip = polarPoint(angle, isShort ? SHORT_BRANCH : LONG_BRANCH, x, y);
    pen.stone([center, polarPoint(angle - halfWidth, BRANCH_FOOT, x, y), tip], color, random, 0.3);
    pen.stone([center, tip, polarPoint(angle + halfWidth, BRANCH_FOOT, x, y)], shadeColor(color, 0.12), random, 0.24);
  }
}
