/**
 * whales
 * Les deux grosses bêtes gravées, dessinées comme le dauphin : un corps souple ombré en long.
 * La baleine monstrueuse souffle, gueule ouverte, la queue levée en éventail derrière elle ; le monstre
 * dresse son cou écailleux hors de l'eau, gueule grande ouverte vers le ciel, sa queue enroulée derrière lui.
 * Dessins tournés vers la droite, la ligne d'eau en y = 8, environ 75 unités de large.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import {
  drawBackCrest,
  drawEye,
  drawFin,
  drawOpenMouth,
  drawScales,
  drawSpines,
  drawTube,
  engraveShape,
  penLine,
  tubeOutline,
} from './engraving-brush.js';
import type { Hatching } from './engraving-brush.js';
import { drawEntryWater, drawSplash, drawSwirlingWater } from './engraved-water.js';

/** Ligne d'eau des dessins. */
const WATERLINE = 8;
/** Contour à l'encre des corps et des têtes. */
const HEAD_OUTLINE = 0.7;

/** Queue de la baleine qui sort de l'eau derrière elle, et son éventail. */
const WHALE_TAIL: Point[] = [
  [-31, 10],
  [-32, 2],
  [-29.5, -5],
  [-31, -11],
];
const WHALE_FLUKE: [Point, Point[]] = [
  [-31, -11],
  [
    [-38.5, -13],
    [-37.5, -18],
    [-32.5, -21.5],
    [-27, -19.5],
  ],
];
/** Ligne centrale du corps, de la sortie de l'eau jusqu'à la nuque. */
const WHALE_BODY: Point[] = [
  [-23, 10],
  [-19, 2],
  [-9, -5],
  [3, -7.5],
  [13, -5],
];
/** Tête massive, museau à droite (la gueule est dessinée par-dessus). */
const WHALE_HEAD: Point[] = [
  [9, -11],
  [17, -13.5],
  [25, -11],
  [30.5, -6.5],
  [34.5, -2.5],
  [32.5, 4],
  [28, 8],
  [19, 9.5],
  [10, 7],
];
const WHALE_HEAD_SHADE: Hatching = {
  guide: [
    [8, 11],
    [20, 12],
    [36, 6],
  ],
  step: [0, -0.6],
  count: 14,
};
const WHALE_BODY_SHADE: Hatching = {
  guide: [
    [-26, 12],
    [-10, 6],
    [6, 5],
    [16, 9],
  ],
  step: [0, -0.65],
  count: 12,
};
const WHALE_MOUTH: Point[] = [
  [34, -2.6],
  [20.5, 0.8],
  [32, 4],
];
/** Arcade sourcilière au-dessus de l'œil. */
const WHALE_BROW: Point[] = [
  [17, -8.5],
  [20.5, -10],
  [24.5, -8.5],
];
/** Plis de la gorge sous la mâchoire. */
const THROAT_FOLDS = 3;
/** Évent, d'où part le souffle ; filets d'eau de chaque côté et hauteur du jet. */
const BLOWHOLE: Point = [16, -13];
const SPOUT_JETS = 5;
const SPOUT_HEIGHT = 15;

/** Largeur du corps de la baleine : de la sortie de l'eau à la nuque, de plus en plus massif. */
function whaleBodyWidth(t: number) {
  return 9 + 12 * t ** 0.7;
}

/** Baleine monstrueuse qui souffle, gueule ouverte, queue levée en éventail derrière elle. */
export function drawSpoutingWhale(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawFin(c, ...WHALE_FLUKE, tones);
  drawTube(c, tones, WHALE_TAIL, (t) => 5 - t * 2.5);
  drawEntryWater(c, tones, -31, WATERLINE, 7);
  drawSpout(c, tones, BLOWHOLE);
  const body = tubeOutline(WHALE_BODY, whaleBodyWidth);
  engraveShape(c, body, tones, HEAD_OUTLINE, WHALE_BODY_SHADE);
  drawScales(c, body, [-24, -14], 22, 14, 2.3, tones.hatch);
  drawSpines(c, tones, WHALE_BODY, whaleBodyWidth, 0.15, 0.7);
  engraveShape(c, WHALE_HEAD, tones, HEAD_OUTLINE, WHALE_HEAD_SHADE);
  for (let fold = 0; fold < THROAT_FOLDS; fold++)
    penLine(
      c,
      [
        [29, 5 + fold * 1.2],
        [21, 4 + fold * 1.4],
        [12, 4.5 + fold * 0.9],
      ],
      0.4,
      tones.ink,
    );
  drawOpenMouth(c, tones, WHALE_MOUTH, 7, 2.2);
  penLine(c, WHALE_BROW, 0.9, tones.ink);
  drawEye(c, 21, -6.5, 1.3, tones);
  drawSwirlingWater(c, tones, 30, WATERLINE);
  drawSplash(c, tones, -21, WATERLINE, 5, -1);
  drawSplash(c, tones, 30, WATERLINE, 4, 1);
}

/** Souffle de la baleine : deux gerbes de filets d'eau qui montent de l'évent, s'écartent et retombent en palme. */
function drawSpout(c: CanvasRenderingContext2D, tones: WaveTones, [x, y]: Point) {
  for (const side of [-1, 1] as const)
    for (let jet = 0; jet < SPOUT_JETS; jet++) {
      const spread = 3 + jet * 2.2,
        top = y - SPOUT_HEIGHT + jet * 1.5;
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
        0.55 - jet * 0.06,
        tones.ink,
      );
    }
}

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
export function drawGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones) {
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
  drawEye(c, 3.5, -23.5, 1.4, tones);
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
