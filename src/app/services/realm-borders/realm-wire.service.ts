/**
 * realm-wire.service
 * Le « fil de fer » : on pose des points autour d'un territoire, le fil les relie en suivant fleuves, crêtes et
 * frontières voisines, et le territoire se remplit quand on ferme le tour. La mer entourée est ignorée.
 */
import { appState } from '../../core/state.js';
import { pointInPolygon } from '../../core/utils/math.util.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { currentBorderGraph } from './border-graph.service.js';
import { naturalPath, snappedNode } from './natural-path.service.js';
import { currentRealmGrid, isLandAt, nodePoint } from './realm-lattice.js';

/** Il faut au moins ce nombre de points pour entourer un territoire. */
export const MIN_WIRE_POINTS = 3;

/** Le fil en cours : ses points, et la suite de nœuds qui relie chacun au suivant. */
export interface RealmWire {
  mapId: string;
  points: number[];
  segments: number[][];
}

let wire: RealmWire | null = null;

/** Le fil en cours sur la carte ouverte, ou null. */
export function currentWire(): RealmWire | null {
  return wire && wire.mapId === appState.currentMap.id ? wire : null;
}

/** Abandonne le fil en cours. */
export function dropWire() {
  wire = null;
}

/** Le nœud où un point posé en `point` s'accroche. */
const wireNodeAt = (point: MapPoint, snapRadius: number): number =>
  snappedNode(currentRealmGrid(), point.x, point.y, snapRadius, currentBorderGraph().edges);

const wireSegment = (start: number, end: number): number[] =>
  naturalPath(currentRealmGrid(), start, end, currentBorderGraph().edges);

/** Pose un point au bout du fil (et commence le fil si besoin). */
export function addWirePoint(point: MapPoint, snapRadius: number) {
  const node = wireNodeAt(point, snapRadius);
  if (!currentWire()) wire = { mapId: appState.currentMap.id, points: [], segments: [] };
  const last = wire.points[wire.points.length - 1];
  if (node === last) return;
  if (last !== undefined) wire.segments.push(wireSegment(last, node));
  wire.points.push(node);
}

/** Retire le dernier point ; le fil disparaît avec son premier point. */
export function removeLastWirePoint() {
  const current = currentWire();
  if (!current) return;
  current.points.pop();
  current.segments.pop();
  if (!current.points.length) dropWire();
}

/** Index du point du fil sous le doigt, ou -1. */
export function wirePointAt(point: MapPoint, radius: number): number {
  const current = currentWire();
  if (!current) return -1;
  const grid = currentRealmGrid();
  let best = -1,
    bestDistance = radius;
  current.points.forEach((node, index) => {
    const [x, y] = nodePoint(grid, node),
      distance = Math.hypot(x - point.x, y - point.y);
    if (distance >= bestDistance) return;
    bestDistance = distance;
    best = index;
  });
  return best;
}

/** Déplace un point du fil ; les deux segments qui le touchent suivent. */
export function moveWirePoint(index: number, point: MapPoint, snapRadius: number) {
  const current = currentWire(),
    node = wireNodeAt(point, snapRadius);
  if (!current || current.points[index] === node) return;
  current.points[index] = node;
  if (index > 0) current.segments[index - 1] = wireSegment(current.points[index - 1], node);
  if (index < current.points.length - 1) current.segments[index] = wireSegment(node, current.points[index + 1]);
}

/** Le bout de fil élastique, du dernier point posé jusqu'à la souris. */
export function wirePreview(point: MapPoint, snapRadius: number): number[] {
  const current = currentWire();
  return current ? wireSegment(current.points[current.points.length - 1], wireNodeAt(point, snapRadius)) : [];
}

/** Ferme le tour et donne les terres entourées au royaume `code`. Renvoie false si aucune case n'a changé. */
export function fillWire(code: string): boolean {
  const current = currentWire();
  if (!current || current.points.length < MIN_WIRE_POINTS) return false;
  const grid = currentRealmGrid(),
    closing = wireSegment(current.points[current.points.length - 1], current.points[0]),
    outline = [...current.segments, closing].flat().map((node) => nodePoint(grid, node));
  let changed = false;
  for (let y = 0; y < grid.height; y++)
    for (let x = 0; x < grid.width; x++) {
      const cell = y * grid.width + x;
      if (grid.realm[cell] === code || !isLandAt(grid, x, y)) continue;
      if (!pointInPolygon((x + 0.5) * grid.cellSize, (y + 0.5) * grid.cellSize, outline)) continue;
      grid.realm[cell] = code;
      changed = true;
    }
  dropWire();
  return changed;
}
