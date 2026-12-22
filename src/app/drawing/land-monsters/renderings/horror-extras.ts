/**
 * horror-extras
 * Ce que chaque bête a de plus en horrifique : yeux en trop, épines d'os, bave et ailes trouées.
 */
import { drawClaw } from '../engraving/beast-details.js';
import type { BeastPen } from '../engraving/beast-pen.js';
import type { BeastName } from '../land-monster-tones.js';

/** Détails d'une bête, dans le repère de son dessin. */
interface HorrorExtras {
  /** Yeux en plus : position et rayon. */
  eyes: [x: number, y: number, radius: number][];
  /** Épines d'os : position, direction et longueur. */
  bones: [x: number, y: number, angle: number, length: number][];
  /** Filets de bave : départ et longueur. */
  drool: [x: number, y: number, length: number][];
  /** Trous dans les ailes : position et rayon. */
  holes?: [x: number, y: number, radius: number][];
}

/** Ce qui s'ajoute à chaque bête. */
const HORROR_EXTRAS: Record<BeastName, HorrorExtras> = {
  dragon: {
    eyes: [
      [32.6, -40.4, 0.95],
      [41.6, -38.4, 0.7],
      [33.4, -36.4, 0.7],
    ],
    bones: [
      [-14, -8, -2, 7],
      [-22, -3, -2.2, 6],
      [21, -20, -2.6, 7],
      [18, -13, -2.4, 7],
    ],
    drool: [
      [41, -24.6, 7],
      [45.6, -25.6, 5],
      [37, -23.6, 4],
    ],
    holes: [
      [-34, -28, 2.6],
      [-24, -22, 1.7],
      [-38, -15, 1.9],
      [-22, -33, 1.4],
      [36, -22, 1.6],
    ],
  },
  heraldicDragon: {
    eyes: [
      [22.6, -40.6, 0.9],
      [31, -39, 0.65],
      [23, -36.6, 0.65],
    ],
    bones: [
      [13, -22, -2.6, 6],
      [10, -15, -2.6, 6],
    ],
    drool: [
      [33, -28, 6],
      [37, -30, 5],
    ],
    holes: [
      [-24, -24, 2.4],
      [-32, -14, 1.7],
      [-15, -28, 1.5],
    ],
  },
  chineseDragon: {
    eyes: [
      [22, -38.4, 1.1],
      [24, -34, 0.8],
      [33.4, -37.4, 0.7],
    ],
    bones: [],
    drool: [
      [34, -21.6, 6],
      [38.6, -23.4, 7],
      [30, -20.8, 4],
    ],
  },
  griffin: {
    eyes: [
      [25, -24.6, 0.9],
      [22.6, -22.4, 0.65],
      [26, -21, 0.6],
    ],
    bones: [],
    drool: [
      [37, -12.4, 6],
      [34.6, -12.2, 4],
    ],
  },
  hydra: {
    eyes: [
      [39.8, -39, 0.8],
      [4.6, -35, 0.75],
      [23.6, -52.6, 0.7],
      [46, -22, 0.65],
    ],
    bones: [
      [-14, -4, -1.9, 7],
      [-5, -7, -1.8, 7],
      [4, -8, -1.6, 7],
    ],
    drool: [
      [45, -27, 7],
      [12, -23, 6],
      [42, -26, 4],
    ],
  },
  giantWolf: {
    eyes: [
      [30, -24.8, 0.9],
      [37, -22.6, 0.6],
      [31.4, -21.8, 0.7],
    ],
    bones: [
      [-16, -8, -2.1, 7],
      [-8, -10, -2, 7],
      [1, -13, -2, 8],
      [10, -18, -2.1, 8],
    ],
    drool: [
      [34, -6.6, 7],
      [38, -7.4, 5],
      [42, -9.8, 6],
    ],
  },
  sandWorm: {
    eyes: [
      [8, -34, 1.2],
      [2, -27, 1],
      [11, -21, 0.9],
      [-7, -17, 0.8],
    ],
    bones: [
      [-20, -6, -2.9, 6],
      [-19, -14, -2.8, 6],
      [-14, -24, -2.5, 6],
    ],
    drool: [
      [22, -13, 9],
      [27, -14, 6],
      [18, -15, 5],
    ],
  },
  giantSpider: {
    eyes: [],
    bones: [
      [-32, -18, -1.9, 7],
      [-22, -21, -1.6, 8],
      [-12, -20, -1.3, 7],
      [-40, -5, -2.7, 6],
    ],
    drool: [
      [27, 20, 5],
      [30.6, 20, 4],
    ],
  },
  troll: {
    eyes: [
      [18.6, -29.6, 0.8],
      [2, -4, 1.5],
      [6, -1, 0.9],
    ],
    bones: [
      [-14, -26, -2.2, 7],
      [-20, -21, -2.5, 7],
      [-7, -29, -1.9, 6],
    ],
    drool: [
      [24, -4.6, 7],
      [28, -5, 5],
      [19, -5.6, 4],
    ],
  },
  minotaur: {
    eyes: [
      [20, -28, 0.8],
      [14, -30, 0.7],
    ],
    bones: [
      [-17, -28, -2.6, 7],
      [-21, -23, -2.8, 6],
    ],
    drool: [
      [32, -14, 6],
      [28.6, -13.4, 4],
    ],
  },
};

/** Largeur d'une épine d'os. */
const BONE_WIDTH = 1.7;

/** Ajoute à la bête ses yeux, épines, bave et trous. */
export function drawHorrorExtras(
  pen: BeastPen,
  beast: BeastName,
  drawEye: (pen: BeastPen, x: number, y: number, radius: number) => void,
) {
  const { eyes, bones, drool, holes = [] } = HORROR_EXTRAS[beast];
  for (const hole of holes) tearHole(pen, ...hole);
  for (const [x, y, angle, length] of bones) drawClaw(pen, [x, y], angle, length, BONE_WIDTH, 'tooth');
  for (const [x, y, length] of drool) {
    pen.flick(
      [
        [x, y],
        [x + 0.3, y + length * 0.6],
        [x, y + length],
      ],
      0.55,
      pen.tones.line,
    );
    pen.dot(x, y + length, 0.42, pen.tones.line);
  }
  for (const [x, y, radius] of eyes) drawEye(pen, x, y, radius);
}

/** Déchirure dans la peau d'une aile : on voit la carte au travers. */
function tearHole(pen: BeastPen, x: number, y: number, radius: number) {
  const { context } = pen;
  pen.placed(x, y, radius, radius, () => {
    context.globalCompositeOperation = 'destination-out';
    pen.fillShape('-1,-0.3 -0.2,-1! 0.6,-0.6 1.1,0.3! 0.2,0.5 -0.5,1.1!', '#000');
  });
}
