/**
 * horror-beast-shapes
 * Les formes fixes des cinq autres bêtes du style « horrifique » : traits, reflets, nageoires, sens des hachures.
 * Elles sont rangées ici pour que les fonctions de dessin restent courtes. Tournées vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';

/** Plaque de chair à vif sur le crâne du monstre à gueule ouverte. */
export const GAPING_RAW_FLESH: Point[] = [
  [-3, -20],
  [0, -26],
  [6, -30],
  [3, -22],
  [0, -15],
];
/** Plaque de chair à vif sur le front du dauphin. */
export const DOLPHIN_RAW_FLESH: Point[] = [
  [9, -8.5],
  [15, -10.5],
  [21, -7.5],
  [16, -5],
  [11, -2],
];
/** Pointes de la queue fourchue de la dorade. */
export const DORADO_TAIL_TIPS: Point[] = [
  [-31, -7],
  [-30, 14],
];
/** Plaque de chair à vif sur le front de la dorade. */
export const DORADO_RAW_FLESH: Point[] = [
  [11, -11.5],
  [17, -14],
  [22.5, -12],
  [18, -8],
  [12, -5],
];
/** Fond rouge de la gueule ouverte de la dorade. */
export const DORADO_MOUTH_GAP: Point[] = [
  [26, -4],
  [21.5, -1],
  [25.5, 3.2],
];
/** Plaque de chair à vif sur la carapace de la tortue. */
export const TURTLE_RAW_FLESH: Point[] = [
  [-20, 1],
  [-12, -6.5],
  [0, -9],
  [-2, -3],
  [-14, 2],
];
/** Ligne de la mâchoire de la tête de mort. */
export const TURTLE_JAW: Point[] = [
  [27, 0],
  [29, 1],
  [33, 0.6],
  [36, -0.5],
];
/** Plaque de chair à vif sur la carapace du crabe. */
export const CRAB_RAW_FLESH: Point[] = [
  [-16, 1],
  [-11, -4.5],
  [0, -6.5],
  [-2, -1],
  [-12, 3],
];
