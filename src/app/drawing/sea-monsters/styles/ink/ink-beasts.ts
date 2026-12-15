/**
 * ink-beasts
 * Le monstre à gueule ouverte, le dauphin et la dorade du style « encre de Chine », au trait noir franc comme
 * le dragon : corps noir plein, ventre blanc à plaques, écailles et détails laissés en réserve, nageoires
 * blanches striées. Pour chacun : nageoires de derrière, corps, tête, nageoires de devant, traits de la mer.
 * Tournés vers la droite, ligne d'eau en y = 8.
 */
import { Point, fillClosedCurve, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine } from '../../engraving-brush.js';
import { DOLPHIN_BODY, DORADO_BODY, GAPING_HEAD, GAPING_MOUTH, GAPING_NECK, GAPING_TAIL } from '../beast-poses.js';
import { drawAboveWater, fillDisc, fillPolygon } from '../style-brush.js';
import { InkTones, inkTones } from './ink-brush.js';
import { drawBlackBody, drawSeaLines, drawStripedFin } from './ink-line-brush.js';
import {
  DOLPHIN_BEAK_SHINE,
  DOLPHIN_FLIPPER_TIPS,
  DOLPHIN_FOREHEAD_SHINE,
  DORADO_BELLY_FIN_TIPS,
  DORADO_DORSAL_FIN_TIPS,
  DORADO_GILL_EDGE,
  DORADO_MOUTH,
  GAPING_BACK_FIN_TIPS,
  GAPING_BROW,
  GAPING_CREST_TIPS,
  GAPING_FLIPPER_TIPS,
} from './ink-beast-shapes.js';

/** Œil blanc en réserve dans le noir, pupille noire, et un trait blanc de sourcil. */
export function drawReservedEye(c: CanvasRenderingContext2D, ink: InkTones, [x, y]: Point, radius: number) {
  fillClosedCurve(
    c,
    [
      [x - radius * 1.5, y],
      [x, y - radius],
      [x + radius * 1.5, y],
      [x, y + radius * 0.8],
    ],
    ink.paper,
  );
  fillDisc(c, x + radius * 0.2, y, radius * 0.55, ink.black);
  flickLine(
    c,
    [
      [x - radius * 1.6, y - radius * 1.3],
      [x, y - radius * 2],
      [x + radius * 1.6, y - radius * 1.4],
    ],
    0.3,
    ink.paper,
  );
}

/** Dents blanches en réserve, de `from` à `to` ; `direction` 1 vers le bas. */
function drawReservedTeeth(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  from: Point,
  to: Point,
  count: number,
  direction: number,
) {
  for (let i = 0; i < count; i++) {
    const t0 = i / count,
      t1 = (i + 1) / count,
      start: Point = [from[0] + (to[0] - from[0]) * t0, from[1] + (to[1] - from[1]) * t0],
      end: Point = [from[0] + (to[0] - from[0]) * t1, from[1] + (to[1] - from[1]) * t1];
    fillPolygon(c, [start, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 + direction * 1.6], end], ink.paper);
  }
}

/** Monstre à gueule ouverte à l'encre noire. */
export function drawInkGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawStripedFin(c, ink, [-1, -19], GAPING_BACK_FIN_TIPS, 8);
  drawAboveWater(c, () => {
    drawBlackBody(c, ink, GAPING_TAIL, (t) => 4.6 * (1 - t) + 0.8, { belly: [0.3, 0.9], scales: true, spines: true });
    drawBlackBody(c, ink, GAPING_NECK, (t) => 9.5 - t * 2, { belly: [0.25, 0.88], scales: true, spines: true });
  });
  fillClosedCurve(c, GAPING_HEAD, ink.black);
  fillPolygon(c, GAPING_MOUTH, ink.black);
  const [upper, corner, lower] = GAPING_MOUTH;
  thinLine(c, [upper, corner, lower], 0.3, ink.paper, 1);
  drawReservedTeeth(c, ink, upper, corner, 5, 1);
  drawReservedTeeth(c, ink, corner, lower, 4, -1);
  flickLine(c, GAPING_BROW, 0.5, ink.paper);
  drawReservedEye(c, ink, [4.5, -23], 1.2);
  for (let fold = 0; fold < 3; fold++)
    flickLine(
      c,
      [
        [-0.5 + fold * 1.5, -19.5],
        [0.8 + fold * 1.6, -16],
        [2 + fold * 1.6, -13],
      ],
      0.3,
      ink.paper,
    );
  drawStripedFin(c, ink, [1, -25], GAPING_CREST_TIPS, 6);
  drawStripedFin(c, ink, [-0.5, 0], GAPING_FLIPPER_TIPS, 6);
  drawSeaLines(c, ink, 38);
}

