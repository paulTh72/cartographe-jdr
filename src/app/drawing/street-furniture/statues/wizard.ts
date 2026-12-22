/**
 * wizard
 * Le mage vu du dessus, tourné vers le bas : robe à plis, chapeau pointu replié, livre ouvert et bâton à boule dorée.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { drawBeam, smoothClosed, strokeArc, strokeCurve } from '../shape-tools.js';
import { drawBronze, drawFolds, drawGoldBall } from './bronze.js';

const ROBE_FOLDS = 15;
const ROBE = smoothClosed(
  Array.from({ length: ROBE_FOLDS }, (_, i) => pointAround(0, -0.2, (i / ROBE_FOLDS) * TAU, i % 2 ? 2.65 : 3.1)),
);
const HAT_BRIM = smoothClosed(
  roundPoints(0, 0, 1, 12).map(([x, y], i): Point => [x * (1.85 + 0.12 * Math.sin(i * 2)), y * 1.75]),
);
const HAT_CONE = smoothClosed([
  [-1.05, 0.1],
  [-0.7, 0.85],
  [0.2, 1],
  [0.95, 0.5],
  [0.9, -0.5],
  [0.3, -1.6],
  [-0.5, -2.9],
  [-1.1, -3.2],
  [-0.7, -2.1],
  [-1, -0.9],
]);
const BOOK = smoothClosed(
  [
    [-1.7, -0.9],
    [-0.8, -1.1],
    [0, -0.8],
    [0.8, -1.1],
    [1.7, -0.9],
    [1.7, 0.9],
    [0.8, 0.8],
    [0, 1.1],
    [-0.8, 0.8],
    [-1.7, 0.9],
  ],
  3,
);

/** Dessine le mage ; `paper` est la couleur de son livre. */
export function drawWizard(pen: SacredPen, bronze: string, paper: string) {
  drawRobe(pen, bronze);
  for (const side of [-1, 1]) drawSleeve(pen, bronze, side);
  drawStaff(pen);
  pen.placed(-2.1, 2.5, -0.2, () => drawBook(pen, paper));
  drawHat(pen, bronze);
}

function drawRobe(pen: SacredPen, bronze: string) {
  drawBronze(pen, ROBE, shiftTone(bronze, -0.06), {
    outline: 0.68,
    rise: 0.9,
    details() {
      for (let i = 0; i < ROBE_FOLDS; i++) {
        const angle = ((i + 0.5) / ROBE_FOLDS) * TAU;
        pen.stroke(pointAround(0, -0.2, angle, 1.2), pointAround(0, -0.2, angle + 0.06, 3), 0.2, pen.ink(0.7), 0.06);
        if (i % 2) continue;
        const litFold = shiftTone(bronze, 0.22);
        pen.stroke(pointAround(0, -0.2, angle + 0.2, 1.5), pointAround(0, -0.2, angle + 0.2, 2.6), 0.36, litFold, 0.04);
      }
    },
  });
}

function drawSleeve(pen: SacredPen, bronze: string, side: number) {
  const sleeve = smoothClosed([
    [side * 0.9, -0.6],
    [side * 2.2, -0.2],
    [side * 2.9, 1.1],
    [side * 2.6, 2.3],
    [side * 1.7, 2.1],
    [side * 1.1, 0.9],
  ]);
  const drawFold = () =>
    drawFolds(pen, [
      [
        [side * 1.5, 0.2],
        [side * 2.2, 1.9],
      ],
    ]);
  drawBronze(pen, sleeve, shiftTone(bronze, 0.1), { outline: 0.52, details: drawFold });
}

/** Le bâton, sa boule et les deux griffes qui la tiennent. */
function drawStaff(pen: SacredPen) {
  drawBeam(pen, [2.5, -3.6], [2.2, 4.6], 0.42, shiftTone(pen.look.wood, 0.15));
  drawGoldBall(pen, 2.2, 4.7, 0.85);
  strokeArc(pen, 2.2, 4.8, 1, Math.PI * 0.6, 1.5, 0.28);
  strokeArc(pen, 2.2, 4.8, 1, Math.PI * 0.4, -1.5, 0.28);
}

function drawBook(pen: SacredPen, paper: string) {
  pen.castShadow(BOOK, 0.7);
  pen.fill(BOOK, shiftTone(paper, 0.2));
  pen.stroke([0, -0.85], [0, 1.05], 0.26, pen.ink());
  for (const side of [-1, 1])
    for (const lineY of [-0.5, -0.1, 0.3])
      pen.stroke([side * 0.35, lineY + 0.08], [side * 1.35, lineY], 0.14, pen.ink(0.7), 0.05);
  pen.outline(BOOK, 0.34);
}

function drawHat(pen: SacredPen, bronze: string) {
  drawBronze(pen, HAT_BRIM, shiftTone(bronze, 0.12), { outline: 0.58, rise: 0.8 });
  drawBronze(pen, HAT_CONE, shiftTone(bronze, 0.02), {
    outline: 0.5,
    rise: 0.7,
    details() {
      const band: Point[] = [
        [-1, 0],
        [-0.3, 0.55],
        [0.4, 0.5],
        [1, 0.1],
      ];
      strokeCurve(pen, band, 0.5, pen.accents.gold);
      drawFolds(pen, [
        [
          [-0.2, -0.4],
          [-0.5, -2.4],
        ],
        [
          [0.3, -0.5],
          [0, -1.5],
        ],
      ]);
    },
  });
}
