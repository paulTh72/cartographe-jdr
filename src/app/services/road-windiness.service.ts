/**
 * road-windiness.service
 * Donne de la sinuosité aux routes et chemins tracés automatiquement : sans elle, ce sont presque des traits droits.
 *
 * Pour chaque route automatique, on reprend le réglage « Sinuosité » d'un tracé sélectionné (path-sinuosity) :
 * 1. ses bouts et les points où s'accrochent les autres tracés (carrefours, ponts…) restent en place ;
 * 2. ses petits virages sont accentués et des méandres s'ajoutent ;
 * 3. là où elle entrerait dans la mer, un lac ou le lit d'une rivière, l'effet est réduit : elle reste à terre.
 *
 * Les méandres ne dépendent que de la place de la route : une carte générée avec la même graine reste identique,
 * et changer le réglage fait onduler les mêmes routes plus ou moins fort.
 */
import { appState } from '../core/state.js';
import { randomAt } from '../core/utils/math.util.js';
import type { MapPath } from '../models/map.model.js';
import { anchorPointsExcept, waterTestFor } from './path-surroundings.service.js';
import { applySinuosity, startSinuosityEdit } from './path-sinuosity.service.js';

/** Réglage le plus fort du curseur « Sinuosité » des routes automatiques. */
export const MAX_ROAD_WINDINESS = 5;
/** Sinuosité donnée au tracé (sur 100) par cran du curseur : au dernier cran, les routes serpentent au maximum. */
const SINUOSITY_PER_WINDINESS_STEP = 100 / MAX_ROAD_WINDINESS;
/** Grand nombre qui change une valeur de hasard (de 0 à 1) en graine entière. */
const SEED_RANGE = 0x7fffffff;

/** Rend sinueux les routes et chemins automatiques (`roads`, tous par défaut), selon `windiness` (0 = droits, 5 = très sinueux). */
export function windAutomaticRoads(windiness: number, roads: MapPath[] = appState.currentMap.paths) {
  const amount = Math.min(MAX_ROAD_WINDINESS, Math.max(0, windiness)) * SINUOSITY_PER_WINDINESS_STEP;
  if (amount === 0) return;
  for (const road of roads) {
    if (road.auto !== true || road.pts.length < 2) continue;
    const edit = startSinuosityEdit(
      road,
      appState.cellSize,
      // les ponts automatiques sont reposés juste après, sur les routes nouvelles
      anchorPointsExcept([road], true),
      waterTestFor(road),
      seedOfRoadPlace(road),
    );
    applySinuosity(edit, amount);
  }
}

/** Graine tirée des deux bouts de la route : la même route ondule toujours de la même façon. */
function seedOfRoadPlace(road: MapPath): number {
  const start = road.pts[0],
    end = road.pts[road.pts.length - 1],
    startSeed = Math.floor(randomAt(Math.round(start[0]), Math.round(start[1])) * SEED_RANGE);
  return Math.floor(randomAt(Math.round(end[0]), Math.round(end[1]), startSeed) * SEED_RANGE);
}
