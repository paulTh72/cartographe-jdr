/**
 * engraved-drawing
 * Dessine les montagnes gravées du style DnD encre. Pour chaque pic, du fond vers l'avant : le parchemin, l'ombre légère,
 * la neige, les longs traits de pente, l'arête, puis les deux bords. Le pied reste ouvert. L'eau vient en dernier.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { engraveSlope, SNOW_DESCENT } from './engraved-hatching.js';
import { ENGRAVED_GROUPS, type EngravedPeak } from './engraved-models.js';
import { EngravedSlope } from './engraved-slope.js';
import { inkRock } from './mountain-lines.js';
import type { MountainLook } from './mountain-looks.js';
import { drawSpring, type SpringWater } from './mountain-springs.js';

/** Points le long d'un bord, et le long de l'arête centrale. */
const EDGE_STEPS = 20;
const RIDGE_STEPS = 14;
/** Part de l'arête qui reste visible. */
const VISIBLE_RIDGE_STEPS = 12;
/** Lavis brun très léger du versant à l'ombre. */
const SHADE_WASH = 'rgba(120,86,46,.13)';
/** Coulées de neige : leur nombre et leur longueur, en part de la hauteur. */
const SNOW_FINGERS = 12;
const SNOW_FINGER_LENGTH = 0.16;
/** Un trait au sol pour cette largeur de montagne. */
const GROUND_STROKE_GAP = 8;

/** Dessine le groupe de pics gravés du modèle `modelIndex`, le pied en (0, 0), et ses cours d'eau. */
export function drawEngravedMountain(
  pen: TreePen,
  look: MountainLook,
  modelIndex: number,
  { snowy, ...water }: SpringWater & { snowy: boolean },
) {
  const { peaks, cave } = ENGRAVED_GROUPS[modelIndex],
    reach = Math.max(...peaks.map(({ x, leftWidth, rightWidth }) => Math.abs(x) + Math.max(leftWidth, rightWidth)));
  pen.groundShadow(reach * 0.9, look.ground, look.groundStrength);
  for (const peak of peaks) drawEngravedPeak(pen, look, peak, snowy);
  drawGroundStrokes(pen, look, reach);
  drawSpring(pen, look, cave, water);
}

function drawEngravedPeak(pen: TreePen, look: MountainLook, peak: EngravedPeak, snowy: boolean) {
  const { context } = pen,
    slope = new EngravedSlope(peak, pen.random),
    leftEdge = slope.lineDown(-1, 0, 1, EDGE_STEPS),
    rightEdge = slope.lineDown(1, 0, 1, EDGE_STEPS),
    foot = [0.8, 0.5, 0, -0.5, -0.8].map((side) => slope.pointAt(side, 1));
  context.save();
  pen.traceOutline([...[...leftEdge].reverse(), ...rightEdge.slice(1), ...foot]);
  pen.fillGradient(
    [0, -peak.height * 0.3],
    [0, 5],
    [
      [0, look.rock.litTop],
      [1, look.rock.litFoot],
    ],
  );
  context.clip();
  if (snowy) paintSnow(pen, look, slope);
  engraveFaces(pen, look, slope, { rightEdge, snowy });
  context.restore();
  // plus de poids du côté de l'ombre ; le sommet reste pointu
  inkRock(pen, leftEdge, (t) => 1.6 * Math.min(1, 0.5 + t * 4) * (1 - t * 0.6) + 0.25, look.ink);
  inkRock(pen, rightEdge, (t) => 2.7 * Math.min(1, 0.45 + t * 5) * (1 - t * 0.7) + 0.2, look.ink);
}

/** Lavis de l'ombre à droite de l'arête centrale, traits gravés, puis l'arête elle-même. */
function engraveFaces(
  pen: TreePen,
  look: MountainLook,
  slope: EngravedSlope,
  { rightEdge, snowy }: { rightEdge: Point[]; snowy: boolean },
) {
  const ridge = Array.from({ length: RIDGE_STEPS + 1 }, (_, i) =>
    slope.pointAt(slope.ridgeSideAt(i / RIDGE_STEPS), i / RIDGE_STEPS),
  );
  pen.traceOutline([...ridge, slope.pointAt(0.5, 1), slope.pointAt(0.8, 1), ...[...rightEdge].reverse()]);
  pen.context.fillStyle = SHADE_WASH;
  pen.context.fill();
  engraveSlope(pen, look, slope, snowy);
  const visibleRidge = ridge.slice(0, VISIBLE_RIDGE_STEPS + 1);
  inkRock(pen, visibleRidge, (t) => 1.7 * Math.min(1, 0.4 + t * 4) * (1 - t * 0.75), look.ink);
}

/** Neige du sommet, laissée presque blanche, au bord en coulées inégales qui suivent la pente. */
function paintSnow(pen: TreePen, look: MountainLook, slope: EngravedSlope) {
  const snowEdge: Point[] = [];
  for (let i = 0; i <= SNOW_FINGERS; i++) {
    const finger = i % 2 ? pen.random() * SNOW_FINGER_LENGTH : 0;
    snowEdge.push(slope.pointAt((i / SNOW_FINGERS) * 2 - 1, SNOW_DESCENT + finger));
  }
  pen.traceOutline([slope.pointAt(0, 0), ...snowEdge]);
  pen.context.fillStyle = look.snow.highlight;
  pen.context.fill();
  pen.ribbon(snowEdge, () => look.hatchWidth, look.snowEdge);
}

/** Petits traits devant le pied : la montagne est posée sur le sol. */
function drawGroundStrokes(pen: TreePen, look: MountainLook, reach: number) {
  for (let i = 0; i < reach / GROUND_STROKE_GAP; i++) {
    const x = (pen.random() * 2 - 1) * reach * 0.9,
      y = 5 + pen.random() * 3,
      length = 4 + pen.random() * 8;
    const stroke: Point[] = [
      [x, y],
      [x + length * 0.5, y - 0.8],
      [x + length, y + 0.4],
    ];
    pen.stroke(stroke, look.hatchWidth, fadeColor(look.ink, 0.6), 0.1);
  }
}
