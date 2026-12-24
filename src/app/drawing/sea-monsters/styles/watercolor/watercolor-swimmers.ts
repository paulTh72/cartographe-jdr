/**
 * watercolor-swimmers
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « aquarelle ». Pour chacun : nageoires de
 * derrière, corps, ventre clair, tête, puis l'eau. Tournés vers la droite, ligne d'eau en y = 8.
 */
import { fillDisc, fillEllipse, fillPolygon, fixedSequence, rgbaColor } from '../style-brush.js';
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
  paintSplash,
  paintWash,
  paintWater,
} from './watercolor-brush.js';

const PLUM: Pigment = { light: [205, 186, 218], middle: [142, 118, 168], dark: [78, 62, 112] };
const GAPING_TAIL = pointPairs([-27, 13, -31, 4, -32, -4, -29, -10]);
const GAPING_TAIL_FIN_TIPS = pointPairs([-36, -13, -34, -19, -28, -21, -22, -17]);
const GAPING_NECK = pointPairs([-3, 15, -9, 4, -9, -8, -3, -18, 5, -25]);
const GAPING_UPPER_JAW = closedOutline([
  -5, -24, -2, -33, 6, -38, 14, -37.5, 21, -38, 29, -41, 33, -38, 31, -33.5, 23, -30, 15, -26, 9, -22, 1, -17,
]);
const GAPING_LOWER_JAW = closedOutline([
  1, -21, 9, -22, 15, -18.5, 22, -16, 29, -18, 30.5, -14.5, 24, -10.5, 13, -10, 3, -12,
]);
const GAPING_MOUTH = closedOutline([8, -22, 18, -29, 30, -35, 27, -24, 28, -17, 17, -16]);
const GAPING_TONGUE = pointPairs([11, -20, 18, -21.5, 24, -21, 28, -25]);
const GAPING_RUFF_TIPS = pointPairs([-9, -37, -14, -31, -15, -24, -12, -17]);
/** Crocs : milieu de la racine, puis longueur (vers le bas si positive). */
const GAPING_TEETH = [
  [14, -26, 3],
  [18, -28, 3.4],
  [22, -29.8, 3],
  [26, -31.6, 3.4],
  [30, -33.6, 4.2],
  [15.5, -18.6, -2.6],
  [19.5, -17.2, -3],
  [23.5, -16.6, -2.6],
  [27.8, -17.6, -4],
];

/** Monstre à gueule ouverte du style « aquarelle ». */
export const drawWatercolorGapingMonster = drawnOnce('aquarelle/monstre', (c, tones) => {
  const pigment = bodyPigment(tones, PLUM);
  paintFin(c, [-29, -9], GAPING_TAIL_FIN_TIPS, FIN_PIGMENT, 41);
  paintBody(c, { points: GAPING_TAIL, widthAt: (t) => 7 - 5 * t, seed: 42 }, pigment);
  paintBody(c, { points: GAPING_NECK, widthAt: (t) => 19 - 5 * t, seed: 43, spineHeight: 6 }, pigment);
  paintFin(c, [1, -26], GAPING_RUFF_TIPS, FIN_PIGMENT, 44);
  fillOutline(c, GAPING_MOUTH, '#7c2f3c');
  swellingLine(c, GAPING_TONGUE, 2.6, '#d9808a', 0.3);
  paintWash(c, GAPING_LOWER_JAW, pigment, { seed: 45 });
  paintWash(c, GAPING_UPPER_JAW, pigment, { seed: 46 });
  for (const [x, y, length] of GAPING_TEETH)
    fillPolygon(c, pointPairs([x - 0.9, y, x + 0.9, y, x + 0.2, y + length]), '#fbf4e2');
  paintEye(c, [9.5, -31.5], 1.35);
  fillEllipse(c, [28.5, -38.4], 0.8, 0.45, -0.4, LINE_COLOR);
  fadeIntoWater(c, 4, 11);
  paintWater(
    c,
    [
      [-28, 9],
      [-2, 20],
    ],
    47,
  );
  paintDroplets(c, [-2, 6], [18, 9], 20, 48);
});

const DOLPHIN_BLUE: Pigment = { light: [176, 205, 214], middle: [104, 148, 170], dark: [54, 88, 116] };
const DOLPHIN_BODY = closedOutline([
  34, 1.5, 29, -3.5, 26.5, -9.5, 20, -15.5, 10, -20.5, -2, -22, -14, -18.5, -23, -11, -29.5, -2, -30, 1, -26, 0, -19.5,
  -6, -10, -10, 2, -9.5, 13, -5, 21, 0.5, 27, 2.8, 32, 4,
]);
const DOLPHIN_BELLY = closedOutline([
  34, 2, 25, -1.5, 14, -9, 2, -13.5, -10, -12.5, -20, -7, -14, 0, 4, 0, 20, 8, 32, 8,
]);
const DOLPHIN_DORSAL_FIN = closedOutline([5, -20.5, 1, -27, -7, -32, -8, -31, -6, -25, -8, -19.5]);
const DOLPHIN_FLUKES = closedOutline([
  -27, -3.5, -34, -7, -41, -6, -43, -3.5, -36, -1.5, -32.5, 1.5, -33, 7, -30.5, 9, -27, 5, -26, 0,
]);
const DOLPHIN_FLIPPER = closedOutline([15, -7, 12, -1, 5, 5, 2.5, 5, 5.5, -1, 7.5, -8]);
const DOLPHIN_MOUTH = pointPairs([33.6, 2.2, 29, 0.4, 25, -2, 23.4, -4]);

