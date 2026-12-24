/**
 * watercolor-shells
 * La tortue et le crabe du style « aquarelle ». Tortue : nageoires, cou et tête, carapace à écailles peintes une à
 * une. Crabe, vu de face : pattes, bras et pinces, carapace, yeux. Ligne d'eau en y = 8.
 */
import { Point } from '../../../sea-waves/wave-brush.js';
import { bodyOutline, fillDisc, fixedSequence, rgbaColor, smoothCenterline } from '../style-brush.js';
import { mirroredPoints } from '../beast-poses.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  BELLY_COLOR,
  LINE_COLOR,
  Pigment,
  bodyPigment,
  fadeIntoWater,
  paintBody,
  paintDroplets,
  paintEye,
  paintWash,
  paintWater,
} from './watercolor-brush.js';

const TURTLE_SKIN: Pigment = { light: [196, 210, 160], middle: [132, 160, 118], dark: [70, 100, 88] };
const TURTLE_SHELL_PIGMENT: Pigment = { light: [226, 184, 122], middle: [176, 122, 74], dark: [100, 66, 56] };
const TURTLE_SHELL = closedOutline([
  -29, 7, -26, -5, -16, -15, 0, -19, 13, -16, 22, -7.5, 26, 3, 21, 9, 0, 11, -20, 10,
]);
const TURTLE_RIM = closedOutline([-30, 6, -14, 3, 4, 2, 27, 2, 26, 8, 4, 12, -24, 12]);
/** Écailles du dos, d'arrière en avant. */
const TURTLE_SCUTES = [
  [-25, 2, -23, -6, -16, -9, -14, -1, -16, 3],
  [-13.5, 3, -13, -6, -7, -10, 0, -6, 0.5, 2.5, -6, 4],
  [2.5, 2.5, 2.5, -6, 8, -9.5, 14, -5.5, 16, 1.5, 9, 3.5],
  [16, -5, 11, -10.5, 14, -14, 20, -8, 23.5, 0, 18, 1.5],
  [-20, -10, -12, -16, -6, -12, -13, -8.5],
  [-9, -17, 0, -18.4, 6, -11, 1, -8, -5, -12],
  [3, -18, 11, -16, 11, -13, 7.5, -11.5],
].map(closedOutline);
const TURTLE_NECK = pointPairs([16, 6, 25, 0, 30, -7]);
const TURTLE_HEAD = closedOutline([27, -4, 26.5, -11, 31, -15.5, 38, -15, 43, -11.5, 44, -8.5, 41.5, -6.5, 35, -4.5]);
const TURTLE_FRONT_FLIPPER = closedOutline([9, 3, 17, 0.5, 27, 3, 35, 9, 38, 14, 28, 13, 15, 11]);
const TURTLE_BACK_FLIPPER = closedOutline([-20, 3, -30, 1.5, -39, 6, -42, 12, -32, 12, -20, 10]);
const TURTLE_MOUTH = pointPairs([43.6, -9, 39, -8.4, 35.6, -7]);

/** Tortue géante du style « aquarelle ». */
export const drawWatercolorTurtle = drawnOnce('aquarelle/tortue', (c, tones) => {
  const skin = bodyPigment(tones, TURTLE_SKIN);
  paintWash(c, TURTLE_BACK_FLIPPER, skin, { seed: 71 });
  paintBody(c, { points: TURTLE_NECK, widthAt: (t) => 11 - 3 * t, seed: 72 }, skin);
  paintWash(c, TURTLE_HEAD, skin, { seed: 73, blooms: 6 });
  drawSkinPlates(c, skin);
  swellingLine(c, TURTLE_MOUTH, 0.65, LINE_COLOR);
  paintEye(c, [36.4, -11], 0.95);
  paintWash(c, TURTLE_SHELL, TURTLE_SHELL_PIGMENT, { seed: 74, blooms: 8 });
  TURTLE_SCUTES.forEach((scute, index) =>
    paintWash(c, scute, TURTLE_SHELL_PIGMENT, { seed: 75 + index, lineWidth: 0.35, blooms: 4 }),
  );
  insideOutline(c, TURTLE_SHELL, () => fillOutline(c, TURTLE_RIM, BELLY_COLOR));
  for (let plate = 0; plate < 11; plate++)
    swellingLine(
      c,
      pointPairs([-25 + plate * 4.7, 3, -25.6 + plate * 4.9, 9.5]),
      0.4,
      rgbaColor(TURTLE_SHELL_PIGMENT.dark, 0.6),
    );
  paintWash(c, TURTLE_FRONT_FLIPPER, skin, { seed: 85, blooms: 6 });
  fadeIntoWater(c, 5, 12);
  paintWater(c, [[0, 36]], 86);
  paintWater(c, [[8, 30]], 87);
  paintDroplets(c, [28, 7], [12, 7], 14, 88);
});

