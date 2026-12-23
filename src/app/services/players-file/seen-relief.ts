/**
 * seen-relief
 * Le relief d'un plan de ville que gardent les joueurs : une falaise ou un ravin s'arrête sous le bord du brouillard.
 */
import { CLIFF, type CityRelief, HILL, SLOPE } from '../../models/city-relief.model.js';
import type { MapData } from '../../models/map.model.js';
import { cliffLowSide } from '../city-relief/relief-geometry.js';
import type { FogSight } from './fog-sight.js';

/** Une colline s'efface à cette distance de son sommet, en part de son rayon. */
const HILL_REACH = 2;

/** Voit-on un bout du disque de centre (centerX, centerY) ? */
function isDiscSeen(map: MapData, sight: FogSight, [centerX, centerY]: number[], radius: number): boolean {
  for (let y = map.cs / 2; y < map.h * map.cs; y += map.cs)
    for (let x = map.cs / 2; x < map.w * map.cs; x += map.cs)
      if (Math.hypot(x - centerX, y - centerY) < radius && sight.isSeen(x, y)) return true;
  return false;
}

/** Un point du côté bas de la falaise, tout près de sa crête : celui de la carte peut être loin sous le brouillard. */
function lowPointNear(line: number[][], lowSide: number): number[] {
  const middle = Math.floor((line.length - 2) / 2),
    [startX, startY] = line[middle],
    dx = line[middle + 1][0] - startX,
    dy = line[middle + 1][1] - startY,
    length = Math.hypot(dx, dy) || 1;
  return [startX + dx / 2 - (dy / length) * lowSide, startY + dy / 2 + (dx / length) * lowSide];
}

/** Le relief sans ce que cache le brouillard ; `undefined` si on n'en voit rien. */
export function keepSeenRelief(map: MapData, sight: FogSight): CityRelief | undefined {
  const { cityRelief: relief } = map;
  if (!relief || !map.fog) return relief;
  if (relief.kind === HILL)
    return isDiscSeen(map, sight, relief.line[0], relief.size * HILL_REACH) ? relief : undefined;
  // une pente couvre toute la ville : sa direction se lit partout
  if (relief.kind === SLOPE) return relief;
  const isPointSeen = relief.line.map((point) => isDiscSeen(map, sight, point, relief.size + map.cs)),
    line = relief.line.filter((_, i) => isPointSeen[i - 1] || isPointSeen[i] || isPointSeen[i + 1]);
  if (line.length < 2) return undefined;
  const { kind, size } = relief;
  return { kind, size, line, ...(kind === CLIFF ? { low: lowPointNear(line, cliffLowSide(relief)) } : {}) };
}
