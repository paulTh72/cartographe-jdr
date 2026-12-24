/**
 * sea-chart-swimmers
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « bêtes de carte marine ». Pour chacun :
 * nageoires et épines, corps écaillé, gueule à crocs, œil, puis les vagues. Tournés vers la droite, eau en y = 8.
 */
import { drawAboveWater, fillEllipse, offsetPoint, smoothCenterline } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  INK,
  MOUTH_COLOR,
  chartTones,
  engraveBody,
  engraveScaleRows,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveFang, engraveFin, engraveSpine } from './sea-chart-details.js';

const GAPING_TAIL = pointPairs([-24, 13, -35, 6, -38, -4, -33, -12]);
const GAPING_TAIL_FIN_TIPS = pointPairs([-43, -13, -42, -22, -35, -26, -28, -24, -25, -17]);
const GAPING_NECK = pointPairs([-6, 16, -13, 3, -13, -9, -7, -20, 0, -27]);
const GAPING_UPPER_JAW = closedOutline([
  -11, -25, -9, -36, -1, -42, 8, -41, 14, -44, 21, -50, 27, -52, 30, -48.5, 27.5, -44, 21, -38, 14, -31, 8, -25, 0, -18,
]);
const GAPING_LOWER_JAW = closedOutline([
  -3, -22, 7, -22.5, 14, -20, 22, -19, 29, -21, 34, -25, 35.5, -21, 31, -14.5, 22, -10.5, 10, -10, -1, -12,
]);
const GAPING_MOUTH = closedOutline([3, -23, 14, -33, 27, -46, 28, -32, 32, -23, 18, -17, 8, -19]);
const GAPING_TONGUE = pointPairs([8, -21.5, 17, -25, 25, -27, 31, -33, 36, -32]);
const GAPING_EAR_TIPS = pointPairs([-19, -36, -22, -30, -21, -23, -17, -18]);
/** Crocs du haut puis du bas : racine, et décalage de la pointe. */
const GAPING_FANGS = [
  [12, -29.4, 1.6, 3],
  [16, -33.4, 1.8, 3.2],
  [20, -37.2, 1.8, 3],
  [24, -41, 2, 3.4],
  [27.6, -45, 3, 5],
  [12, -20.6, -0.4, -3],
  [16.4, -19.6, -0.2, -3.2],
  [21, -19.2, 0.2, -3],
];
const GAPING_TUSKS = [
  [26, -19.4, 2.4, -8],
  [31.4, -21.8, 3, -9.4],
];

/** Monstre à gueule ouverte du style « bêtes de carte marine ». */
export const drawSeaChartGapingMonster = drawnOnce('carte-marine/monstre', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    engraveFin(c, [-34, -11], GAPING_TAIL_FIN_TIPS, tones.fin);
    engraveBody(c, GAPING_TAIL, (t) => 9 - 6 * t, tones.body);
    engraveMane(c, tones);
    engraveBody(c, GAPING_NECK, (t) => 24 - 7 * t, tones.body);
  });
  engraveFin(c, [-6, -28], GAPING_EAR_TIPS, tones.fin);
  fillOutline(c, GAPING_MOUTH, MOUTH_COLOR);
  swellingLine(c, GAPING_TONGUE, 2.2, tones.fin, 0.25);
  engraveShape(c, GAPING_LOWER_JAW, tones.body, { lineWidth: 1, shade: 0.18, hatchGap: 0.95 });
  engraveShape(c, GAPING_UPPER_JAW, tones.body, { lineWidth: 1, shade: 0.12, hatchGap: 0.95 });
  for (const [x, y, reachX, reachY] of GAPING_FANGS) engraveFang(c, [x, y], [reachX, reachY], 1.4);
  for (const [x, y, reachX, reachY] of GAPING_TUSKS) engraveFang(c, [x, y], [reachX, reachY], 2.2);
  engraveGapingFace(c);
  engraveWaves(c, -14, 32, 111);
});

/** Crinière d'épines le long de la nuque. */
function engraveMane(c: CanvasRenderingContext2D, tones: ChartTones) {
  const curve = smoothCenterline(GAPING_NECK),
    widthAt = (t: number) => 24 - 7 * t;
  for (let index = 5; index < curve.length; index += 3) {
    const tip = offsetPoint(curve, widthAt, Math.max(0, index - 3), -1 - 15 / widthAt(index / curve.length));
    engraveSpine(c, offsetPoint(curve, widthAt, index, -0.9), tip, tones.spine, 0.18);
  }
}

/** Œil, narine, plis du museau et barbe du menton. */
function engraveGapingFace(c: CanvasRenderingContext2D) {
  c.save();
  c.translate(3.5, -33);
  c.rotate(-0.45);
  engraveEye(c, [0, 0], 1.35);
  c.restore();
  fillEllipse(c, [25.4, -48.4], 1.2, 0.7, -0.8, INK);
  for (let fold = 0; fold < 5; fold++) {
    const x = 11 + fold * 2.4,
      y = -39 - fold * 1.7;
    swellingLine(c, pointPairs([x, y, x + 2, y + 2, x + 2.6, y + 5]), 0.4, INK);
  }
  for (let hair = 0; hair < 7; hair++) {
    const x = 9 + hair * 3,
      y = -10 - Math.max(0, hair - 4) * 1.4;
    swellingLine(c, pointPairs([x, y, x - 1.6, y + 4, x, y + 8 - Math.abs(hair - 3)]), 0.75, INK, 0.1);
  }
}