/** La tête du dauphin : front rond et bombé, long bec fin, menton qui remonte. */
const DOLPHIN_HEAD: Point[] = [
  [8, -10.5],
  [14, -14.5],
  [20.5, -14],
  [25, -10.5],
  [27, -5.5],
  [31, -4],
  [36, -2.6],
  [37.5, -1.2],
  [36, -0.2],
  [30, 1.5],
  [25, 4.5],
  [18, 8],
  [10, 5.5],
];
/** Le sourire du dauphin, de la pointe du bec jusque sous l'œil. */
const DOLPHIN_SMILE: Point[] = [
  [36.5, -1.4],
  [30, -1.2],
  [25.5, -1.4],
  [23.5, -3],
];
/** Queue en grand éventail strié, nageoire du dos dressée, nageoire du flanc. */
const DOLPHIN_TAIL_TIPS: Point[] = [
  [-31, -13],
  [-35, -19],
  [-31.5, -24],
  [-25.5, -26],
  [-20, -23],
];
const DOLPHIN_DORSAL_TIPS: Point[] = [
  [-6.5, -20.5],
  [-7, -26.5],
  [-1.5, -28.5],
  [4, -21],
];
/** Largeur du cadre qui entoure la bête quand on dessine tout sauf une forme. */
const OUTSIDE_FRAME_HALF_WIDTH = 100;

/** Dessine seulement hors de la forme : le corps ne transparaît pas sous la tête posée par-dessus. */
function drawOutside(c: CanvasRenderingContext2D, shape: Point[], draw: () => void) {
  c.save();
  c.beginPath();
  c.rect(
    -OUTSIDE_FRAME_HALF_WIDTH,
    -OUTSIDE_FRAME_HALF_WIDTH,
    2 * OUTSIDE_FRAME_HALF_WIDTH,
    2 * OUTSIDE_FRAME_HALF_WIDTH,
  );
  smoothCurve(shape, 10).forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  c.closePath();
  c.clip('evenodd');
  draw();
  c.restore();
}

/** Dauphin des cartes à l'encre noire : corps écailleux au ventre à plaques, front bombé et long bec, queue en éventail. */
export function drawInkDolphin(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawStripedFin(c, ink, [-24, -12.5], DOLPHIN_TAIL_TIPS, 12);
  drawStripedFin(c, ink, [-3, -15.5], DOLPHIN_DORSAL_TIPS, 9);
  drawOutside(c, DOLPHIN_HEAD, () =>
    drawBlackBody(c, ink, DOLPHIN_BODY, (t) => 6 + 11.5 * t ** 0.45, { belly: [0.3, 0.9], scales: true, spines: true }),
  );
  fillClosedCurve(c, DOLPHIN_HEAD, ink.black);
  thinLine(c, DOLPHIN_SMILE, 0.35, ink.paper, 1);
  drawReservedEye(c, ink, [21, -5.5], 1.2);
  flickLine(c, DOLPHIN_FOREHEAD_SHINE, 0.3, ink.paper);
  flickLine(c, DOLPHIN_BEAK_SHINE, 0.25, ink.paper);
  drawStripedFin(c, ink, [12, 3], DOLPHIN_FLIPPER_TIPS, 6);
  drawSeaLines(c, ink, 38);
}

/** La tête de la dorade et sa queue fourchue. */
const DORADO_HEAD: Point[] = [
  [12, -11],
  [18.5, -13],
  [23, -10],
  [25.5, -4.5],
  [25, 0],
  [21.5, 3],
  [15, 3.5],
  [11.5, 0],
];
const DORADO_TAIL_TIPS: Point[] = [
  [-32, -7],
  [-27, 0],
  [-24.5, 4],
  [-27, 8.5],
  [-31, 14],
];

/** Dorade à l'encre noire : écailles en réserve sur tout le corps, nageoires striées. */
export function drawInkDorado(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  drawStripedFin(c, ink, [-19, 3.5], DORADO_TAIL_TIPS, 10);
  drawStripedFin(c, ink, [-11, -6], DORADO_DORSAL_FIN_TIPS, 14);
  drawBlackBody(c, ink, DORADO_BODY, (t) => 2.5 + 9.5 * t ** 0.8, { belly: [0.45, 0.92], scales: true });
  fillClosedCurve(c, DORADO_HEAD, ink.black);
  flickLine(c, DORADO_GILL_EDGE, 0.45, ink.paper);
  flickLine(c, DORADO_MOUTH, 0.4, ink.paper);
  drawReservedEye(c, ink, [20, -6], 1.4);
  drawStripedFin(c, ink, [5, -5.5], DORADO_BELLY_FIN_TIPS, 5);
  drawSeaLines(c, ink, 34);
}
