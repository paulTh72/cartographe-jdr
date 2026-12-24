/**
 * watercolor-serpent
 * Le serpent de mer du style « aquarelle » : queue en éventail, deux anneaux, cou dressé, puis la tête à
 * collerette avec ses cornes et ses barbillons. Tourné vers la droite, ligne d'eau en y = 8.
 */
import { archCenterline, fillEllipse } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  BELLY_COLOR,
  FIN_PIGMENT,
  LINE_COLOR,
  Pigment,
  bodyPigment,
  fadeIntoWater,
  paintBody,
  paintDroplets,
  paintEye,
  paintFin,
  paintWash,
  paintWater,
} from './watercolor-brush.js';

const SEA_GREEN: Pigment = { light: [169, 214, 191], middle: [95, 167, 154], dark: [47, 107, 116] };
const TAIL = pointPairs([-36, 13, -38.5, 6, -41, 0]);
const TAIL_FIN_TIPS = pointPairs([-49, -3, -48, -9, -43.5, -12.5, -38, -11]);
const NECK = pointPairs([13, 14, 11, 4, 15, -7, 13, -17, 14, -25, 21, -30]);
const RUFF_TIPS = pointPairs([9, -34, 7.5, -29, 8, -24, 11, -20]);
const HEAD = closedOutline([
  17, -27, 18, -33, 22.5, -36, 28, -35.2, 33, -32.6, 38.5, -31.5, 40.5, -29.4, 38, -27.6, 32, -26.6, 27, -24, 20.5,
  -22.5,
]);
const THROAT = closedOutline([40, -28.6, 32, -28.2, 27, -26.5, 20, -22, 30, -22, 40, -25]);
const MOUTH = pointPairs([39.6, -28.9, 34, -28.4, 29.6, -27.4, 28, -28.2]);
const BARBELS = [
  pointPairs([36, -27.4, 40.5, -23.7, 41, -20, 43.5, -19.4]),
  pointPairs([33, -27, 35.8, -22.5, 34.5, -18, 37, -17.4]),
];
const HORNS = [pointPairs([22, -35, 19, -40, 14.5, -42.5]), pointPairs([24.2, -35, 21, -40, 16.5, -42.5])];
const HORN_COLORS = ['#cfa36e', '#e8cf95'];

/** Serpent de mer du style « aquarelle ». */
export const drawWatercolorSerpent = drawnOnce('aquarelle/serpent', (c, tones) => {
  const pigment = bodyPigment(tones, SEA_GREEN);
  paintFin(c, [-40.5, 1], TAIL_FIN_TIPS, FIN_PIGMENT, 5);
  paintBody(c, { points: TAIL, widthAt: (t) => 5.4 - 4 * t, seed: 6 }, pigment);
  paintBody(c, { points: archCenterline(-26, 6, 8), widthAt: () => 5.6, seed: 7, spineHeight: 3.4 }, pigment);
  paintBody(c, { points: archCenterline(-7, 8.5, 14), widthAt: (t) => 7 + t, seed: 8, spineHeight: 4.4 }, pigment);
  paintBody(c, { points: NECK, widthAt: (t) => 10 - 4.4 * t, seed: 9, spineHeight: 4.6 }, pigment);
  paintSerpentHead(c, pigment);
  fadeIntoWater(c, 4, 11);
  paintWater(
    c,
    [
      [-40, 7],
      [-26, 11],
      [-7, 14],
      [13, 13],
    ],
    3,
  );
  paintDroplets(c, [13, 6], [12, 8], 16, 4);
});

function paintSerpentHead(c: CanvasRenderingContext2D, pigment: Pigment) {
  paintFin(c, [20, -27], RUFF_TIPS, FIN_PIGMENT, 10);
  paintWash(c, HEAD, pigment, { seed: 12 });
  insideOutline(c, HEAD, () => fillOutline(c, THROAT, BELLY_COLOR));
  swellingLine(c, MOUTH, 0.6, LINE_COLOR);
  paintEye(c, [26.5, -31.8], 1.05);
  fillEllipse(c, [37.4, -30.6], 0.6, 0.35, 0.3, LINE_COLOR);
  for (const barbel of BARBELS) swellingLine(c, barbel, 0.55, 'rgba(184,105,90,.9)', 0.3);
  HORNS.forEach((horn, index) => swellingLine(c, horn, 1.5, HORN_COLORS[index], 0.2));
}
