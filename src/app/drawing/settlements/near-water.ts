/**
 * near-water
 * Dit si un lieu est au bord de la mer ou d'un lac : le repaire sur pilotis ne se tire au hasard que là.
 */
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { isWater } from '../../models/terrain.model.js';

/** Distance au centre du lieu, en unités de carte, où l'on cherche l'eau. */
const WATER_SEARCH_DISTANCE = 28;

/** Y a-t-il de l'eau tout près du lieu ? Sans position (vignette de la palette), non. */
export function standsNearWater(item: Partial<MapItem>): boolean {
  const { currentMap, cellSize } = appState;
  if (!currentMap || item.x === undefined || item.y === undefined) return false;
  const cellAt = (position: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(position / cellSize))),
    lastColumn = cellAt(item.x + WATER_SEARCH_DISTANCE, currentMap.w),
    lastRow = cellAt(item.y + WATER_SEARCH_DISTANCE, currentMap.h);
  for (let row = cellAt(item.y - WATER_SEARCH_DISTANCE, currentMap.h); row <= lastRow; row++)
    for (let column = cellAt(item.x - WATER_SEARCH_DISTANCE, currentMap.w); column <= lastColumn; column++)
      if (isWater(currentMap.cells[row * currentMap.w + column])) return true;
  return false;
}
