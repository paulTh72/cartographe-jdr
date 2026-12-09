/**
 * path-water.service
 * Où est l'eau pour un tracé terrestre (route, sentier, rue…) qu'on remodèle : cases de mer, de lac ou d'eau,
 * et lits des rivières et des canaux. Sert à ne jamais faire entrer un tracé dans l'eau en le remodelant.
 */
import { appState } from '../core/state.js';
import { distToPolyline } from '../core/utils/math.util.js';
import type { MapPath } from '../models/map.model.js';
import { CITY_PATH_TYPES, SEA_PATHS, WATER_PATHS, WORLD_PATH_TYPES } from '../models/path.model.js';
import { isWater } from '../models/terrain.model.js';

/** Écart gardé entre une route rendue sinueuse et le bord d'une rivière, en unités de dessin. */
const RIVER_BANK_MARGIN = 1.5;

/**
 * Pour un tracé terrestre, dit si un point est dans l'eau : case de mer, de lac ou d'eau, ou lit d'une rivière
 * ou d'un canal. Null pour un tracé d'eau, qui peut aller partout.
 */
export function waterTestFor(path: MapPath): ((x: number, y: number) => boolean) | null {
  if (WATER_PATHS.includes(path.t) || SEA_PATHS.includes(path.t)) return null;
  const map = appState.currentMap,
    cellSize = appState.cellSize,
    pathTypes = map.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
    rivers = map.paths
      .filter((other) => other !== path && WATER_PATHS.includes(other.t) && other.pts.length > 1)
      .map((river) => ({ points: river.pts, halfWidth: riverHalfWidth(river, pathTypes) }));
  return (x, y) => {
    const cellX = Math.floor(x / cellSize),
      cellY = Math.floor(y / cellSize);
    if (cellX >= 0 && cellY >= 0 && cellX < map.w && cellY < map.h && isWater(map.cells[cellY * map.w + cellX]))
      return true;
    return rivers.some((river) => distToPolyline(x, y, river.points) < river.halfWidth);
  };
}

/** Demi-largeur du lit d'une rivière ou d'un canal, avec une petite marge pour que la route ne le frôle pas. */
function riverHalfWidth(river: MapPath, pathTypes: Record<string, { hw: number }>): number {
  const scale = river.w || 1,
    widest = Array.isArray(river.wd) && river.wd.length ? Math.max(...river.wd) : 0,
    typeWidth = (pathTypes[river.t] ? pathTypes[river.t].hw : 1) * scale;
  return Math.max(widest / 2, typeWidth) + RIVER_BANK_MARGIN;
}
