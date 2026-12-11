/**
 * fishes
 * La dorade gravée, dessinée comme le dauphin : elle bondit hors de l'eau, corps arqué couvert
 * d'écailles, front haut, longue nageoire tout le long du dos et queue fourchue.
 * Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 55 unités de large.
 */
import { Point, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawBackCrest, drawFin, drawScales, engraveShape, tubeOutline } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater, drawSplash } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Ligne centrale du corps, de la queue (qui sort de l'eau) jusqu'à la nuque. */
const DORADO_BODY: Point[] = [
  [-20, 3],
  [-12, -6],
  [0, -10],
  [11, -8.5],
  [17, -4],
];
/** Tête au front haut et bombé. */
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
/** Queue fourchue. */
const DORADO_TAIL: Point[] = [
  [-19, 3.5],
  [-29, -4],
  [-25, 4],
  [-27, 12.5],
];
const DORADO_TAIL_SHADE: Hatching = {
  guide: [
    [-30, -4],
    [-25, 4],
    [-28, 13],
  ],
  step: [0.9, -0.2],
  count: 6,
};
const DORADO_BODY_SHADE: Hatching = {
  guide: [
    [-24, 8],
    [-10, 1],
    [2, -2],
    [16, 2],
  ],
  step: [0, -0.65],
  count: 10,
};
const DORADO_HEAD_SHADE: Hatching = {
  guide: [
    [11, 5],
    [20, 6],
    [27, 2],
  ],
  step: [0, -0.6],
  count: 9,
};
/** Nageoire du ventre (base puis pointes), ouïe en arc derrière l'œil, et bouche. */
const DORADO_BELLY_FIN: [Point, Point[]] = [
  [5, -5.5],
  [
    [1, 0.5],
    [4, 1.5],
    [7, 0.5],
  ],
];
const DORADO_GILL: Point[] = [
  [15.5, -9],
  [13.5, -4],
  [15, 1.5],
];
const DORADO_MOUTH: Point[] = [
  [25.2, -1.2],
  [22, -0.2],
];

/** Largeur du corps : fin à la queue, plein à la nuque. */
function doradoBodyWidth(t: number) {
  return 2.5 + 9.5 * t ** 0.8;
}

/** La dorade qui bondit hors de l'eau, nageoire du dos dressée sur toute sa longueur. */
export function drawDorado(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  drawEntryWater(c, tones, -20, WATERLINE, 16);
  drawSplash(c, tones, -26, WATERLINE, 5, -1);
  drawSplash(c, tones, -15, WATERLINE, 4, 1);
  engraveShape(c, DORADO_TAIL, tones, 0.6, DORADO_TAIL_SHADE);
  drawBackCrest(c, tones, DORADO_BODY, doradoBodyWidth, (t) => (t > 0.12 ? 3.8 : 0));
  const body = tubeOutline(DORADO_BODY, doradoBodyWidth);
  engraveShape(c, body, tones, 0.7, DORADO_BODY_SHADE);
  drawScales(c, body, [-22, -16], 22, 12, 1.9, tones.hatch);
  drawFin(c, ...DORADO_BELLY_FIN, tones);
  engraveShape(c, DORADO_HEAD, tones, 0.7, DORADO_HEAD_SHADE);
  thinLine(c, DORADO_GILL, 0.6, tones.ink);
  thinLine(c, DORADO_MOUTH, 0.5, tones.ink);
  drawEye(c, 20, -6, 1.2, tones, mood);
  drawMouthCorner(c, tones, DORADO_MOUTH[1], 0, 1.5, mood);
}
