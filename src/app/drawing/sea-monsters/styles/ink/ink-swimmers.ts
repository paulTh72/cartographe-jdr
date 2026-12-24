/**
 * ink-swimmers
 * Le dauphin et la dorade du style « encre de Chine », au pinceau comme la baleine : queue et ailerons d'un trait noir,
 * corps d'un seul grand coup repassé plus foncé sur le dos, nageoire, bouche et œil en quelques touches. Tournés vers
 * la droite, ligne d'eau en y = 8.
 */
import { fixedSequence } from '../style-brush.js';
import { drawnOnce } from '../outline-brush.js';
import { InkTones, drawBrushSea, drawSplatter, inkTones } from './ink-brush.js';
import {
  drawBristleStroke,
  drawDryTouch,
  drawInkEye,
  drawInkStroke,
  drawLoadedStroke,
  flickInk,
} from './ink-bristle-brush.js';

/** De la queue au bout du bec, d'un seul coup. */
const DOLPHIN_BODY = [-33, 4, -25, -7, -11, -17, 5, -18.5, 18, -12, 26, -4, 33, 1.4, 40, 4.4];
const DOLPHIN_WIDTHS = [
  [0, 2.4],
  [0.24, 10],
  [0.46, 16.5],
  [0.66, 14.4],
  [0.77, 8],
  [0.84, 4.8],
  [1, 2.6],
];

/** Dauphin à l'encre de Chine. */
export const drawInkDolphin = drawnOnce(
  'encre/dauphin',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 38, 261);
    drawInkStroke(c, [-32, 3, -40, -3, -49, -4], 3.6, ink.dark);
    drawInkStroke(c, [-32, 3.4, -36, 9, -43, 13], 3.4, ink.black);
    drawInkStroke(c, [1, -23, -5, -31, -14, -36], 5, ink.black, 0.32);
    const stroke = { points: DOLPHIN_BODY, widths: DOLPHIN_WIDTHS, tone: ink.middle, seed: 262, hairs: 20 },
      body = drawBristleStroke(c, ink, stroke);
    drawLoadedStroke(c, ink, body, { side: -0.55, from: 0.04, to: 0.72, width: 5.4, seed: 263 });
    drawBristleStroke(c, ink, {
      points: [12, -12.5, 6, -3, -2, 3.4],
      widths: [
        [0, 5.4],
        [0.5, 5],
        [1, 0.6],
      ],
      tone: ink.dark,
      seed: 265,
      hairs: 6,
      covers: true,
      roundStart: 0.25,
    });
    flickInk(c, [40, 4.6, 33, 2.6, 27, 0.6, 23, -3], 0.9, ink.black);
    drawInkEye(c, ink, [22.6, -9.4], 0.8);
    drawSplatter(c, ink, [-30, 3], 16, 12, 269);
  },
  true,
);

const DORADO_BODY = [-25, -2.5, -14, -6, 0, -9, 14, -9.5, 27, -8];
const DORADO_WIDTHS = [
  [0, 3.4],
  [0.3, 12],
  [0.65, 21],
  [1, 20],
];
/** Touches sèches de la nageoire du dos, et petites écailles du flanc. */
const DORADO_BACK_TOUCHES = 8;
const DORADO_SCALES = 9;

/** Dorade à l'encre de Chine. */
export const drawInkDorado = drawnOnce(
  'encre/dorade',
  (c, tones) => {
    const ink = inkTones(tones);
    drawBrushSea(c, ink, 36, 271);
    drawInkStroke(c, [-24, -3, -32, -10, -41, -20], 4.6, ink.black, 0.12);
    drawInkStroke(c, [-24, -2, -32, 3, -38, 12], 4.4, ink.dark, 0.12);
    drawDoradoBackFin(c, ink);
    const stroke = {
        points: DORADO_BODY,
        widths: DORADO_WIDTHS,
        tone: ink.middle,
        seed: 281,
        hairs: 26,
        roundEnd: 0.2,
      },
      body = drawBristleStroke(c, ink, stroke);
    drawLoadedStroke(c, ink, body, { side: -0.62, from: 0.04, to: 0.86, width: 5.6, seed: 282 });
    drawDoradoDetails(c, ink);
    drawSplatter(c, ink, [-30, 4], 12, 10, 285);
  },
  true,
);

/** Nageoire du dos au pinceau sec, touche après touche, de la nuque à la queue. */
function drawDoradoBackFin(c: CanvasRenderingContext2D, ink: InkTones) {
  for (let touch = 0; touch < DORADO_BACK_TOUCHES; touch++) {
    const x = 15 - touch * 4.6,
      y = -19.5 + touch * touch * 0.17 + touch * 0.2,
      points = [x, y + 2, x - 3, y - 5, x - 8, y - 9.5 + touch * 0.5];
    drawDryTouch(c, ink, points, { width: 2.4, hairs: 5, seed: 272 + touch });
  }
}

/** Ouïe, nageoires du flanc et du ventre, œil, bouche, quelques écailles. */
function drawDoradoDetails(c: CanvasRenderingContext2D, ink: InkTones) {
  drawInkStroke(c, [12.6, -17.6, 8.6, -9, 12.6, 0.4], 1.2, ink.black, 0.1);
  drawBristleStroke(c, ink, {
    points: [9, -8, 3, -5, -4, -5.4],
    widths: [
      [0, 2],
      [0.6, 5.4],
      [1, 1],
    ],
    tone: ink.dark,
    seed: 283,
    hairs: 7,
    covers: true,
  });
  drawInkStroke(c, [8, -1, 3, 4, -4, 7.4], 3.4, ink.dark, 0.2);
  drawInkEye(c, ink, [18.6, -11.6], 1.1);
  flickInk(c, [26.4, -6, 23, -4.2, 19.6, -4.4], 1, ink.black);
  const random = fixedSequence(284);
  for (let scale = 0; scale < DORADO_SCALES; scale++) {
    const x = -14 + random() * 20,
      y = -13 + random() * 11;
    drawInkStroke(c, [x, y, x + 1.4, y + 0.9, x + 0.4, y + 2], 0.6, ink.dark, 0.1);
  }
}
