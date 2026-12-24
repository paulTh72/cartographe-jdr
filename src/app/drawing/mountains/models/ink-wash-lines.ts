/**
 * ink-wash-lines
 * Les lignes d'un pic à l'encre de Chine : ses deux versants cassés, du sommet au pied, et l'arête qui sépare le côté
 * éclairé du côté à l'ombre. Le sommet est tourné vers le haut du papier (y négatif).
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { InkPeakShape } from './ink-wash-models.js';
import { roughen } from './mountain-relief.js';

/** Écart des cassures, en part de la longueur du segment. */
const CREST_ROUGHNESS = 0.2;
const RIDGE_ROUGHNESS = 0.3;
/** Hauteur où s'arrête l'arête : plus bas, elle se perd dans la brume. */
const RIDGE_END = 0.12;

/** Les lignes d'un pic, prêtes à peindre. */
export interface InkPeakLines {
  crest: Point[];
  /** Versant éclairé et versant à l'ombre, du sommet au pied. */
  leftSide: Point[];
  rightSide: Point[];
  ridge: Point[];
  height: number;
}

/** Trace les lignes d'un pic. */
export function buildInkPeakLines({ outline, summit, ridgeDrift }: InkPeakShape, random: () => number): InkPeakLines {
  const corners = outline.map(([x, height]): Point => [x, -height]),
    top = corners[summit],
    height = -top[1],
    crest = roughen(corners, CREST_ROUGHNESS, random),
    topIndex = crest.indexOf(top),
    ridgeCorners: Point[] = [
      top,
      [top[0] + ridgeDrift * 0.2 + height * 0.03, -height * 0.72],
      [top[0] + ridgeDrift * 0.5 - height * 0.05, -height * 0.45],
      [top[0] + ridgeDrift, -height * RIDGE_END],
    ];
  return {
    crest,
    leftSide: crest.slice(0, topIndex + 1).reverse(),
    rightSide: crest.slice(topIndex),
    ridge: roughen(ridgeCorners, RIDGE_ROUGHNESS, random),
    height,
  };
}

/** Point entre `from` et `to` : `share` vaut 0 au départ, 1 à l'arrivée. */
export const pointBetween = (from: Point, to: Point, share: number): Point => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];
