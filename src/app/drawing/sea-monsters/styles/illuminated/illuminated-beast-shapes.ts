/**
 * illuminated-beast-shapes
 * Les formes fixes des cinq autres bêtes du style « bestiaire enluminé » : traits, reflets, nageoires, sens des hachures.
 * Elles sont rangées ici pour que les fonctions de dessin restent courtes. Tournées vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';

/** Pointes de la nageoire du dos du monstre à gueule ouverte. */
export const GAPING_BACK_FIN_TIPS: Point[] = [
  [-10, -25],
  [-11.5, -20],
  [-10.5, -14.5],
  [-6.5, -10.5],
];
/** Ombre rouge sombre sous la gorge du monstre à gueule ouverte. */
export const GAPING_THROAT_SHADE: Point[] = [
  [3, -10],
  [10.5, -12.5],
  [15.5, -18],
  [16.5, -24.5],
  [9, -17],
];
/** Arcade au-dessus de l'œil du monstre à gueule ouverte. */
export const GAPING_BROW: Point[] = [
  [7, -21.5],
  [10, -24.5],
  [11.5, -27],
  [10.5, -29],
];
/** Crête dorée du crâne du monstre à gueule ouverte. */
export const GAPING_GOLDEN_CREST: Point[] = [
  [0, -24],
  [3.5, -27],
  [8, -27],
  [4.5, -25.5],
];
/** Œil en amande du monstre à gueule ouverte. */
export const GAPING_EYE: Point[] = [
  [2.5, -22.5],
  [5, -24.2],
  [7.4, -22.6],
  [5, -21.3],
];
/** Corne du monstre à gueule ouverte. */
export const GAPING_HORN: Point[] = [
  [1, -25],
  [-3.5, -32],
  [-0.5, -30.5],
  [0.5, -34],
  [3.5, -27],
];
/** Pointes de la nageoire du dos du dauphin. */
export const DOLPHIN_DORSAL_FIN_TIPS: Point[] = [
  [-3, -22],
  [-6.5, -20.5],
  [-9, -15.5],
];
/** Ventre blanc sous la tête du dauphin. */
export const DOLPHIN_BELLY: Point[] = [
  [10.5, 3],
  [16, 6.5],
  [22, 6.5],
  [28.5, 5],
  [23.5, 2],
  [15, 2],
];
/** Trait de la bouche du dauphin. */
export const DOLPHIN_MOUTH: Point[] = [
  [27.5, 4.6],
  [22, 3.2],
  [17.5, 3.6],
];
/** Sourcil doré du dauphin. */
export const DOLPHIN_GOLDEN_BROW: Point[] = [
  [15, -3.2],
  [18, -5],
  [21, -3.6],
  [18, -4],
];
/** Œil en amande du dauphin. */
export const DOLPHIN_EYE: Point[] = [
  [15.8, -1.8],
  [18, -3.3],
  [20.2, -1.9],
  [18, -0.7],
];
/** Pointes de la nageoire du flanc du dauphin. */
export const DOLPHIN_FLIPPER_TIPS: Point[] = [
  [8, 10],
  [11, 11],
  [14, 9.5],
];
/** Pointes de la queue de la dorade. */
export const DORADO_TAIL_FIN_TIPS: Point[] = [
  [-29, -4],
  [-26, 0],
  [-25, 4],
  [-27, 12.5],
];
/** Opercule bleu de la dorade, derrière la tête. */
export const DORADO_GILL_COVER: Point[] = [
  [15.5, -9],
  [13.5, -4],
  [15, 1.5],
  [11, 2],
  [11, -10],
];
/** Bord de l'opercule de la dorade. */
export const DORADO_GILL_EDGE: Point[] = [
  [15.5, -9],
  [13.5, -4],
  [15, 1.5],
];
/** Trait de la bouche de la dorade. */
export const DORADO_MOUTH: Point[] = [
  [25.2, -1.2],
  [22, -0.2],
];
/** Œil en amande de la dorade. */
export const DORADO_EYE: Point[] = [
  [18.4, -6],
  [20, -7.3],
  [21.6, -6],
  [20, -4.9],
];
/** Pointes de la nageoire du ventre de la dorade. */
export const DORADO_BELLY_FIN_TIPS: Point[] = [
  [1, 0.5],
  [4, 1.5],
  [7, 0.5],
];
/** Ombre rouge sombre sous la gorge de la tortue. */
export const TURTLE_THROAT_SHADE: Point[] = [
  [24, 1],
  [36, 0],
  [36, 4],
  [24, 4],
];
/** Trait de la bouche de la tortue. */
export const TURTLE_MOUTH: Point[] = [
  [35.5, -0.5],
  [32.5, 0.6],
  [29.5, 0.4],
];
/** Œil en amande de la tortue. */
export const TURTLE_EYE: Point[] = [
  [28.6, -1.6],
  [30.2, -2.8],
  [31.8, -1.6],
  [30.2, -0.7],
];
/** Côté ombré de la carapace de la tortue. */
export const TURTLE_SHELL_SHADE: Point[] = [
  [2, -9],
  [12, -6.5],
  [20, 1],
  [22, 9],
  [6, 9],
  [12, 0],
];
/** Côté ombré de la carapace du crabe. */
export const CRAB_CARAPACE_SHADE: Point[] = [
  [4, -6],
  [11, -4.5],
  [16, 1],
  [15, 8],
  [8, 8],
  [10, 0],
];
/** Abscisse et côté de chaque tache dorée du crabe. */
export const CRAB_EYE_SPOTS: Point[] = [
  [-4, 1],
  [4, -1],
];
