/**
 * sea-chart-shells
 * La tortue et le crabe du style « bêtes de carte marine ». Tortue : nageoires griffues, carapace en
 * forteresse hérissée, tête à bec. Crabe, vu de face : pattes, pinces dentées, carapace à piquants, regard noir.
 * Ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';
import { mirroredPoints } from '../beast-poses.js';
import {
  bodyOutline,
  drawAboveWater,
  fillEllipse,
  fixedSequence,
  smoothCenterline,
  strokeCircle,
} from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  HATCH_INK,
  INK,
  SIDE_SHADE,
  chartTones,
  engraveBody,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveFang, engraveSpine } from './sea-chart-details.js';

const TURTLE_SHELL = closedOutline([-33, 12, -30, -2, -21, -14, -5, -21, 10, -18.5, 20, -9, 24, 2, 23, 12]);
/** Écailles du dos, d'arrière en avant ; chacune porte une pointe en son milieu. */
const TURTLE_SCUTES = [
  [-28, 0, -23, -9, -16.5, -9, -15, 0, -21, 3],
  [-13, 0, -13, -10, -5, -13.5, 2, -10, 2, 0, -5, 3],
  [4, 0, 4.4, -10, 11, -11, 17, -4, 17, 1, 10, 3],
  [-20, -11.5, -13, -17, -7, -17.5, -7, -14.5, -14, -11],
  [-4, -18.5, 5, -17.6, 10, -13.4, 4, -11.6, -3, -14.6],
].map(closedOutline);
const TURTLE_SHELL_SPINES = [
  [-28, -5, -37, -12],
  [-23, -11.5, -31, -21],
  [-15, -17, -21, -28],
  [-6, -20, -9, -32],
  [4, -19.6, 5, -31.5],
  [13, -15.5, 18, -26],
];
const TURTLE_NECK = pointPairs([14, 8, 24, 3, 30, -6]);
const TURTLE_HEAD = closedOutline([
  23, -5, 23, -14, 29, -19.5, 37, -18.5, 43, -14.5, 46, -8, 45, -3.5, 42, -7, 36, -6.6, 30, -3,
]);
const TURTLE_JAW = closedOutline([28, -4.4, 35, -5.6, 41, -4.6, 42, -2.4, 36, -0.6, 29, -0.6]);
const TURTLE_FLIPPER = closedOutline([6, 2, 15, -1, 25, 3, 33, 9, 35, 15, 22, 14, 10, 12]);
const TURTLE_FLIPPER_CLAWS = [
  [28, 5.6, 6, 0.4],
  [31, 8, 6, 1],
];
const TURTLE_BACK_FLIPPER = closedOutline([-27, 1, -37, -1, -46, 5, -47, 13, -34, 13]);

/** Tortue géante du style « bêtes de carte marine ». */
export const drawSeaChartTurtle = drawnOnce('carte-marine/tortue', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    engraveShape(c, TURTLE_BACK_FLIPPER, tones.body, { lineWidth: 0.9 });
    engraveBody(c, TURTLE_NECK, (t) => 13 - 2.5 * t, tones.body);
    for (const [x, y, tipX, tipY] of TURTLE_SHELL_SPINES) engraveSpine(c, [x, y + 2], [tipX, tipY], tones.spine, 0.22);
    engraveShape(c, TURTLE_SHELL, tones.fin, { lineWidth: 1.15, shade: 0.12 });
    for (const scute of TURTLE_SCUTES) engraveScute(c, scute, tones);
    swellingLine(c, pointPairs([-31, 4, -5, 5.6, 23.6, 3.6]), 0.9, INK, 0.4);
    for (let plate = 0; plate < 11; plate++)
      swellingLine(c, pointPairs([-28 + plate * 4.8, 5, -28.8 + plate * 5, 9]), 0.55, INK, 0.3);
    engraveShape(c, TURTLE_FLIPPER, tones.body, { lineWidth: 0.95 });
    for (const [x, y, reachX, reachY] of TURTLE_FLIPPER_CLAWS) engraveFang(c, [x, y], [reachX, reachY], 1.8);
  });
  engraveShape(c, TURTLE_JAW, tones.body, { lineWidth: 0.85, shade: 0.2, hatchGap: 0.9 });
  engraveShape(c, TURTLE_HEAD, tones.body, { lineWidth: 1, shade: 0.14, hatchGap: 0.95 });
  engraveEye(c, [34, -12.6], 1.15);
  fillEllipse(c, [42.6, -11.4], 0.9, 0.5, 0.6, INK);
  for (let fold = 0; fold < 5; fold++)
    swellingLine(
      c,
      pointPairs([24.4 + fold * 1.5, -7 + fold * 0.3, 25.4 + fold * 1.5, -10, 24.6 + fold * 1.6, -13]),
      0.36,
      INK,
    );
  engraveWaves(c, 0, 42, 141);
});

