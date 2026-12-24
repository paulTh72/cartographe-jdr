/**
 * ink-wash-models
 * Les montagnes du style Brigandine, à l'encre de Chine : des pics pointus dont le pied se perd dans la brume.
 * Chaque modèle de `mountain-models` a ici son groupe de pics, de la même taille à peu près : la pose dans les chaînes,
 * les routes et les sources ne dépendent pas du style.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { CaveFeature } from './mountain-model.js';

/** Silhouette d'un pic. */
export interface InkPeakShape {
  /** Du pied gauche au pied droit, en [x, hauteur]. */
  outline: Point[];
  /** Numéro du sommet dans la silhouette. */
  summit: number;
  /** De combien le pied de l'arête centrale s'écarte du sommet, vers la droite. */
  ridgeDrift: number;
}

/** Un pic d'un groupe : sa silhouette, la place de son pied et sa taille (1 = celle de la planche). */
export interface InkPeak {
  shape: InkPeakShape;
  x: number;
  scale: number;
}

/** Un modèle : ses pics, du fond vers l'avant, et la grotte d'où sort l'eau d'une source. */
export interface InkPeakGroup {
  peaks: InkPeak[];
  cave?: CaveFeature;
}

/* Une silhouette par ligne : plus lisible que les coordonnées une à une. */
// prettier-ignore
const LOW: InkPeakShape = {
  outline: [[-40, 0], [-24, 20], [-13, 30], [-2, 45], [8, 32], [22, 22], [40, 0]], summit: 3, ridgeDrift: 6,
};
// prettier-ignore
const SMALL_LEFT: InkPeakShape = {
  outline: [[-25, 0], [-11, 22], [-1, 36], [9, 20], [25, 0]], summit: 2, ridgeDrift: 5,
};
// prettier-ignore
const SMALL_RIGHT: InkPeakShape = {
  outline: [[-24, 0], [-12, 24], [0, 44], [8, 28], [24, 0]], summit: 2, ridgeDrift: 4,
};
// prettier-ignore
const FOREGROUND: InkPeakShape = {
  outline: [[-31, 0], [-15, 26], [-3, 40], [11, 24], [31, 0]], summit: 2, ridgeDrift: 6,
};
// prettier-ignore
const NARROW: InkPeakShape = {
  outline: [[-27, 0], [-13, 30], [-1, 58], [9, 38], [27, 0]], summit: 2, ridgeDrift: 6,
};
// prettier-ignore
const SHOULDERED: InkPeakShape = {
  outline: [[-29, 0], [-17, 40], [-5, 78], [3, 60], [13, 54], [29, 0]], summit: 2, ridgeDrift: 6,
};
// prettier-ignore
const LEANING: InkPeakShape = {
  outline: [[-46, 0], [-34, 26], [-22, 46], [-8, 64], [6, 84], [14, 58], [26, 36], [46, 0]], summit: 4, ridgeDrift: -8,
};
// prettier-ignore
const BROAD: InkPeakShape = {
  outline: [[-37, 0], [-19, 46], [-3, 86], [7, 62], [17, 50], [37, 0]], summit: 2, ridgeDrift: 8,
};
// prettier-ignore
const STEEP: InkPeakShape = {
  outline: [[-38, 0], [-20, 52], [-4, 102], [8, 74], [18, 60], [38, 0]], summit: 2, ridgeDrift: 8,
};
// prettier-ignore
const HIGHEST: InkPeakShape = {
  outline: [[-46, 0], [-32, 40], [-22, 58], [-8, 104], [4, 78], [14, 70], [26, 38], [46, 0]], summit: 3, ridgeDrift: 10,
};

const peak = (shape: InkPeakShape, x: number, scale: number): InkPeak => ({ shape, x, scale });

/** Un groupe par modèle, dans l'ordre de `MOUNTAIN_MODELS`. */
export const INK_PEAK_GROUPS: InkPeakGroup[] = [
  // six petites montagnes
  { peaks: [peak(LOW, 0, 1)] },
  { peaks: [peak(SMALL_RIGHT, 16, 1), peak(SMALL_LEFT, -17, 1)] },
  { peaks: [peak(FOREGROUND, 24, 0.85), peak(LOW, -18, 0.85)] },
  { peaks: [peak(LEANING, 0, 0.55)] },
  { peaks: [peak(NARROW, 0, 0.82), peak(SMALL_LEFT, 24, 0.75), peak(SMALL_RIGHT, -24, 0.65)] },
  { peaks: [peak(SMALL_RIGHT, -22, 0.7), peak(LOW, 10, 0.95)] },
  // neuf moyennes
  { peaks: [peak(LEANING, 0, 1)] },
  { peaks: [peak(SHOULDERED, 9, 1), peak(NARROW, -31, 1), peak(SMALL_RIGHT, 34, 1.05)] },
  { peaks: [peak(BROAD, 16, 0.88), peak(NARROW, -26, 1)] },
  { peaks: [peak(BROAD, 12, 0.85), peak(LOW, -22, 0.8)] },
  { peaks: [peak(NARROW, 34, 1), peak(NARROW, -34, 0.9), peak(SHOULDERED, 0, 0.98)] },
  { peaks: [peak(HIGHEST, 2, 0.74)] },
  { peaks: [peak(NARROW, -28, 0.85), peak(LEANING, 12, 0.86)] },
  { peaks: [peak(LEANING, 16, 0.9), peak(FOREGROUND, -24, 1)] },
  { peaks: [peak(STEEP, -8, 0.78), peak(NARROW, 28, 0.85)] },
  // cinq grandes
  { peaks: [peak(HIGHEST, 2, 1), peak(NARROW, -45, 0.9), peak(FOREGROUND, 46, 1)] },
  { peaks: [peak(BROAD, -32, 0.82), peak(STEEP, 16, 1)] },
  { peaks: [peak(STEEP, 22, 0.94), peak(LEANING, -26, 0.82), peak(FOREGROUND, 48, 0.8)] },
  { peaks: [peak(BROAD, -26, 0.94), peak(HIGHEST, 24, 0.95)] },
  { peaks: [peak(BROAD, -30, 1), peak(STEEP, 23, 1), peak(NARROW, 56, 0.85), peak(FOREGROUND, -8, 1)] },
  // cinq sources
  { peaks: [peak(SMALL_LEFT, 27, 0.85), peak(SMALL_RIGHT, -26, 0.8), peak(SMALL_RIGHT, 2, 1)] },
  {
    peaks: [peak(NARROW, 32, 0.9), peak(LEANING, -4, 0.82)],
    cave: { kind: 'cave', x: 2, foot: 0, halfWidth: 9, height: 20 },
  },
  { peaks: [peak(SHOULDERED, 6, 0.92), peak(NARROW, 34, 0.92), peak(NARROW, -28, 1)] },
  {
    peaks: [peak(STEEP, 24, 0.92), peak(BROAD, -28, 0.95), peak(FOREGROUND, 0, 1)],
    cave: { kind: 'cave', x: -1, foot: 0, halfWidth: 8, height: 18 },
  },
  {
    peaks: [peak(HIGHEST, -24, 0.86), peak(BROAD, 30, 0.95), peak(FOREGROUND, 0, 1.08)],
    cave: { kind: 'cave', x: 1, foot: 0, halfWidth: 8, height: 19 },
  },
];
