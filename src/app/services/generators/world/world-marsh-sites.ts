/**
 * world-marsh-sites
 * Génération du monde : fait naître des marais là où l'eau s'étale vraiment.
 *  1. growRiverMarshes  la plaine que le fleuve inonde : de plus en plus large vers son embouchure, ou autour de son
 *                       confluent et de son entrée dans un lac
 *  2. growPeatBog       une tourbière dans un creux du nord, loin de tout cours d'eau
 * Le bord des marais suit un bruit fixé par la graine (fractalNoise) : aucun tirage au hasard.
 */
import { fractalNoise } from '../../../core/utils/math.util.js';
import type { MapPath } from '../../../models/map.model.js';
import { isMarsh, isWater, REED_MARSH } from '../../../models/terrain.model.js';
import { isSea } from '../../rivers/river-terrain.js';
import type { WorldGen } from './world-context.js';

/** Terres basses qu'un marais peut recouvrir ; ni champs, ni relief, ni désert, ni neige. */
const FLOODABLE = 'pfstjub';
/** Nombre de fleuves (les plus larges) qui ont un marais à l'embouchure, et de confluents ou d'entrées de lac. */
const MAX_MOUTH_MARSHES = 3;
const MAX_INLAND_MARSHES = 1;
/** Longueur de fleuve inondée avant l'embouchure, et rayon du marais tout au bout, en cases de référence. */
const MOUTH_LENGTH = 7;
const MOUTH_RADIUS = 3.8;
/** Les mêmes mesures pour un confluent ou une entrée de lac. */
const INLAND_LENGTH = 4;
const INLAND_RADIUS = 3;
/** Rayon laissé en amont, en part du plus grand : plus petit, le marais finit plus en pointe. */
const UPSTREAM_RADIUS_SHARE = 0.35;
/** Rayon d'une tourbière, en cases de référence, et bande de latitudes où elle peut naître (0 au nord). */
const BOG_RADIUS = 2.7;
const BOG_LATITUDES = { north: 0.18, south: 0.52 };
/** Place libre qu'il faut autour du milieu d'une tourbière, en cases de référence. */
const BOG_CLEARING = 1.8;
/** Un marais plus petit, en cases de référence, n'est pas gardé : il se lirait comme une tache. */
const MIN_MARSH_CELLS = 7;
/** Cases de référence gardées au sec autour de chaque lieu. */
const PLACE_CLEARING = 1.2;
/** Largeur des creux du bord, en cases de référence, et leur force (part du rayon). */
const EDGE_NOISE_WIDTH = 3;
const EDGE_NOISE_STRENGTH = 1.2;
const EDGE_SEED_OFFSET = 83;

/** Un point du sol inondé (en cases) et son rayon. */
interface FloodPoint {
  x: number;
  y: number;
  radius: number;
}

/** 1. Marais du bas des fleuves, retirés avec le fleuve si on régénère les rivières. */
export function growRiverMarshes(c: WorldGen) {
  const rivers = c.worldMap.paths
    .filter((path) => path.auto === 'river' && path.t === 'riviere')
    .sort((first, second) => widthAtEnd(second) - widthAtEnd(first));
  const reachesSea = (river: MapPath) => Boolean(river.into) && isSea(river.into);
  growAlong(c, rivers.filter(reachesSea), MAX_MOUTH_MARSHES, MOUTH_LENGTH, MOUTH_RADIUS);
  growAlong(
    c,
    rivers.filter((river) => !reachesSea(river)),
    MAX_INLAND_MARSHES,
    INLAND_LENGTH,
    INLAND_RADIUS,
  );
}

const widthAtEnd = (river: MapPath) => river.wd?.[river.wd.length - 1] ?? river.w ?? 1;

/** Inonde le bas des premiers fleuves de la liste où il y a la place, `count` au plus. */
function growAlong(c: WorldGen, rivers: MapPath[], count: number, length: number, radius: number) {
  let grown = 0;
  for (const river of rivers) {
    if (grown >= count) return;
    const drowned = floodCells(c, floodPointsOf(c, river, length, radius));
    if (!drowned.length) continue;
    river.marsh = [...(river.marsh ?? []), ...drowned];
    grown++;
  }
}

/** Points du bas du fleuve, de l'embouchure vers l'amont, avec un rayon qui diminue. */
function floodPointsOf({ cells, width, cellSize, scale }: WorldGen, river: MapPath, length: number, radius: number) {
  const points: FloodPoint[] = [];
  let distance = 0,
    previous: number[] | null = null;
  for (const [pixelX, pixelY] of [...river.pts].reverse()) {
    const x = pixelX / cellSize,
      y = pixelY / cellSize;
    // le tracé finit dans l'eau : on compte à partir du rivage
    if (!previous && isWater(cells[Math.floor(y) * width + Math.floor(x)])) continue;
    if (previous) distance += Math.hypot(x - previous[0], y - previous[1]) / scale;
    if (distance > length) break;
    previous = [x, y];
    points.push({ x, y, radius: radius * scale * (1 - (1 - UPSTREAM_RADIUS_SHARE) * (distance / length)) });
  }
  return points;
}

