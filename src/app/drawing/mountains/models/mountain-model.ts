/**
 * mountain-model
 * Ce qui décrit un modèle de montagne : un ou plusieurs massifs, posés du fond vers l'avant.
 * Les points sont en [x, hauteur], le pied du modèle en (0, 0), et la hauteur monte. Un grand sommet fait
 * une centaine d'unités de haut.
 */
import type { Point } from '../../sea-waves/wave-brush.js';

/** Place d'un modèle dans une chaîne : au bord, dans la pente, ou au cœur. */
export type MountainSize = 'small' | 'medium' | 'large';

/**
 * Une arête et l'ombre qu'elle porte à sa droite : elle descend du point `summit` de la crête jusqu'à `foot`.
 * L'ombre s'arrête au ravin, qui descend du point `gully` de la crête jusqu'à `gullyFoot`.
 */
export interface MountainRidge {
  summit: number;
  foot: Point;
  gully: number;
  gullyFoot: Point;
}

/** Ce qui rend un massif unique, en plus de sa silhouette. */
export type MountainFeature =
  /** Bancs de roche parallèles : hauteur au milieu du massif, et pente. */
  | { kind: 'strata'; heights: number[]; slope: number }
  /** Langue de glace, du haut vers le bas : [x, hauteur, demi-largeur]. */
  | { kind: 'glacier'; course: [number, number, number][] }
  /** Chute d'eau, du haut vers le bas. */
  | { kind: 'waterfall'; course: Point[] }
  /** Trou qui traverse la roche. */
  | { kind: 'window'; outline: Point[] };

/** Un massif : sa crête du pied gauche au pied droit, et ses arêtes. */
export interface MountainMass {
  crest: Point[];
  ridges: MountainRidge[];
  /** Hauteur au-dessus de laquelle la neige tient, même hors des pics enneigés. */
  snowLine?: number;
  /** Numéro de l'arête qui sépare le versant tout enneigé, à sa gauche, du versant de roche. */
  snowySide?: number;
  features?: MountainFeature[];
}

/** Un modèle : son nom sur la planche, sa place dans la chaîne et ses massifs, du fond vers l'avant. */
export interface MountainModel {
  name: string;
  size: MountainSize;
  masses: MountainMass[];
}

/** Une arête, écrite en court : point de la crête, pied, point de la crête où part le ravin, pied du ravin. */
export function ridge(summit: number, foot: Point, gully: number, gullyFoot: Point): MountainRidge {
  return { summit, foot, gully, gullyFoot };
}
