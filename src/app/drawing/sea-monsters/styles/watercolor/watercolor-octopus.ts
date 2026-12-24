/**
 * watercolor-octopus
 * La pieuvre du style « aquarelle », corail : bras du fond, tête tachetée, yeux, puis bras de devant.
 * Vue de face, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import {
  bodyOutline,
  fillDisc,
  fillEllipse,
  fixedSequence,
  offsetPoint,
  smoothCenterline,
  strokeCircle,
} from '../style-brush.js';
import { closedOutline, drawnOnce, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import { Pigment, bodyPigment, fadeIntoWater, paintDroplets, paintWash, paintWater } from './watercolor-brush.js';

/** Un bras : ses points, sa largeur à la racine, et le côté (1 ou -1) où sont ses ventouses. */
interface Arm {
  points: Point[];
  width: number;
  suckerSide: 1 | -1;
}

const CORAL: Pigment = { light: [247, 199, 160], middle: [224, 138, 108], dark: [169, 75, 82] };
const BACK_ARMS: Arm[] = [
  {
    points: pointPairs([-10, 10, -18, 0, -20, -11, -27, -18, -34, -15, -33, -9.5, -28.5, -10.5]),
    width: 6,
    suckerSide: -1,
  },
  { points: pointPairs([10, 10, 17, -3, 17, -15, 23, -23, 31, -21.5, 31.5, -15.5, 27, -15]), width: 6, suckerSide: 1 },
];
const FRONT_ARMS: Arm[] = [
  { points: pointPairs([-15, 12, -26, 4, -35, 2, -42, -3, -41, -8.5, -36.5, -7.5]), width: 5.4, suckerSide: -1 },
  { points: pointPairs([15, 12, 26, 5, 35, 4, 42, 0, 42, -5.5, 37.8, -5.4]), width: 5.4, suckerSide: 1 },
  { points: pointPairs([-3, 11, -8, 3, -15, 3.5, -19, -2, -15.5, -5]), width: 4.6, suckerSide: -1 },
  { points: pointPairs([4, 11, 9, 4, 15, 5, 20, 1, 18, -3]), width: 4.6, suckerSide: 1 },
];
const HEAD = closedOutline([-9, 6, -10, -4, -16, -13, -18, -24, -11, -33, 0, -35, 9, -29, 11, -18, 9, -6, 9, 6]);
/** Demi-écart entre les yeux, et leur hauteur. */
const EYE_X = 5;
const EYE_Y = -6.6;
const HEAD_SPOTS = 34;

/** Pieuvre géante du style « aquarelle ». */
export const drawWatercolorOctopus = drawnOnce('aquarelle/pieuvre', (c, tones) => {
  const pigment = bodyPigment(tones, CORAL);
  BACK_ARMS.forEach((arm, index) => paintArm(c, arm, pigment, 31 + index));
  paintWash(c, HEAD, pigment, { seed: 33, blooms: 22 });
  insideOutline(c, HEAD, () => paintHeadSpots(c, pigment));
  for (const side of [-1, 1]) paintOctopusEye(c, side * EYE_X, pigment);
  FRONT_ARMS.forEach((arm, index) => paintArm(c, arm, pigment, 36 + index));
  fadeIntoWater(c, 5, 12);
  paintWater(
    c,
    [
      [0, 34],
      [-4, 26],
    ],
    12,
  );
  paintDroplets(c, [0, 8], [36, 6], 24, 14);
});

/** Un bras effilé et ses ventouses. */
function paintArm(c: CanvasRenderingContext2D, arm: Arm, pigment: Pigment, seed: number) {
  const curve = smoothCenterline(arm.points, 9),
    widthAt = (t: number) => arm.width * (1 - t) ** 0.8 + 0.5;
  paintWash(c, bodyOutline(curve, widthAt), pigment, { seed, blooms: 7, lineWidth: 0.4 });
  for (let index = 5; index < curve.length - 3; index += 3) {
    const [x, y] = offsetPoint(curve, widthAt, index, arm.suckerSide * 0.55),
      radius = widthAt(index / curve.length) * 0.15;
    fillDisc(c, x, y, radius, 'rgba(255,240,220,.9)');
    strokeCircle(c, x, y, radius, 0.18, 'rgba(120,46,54,.55)');
  }
}

function paintHeadSpots(c: CanvasRenderingContext2D, pigment: Pigment) {
  const random = fixedSequence(3),
    [red, green, blue] = pigment.dark;
  for (let spot = 0; spot < HEAD_SPOTS; spot++) {
    const color = random() < 0.5 ? 'rgba(255,232,206,.55)' : `rgba(${red},${green},${blue},.35)`,
      center: Point = [-16 + random() * 24, -33 + random() * 22];
    fillEllipse(c, center, 0.5 + random() * 1.2, 0.4 + random() * 0.8, random() * 3, color);
  }
}

/** Un œil bombé, à la pupille en barre. */
function paintOctopusEye(c: CanvasRenderingContext2D, x: number, pigment: Pigment) {
  const bulge = closedOutline([x - 3.4, -6, x - 2.4, -9.4, x + 1, -10, x + 3.4, -7.4, x + 2.4, -4, x - 2, -3.4]);
  paintWash(c, bulge, pigment, { seed: 34 + Math.sign(x), blooms: 1 });
  fillEllipse(c, [x, EYE_Y], 2.1, 1.5, 0, '#f6dd92');
  fillEllipse(c, [x, EYE_Y], 1.6, 0.55, 0, '#2b2230');
  swellingLine(c, pointPairs([x - 3, -8, x, -9.6, x + 3, -8]), 0.6, 'rgba(90,34,44,.9)');
}