/** Change en marais les terres basses autour des points ; renvoie les cases changées et leur ancien terrain. */
function floodCells(c: WorldGen, points: FloodPoint[]): [number, string][] {
  const { cells, width, height, scale, seed } = c,
    drowned = new Map<number, string>();
  for (const { x, y, radius } of points) {
    const reach = Math.ceil(radius * (1 + EDGE_NOISE_STRENGTH / 2));
    for (let row = Math.max(0, Math.floor(y - reach)); row <= Math.min(height - 1, y + reach); row++)
      for (let column = Math.max(0, Math.floor(x - reach)); column <= Math.min(width - 1, x + reach); column++) {
        const index = row * width + column,
          step = EDGE_NOISE_WIDTH * scale,
          noise = fractalNoise(column / step, row / step, seed + EDGE_SEED_OFFSET) - 0.5;
        if (Math.hypot(column + 0.5 - x, row + 0.5 - y) > radius * (1 + noise * EDGE_NOISE_STRENGTH)) continue;
        if (FLOODABLE.includes(cells[index]) && !isNearPlace(c, column, row)) drowned.set(index, cells[index]);
      }
  }
  const marsh = largestPatch(drowned, width);
  if (marsh.length < MIN_MARSH_CELLS * scale * scale) return [];
  for (const [index] of marsh) cells[index] = REED_MARSH;
  return marsh;
}

/** Le plus grand morceau d'un seul tenant : sans ça, des miettes de marais restent entre les champs et les collines. */
function largestPatch(drowned: Map<number, string>, width: number): [number, string][] {
  let largest: number[] = [];
  const visited = new Set<number>();
  for (const start of drowned.keys()) {
    if (visited.has(start)) continue;
    visited.add(start);
    const patch = [start];
    for (const index of patch)
      for (const next of neighborsOf(index, width))
        if (drowned.has(next) && !visited.has(next)) {
          visited.add(next);
          patch.push(next);
        }
    if (patch.length > largest.length) largest = patch;
  }
  return largest.map((index) => [index, drowned.get(index)]);
}

/** Cases voisines par un côté, sans passer d'un bord de la carte à l'autre. */
export function neighborsOf(index: number, width: number): number[] {
  const neighbors = [index - width, index + width];
  if (index % width > 0) neighbors.push(index - 1);
  if (index % width < width - 1) neighbors.push(index + 1);
  return neighbors;
}

function isNearPlace({ worldMap, cellSize, scale }: WorldGen, column: number, row: number): boolean {
  const clearing = PLACE_CLEARING * scale * cellSize;
  return worldMap.objs.some(
    (item) => Math.hypot(item.x - (column + 0.5) * cellSize, item.y - (row + 0.5) * cellSize) < clearing,
  );
}

/** 2. Une tourbière dans la plus grande terre basse libre du nord, loin des rivières, des côtes et des reliefs. */
export function growPeatBog(c: WorldGen) {
  const { cells, width, height, scale } = c,
    isBlocked = cells.map((terrain) => !FLOODABLE.includes(terrain));
  for (const index of listRiverCells(c)) isBlocked[index] = true;
  let best = { room: BOG_CLEARING * scale, x: -1, y: -1 };
  for (let y = Math.floor(BOG_LATITUDES.north * height); y < BOG_LATITUDES.south * height; y++)
    for (let x = 0; x < width; x++) {
      const room = roomAround(isBlocked, width, x, y, BOG_RADIUS * 2 * scale);
      if (room > best.room) best = { room, x, y };
    }
  if (best.x < 0) return;
  floodCells(c, [{ x: best.x + 0.5, y: best.y + 0.5, radius: BOG_RADIUS * scale }]);
}

/** Cases que traverse le milieu d'une rivière. */
export function listRiverCells({ worldMap, width, cellSize }: WorldGen): Set<number> {
  const riverCells = new Set<number>();
  for (const { t: type, pts: points } of worldMap.paths) {
    if (type !== 'riviere') continue;
    for (let i = 1; i < points.length; i++) {
      const [startX, startY] = points[i - 1],
        [endX, endY] = points[i],
        steps = Math.max(1, Math.ceil((2 * Math.hypot(endX - startX, endY - startY)) / cellSize));
      for (let step = 0; step <= steps; step++) {
        const x = startX + ((endX - startX) * step) / steps,
          y = startY + ((endY - startY) * step) / steps;
        riverCells.add(Math.floor(y / cellSize) * width + Math.floor(x / cellSize));
      }
    }
  }
  return riverCells;
}

/** Distance (en carré) de la case à la première case prise, cherchée jusqu'à `limit`. */
function roomAround(isBlocked: boolean[], width: number, x: number, y: number, limit: number): number {
  for (let ring = 0; ring < limit; ring++)
    for (let step = -ring; step <= ring; step++)
      for (const [column, row] of [
        [x + step, y - ring],
        [x + step, y + ring],
        [x - ring, y + step],
        [x + ring, y + step],
      ])
        if (column < 0 || column >= width || (isBlocked[row * width + column] ?? true)) return ring;
  return limit;
}

/** Le terrain est-il une terre basse où un marais asséché peut redevenir ce qui l'entoure ? */
export const isLowland = (terrain: string) => FLOODABLE.includes(terrain) && terrain !== 'b' && !isMarsh(terrain);