/** Une écaille de la carapace, avec des cernes de croissance. */
function engraveScute(c: CanvasRenderingContext2D, scute: Point[], tones: ChartTones) {
  const middle = [0, 1].map((axis) => scute.reduce((sum, point) => sum + point[axis], 0) / scute.length);
  engraveShape(c, scute, tones.body, { lineWidth: 0.7, shade: 0.2, hatchGap: 0.9 });
  for (const share of [0.68, 0.38]) {
    const ring = scute.map(
      (point) => [0, 1].map((axis) => middle[axis] + (point[axis] - middle[axis]) * share) as Point,
    );
    swellingLine(
      c,
      ring.filter((_, index) => index % 5 === 0),
      0.42,
      HATCH_INK,
      0.4,
    );
  }
}

const CRAB_CARAPACE = closedOutline([
  -29, -5, -20, -13, -9, -15.5, 0, -14.5, 9, -15.5, 20, -13, 29, -5, 22, 5, 12, 14, -12, 14, -22, 5,
]);
/** Piquants du bord gauche de la carapace ; ceux de droite en sont le reflet. */
const CRAB_SPINES = [
  [-26, -6, -36, -9],
  [-23, -10, -31, -17],
  [-17, -13.5, -22, -22],
];
const CRAB_ARM = pointPairs([-20, 2, -33, -1, -39, -10, -35, -19]);
const CRAB_THUMB = closedOutline([-29, -22, -23, -27, -21.5, -35, -25, -43, -27, -36, -31, -30.5, -34, -26]);
const CRAB_CLAW = closedOutline([
  -30, -15, -39, -17, -46, -25, -46, -36, -40, -45, -30, -48.5, -34, -42, -35.5, -34, -31.5, -29, -26, -23,
]);
const CRAB_CLAW_TEETH = [
  [-35, -40, 3, 0.8],
  [-35.4, -36, 3, 0.8],
  [-34.4, -32.6, 2.8, -0.2],
];
const CRAB_LEGS = [
  [-20, 1, -35, -4, -45, 3, -49, 12],
  [-18, 5, -30, 3, -37, 8, -39, 14],
].map(pointPairs);
const CRAB_WARTS = 26;

/** Crabe géant du style « bêtes de carte marine ». */
export const drawSeaChartCrab = drawnOnce('carte-marine/crabe', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    engraveCrabSide(c, tones);
    c.save();
    c.scale(-1, 1);
    engraveCrabSide(c, tones);
    c.restore();
    engraveShape(c, CRAB_CARAPACE, tones.body, { lineWidth: 1.15, shade: 0.12 });
    insideOutline(c, CRAB_CARAPACE, () => engraveCarapaceMarks(c));
  });
  engraveEye(c, [-9, -5.4], 1.4);
  engraveEye(c, [9, -5.4], 1.4, -1);
  engraveWaves(c, 0, 46, 151);
});

/** Pattes, bras, pince dentée et piquants du côté gauche. */
function engraveCrabSide(c: CanvasRenderingContext2D, tones: ChartTones) {
  for (const leg of CRAB_LEGS)
    engraveShape(
      c,
      bodyOutline(smoothCenterline(leg), (t) => 6 - 4.6 * t),
      tones.body,
      { lineWidth: 0.8, hatchGap: 0.9 },
    );
  engraveShape(
    c,
    bodyOutline(smoothCenterline(CRAB_ARM), (t) => 8 - t),
    tones.body,
    { lineWidth: 0.95 },
  );
  engraveShape(c, CRAB_THUMB, tones.body, { lineWidth: 0.85, shade: 0.2 });
  for (const [x, y, reachX, reachY] of CRAB_CLAW_TEETH) engraveFang(c, [x, y], [reachX, reachY], 1.8);
  engraveShape(c, CRAB_CLAW, tones.body, { lineWidth: 1, shade: 0.15 });
  for (const [x, y, tipX, tipY] of CRAB_SPINES) engraveSpine(c, [x + 3, y + 1.5], [tipX, tipY], tones.spine, 0.22);
}

/** Sillons, verrues et bouche de la carapace. */
function engraveCarapaceMarks(c: CanvasRenderingContext2D) {
  const leftFurrows = [
    pointPairs([-18, -8, -21, -2, -17, 4]),
    pointPairs([-2, -13, -3.4, -8, -1.4, -3]),
    pointPairs([-7, 1.6, -3.4, 0, 0, 0.4]),
  ];
  for (const furrow of leftFurrows)
    for (const side of [furrow, mirroredPoints(furrow)]) swellingLine(c, side, 0.75, INK, 0.1);
  for (let palp = 0; palp < 6; palp++)
    swellingLine(c, pointPairs([-5 + palp * 2, 2, -5.6 + palp * 2.2, 5, -4.6 + palp * 1.9, 8]), 0.7, INK, 0.1);
  fillOutline(c, closedOutline([-24, 3, -8, 6, 8, 6, 24, 3, 14, 16, -14, 16]), SIDE_SHADE);
  const random = fixedSequence(152);
  for (let wart = 0; wart < CRAB_WARTS; wart++)
    strokeCircle(c, -24 + random() * 48, -13 + random() * 16, 0.35 + random() * 0.7, 0.3, HATCH_INK);
}
