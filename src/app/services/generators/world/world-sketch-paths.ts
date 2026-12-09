/**
 * world-sketch-paths
 * Génération du monde : rivières et routes « d'esquisse ».
 *
 * Elles sont retirées à la fin (étape finishWithRealRiversAndRoads) et remplacées par les rivières
 * et les routes automatiques. On les garde parce que leurs tirages au hasard font partie de la
 * suite de tirages du monde : les retirer changerait toutes les cartes déjà générées avec une graine.
 */
import { newUniqueId, round1, shuffle } from '../../../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../../../models/terrain.model.js';
import { appState } from '../../../core/state.js';
import { cellCenter } from './world-context.js';
import type { GridCell, WorldGen } from './world-context.js';

/** Une rivière d'esquisse part d'une case plus haute que ça. */
const SPRING_MIN_ELEVATION = 0.65;
/** Chance qu'une case haute soit une source (divisée par échelle²). */
const SPRING_CHANCE = 0.04;
/** Une rivière par tant de cases de référence. */
const CELLS_PER_RIVER = 1000;
/** Longueur maximale (× échelle) et minimale (× échelle) d'une rivière d'esquisse, en cases. */
const RIVER_MAX_STEPS = 160;
const RIVER_MIN_LENGTH = 6;
/** Au-delà de cette longueur (× échelle), la rivière est plus large. */
const WIDE_RIVER_LENGTH = 18;
/** Une source à moins de cette distance (pixels) d'une rivière déjà tracée est ignorée. */
const SPRING_SPACING = 48;
/** Une route fait un coude tous les tant de pixels. */
const ROAD_SEGMENT_PIXELS = 48;
/** Un village plus loin que cette part de la largeur de la carte n'a pas de chemin. */
const VILLAGE_PATH_MAX_DISTANCE = 0.45;

/** 3. Rivières d'esquisse : de chaque source, on descend la pente jusqu'à l'eau. */
export function traceSketchRivers(c: WorldGen) {
  const { width, height, scale, cells, elevation, random, paths } = c;
  const springs = [];
  for (let i = 0; i < width * height; i++)
    if (!isWater(cells[i]) && elevation[i] > SPRING_MIN_ELEVATION && random() < SPRING_CHANCE / (scale * scale))
      springs.push(i);
  shuffle(springs);
  let riverCount = 0;
  for (const spring of springs) {
    if (riverCount >= Math.round((width * height) / CELLS_PER_RIVER / (scale * scale))) break;
    const course = followSlopeToWater(c, spring);
    if (course && course.length >= RIVER_MIN_LENGTH * scale && !isNearSketchRiver(c, spring)) {
      const pts = course
        .filter((j, k) => k % scale === 0 || k === course.length - 1)
        .map((j) => {
          const [x, y] = cellCenter(j % width, (j / width) | 0);
          return [round1(x + (random() - 0.5) * 5), round1(y + (random() - 0.5) * 5)];
        });
      paths.push({ id: newUniqueId(), t: 'riviere', pts, w: course.length > WIDE_RIVER_LENGTH * scale ? 1.25 : 1 });
      riverCount++;
    }
  }
}

/** Descend la pente depuis `spring`, case par case. Renvoie les cases traversées si l'on atteint l'eau, sinon null. */
function followSlopeToWater(c: WorldGen, spring: number): number[] | null {
  const { width, height, scale, cells, elevation, random } = c;
  let i = spring;
  const seen = new Set([i]),
    course = [i];
  for (let k = 0; k < RIVER_MAX_STEPS * scale; k++) {
    const x = i % width,
      y = (i / width) | 0;
    let lowest = -1,
      lowestElevation = 1e9;
    for (const [dx, dy] of NEIGHBORS_8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const j = ny * width + nx;
      if (seen.has(j)) continue;
      const v = elevation[j] + random() * 0.012;
      if (v < lowestElevation) {
        lowestElevation = v;
        lowest = j;
      }
    }
    // l'eau ne remonte pas (à un rien près, pour franchir les petits creux)
    if (lowest < 0 || lowestElevation > elevation[i] + 0.004) return null;
    seen.add(lowest);
    course.push(lowest);
    i = lowest;
    if (isWater(cells[i])) return course;
  }
  return null;
}

/** Vrai si une rivière déjà tracée passe près de la source. */
function isNearSketchRiver(c: WorldGen, spring: number): boolean {
  const { width, paths } = c;
  const sx = ((spring % width) + 0.5) * appState.cellSize,
    sy = (((spring / width) | 0) + 0.5) * appState.cellSize;
  return paths.some((p) => p.pts.some((q) => Math.hypot(q[0] - sx, q[1] - sy) < SPRING_SPACING));
}

/** 9. Routes d'esquisse : de la capitale à chaque ville, et de chaque village à la ville la plus proche. */
export function traceSketchRoads(c: WorldGen) {
  const { capital, towns, villages, width } = c;
  if (capital) for (const town of towns.slice(1)) traceSketchRoad(c, capital, town, 'route');
  for (const village of villages) {
    let nearest = null,
      nearestDistance = 1e9;
    for (const town of towns) {
      const d = Math.hypot(town[0] - village[0], town[1] - village[1]);
      if (d < nearestDistance) {
        nearestDistance = d;
        nearest = town;
      }
    }
    if (nearest && nearestDistance < width * VILLAGE_PATH_MAX_DISTANCE) traceSketchRoad(c, village, nearest, 'chemin');
  }
}

/** Une route légèrement courbe et tremblée entre deux cases. */
function traceSketchRoad(c: WorldGen, from: GridCell, to: GridCell, type: string) {
  const { random, paths } = c;
  const [ax, ay] = cellCenter(from[0], from[1]),
    [bx, by] = cellCenter(to[0], to[1]),
    length = Math.hypot(bx - ax, by - ay) || 1,
    segments = Math.max(2, Math.round(length / ROAD_SEGMENT_PIXELS)),
    normalX = -(by - ay) / length,
    normalY = (bx - ax) / length,
    bend = (random() - 0.5) * length * 0.18,
    pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      offset = Math.sin(t * Math.PI) * bend + (i && i < segments ? (random() - 0.5) * 13 : 0);
    pts.push([round1(ax + (bx - ax) * t + normalX * offset), round1(ay + (by - ay) * t + normalY * offset)]);
  }
  paths.push({ id: newUniqueId(), t: type, pts, w: 1, auto: true });
}