const DOLPHIN_BODY = closedOutline([
  -31, -20, -33, -12, -29, -3, -21, 2, -13, 0, -7, -5, 0, -7, 6, -3, 9, 4, 10, 16, 31, 16, 33, 5, 30, -9, 22, -19, 9,
  -25, -4, -24.5, -14, -19, -20, -12, -24, -11.5, -26.5, -15, -27, -21,
]);
const DOLPHIN_TAIL_FIN_TIPS = pointPairs([-42, -23, -42, -32, -35, -34, -30, -31, -24, -36, -17, -32, -19, -24]);
const DOLPHIN_CREST = [
  [-11, -20, -17, -29],
  [-5, -23.5, -11, -34],
  [2, -24.4, -3, -36.5],
  [9, -24, 6, -36],
  [16, -21.5, 15.5, -31],
];
const DOLPHIN_FLIPPER_TIPS = pointPairs([-4, 1, -5, 6.5, 0, 9.5, 5, 9]);
const DOLPHIN_SNOUT = closedOutline([24, -7, 32, -8, 38, -4.5, 46, -3.4, 48, -0.6, 42, 1.4, 34, 1, 26, 3]);
const DOLPHIN_JAW = closedOutline([25, 2, 33, 2.6, 40, 4.4, 42, 7, 36, 9, 26, 10]);

/** Dauphin bossu à crête, du style « bêtes de carte marine ». */
export const drawSeaChartDolphin = drawnOnce('carte-marine/dauphin', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    engraveFin(c, [-29, -18], DOLPHIN_TAIL_FIN_TIPS, tones.fin);
    for (const [x, y, tipX, tipY] of DOLPHIN_CREST) engraveSpine(c, [x, y + 2], [tipX, tipY], tones.spine, 0.24);
    // le museau d'abord : le front bombé passe devant sa racine
    engraveShape(c, DOLPHIN_JAW, tones.body, { lineWidth: 0.85, shade: 0.2, hatchGap: 0.9 });
    engraveShape(c, DOLPHIN_SNOUT, tones.body, { lineWidth: 0.95, shade: 0.2, hatchGap: 0.9 });
    engraveShape(c, DOLPHIN_BODY, tones.body, { lineWidth: 1.1, shade: 0.14 });
    engraveScaleRows(c, DOLPHIN_BODY, (x) => x < 9);
    insideOutline(c, DOLPHIN_BODY, () => {
      for (let gill = 0; gill < 3; gill++)
        swellingLine(
          c,
          pointPairs([14 + gill * 2, -19 + gill, 11 + gill * 2.2, -8, 14 + gill * 2, 5]),
          0.75 - gill * 0.1,
          INK,
          0.1,
        );
    });
    engraveFin(c, [7, -4], DOLPHIN_FLIPPER_TIPS, tones.fin);
    for (let tooth = 0; tooth < 4; tooth++) engraveFang(c, [34.5 + tooth * 2.2, 1.4 + tooth * 0.1], [-0.3, 2.4], 1.2);
  });
  engraveEye(c, [23.4, -9.6], 1.2);
  fillEllipse(c, [44.4, -2.2], 0.9, 0.5, 0.2, INK);
  engraveWaves(c, 2, 36, 121);
});

const DORADO_BODY = closedOutline([
  25, 0, 21, -4.6, 28.5, -9.6, 27, -17, 20, -23, 8, -24, -6, -19, -18, -10.5, -26, -5, -26, 0.5, -16, 1.5, -4, 5, 10,
  6.5, 20, 5,
]);
const DORADO_TAIL_FIN_TIPS = pointPairs([-36, -20, -44, -16, -40, -8, -41, 0, -45, 7, -37, 9.5]);
/** Épines du dos : racine, puis pointe. */
const DORADO_SPINES = [
  [18, -22, 16, -34],
  [12, -23, 8, -37],
  [6, -23, 0, -37.5],
  [0, -21, -8, -35],
  [-6, -18, -15, -30.5],
  [-12, -14, -22, -25],
  [-18, -10, -27, -18.5],
];
const DORADO_CHEST_FIN_TIPS = pointPairs([0, -14, -6, -9.5, -5, -3, 1, 0.5]);
const DORADO_BELLY_FIN_TIPS = pointPairs([-10, 6, -8, 12.5, -1, 14, 4, 10]);
const DORADO_MOUTH = closedOutline([28.4, -9.4, 22, -8.4, 18.6, -4.6, 21, -2, 25.4, -0.2, 23.4, -4.6]);

/** Dorade hérissée d'épines, du style « bêtes de carte marine ». */
export const drawSeaChartDorado = drawnOnce('carte-marine/dorade', (c, waveTones) => {
  const tones = chartTones(waveTones);
  engraveFin(c, [-24, -3], DORADO_TAIL_FIN_TIPS, tones.fin);
  drawAboveWater(c, () => engraveFin(c, [2, 3], DORADO_BELLY_FIN_TIPS, tones.fin));
  for (const [x, y, tipX, tipY] of DORADO_SPINES) engraveSpine(c, [x, y + 2], [tipX, tipY], tones.spine, 0.2);
  engraveShape(c, DORADO_BODY, tones.body, { lineWidth: 1.1, shade: 0.14 });
  engraveScaleRows(c, DORADO_BODY, (x) => x < 9);
  swellingLine(c, pointPairs([14, -23, 10, -13, 11, -3, 15, 5]), 1, INK, 0.15);
  engraveFin(c, [8, -7], DORADO_CHEST_FIN_TIPS, tones.fin);
  fillOutline(c, DORADO_MOUTH, MOUTH_COLOR);
  for (const [x, y, length] of [
    [26.4, -9, 2.8],
    [23.6, -8.6, 2.6],
    [23.6, -1, -2.8],
    [21, -2.4, -2.4],
  ])
    engraveFang(c, [x, y], [-0.6, length], 1.2);
  engraveEye(c, [18.6, -14.4], 1.25);
  engraveWaves(c, -4, 38, 131);
});
