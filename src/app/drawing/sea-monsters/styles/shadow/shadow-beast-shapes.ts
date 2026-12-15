/**
 * shadow-beast-shapes
 * Les formes fixes des cinq autres bêtes du style « ombre sous l'eau » : traits, reflets, nageoires, sens des hachures.
 * Elles sont rangées ici pour que les fonctions de dessin restent courtes. Tournées vers la droite, ligne d'eau en y = 8.
 */
import type { Point } from '../../../sea-waves/wave-brush.js';

/** Long corps du monstre à gueule ouverte, deviné sous l'eau. */
export const GAPING_UNDERWATER_BODY: Point[] = [
  [-40, 6],
  [-30, -2],
  [-18, 3],
  [-4, 0],
  [10, -2],
];
/** Mâchoire du haut qui sort de l'eau. */
export const GAPING_UPPER_JAW: Point[] = [
  [16, -1],
  [19, -9],
  [24, -14],
  [22, -6],
  [21, -1],
];
/** Mâchoire du bas qui sort de l'eau. */
export const GAPING_LOWER_JAW: Point[] = [
  [19, 0],
  [25, -4],
  [30, -6],
  [26, -1],
  [23, 1],
];
/** Corps du dauphin, deviné sous l'eau. */
export const DOLPHIN_UNDERWATER_BODY: Point[] = [
  [-30, 1],
  [-18, 0],
  [-4, -1],
  [10, -1],
  [22, 0],
];
/** Nageoire du dos du dauphin, qui fend la surface. */
export const DOLPHIN_DORSAL_FIN: Point[] = [
  [-3.5, -0.5],
  [-1.5, -5],
  [-3, -10],
  [2, -5],
  [3.5, -0.5],
];
/** Tête de la dorade de tête qui sort de l'eau. */
export const DORADO_HEAD_TIP: Point[] = [
  [18, -1],
  [21, -6],
  [25, -7],
  [27.5, -4],
  [25, -1.5],
];
/** Nageoire de la dorade de tête qui sort de l'eau. */
export const DORADO_FIN_TIP: Point[] = [
  [17.5, -1.2],
  [15.5, -4.5],
  [14.5, -2],
];
/** Côté et avant ou arrière de chacune des quatre nageoires. */
export const TURTLE_FLIPPER_CORNERS: Point[] = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
];
/** Cou et tête de la tortue, devinés sous l'eau. */
export const TURTLE_UNDERWATER_HEAD: Point[] = [
  [14, 0],
  [20, 0],
  [25, -0.5],
];
