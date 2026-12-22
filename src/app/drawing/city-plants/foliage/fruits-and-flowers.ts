/**
 * fruits-and-flowers
 * Les fruits, les baies et les fleurs semés sur un feuillage.
 */
import { TAU } from '../../../core/constants.js';
import type { LeafTones } from '../../forest/trees/tree-pen.js';
import { blendColors, fadeColor } from '../../plazas/plaza-colors.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import type { PlantPen } from '../plant-pen.js';
import type { Clump } from './clump-layouts.js';

/** Essais pour placer des fruits assez loin les uns des autres : au-delà, il y en a un peu moins. */
const MAX_TRIES = 900;
/** Part du rayon d'une touffe où tombent fruits et fleurs. */
const SPREAD_SHARE = 0.82;
const PETALS = 5;

/** Des points semés sur les touffes, écartés d'au moins `gap`. */
export function scatterOnClumps(pen: PlantPen, clumps: Clump[], count: number, gap: number): Point[] {
  const spots: Point[] = [];
  for (let i = 0; i < MAX_TRIES && spots.length < count; i++) {
    const [x, y, radius] = clumps[Math.floor(pen.random() * clumps.length)],
      [across, down] = pen.randomInDisk(),
      spot: Point = [x + across * radius * SPREAD_SHARE, y + down * radius * SPREAD_SHARE];
    if (spots.every((other) => Math.hypot(other[0] - spot[0], other[1] - spot[1]) > gap)) spots.push(spot);
  }
  return spots;
}

/** Fruit rond et mat, avec sa queue ; `isInked` le cerne d'encre. */
export function drawFruit(pen: PlantPen, [x, y]: Point, radius: number, fruitTones: LeafTones, isInked: boolean) {
  const context = pen.context,
    ink = pen.palette.ink;
  pen.dab(x + 0.22, y + 0.28, radius, radius, 0, fadeColor(ink, 0.35));
  if (isInked) pen.dab(x, y, radius + 0.16, radius + 0.16, 0, ink);
  pen.dab(x, y, radius, radius, 0, fruitTones.mid);
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.clip();
  pen.dab(x + radius * 0.55, y + radius * 0.6, radius * 0.9, radius * 0.8, 0.7, fadeColor(fruitTones.dark, 0.55));
  pen.dab(x - radius * 0.25, y - radius * 0.25, radius * 0.6, radius * 0.5, -0.7, fadeColor(fruitTones.light, 0.4));
  context.restore();
  pen.stroke(
    [
      [x - 0.05, y - 0.05],
      [x + 0.25, y - 0.4],
    ],
    0.18,
    ink,
  );
}

/** Fleur à cinq pétales ; `isInked` cerne les pétales. */
export function drawFlower(pen: PlantPen, [x, y]: Point, radius: number, petalTones: LeafTones, isInked: boolean) {
  const { light, mid, dark } = petalTones,
    startAngle = pen.random() * TAU;
  for (let i = 0; i < PETALS; i++)
    pen.leaf([x, y], startAngle + (i / PETALS) * TAU, {
      length: radius,
      widthShare: 0.62,
      color: blendColors(mid, light, 0.2 + pen.random() * 0.7),
      ink: isInked ? dark : null,
    });
  pen.dab(x, y, radius * 0.24, radius * 0.24, 0, dark);
}
