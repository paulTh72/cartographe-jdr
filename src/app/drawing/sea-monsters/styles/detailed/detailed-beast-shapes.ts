/**
 * detailed-beast-shapes
 * Les formes fixes des cinq autres bêtes du style « détaillé » : traits, reflets, nageoires, sens des hachures.
 * Elles sont rangées ici pour que les fonctions de dessin restent courtes. Tournées vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';

/** Sens des hachures de la nageoire du dos du dauphin. */
export const DOLPHIN_DORSAL_HATCH_GUIDE: Point[] = [
  [-9, -12],
  [-6, -24],
];
/** Sens des hachures de la nageoire du flanc du dauphin. */
export const DOLPHIN_FLIPPER_HATCH_GUIDE: Point[] = [
  [8, 9],
  [14, 4],
];
/** Sens des hachures qui suivent le front du dauphin. */
export const DOLPHIN_HEAD_HATCH_GUIDE: Point[] = [
  [9, -9],
  [16, -11],
  [22, -7],
  [27, 0],
];
/** Ombre croisée sous la mâchoire du dauphin. */
export const DOLPHIN_JAW_SHADOW: Point[] = [
  [10, 3],
  [20, 4],
  [26, 6],
  [12, 8],
];
/** Évent du dauphin, sur le haut du crâne. */
export const DOLPHIN_BLOWHOLE: Point[] = [
  [13.5, -9.6],
  [15, -10.4],
  [16.5, -9.8],
];
/** Reflet mouillé sur le front du dauphin. */
export const DOLPHIN_HEAD_GLINT: Point[] = [
  [12, -8],
  [17, -8.6],
  [21.5, -5.5],
];
/** Pointes de la nageoire du ventre de la dorade. */
export const DORADO_BELLY_FIN_TIPS: Point[] = [
  [1, 0.5],
  [3, 2],
  [5.5, 2],
  [7.5, 0.5],
];
/** Sens des hachures sous la tête de la dorade. */
export const DORADO_HEAD_HATCH_GUIDE: Point[] = [
  [11, 3],
  [18, 4.5],
  [26, 0],
];
/** Ombre croisée sous la mâchoire de la dorade. */
export const DORADO_JAW_SHADOW: Point[] = [
  [11, 0],
  [26, -2],
  [26, 5],
  [11, 5],
];
/** Trait de la bouche de la dorade. */
export const DORADO_MOUTH: Point[] = [
  [25.3, -1.2],
  [22, -0.2],
  [21, 0.4],
];
/** Reflet mouillé sur le front de la dorade. */
export const DORADO_HEAD_GLINT: Point[] = [
  [14, -11],
  [19, -12.4],
  [23, -9.6],
];
/** Sens des hachures de la nageoire avant de la tortue. */
export const TURTLE_FLIPPER_HATCH_GUIDE: Point[] = [
  [14, 9],
  [24, 11],
];
/** Sens des hachures au bas de la carapace de la tortue. */
export const TURTLE_SHELL_HATCH_GUIDE: Point[] = [
  [-23, 9.5],
  [0, 10.5],
  [23, 9.5],
];
/** Ombre croisée au bas de la carapace de la tortue. */
export const TURTLE_SHELL_SHADOW: Point[] = [
  [-23, 5],
  [23, 5],
  [23, 11],
  [-23, 11],
];
/** Reflet mouillé sur le dôme de la carapace. */
export const TURTLE_SHELL_GLINT: Point[] = [
  [-12, -5.4],
  [0, -7.8],
  [11, -5.6],
];
/** Sens des hachures du cou de la tortue. */
export const TURTLE_NECK_HATCH_GUIDE: Point[] = [
  [16, 7],
  [26, 3],
];
/** Places des petites plaques gravées sur le crâne de la tortue. */
export const TURTLE_HEAD_PLATE_SPOTS: Point[] = [
  [27, -2.8],
  [30, -3.8],
  [33, -3],
  [28.5, -0.9],
  [31.5, -1.4],
];
/** Sens des hachures sous la mâchoire de la tortue. */
export const TURTLE_JAW_HATCH_GUIDE: Point[] = [
  [24, 4.5],
  [36, 3.5],
];
/** Bec crochu de la tortue. */
export const TURTLE_BEAK: Point[] = [
  [35.5, -0.5],
  [34.6, 1.4],
  [32.5, 0.8],
  [29.5, 0.6],
];
/** Sens des hachures de la pince du crabe, côté gauche. */
export const CRAB_CLAW_HATCH_GUIDE: Point[] = [
  [-26.5, -15],
  [-24, -25],
];
/** Sens des hachures au bas de la carapace du crabe. */
export const CRAB_CARAPACE_HATCH_GUIDE: Point[] = [
  [-16, 8],
  [0, 9],
  [16, 8],
];
/** Ombre croisée au bas de la carapace du crabe. */
export const CRAB_CARAPACE_SHADOW: Point[] = [
  [-16, 3],
  [16, 3],
  [16, 9],
  [-16, 9],
];
/** Lèvre du haut de la bouche du crabe. */
export const CRAB_UPPER_MOUTH: Point[] = [
  [-3, -1],
  [0, 0.5],
  [3, -1],
];
/** Lèvre du bas de la bouche du crabe. */
export const CRAB_LOWER_MOUTH: Point[] = [
  [-2, 1.5],
  [0, 2.4],
  [2, 1.5],
];
/** Reflet mouillé sur la carapace du crabe. */
export const CRAB_CARAPACE_GLINT: Point[] = [
  [-9, -4],
  [0, -5.6],
  [9, -4],
];
