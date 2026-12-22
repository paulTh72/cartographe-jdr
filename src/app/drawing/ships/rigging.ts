/**
 * rigging
 * Le gréement : mâts, hunes et haubans avec leurs enfléchures.
 */
import { paintSurface } from './paint-surface.js';
import type { ShipPen } from './ship-pen.js';
import { panel, type Point, pointBetween, readPoints } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';

/** Un mât s'amincit jusqu'à cette part de sa largeur. */
const MAST_TIP_SHARE = 0.38;

/** Mât du pied `footY` à la tête `headY` ; `rake` l'incline. */
export function drawMast(pen: ShipPen, x: number, footY: number, headY: number, width: number, rake = 0) {
  pen.pole([x, footY], [x + rake, headY], width, width * MAST_TIP_SHARE);
}

/** Étais et autres cordages tendus, chacun écrit en texte par ses deux bouts. */
export function drawStays(pen: ShipPen, stays: string[], width?: number) {
  for (const stay of stays) {
    const [from, to] = readPoints(stay);
    pen.rope(from, to, 0, width);
  }
}

/** Haubans de la tête de mât `head` aux points `feetX` du plat-bord, et enfléchures en travers. */
export function drawShrouds(pen: ShipPen, head: Point, feetX: number[], footY: number, rungs = 9) {
  for (const x of feetX) {
    pen.rope(head, [x, footY], 0, 0.32, 0.85);
    pen.dot([x, footY], 0.55);
  }
  const left: Point = [Math.min(...feetX), footY],
    right: Point = [Math.max(...feetX), footY];
  for (let i = 2; i <= rungs; i++) {
    const t = i / (rungs + 1);
    pen.rope(pointBetween(head, left, t), pointBetween(head, right, t), 0.3, 0.2, 0.7);
  }
}

/** Hune : la plate-forme de guet, évasée vers le haut. */
export function drawCrowsNest(pen: ShipPen, [x, y]: Point, halfWidth: number) {
  const { lightWood, wood } = SHIP_MATERIALS,
    foot = halfWidth * 0.66;
  const basket = panel(`${x - halfWidth},${y - 2.6} ${x + halfWidth},${y - 2.6} ${x + foot},${y} ${x - foot},${y}`);
  paintSurface(pen, basket, pen.sparColor || lightWood, {
    seams: { axis: 'u', count: 5, alpha: 0.5 },
    outline: 0.8,
  });
  const rimY = y - 2.8,
    rimHalf = halfWidth + 0.5;
  pen.pole([x - rimHalf, rimY], [x + rimHalf, rimY], 0.8, 0.8, pen.sparColor || wood);
}
