/**
 * city-landmark-spots
 * Génération d'une ville : à quelle distance du centre se posent le château et le temple. Les places, posées avant
 * eux, leur gardent ces endroits.
 */
import type { CityGen } from './city-context.js';
import { OVERFLOWED } from './city-layouts.js';

/** Le château est à cette part du rayon de l'enceinte, ou plus près du centre, dans la vieille ville, si elle a débordé. */
const CASTLE_NEAR_WALL = 0.72;
const CASTLE_IN_OLD_TOWN = 0.4;
/** Le temple est entre la grande place et l'enceinte, à cette part de son rayon. */
export const TEMPLE_DISTANCE_SHARE = 0.4;

/** Distance du château au centre, en part du rayon de l'enceinte. */
export function castleDistanceShare(c: CityGen): number {
  return c.layout === OVERFLOWED ? CASTLE_IN_OLD_TOWN : CASTLE_NEAR_WALL;
}
