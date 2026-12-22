/**
 * beast-details
 * Petites pièces communes à plusieurs monstres terrestres : griffes, cornes, crocs, yeux et courts traits répétés.
 */
import type { BeastToneName } from '../land-monster-tones.js';
import { BeastPoint, OUTLINE_STEPS, pointBetween, PointList, readPoints, smoothPoints } from './beast-points.js';
import type { BeastPen } from './beast-pen.js';
import { engraveBody } from './engrave-body.js';
import { tube, tubeSide } from './volumes.js';

/** Griffe, croc ou épine : une pointe courbe qui part de (x, y) dans la direction `angle`. */
export function drawClaw(
  pen: BeastPen,
  [x, y]: BeastPoint,
  angle: number,
  length: number,
  width: number,
  tone: BeastToneName = 'claw',
) {
  const tip: BeastPoint[] = [
    [0, -width / 2],
    [length * 0.55, -width * 0.55],
    [length, width * 0.5, true],
    [length * 0.5, width * 0.15],
    [0, width / 2],
    [-width * 0.4, 0],
  ];
  pen.placed(x, y, angle, 1, () => {
    pen.fillAndOutline(smoothPoints(tip, OUTLINE_STEPS, true), pen.tones[tone], 0.32);
    pen.line(
      [
        [length * 0.1, width * 0.25],
        [length * 0.5, width * 0.1],
        [length * 0.85, width * 0.35],
      ],
      0.28,
      pen.tones.ink,
    );
  });
}

/** Écart (en points de la ligne centrale) entre deux anneaux d'une corne. */
const HORN_RING_SPACING = 4;

/** Corne annelée, de sa base à sa pointe. */
export function drawHorn(pen: BeastPen, points: PointList, widths: number[]) {
  const horn = tube(points, widths, {}, false);
  engraveBody(pen, [horn], { tone: 'horn', outline: 0.42, smoothing: 1, hatchSpacing: 0.5 });
  const one = tubeSide(horn, -0.95),
    other = tubeSide(horn, 0.95),
    middle = tubeSide(horn, 0);
  for (let i = HORN_RING_SPACING; i < middle.length - 8; i += HORN_RING_SPACING)
    pen.line([one[i], middle[i + 2], other[i]], 0.26, pen.tones.ink);
}

/** Rangée de crocs entre deux points ; `side` vaut 1 ou -1 selon le côté où ils pointent. */
export function drawTeeth(
  pen: BeastPen,
  from: BeastPoint,
  to: BeastPoint,
  count: number,
  length: number,
  side: 1 | -1,
) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    rowLength = Math.hypot(dx, dy);
  for (let i = 0; i < count; i++) {
    // Un croc sur trois est plus long, et le dernier dépasse : la mâchoire ne ressemble pas à un peigne.
    const toothLength =
        length * (pen.rendering?.toothScale ?? 1) * (i % 3 === 1 ? 1 : 0.6) * (i === count - 1 ? 1.35 : 1),
      middle = pointBetween(from, to, (i + 0.46) / count),
      tip: BeastPoint = [
        middle[0] - (dy / rowLength) * side * toothLength,
        middle[1] + (dx / rowLength) * side * toothLength,
      ];
    pen.fillAndOutline(
      [pointBetween(from, to, i / count), tip, pointBetween(from, to, (i + 0.92) / count)],
      pen.tones.tooth,
      0.22,
    );
  }
}

/** Réglages d'un œil. */
export interface EyeSettings {
  angle: number;
  /** Pupille en fente, comme un serpent. */
  hasSlit?: boolean;
  /** Sans arcade, quand la bête a déjà un front dessiné au-dessus. */
  hasNoBrow?: boolean;
}

/** Œil rond et brillant de l'araignée. */
export function drawRoundEye(pen: BeastPen, x: number, y: number, radius: number) {
  if (pen.rendering) {
    pen.rendering.drawEye(pen, x, y, radius, { angle: 0, hasNoBrow: true });
    return;
  }
  pen.dot(x, y, radius + 0.45);
  pen.dot(x, y, radius, pen.tones.eye);
  pen.dot(x + radius * 0.2, y + radius * 0.2, radius * 0.55);
  pen.dot(x - radius * 0.3, y - radius * 0.4, radius * 0.26, pen.tones.tooth);
}

/** Œil cerné, sous une arcade froncée. */
export function drawEye(pen: BeastPen, x: number, y: number, radius: number, eye: EyeSettings) {
  if (pen.rendering) {
    pen.rendering.drawEye(pen, x, y, radius, eye);
    return;
  }
  const { context, tones } = pen;
  pen.placed(x, y, eye.angle, radius, () => {
    pen.fillShape('-1.7,0.1! -0.3,-1.2 1.7,0.2! 0,1.15', tones.ink);
    pen.fillShape('-1.2,0.1! -0.2,-0.75 1.3,0.15! 0,0.8', tones.eye);
    context.fillStyle = tones.ink;
    context.beginPath();
    context.ellipse(0.15, 0, eye.hasSlit ? 0.2 : 0.42, 0.68, 0, 0, Math.PI * 2);
    context.fill();
    pen.dot(-0.15, -0.28, 0.18, tones.tooth);
  });
  if (eye.hasNoBrow) return;
  pen.line(
    [
      [x - radius * 2.2, y - radius * 1.5],
      [x, y - radius * 1.9],
      [x + radius * 2.4, y - radius * 0.1],
    ],
    radius * 0.8,
  );
}

/** Plusieurs traits de même largeur : plis, contours de muscles. */
export function drawLines(pen: BeastPen, lines: PointList[], width: number, color?: string) {
  for (const points of lines) pen.line(points, width, color);
}

/** Répète un petit trait `count` fois, décalé de `step` à chaque fois (plis du museau, doigts). */
export function repeatLine(pen: BeastPen, points: PointList, count: number, step: BeastPoint, width: number) {
  const line = readPoints(points);
  for (let i = 0; i < count; i++)
    pen.line(
      line.map(([x, y]): BeastPoint => [x + step[0] * i, y + step[1] * i]),
      width,
    );
}

/** Petites écailles en V sur le crâne, trois par rang. */
export function drawSkullScales(pen: BeastPen, [x, y]: BeastPoint, rows: number, columnGap: number, rowGap: number) {
  for (let i = 0; i < rows * 3; i++) {
    const left = x + (i % 3) * columnGap,
      top = y + Math.floor(i / 3) * rowGap;
    pen.line(
      [
        [left, top],
        [left + 0.8, top + 1],
        [left + 1.8, top + 0.2],
      ],
      0.32,
    );
  }
}

/** Mèche de crinière cernée d'encre : épaisse près de la racine, effilée au bout. */
export function drawManeStrand(pen: BeastPen, points: BeastPoint[], width: number) {
  const curve = smoothPoints(points, 12),
    fullness = (t: number) => Math.sin(Math.PI * (0.12 + 0.88 * (t < 0.3 ? 0.3 + t * 0.6 : 0.2 + t * 0.8))) ** 0.7;
  pen.strokeCurve(curve, (t) => (width + 0.7) * fullness(t));
  pen.strokeCurve(curve, (t) => width * 0.9 * fullness(t), pen.tones.mane);
  pen.line(points, 0.24);
}
