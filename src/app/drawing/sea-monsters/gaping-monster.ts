/**
 * gaping-monster
 * Le monstre marin qui dresse son cou écailleux hors de l'eau, gueule grande ouverte vers le ciel,
 * crête sur la nuque et queue enroulée derrière lui. Dessin tourné vers la droite, la ligne d'eau
 * en y = 8, environ 55 unités de large.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import {
  drawBackCrest,
  drawFin,
  drawOpenMouth,
  drawScales,
  drawTube,
  engraveShape,
  penLine,
  tubeOutline,
} from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater, drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;
/** Contour à l'encre du cou et de la tête. */
const HEAD_OUTLINE = 0.7;

/** Queue du monstre, qui sort de l'eau derrière lui et s'enroule. */
const MONSTER_TAIL: Point[] = [
  [-30, 10],
  [-32, 1],
  [-28.5, -7],
  [-21.5, -8.5],
  [-19.5, -3.5],
  [-22.5, -1.5],
];
/** Cou du monstre, de la sortie de l'eau jusqu'à la tête. */
const MONSTER_NECK: Point[] = [
  [-4, 10],
  [-6.5, 0],
  [-4.5, -9],
  [0.5, -15],
  [4.5, -18],
];
/** Tête tournée vers le ciel, la gueule dessinée par-dessus. */
const MONSTER_HEAD: Point[] = [
  [-1.5, -13],
  [-2.5, -20],
  [1, -25.5],
  [6, -28.5],
  [12.5, -31.5],
  [16.5, -24.5],
  [15.5, -18],
  [10.5, -12.5],
  [3, -10],
];
const MONSTER_HEAD_SHADE: Hatching = {
  guide: [
    [18, -8],
    [17, -20],
    [12, -34],
  ],
  step: [-0.6, 0],
  count: 12,
};
const MONSTER_NECK_SHADE: Hatching = {
  guide: [
    [6, 12],
    [3, -2],
    [6, -14],
  ],
  step: [-0.6, 0],
  count: 9,
};
const MONSTER_MOUTH: Point[] = [
  [12, -31],
  [6, -20.5],
  [16, -24],
];
/** Nageoires de la tête (base puis pointes) : l'oreille au-dessus de l'œil, la collerette derrière la mâchoire. */
const MONSTER_EAR: [Point, Point[]] = [
  [1, -25],
  [
    [-3.5, -31],
    [-0.5, -33.5],
    [3, -31.5],
  ],
];
const MONSTER_FRILL: [Point, Point[]] = [
  [-1, -19],
  [
    [-9, -24],
    [-10.5, -19],
    [-9.5, -14],
    [-6, -11],
  ],
];
const MONSTER_CHEST_FIN: [Point, Point[]] = [
  [-0.5, 0],
  [
    [5.5, 4.5],
    [7, 0.5],
    [6, -3.5],
  ],
];
/** Direction du museau, vers le haut et la droite (radians). */
const MONSTER_SNOUT_ANGLE = -0.72;
/** Plis des ouïes, en arcs derrière la mâchoire. */
const GILL_FOLDS = 3;

/** Largeur du cou : épais à la sortie de l'eau, plus fin sous la tête. */
function monsterNeckWidth(t: number) {
  return 13 - t * 4;
}

/** Largeur de la queue du monstre : épaisse à la sortie de l'eau, fine au bout enroulé. */
function monsterTailWidth(t: number) {
  return 5.5 * (1 - t) + 0.6;
}

/** Monstre marin dressé, gueule grande ouverte, crête sur le cou et queue enroulée derrière lui. */
export function drawGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  drawBackCrest(c, tones, MONSTER_TAIL, monsterTailWidth, (t) => (t < 0.75 ? 1.6 : 0));
  drawTube(c, tones, MONSTER_TAIL, monsterTailWidth);
  drawEntryWater(c, tones, -30, WATERLINE, 8);
  drawBackCrest(c, tones, MONSTER_NECK, monsterNeckWidth, (t) => (t > 0.1 ? 3 : 0));
  const neck = tubeOutline(MONSTER_NECK, monsterNeckWidth);
  engraveShape(c, neck, tones, HEAD_OUTLINE, MONSTER_NECK_SHADE);
  drawScales(c, neck, [-12, -16], 12, 18, 2, tones.hatch);
  drawFin(c, ...MONSTER_FRILL, tones);
  engraveShape(c, MONSTER_HEAD, tones, HEAD_OUTLINE, MONSTER_HEAD_SHADE);
  for (let fold = 0; fold < GILL_FOLDS; fold++)
    penLine(
      c,
      [
        [2.5 - fold * 1.6, -21 + fold],
        [0.5 - fold * 1.6, -16.5],
        [2.5 - fold * 1.6, -12 - fold * 0.5],
      ],
      0.45,
      tones.ink,
    );
  drawOpenMouth(c, tones, MONSTER_MOUTH, 6, 2.4);
  drawFin(c, ...MONSTER_EAR, tones);
  drawFin(c, ...MONSTER_CHEST_FIN, tones);
  drawEye(c, 3.5, -23.5, 1.4, tones, mood);
  drawMouthCorner(c, tones, MONSTER_MOUTH[1], MONSTER_SNOUT_ANGLE, 2.2, mood);
  drawNostril(c, tones, 10, -28.5);
  drawSwirlingWater(c, tones, 22, WATERLINE);
  drawSplash(c, tones, -10, WATERLINE, 5, -1);
  drawSplash(c, tones, 3, WATERLINE, 5, 1);
}

/** Naseau : petite boucle à l'encre près du museau. */
function drawNostril(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number) {
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.4;
  c.beginPath();
  c.arc(x, y, 0.7, 0, TAU * 0.8);
  c.stroke();
}
