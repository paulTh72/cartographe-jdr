/**
 * fortress-signs
 * Signes des lieux bâtis en pierre sur un blason : ville, château, poste de garde et temple.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, INK, toned, WINDOW_BARS } from '../tools/heraldry-colors.js';
import { boxPoints, circlePoints, smoothPath, straightPath } from '../tools/heraldry-shapes.js';
import { crenellatedWall, drawConeRoof, drawGate, drawSlit, drawStoneJoints } from './sign-parts.js';

/** Dessine une ville close. */
export function drawTownSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.shape(boxPoints(-13, -6, 9, 20), wallColor, { outline: 1.1 });
  drawConeRoof(brush, -13, -16, 12.6, 13, roofColor);
  brush.shape(boxPoints(12, -9, 9, 22), wallColor, { outline: 1.1 });
  drawConeRoof(brush, 12, -20, 12.6, 12, roofColor);
  brush.shape(boxPoints(0, -10, 11, 26), wallColor, { outline: 1.2, hatches: 4 });
  drawConeRoof(brush, 0, -22, 15, 15, roofColor);
  drawSlit(brush, 0, -14);
  drawSlit(brush, -13, -9);
  drawSlit(brush, 12, -13);
  brush.shape(crenellatedWall(0, 1, 44, 21, 8), wallColor, { outline: 1.3, hatches: 6 });
  for (const x of [-23, 23])
    brush.shape(crenellatedWall(x, -4, 12, 28, 3), toned(wallColor, 0.05), { outline: 1.3, hatches: 4 });
  drawStoneJoints(brush, [
    [-14, 8, 5],
    [-11, 14, 6],
    [13, 7, 6],
    [11, 15, 5],
    [-23, 3, 5],
    [-22, 14, 5],
    [23, 4, 5],
    [24, 13, 4],
    [-6, 4, 4],
    [7, 3.6, 4],
  ]);
  drawGate(brush, 0, 22, 6.4);
  brush.curve('-32,24.6 -10,25.6 12,24.6 32,25.4', 1, 0.7);
}

/** Dessine un château. */
export function drawCastleSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.shape(crenellatedWall(0, -13, 21, 34, 4), wallColor, { outline: 1.35, hatches: 7 });
  brush.shape(crenellatedWall(4, -24, 9, 10, 2), wallColor, { outline: 1.1 });
  for (const side of [-1, 1]) {
    brush.shape(
      [
        [side * 20 - 6.4, 24],
        [side * 20 - 5.4, -12],
        [side * 20 + 5.4, -12],
        [side * 20 + 6.4, 24],
      ],
      wallColor,
      { outline: 1.3, hatches: 5 },
    );
    brush.shape(crenellatedWall(side * 20, -15, 14, 5, 3), toned(wallColor, 0.06), { outline: 1.1 });
    drawConeRoof(brush, side * 20, -18.6, 11.6, 14, roofColor);
    drawSlit(brush, side * 20, -4);
    drawSlit(brush, side * 20, 8);
  }
  brush.shape(crenellatedWall(0, 9, 28, 15, 5), toned(wallColor, 0.05), { outline: 1.25 });
  drawGate(brush, 0, 24, 6);
  drawSlit(brush, -4, -3);
  drawSlit(brush, 4, -3);
  drawStoneJoints(brush, [
    [-6, -8, 5],
    [6, -9, 5],
    [-5, 4, 4],
    [-10, 15, 4],
    [10, 14, 5],
    [-21, 1, 4],
    [21, 2, 5],
    [-20, 15, 5],
    [20, 16, 4],
  ]);
  brush.line(straightPath('4,-28 4,-37'), 1.1);
  brush.shape(smoothPath('4,-37 9,-36 14,-37.6 | 14,-37.6 12,-34.6 14,-32 | 14,-32 9,-31.4 4,-32'), roofColor, {
    outline: 0.9,
  });
}

/** Dessine un temple à colonnes. */
export function drawTempleSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  for (const [y, width] of [
    [24.4, 54],
    [20.4, 48],
  ]) {
    brush.shape(boxPoints(0, y, width, 4), wallColor, { outline: 1.1 });
  }
  brush.shape(boxPoints(0, 4, 38, 29), INK, { outline: 1, isMatte: true });
  for (const x of [-18, -6.2, 6.2, 18]) {
    brush.shape(
      [
        [x - 2.9, 18],
        [x - 2.4, -9],
        [x + 2.4, -9],
        [x + 2.9, 18],
      ],
      wallColor,
      { outline: 1.1, hatches: 2 },
    );
    brush.segment([x - 0.8, -7], [x - 0.9, 16.4], 0.6, 0.55);
    brush.segment([x + 1, -7], [x + 1.1, 16.4], 0.6, 0.55);
    brush.shape(boxPoints(x, -10, 7.4, 2.8), wallColor, { outline: 0.95 });
    brush.shape(boxPoints(x, 17.4, 7.6, 2.4), wallColor, { outline: 0.9 });
  }
  brush.shape(boxPoints(0, -13.2, 48, 4), wallColor, { outline: 1.2 });
  brush.shape(straightPath('-26,-15 0,-29 26,-15'), roofColor, { outline: 1.4, hatches: 4 });
  brush.shape(straightPath('-16.4,-16.6 0,-25 16.4,-16.6'), wallColor, { outline: 0.95 });
  brush.shape(circlePoints(0, -19.4, 2.6, 18), GOLD, { outline: 0.9 });
  for (const x of [-8.4, 8.4]) brush.segment([x - 2.4, -17.8], [x + 2.4, -17.9], 0.7, 0.6);
  brush.line(straightPath('-22,-13 21,-12.8'), 0.6, 0.5);
}

/** Dessine une porte fortifiée. */
export function drawGatehouseSign(brush: HeraldryBrush, wallColor: string) {
  brush.shape(boxPoints(0, -2, 20, 20), INK, { outline: 1, isMatte: true });
  for (const side of [-1, 1]) {
    brush.shape(
      [
        [side * 17 - 7.4, 22],
        [side * 17 - 6.6, -12],
        [side * 17 + 6.6, -12],
        [side * 17 + 7.4, 22],
      ],
      wallColor,
      { outline: 1.4, hatches: 5 },
    );
    brush.shape(crenellatedWall(side * 17, -15, 16.4, 5, 3), toned(wallColor, 0.06), { outline: 1.2 });
    drawSlit(brush, side * 17, -3);
    drawSlit(brush, side * 17, 9);
  }
  brush.shape(
    [...smoothPath('-10.4,22 -10.4,2 0,-6 10.4,2 10.4,22'), [10.4, 22], [10.4, -10], [-10.4, -10]],
    wallColor,
    {
      outline: 1.3,
    },
  );
  brush.shape(crenellatedWall(0, -13, 21, 5, 4), toned(wallColor, 0.05), { outline: 1.2 });
  brush.shape(smoothPath('-8,22 -8,3 0,-3.6 8,3 8,22'), INK, { outline: 1.2, isMatte: true });
  for (const x of [-5.2, -1.8, 1.8, 5.2]) brush.segment([x, -1], [x, 11], 0.95, 1, WINDOW_BARS);
  for (const y of [3, 8]) brush.segment([-7.6, y], [7.6, y], 0.95, 1, WINDOW_BARS);
  drawStoneJoints(brush, [
    [-19, 4, 5],
    [-15, 15, 5],
    [19, 3, 4],
    [15, 16, 5],
    [-20, -9, 4],
    [16, -9, 5],
  ]);
  brush.curve('-29,23.4 -8,24.6 10,23.4 29,24.2', 1.1, 0.75);
}
