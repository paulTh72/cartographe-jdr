/**
 * serpents
 * Le serpent de mer, dessiné comme le dauphin : un corps épais ombré en long et couvert d'écailles,
 * qui sort de l'eau en deux grands anneaux crêtés, la queue enroulée derrière lui et la tête dressée,
 * gueule ouverte. Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 80 unités de large.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import {
  drawBackCrest,
  drawFin,
  drawOpenMouth,
  drawScales,
  engraveShape,
  shadeTube,
  tubeOutline,
} from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater, drawSplash } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;
/** Points d'une arche, entre ses deux pieds. */
const ARCH_STEPS = 8;
/** Taille des écailles du corps. */
const SCALE_SIZE = 1.9;

/** Queue enroulée, à gauche. */
const SERPENT_TAIL: Point[] = [
  [-37, 10],
  [-39, 2],
  [-36, -5],
  [-31, -6.5],
  [-29.5, -3],
  [-32, -1.5],
];
/** Les deux anneaux : centre, demi-largeur, hauteur, épaisseur du corps. */
const SERPENT_COILS: [number, number, number, number][] = [
  [-20, 8, 11, 7],
  [-1, 8.5, 14, 7.5],
];
/** Cou, de la sortie de l'eau jusqu'à la tête. */
const SERPENT_NECK: Point[] = [
  [15, 10],
  [16, 0],
  [18, -10],
  [22.5, -16],
  [26, -18],
];
/** Tête, museau à droite (la gueule est dessinée par-dessus). */
const SERPENT_HEAD: Point[] = [
  [21.5, -13.5],
  [22, -21],
  [27.5, -25],
  [35, -24.5],
  [40, -21.5],
  [38.5, -15],
  [33, -12.5],
  [26, -11.5],
];
const SERPENT_HEAD_SHADE: Hatching = {
  guide: [
    [20, -9],
    [30, -9.5],
    [41, -12],
  ],
  step: [0, -0.6],
  count: 9,
};
const SERPENT_MOUTH: Point[] = [
  [39.8, -21.6],
  [29.5, -18.5],
  [38.4, -15.2],
];
/** Nageoires de la tête (base puis pointes) : l'oreille et la collerette derrière la mâchoire. */
const SERPENT_EAR: [Point, Point[]] = [
  [25, -23],
  [
    [21, -29],
    [24, -30.5],
    [27, -28.5],
  ],
];
const SERPENT_FRILL: [Point, Point[]] = [
  [22.5, -18],
  [
    [16, -22.5],
    [15, -17.5],
    [16.5, -13],
    [19.5, -11],
  ],
];

/** Ligne centrale d'un anneau en arche, centré en `centerX`, de demi-largeur `radius` et haut de `height`. */
function archCenterline(centerX: number, radius: number, height: number): Point[] {
  const points: Point[] = [[centerX - radius, WATERLINE + 2]];
  for (let step = 0; step <= ARCH_STEPS; step++) {
    const angle = Math.PI * (1 - step / ARCH_STEPS);
    points.push([centerX + Math.cos(angle) * radius, WATERLINE - Math.sin(angle) * height]);
  }
  points.push([centerX + radius, WATERLINE + 2]);
  return points;
}

/** Un morceau du corps : crête sur le dos, écailles, ombre en long, et remous là où il entre dans l'eau. */
function drawBodyPart(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  centerline: Point[],
  widthAt: (t: number) => number,
  crestAt: (t: number) => number,
) {
  drawBackCrest(c, tones, centerline, widthAt, crestAt);
  const outline = tubeOutline(centerline, widthAt);
  engraveShape(c, outline, tones, 0.7);
  drawScales(c, outline, [-45, -30], 50, 30, SCALE_SIZE, tones.hatch);
  shadeTube(c, centerline, widthAt, 1, tones.hatch);
}

/** Serpent de mer : la queue enroulée, deux anneaux crêtés puis le cou et la tête, gueule ouverte. */
export function drawSeaSerpentCoils(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  drawBodyPart(
    c,
    tones,
    SERPENT_TAIL,
    (t) => 5 * (1 - t) + 0.6,
    (t) => (t < 0.7 ? 1.5 : 0),
  );
  drawEntryWater(c, tones, -37, WATERLINE, 7);
  for (const [centerX, radius, height, width] of SERPENT_COILS) {
    drawBodyPart(
      c,
      tones,
      archCenterline(centerX, radius, height),
      () => width,
      (t) => (t > 0.15 && t < 0.85 ? 2.5 : 0),
    );
    for (const side of [-1, 1]) drawEntryWater(c, tones, centerX + side * radius, WATERLINE, 7);
  }
  drawBodyPart(
    c,
    tones,
    SERPENT_NECK,
    (t) => 8.5 - t * 2,
    (t) => (t > 0.1 ? 2.5 : 0),
  );
  drawEntryWater(c, tones, 15, WATERLINE, 9);
  drawSplash(c, tones, 19, WATERLINE, 4, 1);
  drawFin(c, ...SERPENT_FRILL, tones);
  engraveShape(c, SERPENT_HEAD, tones, 0.7, SERPENT_HEAD_SHADE);
  drawScales(c, SERPENT_HEAD, [21, -25], 10, 5, SCALE_SIZE, tones.hatch);
  drawOpenMouth(c, tones, SERPENT_MOUTH, 6, 2);
  drawFin(c, ...SERPENT_EAR, tones);
  drawEye(c, 29, -21.5, 1.2, tones, mood);
  drawMouthCorner(c, tones, SERPENT_MOUTH[1], 0, 2, mood);
}
