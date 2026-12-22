/**
 * roof-ridge
 * Ce qui finit un toit : faîte et arêtes, et les bouts propres à certains styles (pignons à redents, poutres croisées).
 */
import type { RoofPart } from './house-parts.js';
import { boxPoints, type HousePen, type Point, shiftTone } from './house-pen.js';
import { hipReach, type RoofShape } from './roof-shape.js';

/** Épaisseur du faîte : ligatures du chaume, planche du bois, tuiles faîtières. */
const RIDGE_WIDTH = { straw: 1.25, wood: 0.95, tiles: 0.9 };
/** Écart entre deux tuiles faîtières. */
const RIDGE_TILE_STEP = 1.7;
/** Hauteur d'une marche de pignon à redents, et nombre de marches minimum de chaque côté du faîte. */
const GABLE_STEP = 1.6;
const FEWEST_GABLE_STEPS = 3;

/** Arêtes des croupes, noues d'une aile, puis le faîte. */
export function drawRidges(pen: HousePen, part: RoofPart, shape: RoofShape, tone: string) {
  const { halfWidth, halfHeight, ridgeStart, ridgeEnd } = shape,
    width = pen.look.outlineWidth;
  for (const side of [-1, 1]) {
    const startHip = hipReach(part.start, halfHeight),
      endHip = hipReach(part.end, halfHeight);
    if (startHip) pen.stroke(ridgeStart, [-halfWidth, side * startHip], width * 0.5, pen.ink(0.85), 0.02, 0.6);
    if (endHip) pen.stroke(ridgeEnd, [halfWidth, side * endHip], width * 0.5, pen.ink(0.85), 0.02, 0.6);
    if (part.start === 'valley')
      pen.stroke(ridgeStart, [-halfWidth, side * halfHeight], width * 0.6, pen.ink(0.9), 0.01);
  }
  if (part.isDormer) pen.stroke(ridgeStart, ridgeEnd, width * 0.6, pen.ink(0.9), 0, 0.8);
  else drawRidge(pen, ridgeStart, ridgeEnd, tone);
}

/** Le faîte, selon la matière du toit. */
function drawRidge(pen: HousePen, start: Point, end: Point, tone: string) {
  const { texture } = pen.roofLook,
    along = (y: number): [Point, Point] => [
      [start[0], y],
      [end[0], y],
    ];
  if (texture === 'thatch' || texture === 'palms') {
    pen.stroke(start, end, RIDGE_WIDTH.straw, shiftTone(tone, 0.18), 0.01, 0.8);
    for (const side of [-1, 1]) pen.detail(...along(side * 0.6), 1.3, 0.85, 0.01);
    for (let x = start[0] + 0.8; x < end[0]; x += pen.random(1.3, 2)) pen.detail([x, -0.6], [x + 0.4, 0.6], 1.2, 0.85);
  } else if (texture === 'planks' || texture === 'shingles') {
    pen.stroke(start, end, RIDGE_WIDTH.wood, shiftTone(tone, 0.22), 0.006, 0.9);
    for (const side of [-1, 1]) pen.detail(...along(side * 0.48), 1.3, 0.9, 0.006);
  } else {
    pen.stroke(start, end, RIDGE_WIDTH.tiles, shiftTone(tone, 0.2), 0.004, 0.9);
    for (let x = start[0] + 1; x < end[0]; x += RIDGE_TILE_STEP) pen.detail([x, -0.45], [x, 0.45], 1, 0.75);
    pen.stroke(...along(0.45), pen.look.outlineWidth * 0.5, pen.ink(0.95), 0.004);
    pen.detail(...along(-0.45), 1, 0.6, 0.004);
  }
}

/** Les pignons d'un toit : à redents, à poutres croisées, ou simple planche de rive. */
export function drawGables(pen: HousePen, part: RoofPart, { halfWidth, halfHeight }: RoofShape) {
  for (const side of [-1, 1] as const) {
    if ((side < 0 ? part.start : part.end) !== 'gable') continue;
    const x = side * halfWidth;
    if (part.isDormer) {
      const front = x - side * 0.35;
      pen.stroke([front, -halfHeight * 0.7], [front, halfHeight * 0.7], 0.5, shiftTone(pen.look.stone, 0.4), 0, 0.9);
    } else if (part.gableStyle === 'stepped') drawSteppedGable(pen, x, side, halfHeight);
    else if (part.gableStyle === 'crossedBeams') drawCrossedBeams(pen, x, side);
    else pen.detail([x - side * 0.55, -halfHeight], [x - side * 0.55, halfHeight], 1.4, 0.7, 0.01);
  }
}

/** Mur de pignon en escalier, plus épais au milieu : une pierre par marche. */
function drawSteppedGable(pen: HousePen, x: number, side: 1 | -1, halfHeight: number) {
  const count = Math.max(FEWEST_GABLE_STEPS, Math.round(halfHeight / GABLE_STEP)),
    halfStone = (0.62 * halfHeight) / count,
    limit = halfHeight + 0.3;
  for (let i = -count; i <= count; i++) {
    const y = (i * halfHeight) / (count + 0.35),
      inner = x - side * (0.55 + (1 - Math.abs(i) / (count + 1)) * 0.5),
      outer = x + side * 0.75,
      top = Math.max(-limit, y - halfStone),
      bottom = Math.min(limit, y + halfStone),
      stone = boxPoints((inner + outer) / 2, (top + bottom) / 2, Math.abs(outer - inner), bottom - top);
    pen.fill(stone, shiftTone(pen.look.stone, pen.shadowOf(0, i) > 0.5 ? -0.08 : 0.12));
    pen.outline(stone, pen.look.outlineWidth * 0.5);
  }
}

/** Deux poutres croisées au bout du faîte : l'encre, puis le bois par-dessus. */
function drawCrossedBeams(pen: HousePen, x: number, side: 1 | -1) {
  for (const slant of [-1, 1]) {
    const from: Point = [x - side * 1.1, -slant * 1.7],
      to: Point = [x + side * 1.3, slant * 1.1];
    pen.stroke(from, to, 0.95, pen.ink(), 0, 0.8);
    pen.stroke(from, to, 0.45, shiftTone(pen.look.wood, 0.1), 0, 0.8);
  }
}
