/**
 * sign-parts
 * Pièces communes aux signes des lieux : créneaux, toits en cône, meurtrières, portes et joints de pierre.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { INK, WINDOW_BARS } from '../tools/heraldry-colors.js';
import { type Point, smoothPath, symmetricPath } from '../tools/heraldry-shapes.js';

/** Joints de quelques pierres : `joints` donne leur place et leur largeur. */
export function drawStoneJoints(brush: HeraldryBrush, joints: number[][]) {
  for (const [x, y, width] of joints) {
    brush.segment([x - width / 2, y], [x + width / 2, y + 0.2], 0.7, 0.6);
    brush.segment([x - width / 2, y], [x - width / 2 + 0.1, y + 2.6], 0.55, 0.55);
  }
}

/** Contour d'un mur à `count` créneaux, dont le haut est en `y`. */
export function crenellatedWall(x: number, y: number, width: number, height: number, count: number) {
  const outline: Point[] = [
      [x - width / 2, y + height],
      [x - width / 2, y],
    ],
    toothWidth = width / (2 * count - 1);
  for (let i = 0; i < count; i++) {
    const toothX = x - width / 2 + i * 2 * toothWidth;
    outline.push([toothX, y - 3.6], [toothX + toothWidth, y - 3.6], [toothX + toothWidth, y]);
    if (i < count - 1) outline.push([toothX + 2 * toothWidth, y]);
  }
  outline.push([x + width / 2, y + height]);
  return outline;
}

/** Toit en cône d'une tour, posé en `y`. */
export function drawConeRoof(brush: HeraldryBrush, x: number, y: number, width: number, height: number, color: string) {
  brush.shape(
    smoothPath(
      `${x - width / 2},${y} ${x - width * 0.2},${y - height * 0.45} ${x},${y - height} | ${x},${y - height} ${x + width * 0.2},${y - height * 0.45} ${x + width / 2},${y} | ${x + width / 2},${y} ${x},${y + 1.6} ${x - width / 2},${y}`,
    ),
    color,
    { outline: 1.15, hatches: 3 },
  );
  for (const share of [0.3, 0.55])
    brush.line(
      smoothPath(
        `${x - width * 0.4 * (1 - share)},${y - height * share} ${x},${y - height * share + 1.2} ${x + width * 0.4 * (1 - share)},${y - height * share}`,
      ),
      0.6,
      0.65,
    );
}

/** Meurtrière. */
export function drawSlit(brush: HeraldryBrush, x: number, y: number) {
  return brush.shape(
    symmetricPath('0,-2.6 1.3,-1.2 1.3,2.6 | 1.3,2.6 0,2.6').map(([dx, dy]) => [dx + x, dy + y]),
    INK,
    { outline: 0.4, isMatte: true },
  );
}

/** Porte en ogive et sa herse. */
export function drawGate(brush: HeraldryBrush, x: number, y: number, radius: number) {
  brush.shape(
    symmetricPath(`0,${-radius * 1.7} ${radius * 0.8},${-radius * 1.2} ${radius},0 | ${radius},0 0,0`).map(
      ([dx, dy]) => [dx + x, dy + y],
    ),
    INK,
    { outline: 1.1, isMatte: true },
  );
  for (const offset of [-0.5, 0, 0.5])
    brush.segment([x + offset * radius, y - radius * 1.2], [x + offset * radius, y - 0.4], 0.6, 1, WINDOW_BARS);
}
