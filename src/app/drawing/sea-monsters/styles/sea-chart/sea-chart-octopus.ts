/**
 * sea-chart-octopus
 * Le kraken du style « bêtes de carte marine » : deux bras levés, la tête ridée au regard noir, et un navire
 * qu'un troisième bras enserre. Vu de face, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import {
  bodyBand,
  bodyOutline,
  drawAboveWater,
  fixedSequence,
  offsetPoint,
  smoothCenterline,
  strokeCircle,
} from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  HATCH_INK,
  INK,
  SIDE_SHADE,
  brushOutline,
  chartTones,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveSucker } from './sea-chart-details.js';
import { engraveSeizedShip } from './seized-ship.js';

/** Un bras : ses points, sa largeur à la racine, et le côté (1 ou -1) où sont ses ventouses. */
interface Arm {
  points: Point[];
  width: number;
  suckerSide: 1 | -1;
}

const RAISED_ARMS: Arm[] = [
  {
    points: pointPairs([-20, 14, -31, 5, -38, -7, -35, -19, -27, -20, -25.5, -13.5, -29.5, -12]),
    width: 7,
    suckerSide: -1,
  },
  {
    points: pointPairs([-13, 12, -21, -6, -19, -25, -27, -38, -37, -36, -37, -28.5, -32, -28.5]),
    width: 7.4,
    suckerSide: -1,
  },
];
const SEIZING_ARM: Arm = {
  points: pointPairs([0, 14, 10, 4, 21, 2, 33, -2, 36, -10, 28, -14.5, 20, -17, 21, -24, 31, -25, 36, -31, 33, -36.5]),
  width: 6.6,
  suckerSide: 1,
};
const HEAD = closedOutline([
  -22, 16, -21, 3, -22, -5, -24, -17, -21, -30, -11, -38, 1, -35, 8, -24, 7, -11, 5, -2, 7, 6, 6, 16,
]);
const HEAD_WARTS = 22;

/** Kraken et son navire, du style « bêtes de carte marine ». */
export const drawSeaChartOctopus = drawnOnce('carte-marine/pieuvre', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    for (const arm of RAISED_ARMS) engraveArm(c, arm, tones);
    engraveShape(c, HEAD, tones.body, { lineWidth: 1.15, shade: 0.14 });
    insideOutline(c, HEAD, () => engraveHeadFolds(c));
    engraveEye(c, [-14.6, -4.6], 1.45);
    engraveEye(c, [-0.4, -4.6], 1.45, -1);
    engraveSeizedShip(c);
    engraveArm(c, SEIZING_ARM, tones);
  });
  engraveWaves(c, -1, 42, 9);
});

/** Un bras effilé : dos ombré et haché, ventouses de l'autre côté. */
function engraveArm(c: CanvasRenderingContext2D, { points, width, suckerSide }: Arm, tones: ChartTones) {
  const curve = smoothCenterline(points, 9),
    widthAt = (t: number) => width * (1 - t) ** 0.75 + 0.5,
    outline = bodyOutline(curve, widthAt);
  fillOutline(c, outline, tones.body);
  fillOutline(c, bodyBand(curve, widthAt, -suckerSide * 0.35, -suckerSide), SIDE_SHADE);
  for (let index = 1; index < curve.length - 2; index++) {
    const hatch = [
      offsetPoint(curve, widthAt, index, -suckerSide),
      offsetPoint(curve, widthAt, index + 1, -suckerSide * 0.3),
    ];
    swellingLine(c, hatch, 0.32, INK, 0.25);
  }
  for (let position = 2; position < curve.length - 3; position += 2.5) {
    const index = Math.floor(position),
      [x, y] = offsetPoint(curve, widthAt, index, suckerSide * 0.62);
    engraveSucker(c, x, y, widthAt(index / curve.length) * 0.15);
  }
  brushOutline(c, outline, 0.8);
}

/** Plis du front, verrues, et rides entre les yeux. */
function engraveHeadFolds(c: CanvasRenderingContext2D) {
  for (let fold = 0; fold < 7; fold++) {
    const top = -26 - (3 - Math.abs(fold - 3)) * 2.3;
    swellingLine(
      c,
      pointPairs([-17 + fold * 3.3, top, -16.4 + fold * 2.9, -19, -14.6 + fold * 2.2, -12.6]),
      0.5,
      INK,
      0.1,
    );
  }
  const random = fixedSequence(8);
  for (let wart = 0; wart < HEAD_WARTS; wart++)
    strokeCircle(c, -21 + random() * 24, -34 + random() * 17, 0.45 + random() * 0.9, 0.3, HATCH_INK);
  for (let fold = 0; fold < 6; fold++)
    swellingLine(c, pointPairs([-13 + fold * 2.2, -10.4, -12.4 + fold * 1.9, -8.6]), 0.4, INK);
}
