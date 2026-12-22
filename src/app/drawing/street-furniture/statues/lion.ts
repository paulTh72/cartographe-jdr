/**
 * lion
 * Le lion vu du dessus, tourné vers le bas : corps couché, crinière en deux rangs de mèches, une patte sur une boule dorée.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointAround } from '../../trade-houses/hand-shapes.js';
import { mirrored, smoothClosed, strokeCurve, tubeOutline } from '../shape-tools.js';
import { drawBronze, drawGoldBall } from './bronze.js';

export const LION_BODY = smoothClosed(
  mirrored([
    [0, -4.4],
    [1.5, -4.1],
    [2.2, -2.9],
    [1.5, -1.4],
    [1.6, 0.2],
    [1.5, 1.8],
    [0, 2.4],
  ]),
);
const TAIL = tubeOutline([
  [0.3, -4, 0.3],
  [1.8, -4.7, 0.28],
  [3, -3.7, 0.26],
  [2.9, -2.2, 0.24],
  [2.5, -1.4, 0.24],
]);
const TAIL_TUFT = smoothClosed([
  [2.2, -1.5],
  [2.9, -1.4],
  [2.9, -0.3],
  [2.4, 0.3],
  [1.95, -0.5],
]);
/** Rangs de la crinière, du dehors au dedans, autour de la tête. */
const MANE_CENTER_Y = 1.9;
const MANE_ROWS = [
  { radius: 2.5, lightness: -0.24, lockCount: 15, turn: 0 },
  { radius: 1.95, lightness: -0.1, lockCount: 13, turn: 0.2 },
];
const FACE = smoothClosed(
  mirrored([
    [0, 0.9],
    [0.85, 1.2],
    [1.05, 2.1],
    [0.7, 2.9],
    [0.55, 3.7],
    [0, 3.95],
  ]),
);

/** Dessine le lion. */
export function drawLion(pen: SacredPen, bronze: string) {
  drawBronze(pen, TAIL, bronze, { outline: 0.5, rise: 0.4 });
  drawBronze(pen, TAIL_TUFT, shiftTone(bronze, -0.25), { outline: 0.4, rise: 0.3 });
  for (const side of [-1, 1]) drawPaws(pen, bronze, side);
  drawBronze(pen, LION_BODY, shiftTone(bronze, 0.05), { outline: 0.66, rise: 0.9, details: () => drawRibs(pen) });
  for (const row of MANE_ROWS) drawManeRow(pen, bronze, row);
  drawFace(pen, bronze);
  drawGoldBall(pen, 1.35, 5, 0.95);
}

/** La cuisse et la patte de devant d'un côté ; celle de droite est en retrait, sur la boule. */
function drawPaws(pen: SacredPen, bronze: string, side: number) {
  const thigh = smoothClosed([
      [side, -3.6],
      [side * 2.5, -3.5],
      [side * 2.8, -1.9],
      [side * 2.3, -0.7],
      [side * 1.2, -1.2],
    ]),
    pawY = side > 0 ? 4.2 : 5,
    foreleg = smoothClosed([
      [side * 0.8, 1.4],
      [side * 1.9, 1.6],
      [side * 1.9, pawY],
      [side * 1.4, pawY + 0.6],
      [side * 0.7, pawY],
    ]);
  drawBronze(pen, thigh, shiftTone(bronze, 0.02), { outline: 0.58 });
  drawBronze(pen, foreleg, shiftTone(bronze, 0.1), { outline: 0.52 });
  for (const toeX of [-0.25, 0.15])
    pen.stroke([side * 1.3 + toeX, pawY - 0.1], [side * 1.3 + toeX, pawY + 0.5], 0.17, pen.ink(0.9));
}

function drawRibs(pen: SacredPen) {
  for (const ribY of [-2.6, -1.7, -0.8])
    for (const side of [-1, 1]) {
      const rib: Point[] = [
        [side * 1.5, ribY],
        [side, ribY + 0.25],
        [side * 0.6, ribY + 0.2],
      ];
      strokeCurve(pen, rib, 0.17, pen.ink(0.6));
    }
  pen.stroke([0, -4], [0, 0], 0.2, pen.ink(0.6));
}

function drawManeRow(
  pen: SacredPen,
  bronze: string,
  { radius, lightness, lockCount, turn }: (typeof MANE_ROWS)[number],
) {
  const locks = Array.from({ length: lockCount * 2 }, (_, i) => {
    const reach = i % 2 ? radius * 0.8 : radius * (1 + 0.07 * Math.sin(i * 1.9));
    return pointAround(0, MANE_CENTER_Y, turn + (i / lockCount / 2) * TAU, reach);
  });
  drawBronze(pen, locks, shiftTone(bronze, lightness), { outline: 0.52 });
  for (let i = 0; i < lockCount; i++) {
    const angle = turn + (i / lockCount) * TAU;
    pen.stroke(
      pointAround(0, MANE_CENTER_Y, angle, radius * 0.5),
      pointAround(0, MANE_CENTER_Y, angle + 0.08, radius * 0.86),
      0.18,
      pen.ink(0.75),
      0.12,
    );
  }
}

/** Les oreilles, le museau, les yeux et la truffe. */
function drawFace(pen: SacredPen, bronze: string) {
  for (const side of [-1, 1]) drawBronze(pen, roundPoints(side * 0.95, 1.45, 0.45, 14), shiftTone(bronze, 0.2));
  drawBronze(pen, FACE, shiftTone(bronze, 0.26), { outline: 0.5 });
  for (const side of [-1, 1]) {
    pen.stroke([side * 0.35, 2.5], [side * 0.75, 2.35], 0.26, pen.ink());
    pen.stroke([side * 0.15, 3.65], [side * 0.5, 3.4], 0.18, pen.ink(0.8));
  }
  pen.fill(
    [
      [-0.32, 3.3],
      [0.32, 3.3],
      [0, 3.7],
    ],
    pen.ink(),
  );
  pen.stroke([0, 1.3], [0, 2.4], 0.17, pen.ink(0.6));
}
