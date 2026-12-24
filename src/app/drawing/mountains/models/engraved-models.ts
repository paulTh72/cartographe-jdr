/**
 * engraved-models
 * Les montagnes du style DnD encre : des pics pointus, gravés de longs traits qui descendent du sommet.
 * Chaque modèle de `mountain-models` a ici son groupe de pics, de la même taille à peu près : la pose dans les chaînes,
 * les routes et les sources ne dépendent pas du style.
 */
import type { CaveFeature } from './mountain-model.js';

/** Un pic gravé. */
export interface EngravedPeak {
  /** Place de l'aplomb du pic. */
  x: number;
  height: number;
  /** Largeur du pied de chaque côté. */
  leftWidth: number;
  rightWidth: number;
  /** De combien le sommet penche vers la droite. */
  lean: number;
  /** Arêtes secondaires. */
  spurs: number;
}

/** Un modèle : ses pics, du fond vers l'avant, et la grotte d'où sort l'eau d'une source. */
export interface EngravedGroup {
  peaks: EngravedPeak[];
  cave?: CaveFeature;
}

/** Un pic, écrit en court. */
const peak = (
  x: number,
  height: number,
  [leftWidth, rightWidth]: [number, number],
  lean: number,
  spurs: number,
): EngravedPeak => ({ x, height, leftWidth, rightWidth, lean, spurs });

/** Un groupe par modèle, dans l'ordre de `MOUNTAIN_MODELS`. */
export const ENGRAVED_GROUPS: EngravedGroup[] = [
  // six petites montagnes
  { peaks: [peak(0, 46, [34, 36], 4, 1)] },
  { peaks: [peak(14, 42, [26, 28], 3, 0), peak(-18, 34, [24, 26], -2, 0)] },
  { peaks: [peak(24, 34, [26, 28], -2, 0), peak(-14, 38, [32, 32], 4, 1)] },
  { peaks: [peak(2, 44, [30, 24], 8, 0)] },
  { peaks: [peak(0, 48, [24, 24], -3, 0), peak(24, 28, [18, 20], 2, 0), peak(-24, 26, [18, 20], 2, 0)] },
  { peaks: [peak(-22, 32, [20, 22], -3, 0), peak(10, 42, [32, 32], 3, 1)] },
  // neuf moyennes
  { peaks: [peak(0, 86, [42, 46], -5, 2)] },
  { peaks: [peak(26, 58, [28, 30], 3, 0), peak(-10, 74, [40, 40], -6, 2)] },
  { peaks: [peak(18, 80, [36, 38], 4, 1), peak(-26, 58, [30, 32], -3, 1)] },
  { peaks: [peak(12, 76, [38, 36], 9, 1), peak(-28, 34, [26, 28], 2, 0)] },
  { peaks: [peak(-26, 62, [30, 30], 3, 0), peak(24, 68, [30, 32], 4, 1), peak(-2, 48, [28, 30], -3, 1)] },
  { peaks: [peak(0, 80, [36, 38], 3, 3)] },
  { peaks: [peak(-30, 46, [24, 26], 2, 0), peak(10, 72, [40, 42], 5, 2)] },
  { peaks: [peak(20, 74, [34, 34], -4, 1), peak(-18, 44, [32, 34], 3, 1)] },
  { peaks: [peak(-8, 80, [36, 38], -6, 1), peak(28, 48, [26, 28], 3, 0)] },
  // cinq grandes
  { peaks: [peak(-40, 54, [32, 30], 4, 0), peak(2, 106, [50, 54], 6, 3), peak(46, 44, [28, 30], -3, 1)] },
  { peaks: [peak(-32, 72, [38, 40], -4, 1), peak(16, 104, [46, 48], 7, 2)] },
  { peaks: [peak(22, 98, [44, 46], -5, 2), peak(-30, 72, [38, 40], 4, 1), peak(48, 36, [24, 26], 2, 0)] },
  { peaks: [peak(-26, 82, [40, 40], -4, 1), peak(26, 100, [44, 46], 5, 2)] },
  {
    peaks: [
      peak(-30, 90, [40, 38], -4, 1),
      peak(26, 102, [42, 44], 5, 2),
      peak(62, 50, [24, 24], 2, 0),
      peak(-60, 44, [24, 24], 2, 0),
      peak(-2, 46, [32, 32], 3, 1),
    ],
  },
  // cinq sources
  { peaks: [peak(28, 32, [20, 20], 2, 0), peak(-27, 30, [20, 20], -2, 0), peak(2, 46, [26, 28], 3, 0)] },
  {
    peaks: [peak(32, 56, [26, 28], 3, 0), peak(-4, 72, [42, 40], -4, 1)],
    cave: { kind: 'cave', x: 2, foot: 0, halfWidth: 9, height: 20 },
  },
  { peaks: [peak(4, 72, [30, 32], 3, 0), peak(34, 54, [26, 28], 3, 0), peak(-28, 58, [28, 28], -3, 0)] },
  {
    peaks: [peak(24, 96, [42, 44], 5, 1), peak(-28, 84, [40, 40], -4, 1), peak(0, 42, [32, 32], 2, 0)],
    cave: { kind: 'cave', x: -1, foot: 0, halfWidth: 8, height: 18 },
  },
  {
    peaks: [peak(-24, 92, [42, 42], -5, 1), peak(30, 84, [38, 40], 4, 1), peak(0, 44, [32, 32], -2, 0)],
    cave: { kind: 'cave', x: 1, foot: 0, halfWidth: 8, height: 19 },
  },
];
