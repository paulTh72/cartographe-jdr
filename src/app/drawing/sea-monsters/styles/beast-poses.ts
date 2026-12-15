/**
 * beast-poses
 * Les postures des cinq autres bêtes (monstre à gueule ouverte, dauphin, dorade, tortue, crabe), communes à
 * plusieurs styles. Ce sont celles du dessin naïf, pour qu'une bête change de style sans changer de place ni
 * d'allure. Tous les dessins regardent à droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../sea-waves/wave-brush.js';

/** Queue enroulée du monstre à gueule ouverte, à gauche. */
export const GAPING_TAIL: Point[] = [
  [-30, 10],
  [-32, 1],
  [-28.5, -7],
  [-21.5, -8.5],
  [-19.5, -3.5],
  [-22.5, -1.5],
];
/** Cou dressé, de la sortie de l'eau jusqu'à la nuque. */
export const GAPING_NECK: Point[] = [
  [-4, 10],
  [-6.5, 0],
  [-4.5, -9],
  [0.5, -15],
  [4.5, -18],
];
/** Tête levée vers le ciel, gueule ouverte en haut à droite. */
export const GAPING_HEAD: Point[] = [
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
/** La gueule : bout du haut, coin, bout du bas. */
export const GAPING_MOUTH: Point[] = [
  [12, -31],
  [6, -20.5],
  [16, -24],
];

/** Dos arqué du dauphin, de la queue levée jusqu'à la nuque. */
export const DOLPHIN_BODY: Point[] = [
  [-24, -13],
  [-25.5, -5],
  [-20, 1],
  [-11, -7],
  [0, -11],
  [10, -8],
  [15, -2],
];
/** Grosse tête qui plonge, museau dans l'eau. */
export const DOLPHIN_HEAD: Point[] = [
  [9, -8],
  [15, -9.5],
  [20.5, -6],
  [23.5, -0.5],
  [28.5, 5],
  [22, 6.5],
  [16, 6.5],
  [10.5, 3],
];

/** Dos de la dorade qui bondit, de la queue jusqu'à la nuque. */
export const DORADO_BODY: Point[] = [
  [-20, 3],
  [-12, -6],
  [0, -10],
  [11, -8.5],
  [17, -4],
];
/** Tête ronde au front bombé. */
export const DORADO_HEAD: Point[] = [
  [12, -11],
  [18.5, -13],
  [23, -10],
  [25.5, -4.5],
  [25, 0],
  [21.5, 3],
  [15, 3.5],
  [11.5, 0],
];

/** Carapace en dôme de la tortue, posée sur l'eau. */
export const TURTLE_SHELL: Point[] = [
  [-22, 9],
  [-20, 1],
  [-12, -6.5],
  [0, -9],
  [12, -6.5],
  [20, 1],
  [22, 9],
  [0, 10],
];
/** Cou tendu et tête, à droite. */
export const TURTLE_NECK: Point[] = [
  [17, 4],
  [23, 1.5],
  [27, 0],
];
export const TURTLE_HEAD: Point[] = [
  [25, -2.5],
  [29, -4.5],
  [33.5, -3.5],
  [35.5, -0.5],
  [34, 2.5],
  [29.5, 3.5],
  [25.5, 2.5],
];

/** Carapace du crabe, vue de face, à moitié dans l'eau. */
export const CRAB_CARAPACE: Point[] = [
  [-15, 8],
  [-16, 1],
  [-11, -4.5],
  [0, -6.5],
  [11, -4.5],
  [16, 1],
  [15, 8],
];
/** Bras et pince de gauche, levés ; ceux de droite en sont le reflet. */
export const CRAB_ARM: Point[] = [
  [-13, 0],
  [-19, -4],
  [-22, -11],
  [-21, -16],
];
export const CRAB_CLAW_HAND: Point[] = [
  [-24, -14.5],
  [-26.5, -19],
  [-24.5, -24],
  [-20.5, -25],
  [-16.5, -22],
  [-16.5, -17.5],
  [-19, -14.5],
];
export const CRAB_FIXED_FINGER: Point[] = [
  [-23.5, -23],
  [-25, -28],
  [-22.5, -32.5],
];
export const CRAB_BITING_FINGER: Point[] = [
  [-18.5, -23],
  [-17.5, -27.5],
  [-20, -31.5],
];
/** Pattes de gauche, de la carapace jusqu'à la pointe qui perce l'eau. */
export const CRAB_LEGS: Point[][] = [
  [
    [-14, 4],
    [-21, 0],
    [-27, 4],
    [-29, 9],
  ],
  [
    [-13, 6],
    [-19, 4.5],
    [-24, 8],
    [-24.5, 10],
  ],
];
/** Tige de l'œil gauche, de la carapace jusqu'à l'œil. */
export const CRAB_EYE_STALK: Point[] = [
  [-3, -5.5],
  [-3.5, -9],
  [-4, -12],
];

/** Les points d'une ligne, retournés de gauche à droite (le côté droit d'une bête vue de face). */
export function mirroredPoints(points: Point[]): Point[] {
  return points.map(([x, y]): Point => [-x, y]);
}
