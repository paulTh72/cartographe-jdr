/**
 * seahorse
 * L'hippocampe géant qui se dresse hors de l'eau, en S comme le vrai : tête au long museau penché,
 * couronne d'épines, cou cambré, ventre rond fait d'anneaux, crête le long du dos, et la queue
 * enroulée qui plonge dans la mer. Dessin tourné vers la droite, la ligne d'eau en y = 8,
 * environ 40 unités de large.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawBackCrest, drawFin, drawRings, engraveShape, shadeTube, tubeOutline } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { clipAboveWater, drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;
/** Demi-largeur et hauteur de la partie du dessin qui dépasse de l'eau. */
const ABOVE_WATER_HALF_WIDTH = 30;
const ABOVE_WATER_HEIGHT = 55;
/** Hauteur dont l'hippocampe sort de l'eau. */
const RISE = 7;
/** Points de la ligne centrale lissée entre deux anneaux du corps. */
const RING_SPACING = 3;
/** Part de la longueur du corps où le ventre est le plus gros, en partant du bout de la queue. */
const BELLY_AT = 0.45;
/** Largeur du corps au bout de la queue, au ventre et à la nuque. */
const TAIL_TIP_WIDTH = 0.8;
const BELLY_WIDTH = 12;
const NAPE_WIDTH = 6.5;

/** Ligne centrale du corps, du bout de la queue enroulée (sous l'eau) jusqu'à la nuque. */
const SEAHORSE_BODY: Point[] = [
  [-1.5, 9.5],
  [-5, 10],
  [-6.5, 14],
  [-2, 16],
  [3, 11],
  [3.5, 3],
  [0.5, -5],
  [-3, -12],
  [-2.5, -19],
  [1, -24],
];
const BODY_SHADE: Hatching = {
  guide: [
    [10, 12],
    [9, -4],
    [3, -26],
  ],
  step: [-0.6, 0],
  count: 9,
};
/** Tête au long museau, penchée vers la droite et un peu vers le bas. */
const SEAHORSE_HEAD: Point[] = [
  [-3, -24],
  [-1, -29.5],
  [4, -31],
  [8, -29],
  [11, -27],
  [16, -24.5],
  [17, -23],
  [16, -22],
  [10.5, -24.2],
  [6.5, -21.5],
  [1, -20],
];
const HEAD_SHADE: Hatching = {
  guide: [
    [0, -18],
    [9, -21],
    [18, -21],
  ],
  step: [0, -0.6],
  count: 6,
};
/** Couronne d'épines sur la tête, nageoire du dos et nageoire derrière la tête (base puis pointes). */
const CROWN: [Point, Point[]] = [
  [2, -30],
  [
    [-1.5, -35],
    [1, -37],
    [4, -36.5],
    [6, -33.5],
  ],
];
const BACK_FIN: [Point, Point[]] = [
  [-4, -4],
  [
    [-11, -8],
    [-12, -3.5],
    [-11, 1],
    [-7, 3],
  ],
];
const EAR_FIN: [Point, Point[]] = [
  [0, -24],
  [
    [-4.5, -26.5],
    [-5.5, -23],
    [-4, -20],
  ],
];
/** Coin de la bouche, au bout du museau. */
const MOUTH_CORNER: Point = [16.3, -22.8];
/** Direction du museau (radians), un peu vers le bas. */
const SNOUT_ANGLE = 0.45;

/** Largeur du corps : fin au bout de la queue, gros au ventre, plus fin à la nuque. */
function seahorseBodyWidth(t: number) {
  return t < BELLY_AT
    ? TAIL_TIP_WIDTH + (BELLY_WIDTH - TAIL_TIP_WIDTH) * (t / BELLY_AT) ** 1.3
    : BELLY_WIDTH - (BELLY_WIDTH - NAPE_WIDTH) * ((t - BELLY_AT) / (1 - BELLY_AT));
}

/** Hippocampe dressé en S, la queue enroulée qui plonge dans la mer. */
export function drawSeahorse(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  clipAboveWater(c, WATERLINE, ABOVE_WATER_HALF_WIDTH, ABOVE_WATER_HEIGHT);
  // L'hippocampe monte hors de l'eau jusqu'à la queue, dont seul le bout plonge.
  c.translate(0, -RISE);
  drawFin(c, ...BACK_FIN, tones);
  drawBackCrest(c, tones, SEAHORSE_BODY, seahorseBodyWidth, (t) => (t > 0.5 ? 2.2 : 0));
  engraveShape(c, tubeOutline(SEAHORSE_BODY, seahorseBodyWidth), tones, 0.7, BODY_SHADE);
  shadeTube(c, SEAHORSE_BODY, seahorseBodyWidth, 1, tones.hatch);
  drawRings(c, SEAHORSE_BODY, seahorseBodyWidth, RING_SPACING, tones.ink);
  drawFin(c, ...CROWN, tones);
  drawFin(c, ...EAR_FIN, tones);
  engraveShape(c, SEAHORSE_HEAD, tones, 0.7, HEAD_SHADE);
  drawEye(c, 4, -26.5, 1.3, tones, mood);
  drawMouthCorner(c, tones, MOUTH_CORNER, SNOUT_ANGLE, 1.2, mood);
  c.restore();
  drawSwirlingWater(c, tones, 18, WATERLINE);
  drawSplash(c, tones, -6, WATERLINE, 4, -1);
  drawSplash(c, tones, 6, WATERLINE, 4, 1);
}
