/**
 * house-signs
 * Signes des petits lieux habités sur un blason : hameau et village.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, INK, WINDOW_BARS } from '../tools/heraldry-colors.js';
import { boxPoints, circlePoints, smoothPath, straightPath } from '../tools/heraldry-shapes.js';

/** Dessine trois maisons. */
export function drawVillageSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  const drawHouse = (x: number, y: number, scale: number) =>
    brush.placeAt(x, y, scale, () => {
      brush.shape(straightPath('5,-22 9,-22 9,-12 5,-12'), wallColor, { outline: 1 });
      brush.shape(straightPath('-10,-7 0,-19 10,-7 10,8 -10,8'), wallColor, { outline: 1.3, hatches: 5 });
      brush.shape(straightPath('-14,-5 0,-22.5 14,-5 11,-3 0,-16.6 -11,-3'), roofColor, { outline: 1.25 });
      for (const share of [0.25, 0.5, 0.75])
        for (const side of [-1, 1])
          brush.segment(
            [side * (2 + share * 11), -20 + share * 14.6],
            [side * (1 + share * 9.6), -16 + share * 13],
            0.6,
            0.7,
          );
      brush.shape(smoothPath('-3,8 -3,0 0,-2.4 3,0 3,8'), INK, { outline: 0.9, isMatte: true });
      brush.shape(circlePoints(0, -9, 2, 16), INK, { outline: 0.8, isMatte: true });
      for (const x of [-6.6, 6.6]) {
        brush.shape(boxPoints(x, 0.6, 3.4, 4), INK, { outline: 0.7, isMatte: true });
      }
      brush.line(straightPath('-9.6,-4 9.6,-4'), 0.8, 0.6);
    });
  drawHouse(9, -8, 0.92);
  drawHouse(-10, 2, 1.05);
  drawHouse(12, 13, 0.86);
  brush.curve('-24,20 -8,22.4 8,21 25,21.6', 1.2, 0.8);
  for (const x of [-21, -3, 1, 24])
    for (const blade of [-1.3, 0, 1.4]) brush.segment([x + blade * 0.5, 21], [x + blade * 1.7, 17], 0.7, 0.8);
}

/** Dessine une maison seule. */
export function drawHamletSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.shape(straightPath('7,-20 13,-20 13,-6 7,-6'), wallColor, { outline: 1.1 });
  for (const x of [8.4, 11.6]) brush.segment([x - 1.4, -16], [x + 1.2, -15.8], 0.6, 0.6);
  brush.shape(straightPath('-16,-6 0,-23 16,-6 16,20 -16,20'), wallColor, { outline: 1.4, hatches: 7 });
  brush.shape(straightPath('-22,-3 0,-28 22,-3 17.4,0.6 0,-19 -17.4,0.6'), roofColor, { outline: 1.4 });
  for (const share of [0.2, 0.4, 0.6, 0.8])
    for (const side of [-1, 1])
      brush.segment(
        [side * (2 + share * 18.6), -25 + share * 21.6],
        [side * (1 + share * 16), -19 + share * 20.4],
        0.75,
        0.7,
      );
  brush.shape(smoothPath('-5,20 -5,7 0,3.4 5,7 5,20'), INK, { outline: 1.2, isMatte: true });
  brush.bead(2.8, 13, 0.8, GOLD, 0.4);
  brush.shape(circlePoints(0, -7.6, 3.4, 20), INK, { outline: 1, isMatte: true });
  for (const x of [-10.4, 10.4]) {
    brush.shape(boxPoints(x, 8.4, 5.4, 6.4), INK, { outline: 0.9, isMatte: true });
    brush.segment([x, 5.4], [x, 11.4], 0.7, 1, WINDOW_BARS);
    brush.segment([x - 2.5, 8.4], [x + 2.5, 8.4], 0.7, 1, WINDOW_BARS);
  }
  brush.line(straightPath('-15.4,-1 15.4,-1'), 1, 0.6);
  brush.curve('-27,21 -10,22.4 8,21 27,21.8', 1.2, 0.8);
  for (const x of [-23, -19, 20, 24])
    for (const blade of [-1.3, 0, 1.4]) brush.segment([x + blade * 0.5, 21], [x + blade * 1.8, 16], 0.8, 0.8);
}
