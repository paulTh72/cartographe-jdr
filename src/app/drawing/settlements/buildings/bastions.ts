/**
 * bastions
 * Fortifications en pointe des ports pirates : faces inclinées, canons entre les merlons, échauguettes aux angles.
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { drawMasonry, surfaceBetween } from '../tools/textures.js';
import { drawCone, drawDrum, drawFinial } from './round-towers.js';

/** Merlons par face ; un canon passe dans chaque intervalle. */
const MERLONS_PER_FACE = 4;
const MERLON_HEIGHT = 3.4;
const CANNON_GLINT = '#a49a8c';
const STONE_LENGTH = 4.6;

/** Face d'un bastion entre deux angles au sol, avec ses canons. */
export function drawBastionFace(pen: SettlementPen, from: Point, to: Point, height: number, dark: number) {
  const { stone } = SETTLEMENT_COLORS,
    lean = from[0] < to[0] ? 1.4 : 0,
    topLeft: Point = [from[0] + lean, from[1] - height],
    topRight: Point = [to[0], to[1] - height],
    at = surfaceBetween(topLeft, topRight, to, from),
    outward = from[0] < 0 ? -1 : 1;
  pen.outlinedFace([from, topLeft, topRight, to], stone, 1.3, {
    dark,
    shade: 0.5,
    drawTexture: () => drawMasonry(pen, at, 5, Math.round(Math.abs(to[0] - from[0]) / STONE_LENGTH), 0.45),
  });
  pen.segment(at(0, 0.16), at(1, 0.16), 1.1);
  for (let i = 0; i < MERLONS_PER_FACE; i++) {
    const start = at((i + 0.08) / MERLONS_PER_FACE, 0),
      end = at((i + 0.58) / MERLONS_PER_FACE, 0),
      merlon: Point[] = [start, [start[0], start[1] - MERLON_HEIGHT], [end[0], end[1] - MERLON_HEIGHT], end];
    pen.outlinedFace(merlon, stone, 0.9, { dark, shade: 0.2 });
    if (i < MERLONS_PER_FACE - 1) drawCannon(pen, at((i + 0.79) / MERLONS_PER_FACE, 0), outward);
  }
}

/** Canon qui dépasse d'une embrasure, tourné vers la gauche (-1) ou la droite (1). */
function drawCannon(pen: SettlementPen, [x, y]: Point, direction: number) {
  const { ink } = pen.style;
  pen.taperedLine(
    [
      [x - direction * 1.5, y - 2.2],
      [x + direction * 3.6, y + 0.8],
    ],
    3.6 * pen.inkWidth,
    ink,
    0.95,
    1,
  );
  pen.taperedLine(
    [
      [x - direction, y - 2.3],
      [x + direction * 2.8, y - 0.2],
    ],
    1,
    pen.color(CANNON_GLINT),
    0.9,
    1,
  );
  pen.dot([x + direction * 3.7, y + 0.9], 1.7, ink);
}

/** Échauguette à l'angle d'un bastion, le bas de son fût centré en (x, y). */
export function drawWatchTurret(pen: SettlementPen, x: number, y: number, radius: number, roofHeight: number) {
  drawDrum(pen, x, y, radius, 7, SETTLEMENT_COLORS.stone, { hasStones: false });
  drawWindow(pen, x - 0.4, y - 2, 1.5, 2.6);
  drawCone(pen, x, y - 6, radius + 1.2, roofHeight, SETTLEMENT_COLORS.darkRed);
  drawFinial(pen, x, y - 6 - roofHeight);
}