/** Dauphin qui bondit, du style « aquarelle ». */
export const drawWatercolorDolphin = drawnOnce('aquarelle/dauphin', (c, tones) => {
  const pigment = bodyPigment(tones, DOLPHIN_BLUE);
  paintWash(c, DOLPHIN_FLUKES, pigment, { seed: 51, blooms: 4 });
  paintWash(c, DOLPHIN_DORSAL_FIN, pigment, { seed: 52, blooms: 3 });
  paintWash(c, DOLPHIN_BODY, pigment, { seed: 53, blooms: 14 });
  insideOutline(c, DOLPHIN_BODY, () => fillOutline(c, DOLPHIN_BELLY, 'rgba(246,248,240,.85)'));
  paintWash(c, DOLPHIN_FLIPPER, pigment, { seed: 54, blooms: 3 });
  swellingLine(c, DOLPHIN_MOUTH, 0.6, LINE_COLOR);
  paintEye(c, [22.4, -7.4], 0.8, '#dfe6e6');
  paintWater(
    c,
    [
      [-26, 15],
      [24, 12],
    ],
    55,
  );
  paintSplash(c, -31, -1, 56);
  paintSplash(c, -27, 1, 57);
  paintDroplets(c, [-24, 7], [13, 18], 26, 58);
});

const DORADO_GOLD: Pigment = { light: [250, 228, 150], middle: [226, 176, 78], dark: [96, 128, 84] };
const DORADO_FIN: Pigment = { light: [150, 200, 190], middle: [74, 140, 150], dark: [40, 84, 112] };
const DORADO_BODY = closedOutline([
  28, -5.5, 28.5, -12, 25, -19, 18, -22, 6, -21, -8, -16, -20, -8.5, -27, -4, -26.5, 0.5, -17, 0, -5, 1.5, 8, 3, 18,
  1.5, 25, -1.5,
]);
const DORADO_DORSAL_FIN = closedOutline([
  20, -20.5, 17, -28, 8, -30.5, -3, -26.5, -13, -19.5, -22, -12, -23, -6, -8, -13, 6, -18,
]);
const DORADO_TAIL_FIN = closedOutline([
  -23, -3, -32, -12, -41, -18, -43, -16, -37, -7, -35, -1, -37, 5, -42, 13, -40, 15, -32, 7,
]);
const DORADO_BELLY_FIN = closedOutline([7, 1, 3, 8, -4, 11, -3, 5, -7, 3, -8, -1]);
const DORADO_CHEST_FIN_TIPS = pointPairs([1, -11, -2, -7, -1, -3, 3, -1]);
const DORADO_GILL = pointPairs([17, -20, 13, -12, 14, -4, 18, 0]);
const DORADO_MOUTH = pointPairs([28, -5.8, 24, -5, 21, -3.4]);
const DORADO_SPOTS = 38;

/** Dorade qui bondit, du style « aquarelle » : dorée au ventre, verte et bleue au dos. */
export const drawWatercolorDorado = drawnOnce('aquarelle/dorade', (c, tones) => {
  const pigment = bodyPigment(tones, DORADO_GOLD);
  paintWash(c, DORADO_DORSAL_FIN, DORADO_FIN, { seed: 61, blooms: 6 });
  drawDorsalRays(c);
  for (const fin of [DORADO_TAIL_FIN, DORADO_BELLY_FIN]) paintWash(c, fin, DORADO_FIN, { seed: 62, blooms: 4 });
  paintWash(c, DORADO_BODY, pigment, { seed: 63, blooms: 14 });
  insideOutline(c, DORADO_BODY, () => paintDoradoBack(c));
  paintFin(c, [11, -7], DORADO_CHEST_FIN_TIPS, FIN_PIGMENT, 64);
  swellingLine(c, DORADO_GILL, 0.7, LINE_COLOR);
  swellingLine(c, DORADO_MOUTH, 0.6, LINE_COLOR);
  paintEye(c, [21.5, -11], 1.2, '#fbf4e2');
  fadeIntoWater(c, 9, 16);
  paintWater(
    c,
    [
      [-34, 12],
      [0, 16],
    ],
    65,
  );
  paintSplash(c, -33, -1, 66);
  paintDroplets(c, [-28, 7], [14, 14], 22, 67);
});

/** Rayons de la grande nageoire du dos. */
function drawDorsalRays(c: CanvasRenderingContext2D) {
  for (let ray = 0; ray < 11; ray++) {
    const root = 16 - ray * 3.4,
      height = 9.5 - ray * 0.35;
    swellingLine(
      c,
      pointPairs([root, -18.5 + ray * 1.15, root - 2.4, -18.5 + ray * 1.15 - height]),
      0.35,
      'rgba(30,60,84,.6)',
    );
  }
}

/** Dos bleu-vert qui se fond dans l'or, semé de points bleus. */
function paintDoradoBack(c: CanvasRenderingContext2D) {
  const gradient = c.createLinearGradient(0, -21, 4, -6);
  gradient.addColorStop(0, rgbaColor(DORADO_FIN.dark, 0.85));
  gradient.addColorStop(1, rgbaColor(DORADO_FIN.middle, 0));
  c.fillStyle = gradient;
  c.fillRect(-30, -24, 60, 24);
  const random = fixedSequence(68);
  for (let spot = 0; spot < DORADO_SPOTS; spot++)
    fillDisc(c, -20 + random() * 34, -13 + random() * 14, 0.25 + random() * 0.5, rgbaColor(DORADO_FIN.dark, 0.55));
  fillOutline(c, closedOutline([-26, 0, -5, -2, 14, 0, 28, -4, 28, 6, -26, 6]), BELLY_COLOR);
}
