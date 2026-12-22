/**
 * horseman
 * Le cavalier vu du dessus : cheval tourné vers le bas, une patte levée, tapis de selle doré, cape et lance.
 */
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { drawBeam, mirrored, smoothClosed, strokeCurve } from '../shape-tools.js';
import { drawBronze, drawFolds, drawLeg } from './bronze.js';

export const HORSE_BODY = smoothClosed(
  mirrored([
    [0, -3.9],
    [1.15, -3.6],
    [1.75, -2.4],
    [1.35, -0.7],
    [1.5, 0.8],
    [1.25, 2],
    [0.72, 3],
    [0.78, 4],
    [0.5, 5.1],
    [0, 5.4],
  ]),
);
const TAIL = smoothClosed([
  [-0.35, -3.6],
  [-0.8, -4.8],
  [-0.3, -6],
  [0.5, -6.4],
  [0.4, -5],
  [0.4, -3.7],
]);
/** Les pattes : attache, genou, sabot. Celle de gauche, devant, est levée. */
const LEGS: Point[][] = [
  [
    [0.9, 1.7],
    [1.75, 2.6],
    [1.65, 3.6],
  ],
  [
    [-0.9, 1.5],
    [-2.2, 2.3],
    [-1.9, 4.1],
  ],
  [
    [1.1, -3.2],
    [1.75, -4],
    [1.7, -4.7],
  ],
  [
    [-1.1, -3.2],
    [-1.8, -3.9],
    [-1.8, -4.6],
  ],
];
const MANE = smoothClosed([
  [0, 3.7],
  [0.35, 3],
  [0.15, 2.6],
  [0.5, 2],
  [0.2, 1.6],
  [0.4, 1],
  [-0.1, 0.9],
  [-0.3, 1.8],
  [-0.25, 2.8],
]);
const SADDLECLOTH = smoothClosed([
  [-1.8, -1.9],
  [1.8, -1.9],
  [1.85, 0.35],
  [-1.85, 0.35],
]);
const CAPE = smoothClosed([
  [-1, -0.7],
  [-1.35, -1.9],
  [-0.6, -2.6],
  [0.3, -2.3],
  [1.2, -2.55],
  [1.1, -0.7],
]);
const LANCE: Point[] = [
  [2.35, 0.1],
  [2.8, 0],
  [3.7, 3.9],
  [3.7, 5],
  [3.25, 4.1],
];
const SHOULDERS = smoothClosed([
  [-1.6, -0.7],
  [-0.95, -1.25],
  [0.95, -1.25],
  [1.6, -0.7],
  [0.95, 0],
  [-0.95, 0],
]);

/** Dessine le cavalier et son cheval. */
export function drawHorseman(pen: SacredPen, bronze: string) {
  drawHorse(pen, bronze);
  drawHorseHead(pen, bronze);
  drawRider(pen, bronze);
}

function drawHorse(pen: SacredPen, bronze: string) {
  drawBronze(pen, TAIL, shiftTone(bronze, -0.18), {
    outline: 0.45,
    rise: 0.4,
    details: () =>
      drawFolds(pen, [
        [
          [0, -3.8],
          [-0.3, -5.6],
        ],
        [
          [0.2, -3.8],
          [0.2, -6],
        ],
      ]),
  });
  for (const leg of LEGS) drawLeg(pen, leg, 1.1, bronze);
  drawBronze(pen, HORSE_BODY, shiftTone(bronze, 0.04), {
    outline: 0.7,
    rise: 1.1,
    details() {
      const [lightX, lightY] = pen.light;
      pen.fill(roundPoints(lightX * 0.7, -2.8 + lightY * 0.5, 0.75, 14), shiftTone(bronze, 0.22));
      pen.stroke([0, -3.6], [0, -2.2], 0.16, pen.ink(0.6));
    },
  });
}

/** Les oreilles, les yeux, la bride et la crinière. */
function drawHorseHead(pen: SacredPen, bronze: string) {
  for (const side of [-1, 1]) {
    const ear = smoothClosed([
      [side * 0.3, 3.3],
      [side * 0.75, 2.5],
      [side * 0.95, 2.9],
      [side * 0.7, 3.6],
    ]);
    drawBronze(pen, ear, shiftTone(bronze, 0.2), { outline: 0.4, rise: 0.2 });
    pen.disc(side * 0.55, 4.05, 0.13, pen.ink(), 7);
    pen.disc(side * 0.2, 5.15, 0.09, pen.ink(), 6);
    strokeCurve(
      pen,
      [
        [side * 0.7, 4.4],
        [side * 1.1, 2.6],
        [side * 0.5, 0.9],
      ],
      0.2,
      pen.ink(0.9),
    );
  }
  pen.stroke([-0.6, 4.55], [0.6, 4.55], 0.16, pen.ink(0.8));
  drawBronze(pen, MANE, shiftTone(bronze, -0.25), { outline: 0.4, rise: 0.3 });
}

function drawRider(pen: SacredPen, bronze: string) {
  const { gold } = pen.accents;
  drawBronze(pen, SADDLECLOTH, gold, { outline: 0.5, rise: 0.4 });
  drawBronze(pen, CAPE, shiftTone(bronze, -0.14), {
    outline: 0.5,
    details: () =>
      drawFolds(
        pen,
        [-0.7, 0, 0.7].map((x): [Point, Point] => [
          [x * 0.7, -0.9],
          [x * 1.15, -2.3],
        ]),
      ),
  });
  drawBeam(pen, [1.3, -0.3], [2.8, 0.8], 0.75, shiftTone(bronze, 0.12));
  drawBronze(pen, LANCE, shiftTone(gold, 0.4), { outline: 0.65, rise: 0.9 });
  pen.disc(2.75, 0.8, 0.42, pen.ink(), 12);
  drawBronze(pen, SHOULDERS, shiftTone(bronze, 0.1), { outline: 0.55 });
  drawBronze(pen, roundPoints(0, -0.6, 0.74, 16), shiftTone(bronze, 0.18), { outline: 0.5 });
  pen.stroke([0, -1.25], [0, 0.05], 0.24, gold, 0);
  pen.stroke([-0.4, -0.15], [0.4, -0.15], 0.18, pen.ink());
}
