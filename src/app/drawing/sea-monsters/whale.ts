/**
 * whale
 * La baleine des cartes anciennes : un grand dos lisse et sombre qui sort de l'eau en bosse, gravé de
 * traits qui suivent sa longueur, une tête carrée qui souffle par ses deux évents, la mâchoire du bas
 * ouverte sur une rangée de dents, et la queue levée en deux lobes derrière elle.
 * Dessin tourné vers la droite, la ligne d'eau en y = 8, environ 85 unités de large.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawFin, drawOpenMouth, drawRings, engraveShape, penLine, shadeTube, tubeOutline } from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawSplash, drawSwirlingWater } from './engraved-water.js';
import { drawEye, drawMouthCorner } from './moods.js';
import type { Mood } from './moods.js';

/** Ligne d'eau du dessin. */
const WATERLINE = 8;
/** Contour à l'encre du corps et de la tête. */
const OUTLINE = 0.7;

/** Ligne centrale du corps, de la queue levée (à gauche) jusqu'à la nuque. */
const WHALE_BODY: Point[] = [
  [-34, -12],
  [-33, -4],
  [-27, 4],
  [-16, -1],
  [-2, -5],
  [12, -4.5],
  [19, -1],
];
/** Ombre du ventre, avec des contre-hachures tout en bas. */
const BODY_SHADE: Hatching = {
  guide: [
    [-30, 8],
    [-16, 6],
    [0, 3],
    [20, 9],
  ],
  step: [0, -0.7],
  count: 9,
};
const BODY_CROSS_SHADE: Hatching = {
  guide: [
    [-26, 2],
    [-23, 10],
  ],
  step: [1, 0],
  count: 46,
};
/** Queue en deux lobes, au bout du corps. */
const WHALE_FLUKES: Point[] = [
  [-34, -10.5],
  [-38.5, -11.5],
  [-44, -14.5],
  [-40, -16],
  [-35, -14.5],
  [-31.5, -17.5],
  [-27, -20],
  [-29.5, -15],
  [-32.5, -11.5],
];
const FLUKE_SHADE: Hatching = {
  guide: [
    [-45, -12],
    [-35, -10],
    [-26, -15],
  ],
  step: [0, -0.7],
  count: 9,
};
/** Tête carrée et haute, museau à droite ; la mâchoire du bas est dessinée à part. */
const WHALE_HEAD: Point[] = [
  [11, -11],
  [19, -13],
  [27, -12.5],
  [32, -9],
  [33.5, -3],
  [32, 1.5],
  [24, 2.5],
  [14, 4],
  [9.5, 1],
];
const HEAD_SHADE: Hatching = {
  guide: [
    [10, 6],
    [22, 4.5],
    [35, 3],
  ],
  step: [0, -0.7],
  count: 9,
};
const HEAD_CROSS_SHADE: Hatching = {
  guide: [
    [34, -12],
    [30, 4],
  ],
  step: [-0.9, 0],
  count: 8,
};
/** Mâchoire du bas, longue et fine, entrouverte. */
const LOWER_JAW: Point[] = [
  [14, 4],
  [22, 3.5],
  [30, 4.5],
  [31, 6.5],
  [22, 8.5],
  [13, 8],
];
/** Gueule : bout du haut, coin, bout du bas. */
const WHALE_MOUTH: Point[] = [
  [31.8, 1.6],
  [16.5, 3.4],
  [30.5, 4.6],
];
/** Nageoire de côté (base puis pointes). */
const SIDE_FIN: [Point, Point[]] = [
  [5, -1],
  [
    [-1.5, 5],
    [1.5, 6.5],
    [5, 5.5],
  ],
];
/** Évents, d'où part le souffle ; filets d'eau de chaque côté et hauteur du jet. */
const BLOWHOLE: Point = [19, -13];
const SPOUT_JETS = 6;
const SPOUT_HEIGHT = 17;
/** Points de la ligne centrale lissée entre deux plis de la peau. */
const SKIN_FOLD_SPACING = 4;

/** Largeur du corps : fine à la queue, énorme à la nuque. */
function whaleBodyWidth(t: number) {
  return 2.5 + 17 * t ** 1.4;
}

/** Baleine qui souffle, dos lisse en bosse, mâchoire ouverte et queue levée en deux lobes. */
export function drawSpoutingWhale(c: CanvasRenderingContext2D, tones: WaveTones, mood: Mood) {
  engraveShape(c, WHALE_FLUKES, tones, OUTLINE * 0.8, FLUKE_SHADE);
  drawSpout(c, tones, BLOWHOLE);
  engraveShape(c, tubeOutline(WHALE_BODY, whaleBodyWidth), tones, OUTLINE, BODY_SHADE, BODY_CROSS_SHADE);
  shadeTube(c, WHALE_BODY, whaleBodyWidth, 1, tones.hatch);
  shadeTube(c, WHALE_BODY, (t) => whaleBodyWidth(t) * 0.5, 1, tones.hatch);
  drawRings(c, WHALE_BODY.slice(0, 3), (t) => whaleBodyWidth(t * 0.35), SKIN_FOLD_SPACING, tones.hatch);
  drawFin(c, ...SIDE_FIN, tones);
  engraveShape(c, LOWER_JAW, tones, OUTLINE, {
    guide: [
      [13, 9.5],
      [31, 7.5],
    ],
    step: [0, -0.6],
    count: 6,
  });
  engraveShape(c, WHALE_HEAD, tones, OUTLINE, HEAD_SHADE, HEAD_CROSS_SHADE);
  drawOpenMouth(c, tones, WHALE_MOUTH, 8, 1.6);
  // Rides du front, au-dessus de l'œil.
  for (let wrinkle = 0; wrinkle < 3; wrinkle++)
    penLine(
      c,
      [
        [14 + wrinkle * 4, -9 + wrinkle * 0.6],
        [17 + wrinkle * 4, -10 + wrinkle * 0.5],
        [20 + wrinkle * 4, -9.2 + wrinkle * 0.6],
      ],
      0.35,
      tones.hatch,
    );
  drawEye(c, 19, -3, 1.2, tones, mood);
  drawMouthCorner(c, tones, WHALE_MOUTH[1], 0, 2, mood);
  drawSwirlingWater(c, tones, 32, WATERLINE);
  drawSplash(c, tones, -26, WATERLINE, 5, -1);
  drawSplash(c, tones, 30, WATERLINE, 4, 1);
}

/** Souffle de la baleine : deux gerbes de filets d'eau qui montent de l'évent, s'écartent et retombent en palme. */
function drawSpout(c: CanvasRenderingContext2D, tones: WaveTones, [x, y]: Point) {
  for (const side of [-1, 1] as const)
    for (let jet = 0; jet < SPOUT_JETS; jet++) {
      const spread = 3 + jet * 2,
        top = y - SPOUT_HEIGHT + jet * 1.3;
      penLine(
        c,
        [
          [x + side * 0.4, y],
          [x + side * (0.6 + jet * 0.3), y - SPOUT_HEIGHT * 0.55],
          [x + side * spread * 0.6, top],
          [x + side * spread, top - 0.8],
          [x + side * (spread + 2.5), top + 1.5],
          [x + side * (spread + 3.2), top + 4 + jet],
        ],
        0.55 - jet * 0.05,
        tones.ink,
      );
    }
}
