/**
 * seen-party
 * Le groupe que gardent les joueurs : son pion, et le bout de chemin dégagé qui y mène sans interruption. Les jours
 * d'avant un passage sous le brouillard ne partent pas : relier les deux bouts dirait par où le groupe est passé.
 */
import type { MapData } from '../../models/map.model.js';
import type { MapParty, PartyPoint } from '../../models/party.model.js';
import type { FogSight } from './fog-sight.js';

/** Écart entre deux points regardés le long du chemin, en unités de carte. */
const SAMPLE_STEP = 2;

/** Le chemin droit entre deux points est-il dégagé d'un bout à l'autre ? */
function isLegClear([startX, startY]: PartyPoint, [endX, endY]: PartyPoint, sight: FogSight): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / SAMPLE_STEP));
  for (let step = 0; step <= steps; step++) {
    const share = step / steps;
    if (!sight.isClear(startX + (endX - startX) * share, startY + (endY - startY) * share)) return false;
  }
  return true;
}

/** Le groupe sans ce que cache le brouillard ; `undefined` s'il n'y en a pas ou si son pion est caché. */
export function keepSeenParty({ party }: MapData, sight: FogSight): MapParty | undefined {
  if (!party) return undefined;
  const { token, trail, transport, course, fogRadius } = party;
  let first = course.length - 1;
  if (!sight.isClear(course[first][0], course[first][1])) return undefined;
  while (first > 0 && isLegClear(course[first - 1], course[first], sight)) first--;
  // chez les joueurs, le brouillard ne se lève pas
  return { token, trail, transport, course: course.slice(first), liftsFog: false, fogRadius };
}
