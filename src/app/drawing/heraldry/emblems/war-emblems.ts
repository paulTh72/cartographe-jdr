/**
 * war-emblems
 * Emblèmes de guerre : épées croisées, tour et croix ancrée.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, INK, LEATHER, STEEL, toned, WINDOW_BARS } from '../tools/heraldry-colors.js';
import {
  boxPoints,
  circlePoints,
  moved,
  type Point,
  smoothPath,
  straightPath,
  symmetricPath,
} from '../tools/heraldry-shapes.js';

/** Dessine deux épées croisées. */
export function drawCrossedSwords(brush: HeraldryBrush, color: string) {
  for (const side of [1, -1]) {
    const tilted = (points: Point[]) => moved(points, 0, 0, 1, side * 0.68);
    brush.shape(tilted(straightPath('-2.3,16 -2.1,-25 0,-32 2.1,-25 2.3,16')), STEEL, { outline: 1.15, shade: 0.5 });
    brush.line(tilted(straightPath('0,-25 0,12')), 0.8, 0.6);
    brush.line(tilted(straightPath('1.1,-20 1.2,-6')), 0.4, 0.4);
    brush.shape(
      tilted(smoothPath('-9,14.5 -4,16 4,16 9,14.5 | 9,14.5 9.6,18.5 | 9.6,18.5 4,19 -4,19 -9.6,18.5')),
      color,
      { outline: 1.05 },
    );
    brush.shape(tilted(boxPoints(0, 23.5, 3.6, 9)), LEATHER, { outline: 0.95 });
    for (const y of [21.5, 24, 26.5])
      brush.line(
        tilted([
          [-1.8, y + 0.8],
          [1.8, y - 0.8],
        ]),
        0.65,
        0.8,
      );
    brush.shape(tilted(circlePoints(0, 30, 2.9, 18)), color, { outline: 1 });
  }
}

/** Dessine une tour crénelée. */
export function drawTower(brush: HeraldryBrush, color: string) {
  brush.shape(straightPath('-13,26 -11,-12 11,-12 13,26'), color, { hatches: 9 });
  brush.shape(
    straightPath('-16,-12 -16,-27 -10,-27 -10,-21 -5,-21 -5,-27 5,-27 5,-21 10,-21 10,-27 16,-27 16,-12'),
    toned(color, 0.08),
    { hatches: 3 },
  );
  brush.shape(boxPoints(0, -10.5, 29, 3.4), toned(color, -0.1), { outline: 1 });
  for (const [x, y, width] of [
    [-7, -4, 6],
    [4, -5, 5],
    [8, 2, 5],
    [-8, 6, 5],
    [-6, 16, 5],
    [8, 12, 4],
    [8, 20, 5],
    [-9, -16.5, 5],
    [3, -16, 6],
    [11, -16.5, 4],
  ]) {
    brush.segment([x - width / 2, y], [x + width / 2, y + 0.2], 0.7, 0.65);
    brush.segment([x - width / 2, y], [x - width / 2 + 0.1, y + 3], 0.6, 0.6);
  }
  brush.shape(symmetricPath('0,10 4,12 5.4,17 5.4,26 | 5.4,26 0,26'), INK, { outline: 1.1, isMatte: true });
  for (const x of [-2.6, 0, 2.6]) brush.segment([x, 13], [x, 25.6], 0.7, 1, WINDOW_BARS);
  brush.shape(symmetricPath('0,-5 1.8,-3 1.8,3 0,3'), INK, { outline: 0.8, isMatte: true });
}

/** Dessine une croix ancrée. */
export function drawCross(brush: HeraldryBrush, color: string) {
  const arm = smoothPath(
    '-2.6,-4 -3,-14 -5,-18 -11,-17 -13,-21 | -13,-21 -8,-24 -3,-23 0,-30 | 0,-30 3,-23 8,-24 13,-21 | 13,-21 11,-17 5,-18 3,-14 2.6,-4',
  );
  for (let i = 0; i < 4; i++) brush.shape(moved(arm, 0, 0, 1, (i * TAU) / 4), color, { outline: 1.2, hatches: 3 });
  brush.shape(boxPoints(0, 0, 9, 9), color, { outline: 0, isMatte: true });
  for (let i = 0; i < 4; i++) {
    const turned = (points: Point[]) => moved(points, 0, 0, 1, (i * TAU) / 4);
    brush.line(turned(straightPath('0,-6 0.2,-24')), 0.75, 0.6);
    brush.line(turned(smoothPath('-1,-20 -5,-20.6 -9,-20.4')), 0.6, 0.5);
    brush.line(turned(smoothPath('1,-20 5,-20.6 9,-20.4')), 0.6, 0.5);
  }
  brush.shape(circlePoints(0, 0, 6.4), toned(color, 0.12), { outline: 1.1 });
  brush.bead(0, 0, 2.6, GOLD, 0.8);
}
