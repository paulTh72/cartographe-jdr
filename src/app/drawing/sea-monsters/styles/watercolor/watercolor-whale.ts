/**
 * watercolor-whale
 * La baleine du style « aquarelle », qui jaillit hors de l'eau : aileron du fond, corps, gorge claire et ses
 * plis, bouche et œil, grande nageoire, puis les gerbes d'écume. Tournée vers la droite, ligne d'eau en y = 8.
 */
import { fillDisc, fixedSequence } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  LINE_COLOR,
  Pigment,
  bodyPigment,
  fadeIntoWater,
  paintDroplets,
  paintEye,
  paintSplash,
  paintWash,
  paintWater,
} from './watercolor-brush.js';

const WHALE_BLUE: Pigment = { light: [168, 191, 210], middle: [95, 131, 163], dark: [52, 83, 111] };
const BACK_FIN = closedOutline([-9, -14, -15, -17, -19.5, -16.5, -17, -12.5, -14, -8]);
const BODY = closedOutline([
  -22, 13, -19, -1, -9, -15, 4, -26, 16, -33.5, 26, -37, 31.5, -35.5, 31, -30, 25, -20.5, 18, -9, 14, 2, 13, 13,
]);
const THROAT = closedOutline([32, -34, 24, -30, 13, -18, 4, -3, 0, 14, 18, 16, 24, -6, 34, -26]);
const MOUTH = pointPairs([30.8, -35.6, 24, -31.5, 17, -24.5, 14.4, -20.5, 15.6, -18.6]);
const FLIPPER = closedOutline([12, -11, 20, -12, 30, -8, 37, -2, 39.5, 3, 33, 2, 24, -2, 14, -4]);
/** Plis de la gorge, taches claires du dos, verrues de la nageoire. */
const THROAT_FOLDS = 8;
const BACK_SPOTS = 16;
const FLIPPER_BUMPS = 4;

/** Baleine qui bondit, du style « aquarelle ». */
export const drawWatercolorWhale = drawnOnce('aquarelle/baleine', (c, tones) => {
  const pigment = bodyPigment(tones, WHALE_BLUE);
  paintWash(c, BACK_FIN, pigment, { seed: 21, blooms: 2 });
  paintWash(c, BODY, pigment, { seed: 22, blooms: 20 });
  insideOutline(c, BODY, () => paintThroat(c));
  swellingLine(c, MOUTH, 0.75, LINE_COLOR);
  paintEye(c, [13, -23], 0.72, '#dfe6e6');
  paintWash(c, FLIPPER, pigment, { seed: 24, blooms: 6 });
  for (let bump = 0; bump < FLIPPER_BUMPS; bump++)
    fillDisc(c, 20 + bump * 4.4, -10.6 + bump * bump * 0.9 + bump * 0.6, 0.6, 'rgba(255,255,255,.6)');
  fadeIntoWater(c, 3, 11);
  paintWater(
    c,
    [
      [-3, 30],
      [-2, 24],
    ],
    6,
  );
  paintSplash(c, -21, -1, 9);
  paintSplash(c, 14, 1, 10);
  paintDroplets(c, [-24, 6], [9, 18], 22, 7);
  paintDroplets(c, [20, 6], [10, 14], 20, 8);
});

/** La gorge blanche et ses plis, puis les taches du dos. */
function paintThroat(c: CanvasRenderingContext2D) {
  const gradient = c.createLinearGradient(6, -14, 22, -6);
  gradient.addColorStop(0, 'rgba(240,244,240,.25)');
  gradient.addColorStop(0.35, 'rgba(248,248,240,.95)');
  gradient.addColorStop(1, 'rgba(196,212,220,.95)');
  fillOutline(c, THROAT, gradient);
  for (let fold = 0; fold < THROAT_FOLDS; fold++) {
    const points = pointPairs([
      30.6 - fold * 0.75,
      -33 + fold * 0.4,
      24 - fold * 1.35,
      -24 + fold * 0.2,
      16.4 - fold * 1.5,
      -9,
      12.4 - fold * 1.5,
      6,
    ]);
    swellingLine(c, points, 0.5, 'rgba(60,90,116,.6)');
  }
  const random = fixedSequence(5);
  for (let spot = 0; spot < BACK_SPOTS; spot++) {
    const along = random();
    fillDisc(
      c,
      -12 + along * 36 + random() * 3,
      -6 - along * 27 + random() * 4,
      0.3 + random() * 0.5,
      'rgba(255,255,255,.55)',
    );
  }
}