/** Plaques de la peau, sur la joue et le cou. */
function drawSkinPlates(c: CanvasRenderingContext2D, skin: Pigment) {
  const random = fixedSequence(89);
  for (let plate = 0; plate < 12; plate++)
    fillDisc(c, 28 + random() * 5, -12 + random() * 8, 0.4 + random() * 0.6, rgbaColor(skin.dark, 0.4));
}

const CRAB_RED: Pigment = { light: [250, 190, 140], middle: [222, 112, 78], dark: [150, 52, 50] };
const CRAB_CARAPACE = closedOutline([
  -26, -3, -19, -11, -8, -14.5, 0, -15, 8, -14.5, 19, -11, 26, -3, 20, 6, 10, 12, -10, 12, -20, 6,
]);
const CRAB_ARM = pointPairs([-18, 1, -29, -3, -33, -11, -30, -19]);
const CRAB_CLAW = [
  -31, -16, -38, -22, -39, -31, -34, -38, -25, -43, -27.5, -37, -29, -31, -26, -31.5, -22.5, -35, -19, -39, -17, -30,
  -20, -21, -26, -16,
];
const CRAB_LEGS = [
  [-18, 2, -31, -1, -39, 5, -42, 13],
  [-16, 5, -27, 4, -33, 9, -34, 14],
].map(pointPairs);
const CRAB_EYE_STALK = pointPairs([-5, -13, -6, -17, -6.4, -20.5]);
/** La pince de droite est plus grosse que celle de gauche. */
const RIGHT_CLAW_SCALE = 1.14;

/** Crabe géant du style « aquarelle ». */
export const drawWatercolorCrab = drawnOnce('aquarelle/crabe', (c, tones) => {
  const pigment = bodyPigment(tones, CRAB_RED);
  for (const side of [1, -1]) paintCrabSide(c, pigment, side);
  paintWash(c, CRAB_CARAPACE, pigment, { seed: 98, blooms: 16 });
  insideOutline(c, CRAB_CARAPACE, () => drawCarapaceMarks(c, pigment));
  for (const side of [1, -1]) {
    const stalk = side < 0 ? mirroredPoints(CRAB_EYE_STALK) : CRAB_EYE_STALK;
    swellingLine(c, stalk, 1.8, rgbaColor(pigment.middle, 1), 0.7);
    fillDisc(c, side * -6.4, -21, 1.9, '#22333c');
    fillDisc(c, side * -6.4 + 0.6, -21.7, 0.55, '#ffffff');
  }
  fadeIntoWater(c, 5, 12);
  paintWater(
    c,
    [
      [0, 40],
      [-2, 28],
    ],
    99,
  );
  paintDroplets(c, [0, 8], [36, 6], 22, 100);
});

/** Pattes, bras et pince d'un côté (1 : gauche, -1 : droite). */
function paintCrabSide(c: CanvasRenderingContext2D, pigment: Pigment, side: number) {
  const toSide = (points: Point[]) => (side < 0 ? mirroredPoints(points) : points),
    clawScale = side < 0 ? RIGHT_CLAW_SCALE : 1;
  for (const leg of CRAB_LEGS)
    paintWash(
      c,
      bodyOutline(smoothCenterline(toSide(leg)), (t) => 5 - 3.6 * t),
      pigment,
      { seed: 92 - side, blooms: 3 },
    );
  paintWash(
    c,
    bodyOutline(smoothCenterline(toSide(CRAB_ARM)), (t) => 7 - t),
    pigment,
    { seed: 94 - side, blooms: 5 },
  );
  const claw = toSide(closedOutline(CRAB_CLAW)).map(([x, y]): Point => [
    side * -26 + (x + side * 26) * clawScale,
    -16 + (y + 16) * clawScale,
  ]);
  paintWash(c, claw, pigment, { seed: 96 - side, blooms: 9 });
}

/** Creux et points clairs de la carapace, bouche en petites palettes. */
function drawCarapaceMarks(c: CanvasRenderingContext2D, pigment: Pigment) {
  const dark = rgbaColor(pigment.dark, 0.7),
    random = fixedSequence(97);
  for (const side of [-1, 1]) {
    swellingLine(c, pointPairs([side * 4, -9, side * 8, -5, side * 6, 0]), 0.7, dark);
    swellingLine(c, pointPairs([side * 14, -8, side * 18, -4, side * 16, 1]), 0.5, dark);
    swellingLine(c, pointPairs([side * 1.2, 2, side * 3.6, 4, side * 2.4, 8]), 0.8, dark);
  }
  for (let spot = 0; spot < 26; spot++)
    fillDisc(c, -21 + random() * 42, -12 + random() * 12, 0.3 + random() * 0.6, 'rgba(255,236,206,.6)');
}
