/**
 * monster-poses
 * Les postures communes à plusieurs styles de monstres : la queue, les anneaux et le cou du serpent, les bras
 * de la pieuvre, l'échine de la baleine. Tous les dessins regardent à droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../sea-waves/wave-brush.js';

/** Queue enroulée du serpent, à gauche. */
export const SERPENT_TAIL: Point[] = [
  [-38, 11],
  [-40, 2],
  [-37, -5],
  [-32, -6.5],
  [-30, -3],
  [-32.5, -1.5],
];
/** Cou du serpent, de la sortie de l'eau jusqu'à la tête. */
export const SERPENT_NECK: Point[] = [
  [15, 11],
  [16, 0],
  [18, -10],
  [22.5, -16],
  [26, -18.5],
];
/** Anneaux du serpent : centre, demi-largeur, hauteur, épaisseur du corps. */
export const SERPENT_COILS: [number, number, number, number][] = [
  [-20, 8, 12, 7],
  [-1, 8.5, 15, 7.6],
];

/** Bras de la pieuvre, côté gauche ; ceux de droite en sont le reflet (`mirroredLimb`). */
export const OCTOPUS_ARMS: Point[][] = [
  [
    [-11, 11],
    [-12, 0],
    [-14, -10],
    [-13, -19],
    [-16.5, -23.5],
    [-19.5, -21],
    [-17.5, -18.5],
  ],
  [
    [-19, 11],
    [-21, 1],
    [-25, -6],
    [-30, -8.5],
    [-32.5, -5.5],
    [-30.5, -3.5],
  ],
  [
    [-27, 11],
    [-31, 4],
    [-36, 2],
    [-39.5, 4],
    [-38, 7],
  ],
];
/** Tête de la pieuvre en forme d'œuf qui sort de l'eau. */
export const OCTOPUS_MANTLE: Point[] = [
  [-8, 8],
  [-10, -2],
  [-9, -12.5],
  [-5, -21],
  [0, -23.5],
  [5, -21],
  [9, -12.5],
  [10, -2],
  [8, 8],
];

/** Échine de la baleine, de la queue levée jusqu'à la nuque. */
export const WHALE_SPINE: Point[] = [
  [-34, -12],
  [-33, -4],
  [-27, 4],
  [-16, -1],
  [-2, -5],
  [12, -4.5],
  [19, -1],
];
/** Tête carrée de la baleine et sa mâchoire du bas. */
export const WHALE_HEAD: Point[] = [
  [11, -11],
  [19, -13.5],
  [27, -13],
  [32.5, -9.5],
  [34, -3],
  [32.5, 1.5],
  [24, 2.5],
  [14, 4],
  [9.5, 1],
];
export const WHALE_JAW: Point[] = [
  [14, 4],
  [22, 3.5],
  [30.5, 4.5],
  [31.5, 6.6],
  [22, 8.8],
  [13, 8.2],
];
/** Queue en deux lobes, au bout de l'échine. */
export const WHALE_FLUKES: Point[] = [
  [-34, -10.5],
  [-38.5, -11.5],
  [-44.5, -14.5],
  [-40.5, -16.4],
  [-35, -14.8],
  [-31.5, -18],
  [-26.5, -20.5],
  [-29.5, -15],
  [-32.5, -11.5],
];

/** Largeur de la baleine le long de l'échine : fine à la queue, énorme à la nuque. */
export function whaleWidth(t: number) {
  return 2.5 + 17 * t ** 1.4;
}
