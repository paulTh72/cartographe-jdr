/**
 * knight
 * Le chevalier vu du dessus, tourné vers le bas : cape, épée tendue, épaulières, écu et cimier doré.
 */
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { drawBeam, drawRimmedDisc, smoothClosed, strokeCurve } from '../shape-tools.js';
import { drawBronze } from './bronze.js';

export const KNIGHT_CAPE = smoothClosed([
  [-1.7, -0.3],
  [-2.3, -2],
  [-1.9, -3.9],
  [-0.6, -3.5],
  [0.5, -4.3],
  [1.7, -3.7],
  [2.3, -2],
  [1.8, -0.3],
]);
/** Plis de la cape : leur haut puis leur bas, en x. */
const CAPE_FOLDS = [
  [-1.1, -1.6],
  [-0.35, -0.6],
  [0.4, 0.5],
  [1.1, 1.5],
];
const SHOULDERS = smoothClosed([
  [-2.3, -0.2],
  [-1.4, -1],
  [0, -1.15],
  [1.4, -1],
  [2.3, -0.2],
  [1.5, 0.8],
  [0, 1],
  [-1.5, 0.8],
]);
const SHIELD = smoothClosed([
  [-3.7, 0.5],
  [-2.4, 0.2],
  [-1.4, 0.9],
  [-1.6, 2.2],
  [-2.9, 3.2],
  [-3.8, 2.1],
]);
const BLADE: Point[] = [
  [1.05, 2],
  [1.65, 1.9],
  [2.35, 5.4],
  [2.2, 6.3],
  [1.75, 5.55],
];
const CREST = smoothClosed([
  [0, 0.55],
  [0.32, -0.2],
  [0.35, -1.3],
  [0.05, -2.1],
  [-0.3, -1.3],
  [-0.3, -0.2],
]);

/** Dessine le chevalier. */
export function drawKnight(pen: SacredPen, bronze: string) {
  drawCape(pen, bronze);
  drawSwordArm(pen, bronze);
  drawBronze(pen, SHOULDERS, shiftTone(bronze, 0.05), { rise: 0.8 });
  for (const side of [-1, 1]) drawPauldron(pen, bronze, side);
  drawShield(pen, bronze);
  drawHelmet(pen, bronze);
}

function drawCape(pen: SacredPen, bronze: string) {
  drawBronze(pen, KNIGHT_CAPE, shiftTone(bronze, -0.14), {
    rise: 0.8,
    details() {
      for (const [topX, bottomX] of CAPE_FOLDS) {
        pen.stroke([topX, -0.6], [bottomX, -3.7], 0.22, pen.ink(0.75), 0.06);
        pen.stroke([topX + 0.3, -0.9], [bottomX + 0.35, -3.2], 0.4, shiftTone(bronze, 0.22), 0.06);
      }
    },
  });
}

/** Le bras droit, l'épée pointée vers l'avant et sa garde. */
function drawSwordArm(pen: SacredPen, bronze: string) {
  const { gold } = pen.accents;
  drawBeam(pen, [2, 0.6], [1.1, 2.1], 0.85, shiftTone(bronze, 0.12));
  drawBronze(pen, BLADE, shiftTone(gold, 0.4), { outline: 0.7, rise: 0.9 });
  pen.stroke([1.4, 2.2], [2.05, 5.6], 0.14, pen.ink(0.7));
  drawBeam(pen, [0.35, 2.35], [2.2, 1.95], 0.42, gold);
}

function drawPauldron(pen: SacredPen, bronze: string, side: number) {
  const plate = smoothClosed([
    [side * 1.2, -0.8],
    [side * 2.3, -1],
    [side * 2.9, -0.1],
    [side * 2.3, 0.8],
    [side * 1.3, 0.7],
  ]);
  drawBronze(pen, plate, shiftTone(bronze, 0.16), { outline: 0.5, rise: 0.4 });
  strokeCurve(
    pen,
    [
      [side * 1.7, -0.7],
      [side * 2.05, 0],
      [side * 1.7, 0.6],
    ],
    0.17,
    pen.ink(0.8),
  );
}

/** L'écu à la croix dorée. */
function drawShield(pen: SacredPen, bronze: string) {
  const { gold } = pen.accents;
  drawBronze(pen, SHIELD, shiftTone(bronze, 0.02), {
    rise: 0.9,
    details() {
      pen.stroke([-3.6, 1.1], [-1.6, 1.8], 0.42, gold, 0);
      pen.stroke([-2.3, 0.4], [-2.9, 3], 0.42, gold, 0);
    },
  });
  drawRimmedDisc(pen, -2.6, 1.45, 0.32, 0.16, gold);
}

function drawHelmet(pen: SacredPen, bronze: string) {
  drawBronze(pen, roundPoints(0, 0.1, 1.02, 16), shiftTone(bronze, 0.18), { outline: 0.5 });
  // la visière et son nasal
  pen.stroke([-0.6, 0.72], [0.6, 0.72], 0.26, pen.ink());
  pen.stroke([0, 0.4], [0, 1.05], 0.18, pen.ink(0.9));
  drawBronze(pen, CREST, pen.accents.gold, { outline: 0.4, rise: 0.4 });
  for (const barY of [0, -0.5, -1, -1.5]) pen.stroke([-0.2, barY], [0.2, barY - 0.12], 0.13, pen.ink(0.7));
}
