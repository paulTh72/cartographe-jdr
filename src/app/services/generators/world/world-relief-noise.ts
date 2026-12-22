/**
 * world-relief-noise
 * Génération du monde, les mesures communes aux formes de terres (world-landforms, world-continents) :
 * le bruit du relief et la position d'une case dans la carte.
 */
import { fractalNoise } from '../../../core/utils/math.util.js';
import type { WorldGen } from './world-context.js';

/** Taille des reliefs du bruit, en cases de référence : plus petite, des terres plus morcelées. */
export const NOISE_SCALE = 15;

/** Altitude d'une case, d'après la forme des terres. */
export type LandformElevation = (x: number, y: number) => number;

/** Le bruit du relief, commun à toutes les formes. */
export function reliefNoise(c: WorldGen, x: number, y: number, noiseScale: number): number {
  return fractalNoise(x / c.scale / noiseScale, y / c.scale / noiseScale, c.seed);
}

/** Le même bruit, aux écarts réduits (ou agrandis) par `contrast` autour de sa moyenne. */
export function contrastedRelief(c: WorldGen, x: number, y: number, contrast: number): number {
  return 0.5 + (reliefNoise(c, x, y, NOISE_SCALE) - 0.5) * contrast;
}

/** Position de la case depuis le centre de la carte : -1 et 1 aux bords. */
export const fromCenter = (position: number, size: number) => (position / size - 0.5) * 2;

/** De combien la case dépasse `limit`, mesuré du centre (0) au bord de la carte (1) ; 0 avant cette limite. */
export function beyondEdgeLimit(c: WorldGen, x: number, y: number, limit: number): number {
  const distanceToCenter = Math.max(Math.abs(fromCenter(x, c.width)), Math.abs(fromCenter(y, c.height)));
  return Math.max(0, distanceToCenter - limit);
}
