/**
 * fog-lifting.service
 * Lever le brouillard, ou le remettre : autour d'un trait, d'un lieu, dans une zone entourée ou le long d'une route.
 * Chaque façon change la grille du brouillard et prévient son image de la partie à repeindre.
 */
import { appState } from '../../core/state.js';
import { distToPolyline, distToSegment, pointInPolygon } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { FOG_GRID_STEP, type FogLook, fogGridSize, fullFog } from '../../models/fog.model.js';
import type { MapPath } from '../../models/map.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { visPath } from '../editing/item-picking.service.js';
import { markFogDirty } from './fog-mask.js';

/** Tracés qui comptent comme une route, sur une carte du monde ou un plan de ville. */
const ROAD_TYPES = ['route', 'chemin', 'routemer', 'rue', 'ruelle', 'sente'];
/** Une route se touche à moins de cette distance à l'écran, en pixels : assez large pour un doigt. */
const ROAD_TOUCH_PIXELS = 18;

/** Rayon, en unités de carte, de ce qu'on lève d'un coup. */
export const fogRadius = (): number => toolOptions.fogRadius * appState.cellSize;

/** Couvre toute la carte de brouillard, avec le même aspect qu'avant s'il y en avait un. */
export function coverMapWithFog() {
  const { currentMap } = appState;
  currentMap.fog = fullFog(currentMap, currentMap.fog?.look);
}

/** Lève tout le brouillard d'un coup ; il reste sur la carte, prêt à être remis. */
export function liftAllFog() {
  coverMapWithFog();
  appState.currentMap.fog!.lifted.fill(1);
}

/** Change l'aspect du brouillard, sans toucher à ce qui est levé. */
export function chooseFogLook(look: FogLook) {
  if (appState.currentMap.fog) appState.currentMap.fog.look = look;
}

/** Vrai si le brouillard cache ce point de la carte. */
export function isUnderFog({ x, y }: MapPoint): boolean {
  const { currentMap } = appState;
  if (!currentMap.fog) return false;
  const { columns, rows } = fogGridSize(currentMap),
    column = Math.floor(x / FOG_GRID_STEP),
    row = Math.floor(y / FOG_GRID_STEP);
  if (column < 0 || row < 0 || column >= columns || row >= rows) return true;
  return !currentMap.fog.lifted[row * columns + column];
}

/**
 * Lève (ou remet, si `isLifted` est faux ; sans lui, selon le réglage de l'outil) le brouillard aux points de la grille où `isInside` est vrai, dans le
 * rectangle qui contient `points` avec `margin` autour. Renvoie true si quelque chose a changé.
 */
function changeFog(
  points: number[][],
  margin: number,
  isInside: (x: number, y: number) => boolean,
  isLifted = toolOptions.fogLifts,
): boolean {
  const { fog, forPlayers } = appState.currentMap;
  // sur une carte de joueurs, il n'y a rien de vrai à découvrir
  if (!fog || forPlayers) return false;
  const { columns, rows } = fogGridSize(appState.currentMap),
    value = isLifted ? 1 : 0,
    first = (axis: number) =>
      Math.max(0, Math.floor((Math.min(...points.map((point) => point[axis])) - margin) / FOG_GRID_STEP)),
    last = (axis: number, count: number) =>
      Math.min(count - 1, Math.ceil((Math.max(...points.map((point) => point[axis])) + margin) / FOG_GRID_STEP)),
    area = { left: first(0), top: first(1), right: last(0, columns), bottom: last(1, rows) };
  let hasChanged = false;
  for (let row = area.top; row <= area.bottom; row++)
    for (let column = area.left; column <= area.right; column++) {
      const i = row * columns + column;
      if (fog.lifted[i] === value || !isInside((column + 0.5) * FOG_GRID_STEP, (row + 0.5) * FOG_GRID_STEP)) continue;
      fog.lifted[i] = value;
      hasChanged = true;
    }
  if (hasChanged) markFogDirty(fog, area);
  return hasChanged;
}

/** Pinceau : lève le brouillard autour du trait de `from` à `to`. */
export function liftFogAlongStroke(from: MapPoint, to: MapPoint): boolean {
  const radius = fogRadius(),
    ends = [
      [from.x, from.y],
      [to.x, to.y],
    ];
  return changeFog(ends, radius, (x, y) => distToSegment(x, y, from.x, from.y, to.x, to.y) < radius);
}

/** Lève le brouillard à moins de `radius` d'une ligne (ou d'un seul point), quel que soit le réglage de l'outil. */
export function liftFogAroundLine(line: number[][], radius: number): boolean {
  const [[startX, startY]] = line,
    distance = (x: number, y: number) =>
      line.length > 1 ? distToPolyline(x, y, line) : Math.hypot(x - startX, y - startY);
  return changeFog(line, radius, (x, y) => distance(x, y) < radius, true);
}

/** Zone entourée : lève tout l'intérieur. */
export function liftFogInZone(outline: number[][]): boolean {
  return changeFog(outline, 0, (x, y) => pointInPolygon(x, y, outline));
}

/** La route visible la plus proche de ce point, si elle est sous le doigt. */
export function roadNear({ x, y }: MapPoint): MapPath | null {
  let nearest: MapPath | null = null,
    nearestDistance = ROAD_TOUCH_PIXELS / appState.viewport.s;
  for (const path of appState.currentMap.paths) {
    if (!ROAD_TYPES.includes(path.t) || !visPath(path)) continue;
    const distance = distToPolyline(x, y, path.pts);
    if (distance >= nearestDistance) continue;
    nearest = path;
    nearestDistance = distance;
  }
  return nearest;
}

/** Route : lève le brouillard tout au long, d'un bout à l'autre. */
export function liftFogAlongRoad(road: MapPath): boolean {
  const radius = fogRadius();
  return changeFog(road.pts, radius, (x, y) => distToPolyline(x, y, road.pts) < radius);
}
