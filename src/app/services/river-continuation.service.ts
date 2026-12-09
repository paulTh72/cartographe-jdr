/**
 * river-continuation.service
 * Rivière tracée à la main dans le prolongement d'une autre : on soude les deux en une seule rivière, pour que
 * la largeur et la courbe continuent sans marche à la jonction (voir finishRiverTrace dans junctions.service).
 */
import { appState } from '../core/state.js';
import type { MapPath } from '../models/map.model.js';

/**
 * Rivière tracée dans le prolongement d'une autre (commencée ou finie à l'un de ses bouts) : les deux n'en font
 * plus qu'une, la nouvelle, pour que la largeur et la courbe suivent sans marche à la jonction.
 * `endReach` : longueur, au bout d'une rivière, où l'on peut la reprendre. Renvoie le point de jonction, ou null.
 */
export function mergeRiverContinuation(river: MapPath, snapDistance: number, endReach: number): number[] | null {
  for (const other of appState.currentMap.paths) {
    if (other === river || other.t !== 'riviere' || other.pts.length < 2) continue;
    const joined = joinEndToEnd(other.pts, river.pts, snapDistance, endReach);
    if (!joined) continue;
    river.pts = joined.points;
    appState.currentMap.paths = appState.currentMap.paths.filter((path) => path !== other);
    return joined.joint;
  }
  return null;
}

/**
 * Met `added` dans le prolongement de `existing` si l'un de ses bouts touche la fin ou le début de `existing`.
 * `existing` est coupé là où on le reprend : une embouchure qu'il avait poussée dans l'eau disparaît.
 */
function joinEndToEnd(existing: number[][], added: number[][], snapDistance: number, endReach: number) {
  const reversedAdded = added.slice().reverse();
  for (const existingInOrder of [existing, existing.slice().reverse()]) {
    for (const addedInOrder of [added, reversedAdded]) {
      const cut = indexNearEnd(existingInOrder, addedInOrder[0], snapDistance, endReach);
      if (cut < 0) continue;
      const points = [...existingInOrder.slice(0, cut + 1), ...addedInOrder.slice(1)];
      // garde le sens de la rivière existante quand on l'a prise à rebours
      return { points: existingInOrder === existing ? points : points.reverse(), joint: existingInOrder[cut] };
    }
  }
  return null;
}

/**
 * Indice du point de `points`, parmi ceux de sa fin (les `endReach` derniers), le plus proche de `target` s'il en
 * est à moins d'une distance de raccord ; -1 sinon.
 */
function indexNearEnd(points: number[][], target: number[], snapDistance: number, endReach: number): number {
  let bestIndex = -1,
    bestDistance = snapDistance,
    fromEnd = 0;
  for (let i = points.length - 1; i >= 0 && fromEnd <= endReach; i--) {
    const distance = Math.hypot(points[i][0] - target[0], points[i][1] - target[1]);
    if (distance <= bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
    if (i > 0) fromEnd += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return bestIndex;
}
