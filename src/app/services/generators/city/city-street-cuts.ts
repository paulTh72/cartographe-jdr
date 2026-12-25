/**
 * city-street-cuts
 * Fin commune des étapes qui coupent les rues d'une ville (falaise, places, vieille enceinte) : retirer les rues dont
 * il ne reste rien, et ajouter les morceaux détachés.
 */
import { newUniqueId } from '../../../core/utils/math.util.js';
import type { CityGen, CityStreet } from './city-context.js';

/** Retire de la ville les rues aux points `removed`, et ajoute à la fin les morceaux `extraPieces`. */
export function applyStreetCuts(c: CityGen, removed: Set<number[][]>, extraPieces: CityStreet[]) {
  c.streets = c.streets.filter((street) => !removed.has(street.pts));
  c.paths.splice(0, c.paths.length, ...c.paths.filter((path) => !removed.has(path.pts)));
  for (const piece of extraPieces) {
    c.streets.push(piece);
    c.paths.push({ id: newUniqueId(), ...piece });
  }
}
