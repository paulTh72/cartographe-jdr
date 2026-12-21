/**
 * path-surroundings.service
 * Ce qui entoure un tracé qu'on remodèle (sinuosité, pinceau « Lisser ») : les points qui le tiennent en place,
 * et l'eau qu'un tracé terrestre ne doit pas gagner.
 */
import { appState } from '../core/state.js';
import { distToPolyline } from '../core/utils/math.util.js';
import type { MapPath } from '../models/map.model.js';
import { CITY_PATH_TYPES, SEA_PATHS, WATER_PATHS, WORLD_PATH_TYPES } from '../models/path.model.js';
import { isWater } from '../models/terrain.model.js';
import { SNAP_TO_PATHS } from './placement.service.js';

/** Écart gardé entre une route rendue sinueuse et le bord d'une rivière, en unités de dessin. */
const RIVER_BANK_MARGIN = 1.5;

/**
 * Points de la carte qui tiennent des tracés en place : bouts des autres tracés que `excluded`, ponts, gués,
 * barrages, postes-frontière. `ignoreAutomaticBridges` laisse de côté les ponts posés automatiquement,
 * quand ils vont être reposés sur les tracés remodelés.
 */
export function anchorPointsExcept(excluded: MapPath[], ignoreAutomaticBridges = false): number[][] {
  const anchors: number[][] = [];
  for (const other of appState.currentMap.paths)
    if (!excluded.includes(other) && other.pts.length) anchors.push(other.pts[0], other.pts[other.pts.length - 1]);
  for (const item of appState.currentMap.objs) {
    if (ignoreAutomaticBridges && item.auto && item.t === 'pont') continue;
    if (SNAP_TO_PATHS[item.t]) anchors.push([item.x, item.y]);
  }
  return anchors;
}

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
