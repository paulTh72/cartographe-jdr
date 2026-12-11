/**
 * whales
 * Les deux grosses bêtes gravées : la baleine qui souffle (gueule ouverte, panache d'eau, queue levée
 * derrière elle) et le monstre qui se dresse hors de l'eau, gueule grande ouverte, crête sur la nuque.
 * Dessins tournés vers la droite, la ligne d'eau en y = 8, environ 70 unités de large.
 */
import { TAU } from '../../core/constants.js';
import { Point, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { drawEye, drawFangs, drawFin, drawScales, engraveShape, penLine } from './engraving-brush.js';
import { drawSplash, drawSwirlingWater } from './engraved-water.js';

/** Ligne d'eau des dessins. */
const WATERLINE = 8;
/** Contour à l'encre des grosses bêtes, puis de leurs queues. */
const BODY_OUTLINE = 0.7;
const TAIL_OUTLINE = 0.55;

/** Corps de la baleine, de la queue (à gauche, dans l'eau) jusqu'au menton. */
const WHALE_BODY: Point[] = [
  [-24, WATERLINE],
  [-18, 0],
  [-8, -6.5],
  [3, -9.5],
  [13, -9.5],
  [20, -7],
  [25, -3.5],
  [27.5, -0.5],
  [26, 3.5],
  [22, WATERLINE],
];
/** Gueule ouverte : bout du museau, coin de la bouche, bout du menton. */
const WHALE_MOUTH: Point[] = [
  [27.2, -0.8],
  [15.5, 1.4],
  [25.6, 3.8],
];
/** Queue levée derrière la baleine : tige puis deux pointes. */
const WHALE_TAIL: Point[] = [
  [-21, WATERLINE],
  [-25, 0],
  [-28, -7],
  [-37, -12.5],
  [-31, -10.5],
  [-27.5, -18],
  [-26, -8],
  [-21, 0],
  [-17, WATERLINE],
];
/** Ventre de la baleine : guide des hachures d'ombre, qui montent du ventre vers le dos. */
const WHALE_BELLY_GUIDE: Point[] = [
  [-30, 11],
  [-14, 6],
  [2, 4],
  [16, 5],
  [30, 8],
];
/** Évent, d'où part le panache. */
const BLOWHOLE: Point = [5, -9.3];
/** Souffle : filets d'eau de chaque côté, et hauteur du jet. */
const SPOUT_JETS = 5;
const SPOUT_HEIGHT = 15;

/** Baleine qui souffle, gueule ouverte, queue levée derrière elle. */
export function drawSpoutingWhale(c: CanvasRenderingContext2D, tones: WaveTones) {
  engraveShape(c, WHALE_TAIL, tones, TAIL_OUTLINE, { guide: [[-19, 9], [-24, 0], [-29, -9], [-39, -14]], step: [1, 0.2], count: 7 });
  drawSpout(c, tones, BLOWHOLE);
  engraveShape(
    c,
    WHALE_BODY,
    tones,
    BODY_OUTLINE,
    { guide: WHALE_BELLY_GUIDE, step: [0, -0.7], count: 13 },
    { guide: [[-30, 3], [-27, 11]], step: [0.9, 0], count: 64 },
  );
  // Rides du dos, et plis de la gorge sous la mâchoire.
  for (let line = 0; line < 3; line++) {
    thinLine(c, [[-14 + line * 2, -1 - line * 1.6], [0, -6 - line * 0.9], [14, -6.5 - line * 0.6]], 0.25, tones.hatch);
    penLine(c, [[17, 3.2 + line * 1.2], [9, 3 + line * 1.3], [0, 4.5 + line * 1.1]], 0.4, tones.ink);
  }
  drawOpenMouth(c, tones, WHALE_MOUTH, 7, 2);
  drawEye(c, 15, -3.8, 1.1, tones);
  drawSwirlingWater(c, tones, 32, WATERLINE);
  drawSplash(c, tones, -23, WATERLINE, 5, -1);
  drawSplash(c, tones, 24, WATERLINE, 4, 1);
}

/** Gueule ouverte : fond noir et crocs en haut et en bas ; `mouth` = bout du haut, coin, bout du bas. */
export function drawOpenMouth(c: CanvasRenderingContext2D, tones: WaveTones, mouth: Point[], fangs: number, fangLength: number) {
  const [upper, corner, lower] = mouth;
  c.fillStyle = tones.ink;
  c.beginPath();
  c.moveTo(...upper);
  c.lineTo(...corner);
  c.lineTo(...lower);
  c.closePath();
  c.fill();
  drawFangs(c, upper, corner, fangs, fangLength, 1, tones);
  drawFangs(c, corner, lower, fangs - 1, fangLength * 0.8, -1, tones);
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

/** Tête du monstre dressé hors de l'eau, gueule ouverte vers le ciel. */
const MONSTER_HEAD: Point[] = [
  [-13, WATERLINE],
  [-15.5, -2],
  [-12.5, -14],
  [-5, -22.5],
  [5, -27],
  [10, -26],
  [3, -14.5],
  [15, -16],
  [16, -10],
  [12.5, -1],
  [11, WATERLINE],
];
const MONSTER_MOUTH: Point[] = [
  [9.2, -25.2],
  [2.4, -14],
  [14.6, -15.4],
];
/** Queue fourchue qui sort de l'eau derrière le monstre. */
const MONSTER_TAIL: Point[] = [
  [-26, WATERLINE],
  [-29, 0],
  [-29, -8],
  [-36, -13],
  [-30.5, -12],
  [-27, -19],
  [-26, -9],
  [-24, 0],
  [-21, WATERLINE],
];

/** Monstre marin dressé, gueule grande ouverte, crête sur la nuque et queue fourchue derrière lui. */
export function drawGapingMonster(c: CanvasRenderingContext2D, tones: WaveTones) {
  engraveShape(c, MONSTER_TAIL, tones, TAIL_OUTLINE, { guide: [[-21, 9], [-24, 0], [-26, -9], [-27, -20]], step: [-0.9, 0], count: 9 });
  drawFin(c, [-12, -10], [[-21, -17], [-22.5, -11], [-21, -5], [-17, 0]], tones);
  engraveShape(
    c,
    MONSTER_HEAD,
    tones,
    BODY_OUTLINE,
    { guide: [[17, WATERLINE + 2], [15, -6], [9, -18], [3, -30]], step: [-0.65, 0], count: 14 },
    { guide: [[9, -3], [18, 1]], step: [0, 0.9], count: 9 },
  );
  drawScales(c, MONSTER_HEAD, [-16, -5], 18, 13, 1.9, tones.hatch);
  // Plis des ouïes, en arcs derrière la mâchoire.
  for (let fold = 0; fold < 3; fold++)
    penLine(c, [[-3 - fold * 2, -18 + fold], [-5.5 - fold * 2, -12], [-3.5 - fold * 2, -6 - fold]], 0.45, tones.ink);
  drawOpenMouth(c, tones, MONSTER_MOUTH, 6, 2.4);
  drawFin(c, [-4, -21], [[-9, -27], [-6, -29], [-3, -28]], tones);
  drawEye(c, -1, -19, 1.4, tones);
  drawNostril(c, tones, 5.5, -24.2);
  drawSwirlingWater(c, tones, 30, WATERLINE);
  drawSplash(c, tones, -14, WATERLINE, 5, -1);
  drawSplash(c, tones, 12, WATERLINE, 5, 1);
}

/** Naseau : petite boucle à l'encre près du museau. */
function drawNostril(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number) {
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.4;
  c.beginPath();
  c.arc(x, y, 0.7, 0, TAU * 0.8);
  c.stroke();
}
