/**
 * sea-chart-whale
 * La baleine du style « bêtes de carte marine », telle que les cartographes l'imaginaient : queue dressée, deux
 * évents en cheminée, dos couvert d'épines, corps écaillé, gueule à défenses. Tournée vers la droite, eau en y = 8.
 */
import { bodyOutline, drawAboveWater, fillEllipse, smoothCenterline } from '../style-brush.js';
import { closedOutline, drawnOnce, fillOutline, insideOutline, pointPairs, swellingLine } from '../outline-brush.js';
import {
  ChartTones,
  INK,
  MOUTH_COLOR,
  brushOutline,
  chartTones,
  engraveScaleRows,
  engraveScales,
  engraveShape,
  engraveWaves,
} from './sea-chart-brush.js';
import { engraveEye, engraveFang, engraveFin, engraveSpine } from './sea-chart-details.js';

const TAIL = pointPairs([-18, 9, -33, 5, -41, -5, -40, -17]);
const TAIL_FIN_TIPS = pointPairs([-55, -15, -54, -23, -46, -27, -40, -24, -33, -29, -26, -26, -27, -18]);
const BODY = closedOutline([
  -30, 16, -30, 3, -23, -8, -10, -17, 5, -21.6, 16, -21.4, 24, -17.6, 30, -14.6, 36, -14.8, 41.5, -12, 42.5, -7, 38, -4,
  30, -3, 22, -1, 17, 3, 19, 7, 27, 9, 36, 8, 37, 16,
]);
const MOUTH = closedOutline([38.5, -4.2, 30, -3, 22, -0.8, 16.6, 3, 19, 7, 27, 9.4, 35, 8.6, 34, 3]);
const LOWER_JAW = closedOutline([16, 4, 21, 6.6, 28, 7.4, 35, 5.6, 40, 2.6, 41, 5.4, 37, 10, 28, 14, 15, 14]);
/** Crocs : racine, puis longueur. */
const UPPER_FANGS = [
  [21.6, -0.4, 3.2],
  [24.8, -1.5, 3],
  [28, -2.4, 3.4],
  [31.6, -3, 3],
  [37, -3.8, 3.4],
];
const LOWER_FANGS = [
  [22.5, 6.6, -3],
  [26, 7, -2.8],
  [30, 6.6, -3],
];
const TUSKS_X = [33, 37.6];
/** Milieu de chaque évent, et le côté où retombe son jet. */
const SPOUTS = [
  [11, -1],
  [17.5, 1],
];
const BACK_SPINES = 9;

/** Baleine à défenses du style « bêtes de carte marine ». */
export const drawSeaChartWhale = drawnOnce('carte-marine/baleine', (c, waveTones) => {
  const tones = chartTones(waveTones);
  drawAboveWater(c, () => {
    engraveTail(c, tones);
    for (const [x, side] of SPOUTS) engraveSpout(c, x, side, tones);
    for (let spine = 0; spine < BACK_SPINES; spine++) {
      const along = spine / (BACK_SPINES - 1),
        x = -24 + along * 29,
        y = -7 - Math.sin(along * 1.75) * 12;
      engraveSpine(c, [x, y + 2], [x - 6, y - 5.4 - Math.sin(along * 3) * 3.4], tones.spine, 0.2);
    }
    engraveShape(c, BODY, tones.body, { lineWidth: 1.15, shade: 0.12 });
    engraveScaleRows(c, BODY, (x, y) => x < 3 - (y + 21) * 0.11);
    insideOutline(c, BODY, () => engraveGills(c));
    engraveMouth(c, tones);
    engraveFace(c);
  });
  engraveWaves(c, -6, 42, 5);
});

function engraveTail(c: CanvasRenderingContext2D, tones: ChartTones) {
  const curve = smoothCenterline(TAIL),
    widthAt = (t: number) => 17 - 12.5 * t,
    outline = bodyOutline(curve, widthAt);
  engraveFin(c, [-40, -16], TAIL_FIN_TIPS, tones.fin);
  engraveShape(c, outline, tones.body, { lineWidth: 0.95 });
  engraveScales(c, curve, widthAt, 3, curve.length - 3);
  brushOutline(c, outline, 0.9);
}

/** Un évent en cheminée et son jet d'eau, qui retombe du côté `side`. */
function engraveSpout(c: CanvasRenderingContext2D, x: number, side: number, tones: ChartTones) {
  for (let jet = 0; jet < 7; jet++) {
    const arc = [
      [0, -29],
      [0.6 + jet * 1.3, -43 + jet * 1.4],
      [3 + jet * 2.2, -41 + jet * 2.6],
      [4 + jet * 2.4, -34 + jet * 2.4],
    ];
    swellingLine(c, pointPairs(arc.flatMap(([reach, y]) => [x + side * reach, y])), 0.85 - jet * 0.06, INK, 0.1);
  }
  const chimney = closedOutline([x - 2.6, -17, x - 2, -23, x - 2.7, -28.6, x + 2.7, -28.6, x + 2, -23, x + 2.6, -17]);
  engraveShape(c, chimney, tones.body, { lineWidth: 0.7, shade: 0.3, hatchGap: 0.8 });
  fillEllipse(c, [x, -28.6], 2.1, 0.75, 0, MOUTH_COLOR);
}

/** Ouïes derrière la tête et rides du front. */
function engraveGills(c: CanvasRenderingContext2D) {
  for (let gill = 0; gill < 4; gill++) {
    const points = pointPairs([7.4 + gill * 2, -15 + gill, 4 + gill * 2.1, -5, 7 + gill * 2, 5.6]);
    swellingLine(c, points, 0.75 - gill * 0.08, INK, 0.1);
  }
  for (let fold = 0; fold < 9; fold++)
    swellingLine(c, pointPairs([13 + fold * 2, -19.6 + fold * 0.7, 14.6 + fold * 2, -17 + fold * 0.55]), 0.32, INK);
}

/** Gueule ouverte, crocs des deux mâchoires, puis les deux défenses qui montent. */
function engraveMouth(c: CanvasRenderingContext2D, tones: ChartTones) {
  fillOutline(c, MOUTH, MOUTH_COLOR);
  for (const [x, y, length] of UPPER_FANGS) engraveFang(c, [x, y], [-0.4, length], 1.5);
  engraveShape(c, LOWER_JAW, tones.body, { lineWidth: 1, shade: 0.2, hatchGap: 0.9 });
  for (const [x, y, length] of LOWER_FANGS) engraveFang(c, [x, y], [0.3, length], 1.4);
  for (const x of TUSKS_X) engraveFang(c, [x, 4.6], [4.2, -13.4], 2.6);
}

/** Œil, narine, plis du museau et moustaches. */
function engraveFace(c: CanvasRenderingContext2D) {
  engraveEye(c, [22.4, -11.4], 1.35);
  fillEllipse(c, [39.4, -10.8], 1.2, 0.75, -0.3, INK);
  for (let fold = 0; fold < 5; fold++) {
    const x = 28 + fold * 2;
    swellingLine(c, pointPairs([x, -13.4, x + 1.4, -9.8, x + 0.8, -5.6]), 0.4, INK);
  }
  for (let whisker = 0; whisker < 4; whisker++) {
    const points = [
      37 + whisker * 1.3,
      -5.4,
      41 + whisker * 1.5,
      -3 + whisker * 0.4,
      44 + whisker * 1.4,
      1.6 - whisker * 1.6,
    ];
    swellingLine(c, pointPairs(points), 0.36, INK);
  }
}
