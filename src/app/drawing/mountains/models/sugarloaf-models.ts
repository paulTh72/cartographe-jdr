/**
 * sugarloaf-models
 * Les montagnes du style Pirate : des pains de sucre étroits et penchés, comme sur les vieilles cartes marines.
 * Chaque modèle de `mountain-models` a ici son groupe de pains de sucre, de la même taille à peu près : la pose dans les
 * chaînes, les routes et les sources ne dépendent pas du style.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { CaveFeature } from './mountain-model.js';

/** Pli de la roche : son départ [x, hauteur], puis de combien il va sur le côté et descend. */
export type RockFold = [number, number, number, number];

/** Silhouette d'un pain de sucre, du pied gauche au pied droit, en [x, hauteur], et ses plis. */
export interface SugarloafShape {
  outline: Point[];
  folds: RockFold[];
}

/** Un pain de sucre d'un groupe : sa silhouette, la place de son pied et sa taille (1 = celle de la planche). */
export interface Sugarloaf {
  shape: SugarloafShape;
  x: number;
  scale: number;
}

/** Un modèle : ses pains de sucre, du fond vers l'avant, et la grotte d'où sort l'eau d'une source. */
export interface SugarloafGroup {
  loaves: Sugarloaf[];
  cave?: CaveFeature;
}

/* Une silhouette par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
const LEANING: SugarloafShape = {
  outline: [[-35, 0], [-24, 30], [-10, 62], [5, 78], [15, 66], [22, 38], [35, 0]],
  folds: [[1, 66, -6, 34], [8, 52, 4, 36], [-11, 44, -7, 26], [15, 36, 5, 24], [-5, 26, -3, 20]],
};
// prettier-ignore
const NEEDLE: SugarloafShape = {
  outline: [[-33, 0], [-26, 36], [-17, 70], [-7, 96], [5, 92], [12, 66], [20, 34], [33, 0]],
  folds: [[-3, 80, -7, 38], [4, 66, 4, 40], [-10, 52, -6, 34], [12, 40, 5, 28], [-3, 34, -2, 26], [-17, 24, -4, 18]],
};
// prettier-ignore
const ROUND: SugarloafShape = {
  outline: [[-35, 0], [-25, 34], [-11, 58], [5, 64], [17, 48], [25, 24], [35, 0]],
  folds: [[2, 52, -5, 30], [10, 40, 5, 28], [-11, 40, -8, 26], [-3, 20, -3, 16]],
};
// prettier-ignore
const LOW: SugarloafShape = {
  outline: [[-39, 0], [-30, 20], [-18, 35], [-3, 41], [10, 36], [22, 18], [38, 0]],
  folds: [[-1, 31, -4, 22], [9, 26, 5, 20], [-16, 24, -6, 17]],
};
// prettier-ignore
const NARROW: SugarloafShape = {
  outline: [[-25, 0], [-17, 24], [-5, 45], [6, 48], [14, 31], [25, 0]],
  folds: [[1, 41, -4, 22], [7, 29, 4, 18]],
};

const loaf = (shape: SugarloafShape, x: number, scale: number): Sugarloaf => ({ shape, x, scale });

/** Un groupe par modèle, dans l'ordre de `MOUNTAIN_MODELS`. */
export const SUGARLOAF_GROUPS: SugarloafGroup[] = [
  // six petites montagnes
  { loaves: [loaf(LOW, 0, 1)] },
  { loaves: [loaf(NARROW, 14, 0.85), loaf(NARROW, -16, 0.7)] },
  { loaves: [loaf(LOW, 24, 0.75), loaf(LOW, -20, 0.85)] },
  { loaves: [loaf(ROUND, 2, 0.65)] },
  { loaves: [loaf(NARROW, 0, 0.9), loaf(LOW, 20, 0.55), loaf(LOW, -22, 0.6)] },
  { loaves: [loaf(NARROW, -22, 0.65), loaf(LOW, 12, 0.95)] },
  // neuf moyennes
  { loaves: [loaf(NARROW, -28, 0.9), loaf(LEANING, 7, 0.95)] },
  { loaves: [loaf(NARROW, 30, 1.05), loaf(ROUND, -11, 1)] },
  { loaves: [loaf(LEANING, 16, 0.9), loaf(NARROW, -22, 1.05)] },
  { loaves: [loaf(NEEDLE, 12, 0.75), loaf(LOW, -20, 0.8)] },
  { loaves: [loaf(NARROW, 0, 1.25), loaf(NARROW, 34, 0.95), loaf(LOW, -30, 0.75)] },
  { loaves: [loaf(LEANING, 0, 0.88)] },
  { loaves: [loaf(NARROW, -30, 0.8), loaf(ROUND, 10, 1.05)] },
  { loaves: [loaf(LEANING, 18, 0.85), loaf(LOW, -20, 0.85)] },
  { loaves: [loaf(NEEDLE, -4, 0.72), loaf(NARROW, 26, 0.8)] },
  // cinq grandes
  { loaves: [loaf(NARROW, -40, 1.05), loaf(NARROW, 38, 0.95), loaf(NEEDLE, 0, 1.06)] },
  { loaves: [loaf(ROUND, -32, 0.9), loaf(NEEDLE, 14, 1.02)] },
  { loaves: [loaf(NEEDLE, 22, 0.88), loaf(ROUND, -30, 0.85), loaf(LOW, 46, 0.65)] },
  { loaves: [loaf(LEANING, -24, 0.85), loaf(NEEDLE, 22, 0.97)] },
  { loaves: [loaf(LEANING, 36, 0.95), loaf(ROUND, -40, 0.95), loaf(NEEDLE, -4, 0.95)] },
  // cinq sources
  { loaves: [loaf(NARROW, 2, 0.88), loaf(NARROW, 28, 0.6), loaf(NARROW, -26, 0.65)] },
  {
    loaves: [loaf(NARROW, 32, 0.95), loaf(ROUND, -4, 1.05)],
    cave: { kind: 'cave', x: 2, foot: 0, halfWidth: 9, height: 20 },
  },
  { loaves: [loaf(LEANING, 6, 0.9), loaf(NARROW, 34, 0.95), loaf(NARROW, -28, 1)] },
  {
    loaves: [loaf(NEEDLE, 24, 0.95), loaf(LEANING, -28, 0.95), loaf(LOW, 0, 0.9)],
    cave: { kind: 'cave', x: -1, foot: 0, halfWidth: 8, height: 18 },
  },
  {
    loaves: [loaf(NEEDLE, -26, 0.9), loaf(LEANING, 28, 0.98), loaf(ROUND, 0, 0.72)],
    cave: { kind: 'cave', x: 1, foot: 0, halfWidth: 8, height: 19 },
  },
];
