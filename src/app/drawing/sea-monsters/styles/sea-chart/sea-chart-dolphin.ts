/**
 * sea-chart-dolphin
 * Le dauphin du style « bêtes de carte marine », en plein bond : gerbes d'eau, nageoire de la queue en croissant,
 * aileron en faucille, corps arqué au ventre rayé, front bombé et bec court entrouvert. Tourné vers la droite,
 * ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import { drawAboveWater, fillEllipse } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  INK,
  MOUTH_COLOR,
  SIDE_SHADE,
  brushOutline,
  chartTones,
  engraveScaleRows,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveFang } from './sea-chart-details.js';

const TAIL_FIN = closedOutline([-32, -4, -39, -9.5, -51, -12, -47, -5, -44.5, -0.5, -46, 4, -50, 11, -39, 8.5, -32, 3]);
const TAIL_FIN_RAYS = [
  [-36, -2, -42, -6.5, -48.5, -10.5],
  [-36, -1, -40.5, -3.5, -45, -5.5],
  [-36, 1, -40.5, 3, -44.5, 4],
  [-36, 2, -41.5, 6, -47.5, 9.6],
].map(pointPairs);
const BACK_FIN = closedOutline([9, -26, 4, -36, -6, -43.5, -15, -45, -10, -38.5, -8.5, -32, -12, -24]);
const BACK_FIN_RAYS = [
  [4, -28, 0, -36, -9, -42.5],
  [-0.5, -28, -4, -35, -11, -42],
  [-5, -28, -6, -34, -9.4, -38.5],
].map(pointPairs);
const FLIPPER = closedOutline([15, -11, 10, -4, 1, 3, -4, 4, -2, -3, 3, -13]);
const FLIPPER_RAYS = [
  [9, -9, 4, -2, -1.5, 2.6],
  [6, -10, 2, -4, -1, 0],
].map(pointPairs);
/** Corps, front et haut du bec, d'une seule ligne. */
const BODY = closedOutline([
  43, 0, 39, -4.5, 34, -6.5, 32.5, -12, 27, -19.5, 17, -26, 4, -29.5, -9, -28, -21, -21, -30, -10.5, -36.5, -2.5, -36.5,
  1.5, -32, 1.5, -24, -5.5, -13, -11, 0, -12, 10, -8.5, 18, -2.5, 23, 0.5, 27, -0.8, 34, 1, 41, 2.4,
]);
const BELLY = closedOutline([
  -34, 3, -30, -4.5, -20, -12, -8, -16.5, 4, -16.5, 14, -12, 22, -5.5, 27, -2, 24, 6, 10, 0, -10, -4, -24, 2,
]);
const BELLY_EDGE = pointPairs([-31, -3.6, -20, -12, -8, -16.5, 4, -16.5, 14, -12, 22, -5.5, 26, -2.4]);
/** Rayures du ventre : du bord du flanc jusqu'au bas du corps. */
const BELLY_RIBS = [
  [-23, -10, -21, -6],
  [-18, -12.8, -16, -8],
  [-13, -15, -11.4, -9.8],
  [-8, -16.4, -7, -10.6],
  [-3, -17, -2.4, -11],
  [2, -16.8, 2.2, -10.8],
  [7, -15.6, 6.2, -9.4],
  [11.6, -13.4, 10, -7.4],
  [15.8, -10.6, 13.6, -5],
  [19.6, -7.6, 17, -2.4],
].map(pointPairs);
const LOWER_JAW = closedOutline([16, -5, 26, -2, 33, 3, 38, 6, 36.5, 8, 28.5, 7, 20, 2]);
const MOUTH = closedOutline([22, -2, 32, -1, 40, 1.8, 36, 5.4, 28, 3]);
/** Dents du haut : racine, puis longueur. */
const TEETH = [
  [29.6, 0, 2],
  [32.6, 0.8, 2],
  [35.6, 1.5, 1.9],
  [38.4, 2, 1.7],
];
/** Jets d'eau que la queue soulève en quittant la mer. */
const SPRAY = [
  [-42, 9, -48, 1, -55, 1],
  [-39, 9, -41.5, 2.5, -46, -0.5],
  [-31, 9, -28, 2, -23, 1],
  [-29, 9, -23, 4, -18, 5.5],
].map(pointPairs);

/** Dauphin bondissant du style « bêtes de carte marine ». */
export const drawSeaChartDolphin = drawnOnce('carte-marine/dauphin', (c, waveTones) => {
  const tones = chartTones(waveTones);
  for (const jet of SPRAY) swellingLine(c, jet, 0.8, INK, 0.1);
  drawAboveWater(c, () => engraveSmoothFin(c, TAIL_FIN, TAIL_FIN_RAYS, tones));
  engraveSmoothFin(c, BACK_FIN, BACK_FIN_RAYS, tones);
  engraveShape(c, LOWER_JAW, tones.body, { lineWidth: 0.9, shade: 0.2, hatchGap: 0.9 });
  fillOutline(c, MOUTH, MOUTH_COLOR);
  for (const [x, y, length] of TEETH) engraveFang(c, [x, y], [-0.2, length], 1.1);
  engraveShape(c, BODY, tones.body, { lineWidth: 1.05, shade: 0 });
  engraveScaleRows(c, BODY, (x) => x < 11);
  insideOutline(c, BODY, () => engraveBelly(c, tones));
  brushOutline(c, BODY, 1.05);
  engraveSmoothFin(c, FLIPPER, FLIPPER_RAYS, tones);
  engraveHead(c);
  engraveWaves(c, -4, 44, 121);
});

/** Nageoire lisse aux rayons gravés. */
function engraveSmoothFin(c: CanvasRenderingContext2D, fin: Point[], rays: Point[][], tones: ChartTones) {
  engraveShape(c, fin, tones.fin, { lineWidth: 0.9, shade: 0.14, hatchGap: 0 });
  for (const ray of rays) swellingLine(c, ray, 0.5, INK, 0.15);
}

/** Ventre lisse, ombré et rayé en travers, sous une ligne qui suit l'arc du corps. */
function engraveBelly(c: CanvasRenderingContext2D, tones: ChartTones) {
  fillOutline(c, BELLY, tones.body);
  fillOutline(c, BELLY, SIDE_SHADE);
  swellingLine(c, BELLY_EDGE, 0.7, INK, 0.2);
  for (const rib of BELLY_RIBS) swellingLine(c, rib, 0.42, INK, 0.25);
}

/** Ouïes, œil, narine et plis du bec. */
function engraveHead(c: CanvasRenderingContext2D) {
  for (let gill = 0; gill < 2; gill++) {
    const x = 14 + gill * 2.4;
    swellingLine(c, pointPairs([x, -24 + gill * 1.4, x - 1.6, -18.6, x + 1.4, -13 + gill]), 0.8, INK, 0.1);
  }
  engraveEye(c, [25.4, -10.6], 0.95);
  fillEllipse(c, [39.4, -2.4], 0.8, 0.45, 0.6, INK);
  for (let fold = 0; fold < 3; fold++) {
    const x = 31.6 + fold * 2.2;
    swellingLine(c, pointPairs([x, -6 + fold * 0.9, x + 0.8, -3.4 + fold * 0.7]), 0.36, INK);
  }
}
