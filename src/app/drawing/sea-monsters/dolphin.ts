/**
 * dolphin
 * Le dauphin des cartes anciennes : grosse tête qui plonge, corps arqué couvert d'écailles et queue
 * relevée en éventail. Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 60 unités de large.
 */
import { Point, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawFin, drawScales, engraveShape, tubeOutline } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;

/** Ligne centrale du corps, de la queue à la nuque. */
const DOLPHIN_BODY: Point[] = [
  [-24, -13],
  [-25.5, -5],
  [-20, 1],
  [-11, -7],
  [0, -11],
  [10, -8],
  [15, -2],
];
const DOLPHIN_HEAD: Point[] = [
  [9, -8],
  [15, -9.5],
  [20.5, -6],
  [23.5, -0.5],
  [28.5, 5],
  [22, 6.5],
  [16, 6.5],
  [10.5, 3],
];
/** Ombres du ventre et du dessous de la tête. */
const BODY_SHADE: Hatching = {
  guide: [
    [-30, 6],
    [-11, -1],
    [2, -4],
    [16, 4],
  ],
  step: [0, -0.65],
  count: 10,
};
const HEAD_SHADE: Hatching = {
  guide: [
    [8, 7],
    [18, 9],
    [29, 6.5],
  ],
  step: [0, -0.6],
  count: 10,
};
/** Nageoires (base puis pointes) : la queue en éventail, celle du dos, celle de la poitrine. */
const TAIL_FIN: [Point, Point[]] = [
  [-24, -13],
  [
    [-31, -15],
    [-29.5, -19.5],
    [-25, -21.5],
    [-21, -20],
  ],
];
const BACK_FIN: [Point, Point[]] = [
  [1, -15],
  [
    [-3, -22],
    [-6.5, -20.5],
    [-9, -15.5],
  ],
];
const CHEST_FIN: [Point, Point[]] = [
  [12, 3],
  [
    [8, 10],
    [11, 11],
    [14, 9.5],
  ],
];
/** Bouche, et ouïe en arc derrière la tête. */
const MOUTH: Point[] = [
  [27.5, 4.6],
  [22, 3.2],
  [17.5, 3.6],
];
const GILL: Point[] = [
  [13, -6.5],
  [11.5, -1],
  [13, 4],
];

/** Largeur du corps : fine à la queue, pleine à la nuque. */
function bodyWidth(t: number) {
  return 2 + 10 * t ** 1.3;
}

/** Dauphin à grosse tête qui plonge, corps arqué et queue relevée en éventail. */
export function drawHeraldicDolphin(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  const body = tubeOutline(DOLPHIN_BODY, bodyWidth);
  drawFin(c, ...TAIL_FIN, tones);
  drawFin(c, ...BACK_FIN, tones);
  engraveShape(c, body, tones, 0.7, BODY_SHADE);
  drawScales(c, body, [-26, -16], 22, 10, 2.1, tones.hatch);
  engraveShape(c, DOLPHIN_HEAD, tones, 0.7, HEAD_SHADE);
  thinLine(c, MOUTH, 0.6, tones.ink);
  thinLine(c, GILL, 0.6, tones.ink);
  drawFin(c, ...CHEST_FIN, tones);
  drawEye(c, 17, -2.5, 1.3, tones, mood);
  drawMouthCorner(c, tones, MOUTH[MOUTH.length - 1], 0.1, 1.8, mood);
  drawEntryWater(c, tones, 14, WATERLINE, 18);
}
