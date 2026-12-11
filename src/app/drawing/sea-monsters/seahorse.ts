/**
 * seahorse
 * L'hippocampe des cartes anciennes : un cheval marin qui se dresse hors de l'eau, le corps fait
 * d'anneaux, une crinière en crête sur le dos, une couronne d'épines sur la tête et la queue enroulée
 * devant lui. Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 45 unités de large.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import {
  drawBackCrest,
  drawFin,
  drawRings,
  drawTube,
  engraveShape,
  shadeTube,
  tubeOutline,
} from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater, drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;
/** Points de la ligne centrale lissée entre deux anneaux du corps. */
const RING_SPACING = 2;

/** Queue enroulée qui sort de l'eau devant l'hippocampe. */
const SEAHORSE_TAIL: Point[] = [
  [9, 10],
  [11, 2],
  [15, -2.5],
  [18.5, -0.5],
  [17.5, 3],
  [14.5, 2],
];
/** Corps, de la sortie de l'eau jusqu'à la nuque : ventre rond devant, cou cambré. */
const SEAHORSE_BODY: Point[] = [
  [-1, 10],
  [-3, 1],
  [-1, -8],
  [0, -15],
  [4, -20],
];
/** Tête de cheval au long museau en tube, tournée vers la droite. */
const SEAHORSE_HEAD: Point[] = [
  [0, -21],
  [3, -26],
  [8, -27.5],
  [12, -25],
  [19, -23.5],
  [20.5, -22.5],
  [19.5, -21],
  [12.5, -20.5],
  [9, -17.5],
  [3.5, -16],
];
const HEAD_SHADE: Hatching = {
  guide: [
    [2, -14],
    [10, -18],
    [21, -20],
  ],
  step: [0, -0.6],
  count: 8,
};
/** Couronne d'épines sur la tête, nageoire de poitrine et nageoire du dos (base puis pointes). */
const CROWN: [Point, Point[]] = [
  [6, -26.5],
  [
    [2.5, -31],
    [4.5, -33],
    [7, -33],
    [9.5, -31],
  ],
];
const CHEST_FIN: [Point, Point[]] = [
  [4, -8],
  [
    [9, -10],
    [11, -7],
    [10, -4],
  ],
];
/** Coin de la bouche, au bout du museau. */
const MOUTH_CORNER: Point = [19.5, -21.5];

/** Largeur du corps : ventre rond, cou plus fin. */
function seahorseBodyWidth(t: number) {
  return 12 - 6 * t ** 1.2 + 2 * Math.sin(Math.PI * t);
}

/** Largeur de la queue : épaisse à la sortie de l'eau, fine au bout enroulé. */
function seahorseTailWidth(t: number) {
  return 4.5 * (1 - t) + 0.5;
}

/** Hippocampe dressé, crinière au vent, la queue enroulée devant lui. */
export function drawSeahorse(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  drawTube(c, tones, SEAHORSE_TAIL, seahorseTailWidth);
  drawRings(c, SEAHORSE_TAIL, seahorseTailWidth, RING_SPACING, tones.hatch);
  drawEntryWater(c, tones, 9, WATERLINE, 6);
  drawBackCrest(c, tones, SEAHORSE_BODY, seahorseBodyWidth, (t) => (t > 0.15 ? 3.5 : 0));
  drawFin(c, ...CHEST_FIN, tones);
  engraveShape(c, tubeOutline(SEAHORSE_BODY, seahorseBodyWidth), tones, 0.7);
  shadeTube(c, SEAHORSE_BODY, seahorseBodyWidth, 1, tones.hatch);
  shadeTube(c, SEAHORSE_BODY, (t) => seahorseBodyWidth(t) * 0.55, 1, tones.hatch);
  drawRings(c, SEAHORSE_BODY, seahorseBodyWidth, RING_SPACING, tones.ink);
  drawFin(c, ...CROWN, tones);
  engraveShape(c, SEAHORSE_HEAD, tones, 0.7, HEAD_SHADE);
  drawEye(c, 7.5, -23, 1.2, tones, mood);
  drawMouthCorner(c, tones, MOUTH_CORNER, 0, 1.2, mood);
  drawSwirlingWater(c, tones, 20, WATERLINE);
  drawSplash(c, tones, -8, WATERLINE, 4, -1);
}
