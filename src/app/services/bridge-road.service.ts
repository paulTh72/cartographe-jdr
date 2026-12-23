/**
 * bridge-road.service
 * La route ou le sentier qui passe sur un pont de la carte du monde, et où tombent ses pointillés sur le tablier :
 * ils y continuent ceux de la route, sans décalage.
 */
import { ROAD_MARKS, type RoadType } from '../drawing/road-marks.js';
import { smoothPts } from '../drawing/paths.drawing.js';
import type { MapItem, MapPath } from '../models/map.model.js';
import { nearestSegment } from './bridge-fitting.service.js';

/** Une route passe sur le pont si elle est à moins de cette distance de son milieu, et à peu près dans son axe. */
const ON_BRIDGE_DISTANCE = 4;
const SMALLEST_ALIGNMENT = 0.8;

/** La route d'un pont : son type, son épaisseur, et le début d'un pointillé, compté depuis le milieu du pont. */
export interface BridgeRoad {
  type: RoadType;
  scale: number;
  dashStart: number;
}

/** La route qui passe sur le pont, ou à défaut le sentier ; null s'il n'y en a pas. */
export function roadOnBridge(bridge: Partial<MapItem>): BridgeRoad | null {
  if (bridge.x === undefined || bridge.y === undefined) return null;
  for (const type of ['route', 'chemin'] as RoadType[]) {
    const hit = nearestSegment(bridge.x, bridge.y, [type]);
    if (!hit || hit.distance > ON_BRIDGE_DISTANCE) continue;
    const alignment = Math.cos(hit.angle - (bridge.r || 0));
    if (Math.abs(alignment) < SMALLEST_ALIGNMENT) continue;
    const scale = hit.path.w || 1;
    return { type, scale, dashStart: dashStartOnBridge(bridge, hit.path, type, scale, alignment > 0) };
  }
  return null;
}

/** Début d'un pointillé sur le pont ; `sameWay` : la route est tracée dans le sens du pont. */
function dashStartOnBridge(bridge: Partial<MapItem>, path: MapPath, type: RoadType, scale: number, sameWay: boolean) {
  const { dash, gap } = ROAD_MARKS[type],
    period = (dash + gap) * scale,
    travelled = lengthAlongPath(path, bridge.x, bridge.y),
    start = sameWay ? -travelled : travelled - dash * scale;
  return ((start % period) + period) % period;
}

/** Longueur du tracé, tel qu'il est dessiné, de son début jusqu'au point le plus proche de (x, y). */
function lengthAlongPath(path: MapPath, x: number, y: number): number {
  const points = smoothPts(path.pts);
  let travelled = 0,
    nearestDistance = Infinity,
    lengthAtNearest = 0;
  for (let index = 1; index < points.length; index++) {
    const [startX, startY] = points[index - 1],
      dx = points[index][0] - startX,
      dy = points[index][1] - startY,
      length = Math.hypot(dx, dy),
      along = Math.max(0, Math.min(1, ((x - startX) * dx + (y - startY) * dy) / (length * length || 1))),
      distance = Math.hypot(x - startX - dx * along, y - startY - dy * along);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      lengthAtNearest = travelled + length * along;
    }
    travelled += length;
  }
  return lengthAtNearest;
}
