/**
 * coast-signs
 * Signes des lieux de la côte sur un blason : port (ancre et cordage) et phare.
 */
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { CORD, GOLD, INK, toned } from '../tools/heraldry-colors.js';
import { boxPoints, circlePoints, onSide, smoothPath, straightPath } from '../tools/heraldry-shapes.js';
import { drawSlit } from './sign-parts.js';

/** Dessine une ancre et son cordage. */
export function drawHarborSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.shape(
    smoothPath(
      '-25,6 -20,17 -9,24 0,28 | 0,28 9,24 20,17 25,6 | 25,6 17,9 | 17,9 12,16 3,18 | 3,18 -3,18 | -3,18 -12,16 -17,9 | -17,9 -25,6',
    ),
    wallColor,
    { outline: 1.4, hatches: 7 },
  );
  for (const side of [-1, 1]) {
    brush.shape(onSide(smoothPath('26,2 28,13 | 28,13 22,9.6 | 22,9.6 14,11 | 14,11 26,2'), side), wallColor, {
      outline: 1.2,
    });
  }
  brush.shape(straightPath('-3,20 -2.3,-16 2.3,-16 3,20'), wallColor, { outline: 1.3 });
  brush.shape(smoothPath('-14,-13.4 0,-12 14,-13.4 | 14,-13.4 14.6,-9 | 14.6,-9 0,-7.6 -14.6,-9'), roofColor, {
    outline: 1.2,
  });
  for (const x of [-9, 9]) brush.segment([x - 3, -11], [x + 3, -11], 0.7, 0.6);
  brush.ring(circlePoints(0, -22, 6.4), circlePoints(0, -22, 3.4), wallColor, 1.3, 1);
  const rope = smoothPath('-1,-24 -10,-22 -13,-15 -5,-6 5,-2 8,4 0,9 -8,12 -7,18');
  brush.ribbon(rope, [3, 2.6], CORD, { outline: 1 });
  for (let i = 2; i < rope.length - 2; i += 2) {
    const [x, y] = rope[i],
      [toX, toY] = rope[i + 1],
      distance = Math.hypot(toX - x, toY - y) || 1,
      acrossX = -(toY - y) / distance,
      acrossY = (toX - x) / distance;
    brush.segment([x + acrossX * 1.1, y + acrossY * 1.1], [toX - acrossX * 1.1, toY - acrossY * 1.1], 0.65, 0.75);
  }
  brush.line(straightPath('0,10 0.2,16'), 0.7, 0.5);
}

/** Lanterne allumée et son toit. */
function drawLantern(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  brush.shape(boxPoints(0, -14.4, 16, 3.2), toned(wallColor, -0.1), { outline: 1.1 });
  brush.shape(boxPoints(0, -19.6, 8.6, 7.6), GOLD, { outline: 1.1, isMatte: true });
  for (const x of [-1.5, 1.5]) brush.segment([x, -23], [x, -16.2], 0.8, 0.9);
  brush.shape(smoothPath('-6.6,-23 -4,-27 0,-30.6 | 0,-30.6 4,-27 6.6,-23 | 6.6,-23 -6.6,-23'), roofColor, {
    outline: 1.2,
  });
  brush.line(straightPath('0,-30.6 0,-34'), 1);
}

/** Dessine un phare allumé. */
export function drawLighthouseSign(brush: HeraldryBrush, wallColor: string, roofColor: string) {
  for (const side of [-1, 1])
    brush.shape(
      smoothPath(
        `${side * 5},-20.6 ${side * 28},-28 | ${side * 28},-28 ${side * 28},-14 | ${side * 28},-14 ${side * 5},-17.6`,
      ),
      '#f4dc8c',
      { outline: 0.7, isMatte: true, shade: 0.2 },
    );
  brush.shape(straightPath('-9,20 -5.6,-13 5.6,-13 9,20'), wallColor, {
    outline: 1.4,
    hatches: 5,
    drawInside: () => {
      for (const y of [-6, 9])
        brush.flatFill(
          [
            [-12, y],
            [12, y - 1],
            [12, y + 6.4],
            [-12, y + 7.4],
          ],
          roofColor,
        );
    },
  });
  for (const y of [-6, 1.4, 9, 16.4]) brush.segment([-7.8, y], [7.8, y - 0.8], 0.8, 0.7);
  drawLantern(brush, wallColor, roofColor);
  drawSlit(brush, 0, 3);
  brush.shape(smoothPath('-3,20 -3,15 0,13 3,15 3,20'), INK, { outline: 0.9, isMatte: true });
  brush.shape(smoothPath('-20,25 -17,19 -9,18.6 0,20 9,18.4 17,19.4 20,25 | 20,25 -20,25'), toned(wallColor, -0.25), {
    outline: 1.2,
    hatches: 4,
  });
  for (const written of ['-28,27 -20,24.6 -12,28 -4,25 4,28 12,25 20,28 28,25']) brush.curve(written, 1.3, 0.85);
}
