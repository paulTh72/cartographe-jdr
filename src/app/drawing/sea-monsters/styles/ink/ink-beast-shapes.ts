/**
 * ink-beast-shapes
 * Les formes fixes des cinq autres bêtes du style « encre de Chine » : traits, reflets, nageoires, sens des hachures.
 * Elles sont rangées ici pour que les fonctions de dessin restent courtes. Tournées vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';

/** Places des petites plaques blanches sur le crâne de la tortue. */
export const TURTLE_HEAD_PLATE_SPOTS: Point[] = [
  [27.5, -2.6],
  [30.5, -3.6],
  [33.2, -2.6],
];
/** Bec crochu de la tortue. */
export const TURTLE_BEAK: Point[] = [
  [35.5, -0.5],
  [34.6, 1.4],
  [32.5, 0.8],
  [29.5, 0.6],
];
/** Bord blanc du dos de la carapace du crabe. */
export const CRAB_CARAPACE_RIM: Point[] = [
  [-15.5, 2],
  [-10, -3.5],
  [0, -5.5],
  [10, -3.5],
  [15.5, 2],
];
/** Bouche du crabe. */
export const CRAB_MOUTH: Point[] = [
  [-3, 0.5],
  [0, 2],
  [3, 0.5],
];
/** Reflet blanc sur la pince du crabe, côté gauche. */
export const CRAB_CLAW_SHINE: Point[] = [
  [-25, -16],
  [-25.5, -20],
  [-23.5, -23.5],
];
/** Pointes de la nageoire du dos du monstre à gueule ouverte. */
export const GAPING_BACK_FIN_TIPS: Point[] = [
  [-10, -25],
  [-11.5, -20],
  [-10.5, -14.5],
  [-6.5, -10.5],
];
/** Arcade blanche au-dessus de l'œil du monstre à gueule ouverte. */
export const GAPING_BROW: Point[] = [
  [7.5, -21.5],
  [10, -24.5],
  [11.5, -27.5],
];
/** Pointes de la crête du crâne du monstre à gueule ouverte. */
export const GAPING_CREST_TIPS: Point[] = [
  [-4, -32],
  [-0.5, -35],
  [3.5, -32.5],
];
/** Pointes de la nageoire du cou du monstre à gueule ouverte. */
export const GAPING_FLIPPER_TIPS: Point[] = [
  [6, 5],
  [7.5, 0.5],
  [6.5, -4],
];
/** Reflet blanc sur le front bombé du dauphin. */
export const DOLPHIN_FOREHEAD_SHINE: Point[] = [
  [14, -12],
  [19.5, -12.2],
  [23.5, -9],
];
/** Reflet blanc le long du bec du dauphin. */
export const DOLPHIN_BEAK_SHINE: Point[] = [
  [27.5, -3.6],
  [32, -2.6],
  [35.5, -1.9],
];
/** Pointes de la nageoire du flanc du dauphin. */
export const DOLPHIN_FLIPPER_TIPS: Point[] = [
  [9.5, 8],
  [7.5, 12],
  [15, 6.5],
];
/** Pointes de la grande nageoire du dos de la dorade. */
export const DORADO_DORSAL_FIN_TIPS: Point[] = [
  [-13, -11],
  [-4, -16],
  [6, -16.5],
  [14, -12],
];
/** Bord de l'opercule de la dorade. */
export const DORADO_GILL_EDGE: Point[] = [
  [15.5, -9],
  [13.5, -4],
  [15, 1.5],
];
/** Trait de la bouche de la dorade. */
export const DORADO_MOUTH: Point[] = [
  [25.3, -1.2],
  [22, -0.2],
  [21, 0.4],
];
/** Pointes de la nageoire du ventre de la dorade. */
export const DORADO_BELLY_FIN_TIPS: Point[] = [
  [1, 0.5],
  [3, 2],
  [5.5, 2],
  [7.5, 0.5],
];
