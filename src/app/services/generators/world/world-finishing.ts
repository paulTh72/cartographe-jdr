/**
 * world-finishing
 * Génération du monde, dernières étapes : les vraies rivières et routes remplacent l'esquisse,
 * les vallées se creusent, les biomes sont recalculés, puis les fonds marins.
 */
import { appState } from '../../../core/state.js';
import { isWater } from '../../../models/terrain.model.js';
import { autoRivers, withTemporaryMap } from '../../rivers.service.js';
import { autoRoads } from '../../roads.service.js';
import { autoDepths } from '../../sea.service.js';
import { applyClimate, riverMask } from '../climate.js';
import { carveRiverValleys } from './world-terrain.js';
import type { WorldGen } from './world-context.js';

/** Décalage de la graine des fonds marins, pour qu'ils ne suivent pas le dessin du relief. */
const DEPTHS_SEED_OFFSET = 7;

/** 15. Rivières et routes automatiques à la place de l'esquisse ; vallées et biomes définitifs. */
export function finishWithRealRiversAndRoads(c: WorldGen) {
  const { worldMap, width, height, cellSize, scale, seed, cells, elevation } = c;
  withTemporaryMap(worldMap, () => {
    appState.currentMap.paths = appState.currentMap.paths.filter((p) => !['riviere', 'route', 'chemin'].includes(p.t));
    autoRivers(true);
    // vallées : les rivières creusent le relief et humidifient leurs rives
    const riverCells = riverMask(appState.currentMap.paths, width, height, cellSize);
    carveRiverValleys(c, riverCells);
    applyClimate({
      C: cells,
      E: elevation,
      W: width,
      H: height,
      f: scale,
      sd: seed,
      river: riverCells,
      keepBeach: true,
    });
    keepEstuaryMarshes(c);
    autoRoads(true);
  });
}

/** Le marais d'embouchure posé par les rivières survit à la seconde passe de climat. */
function keepEstuaryMarshes(c: WorldGen) {
  const { cells } = c;
  for (const p of appState.currentMap.paths)
    if (p.auto === 'river' && Array.isArray(p.marsh))
      for (const marshCell of p.marsh)
        if (!isWater(cells[marshCell[0]]) && cells[marshCell[0]] !== 'b') {
          marshCell[1] = cells[marshCell[0]];
          cells[marshCell[0]] = 'w';
        }
}

/** 16. Fonds marins : haute mer et abysses au large. */
export function addSeaDepths(c: WorldGen) {
  const { cells, width, height, cellSize, seed } = c;
  autoDepths(cells, width, height, cellSize, seed + DEPTHS_SEED_OFFSET);
}
