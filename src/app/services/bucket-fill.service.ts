/**
 * bucket-fill.service
 * Le pot de peinture (« Remplir une zone ») : peint d'un coup toute la zone autour de la case touchée.
 * Sur une carte du monde, la zone est faite des cases voisines de même terrain.
 * Sur un plan de ville, elle s'arrête en plus au bord du quartier coloré et aux murailles : voir city-fill-zone.
 */
import { appState } from '../core/state.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapPoint } from '../models/pointer-gesture.model.js';
import { isWater } from '../models/terrain.model.js';
import { toast } from '../shared/toast.service.js';
import { cityZoneLimit, type ZoneLimit } from './city-fill-zone.js';
import { chosenPaintCode, paintedLayer } from './editing/tool-choice.js';
import { protectsSea } from './editing/brush.service.js';
import { requestMapRedraw } from './scene.service.js';
import { renderRegion } from './terrain-render.service.js';

/** Pas vers les quatre cases qui touchent une case par un côté. */
const SIDE_STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Remplit la zone autour du point touché avec la peinture choisie. Faux si rien n'a changé. */
export function fillZoneAt(point: MapPoint): boolean {
  const { currentMap, cellSize } = appState,
    column = Math.floor(point.x / cellSize),
    row = Math.floor(point.y / cellSize);
  if (column < 0 || row < 0 || column >= currentMap.w || row >= currentMap.h) return false;
  const layer: string[] = paintedLayer(),
    paintCode = chosenPaintCode(),
    startCell = row * currentMap.w + column;
  if (layer[startCell] === paintCode) return false;
  if (isProtectedSea(layer[startCell], paintCode)) {
    toast("C'est la mer : dessinez la forme à l'étape 1");
    return false;
  }
  const isLimit: ZoneLimit =
    currentMap.kind === 'city'
      ? cityZoneLimit(currentMap, cellSize, toolOptions.cityPaintLayer === 'sol')
      : () => false;
  for (const cell of findZone(layer, startCell, currentMap.w, isLimit)) layer[cell] = paintCode;
  renderRegion(0, 0, currentMap.w - 1, currentMap.h - 1);
  requestMapRedraw();
  return true;
}

/** Sur une carte du monde, l'option « Ne peindre que sur les terres » garde la mer telle quelle. */
function isProtectedSea(touchedCode: string, paintCode: string): boolean {
  return (
    appState.currentMap.kind === 'world' && toolOptions.paintLandOnly && isWater(touchedCode) && protectsSea(paintCode)
  );
}

/** Les cases reliées à la case de départ, de même code qu'elle, sans passer une limite. */
function findZone(layer: string[], startCell: number, columns: number, isLimit: ZoneLimit): Set<number> {
  const rows = layer.length / columns,
    zone = new Set([startCell]);
  // un Set se parcourt aussi sur ce qu'on y ajoute en route : il sert de file d'attente
  for (const cell of zone)
    for (const [dx, dy] of SIDE_STEPS) {
      const x = (cell % columns) + dx,
        y = Math.floor(cell / columns) + dy,
        neighbor = y * columns + x;
      if (x < 0 || y < 0 || x >= columns || y >= rows || layer[neighbor] !== layer[startCell]) continue;
      if (!isLimit(cell, neighbor)) zone.add(neighbor);
    }
  return zone;
}
