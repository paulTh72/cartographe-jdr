/**
 * city-surroundings
 * Ce que la génération automatique lit sur un plan de ville existant : la distance à l'eau et au ravin,
 * le centre de la ville, et l'étendue de son enceinte.
 */
import { TAU } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { densify, distToPolyline } from '../../core/utils/math.util.js';
import { WALL_PATHS } from '../../models/city-automation.model.js';
import { RAVINE } from '../../models/city-relief.model.js';
import type { MapData, MapPath } from '../../models/map.model.js';
import { isSquarePaving } from '../../models/terrain.model.js';
import { nearestOnLine } from '../city-relief/relief-geometry.js';

/** Lettre enregistrée de l'eau (voir CITY_TERRAINS). */
const WATER = 'e';
/** Demi-largeur d'une rivière d'épaisseur 1, en unités de dessin. */
const RIVER_HALF_WIDTH = 16;
/** Distance « très loin de l'eau » d'une carte sans eau. */
const FAR_FROM_WATER = 1e9;
/** L'enceinte est relue dans ce nombre de directions autour du centre. */
const WALL_DIRECTIONS = 72;
/** Écart entre deux endroits essayés comme centre de la ville, en cases. */
const CENTER_SEARCH_STEP = 2;
/** Poids de l'éloignement du milieu de la carte, face à la distance à l'eau, dans le choix du centre. */
const OFF_CENTER_PENALTY = 0.35;

/** Distance (en unités de dessin) de chaque point de la carte aux cases d'eau : négative dans l'eau. */
export function readLakeDistance(cityMap: MapData): (x: number, y: number) => number {
  const { cells, w, h } = cityMap,
    { cellSize } = appState;
  if (!cells.includes(WATER)) return () => FAR_FROM_WATER;
  const toWater = distancesToCells(cells, w, h, (soil) => soil === WATER),
    toLand = distancesToCells(cells, w, h, (soil) => soil !== WATER);
  return (x, y) => {
    const column = Math.max(0, Math.min(w - 1, Math.floor(x / cellSize))),
      row = Math.max(0, Math.min(h - 1, Math.floor(y / cellSize))),
      cell = row * w + column;
    // du centre de la case au bord de l'eau : une demi-case de moins que de centre à centre
    return cells[cell] === WATER ? -(toLand[cell] - 0.5) * cellSize : (toWater[cell] - 0.5) * cellSize;
  };
}

/** Distance (en cases) de chaque case à la plus proche case choisie : un aller et un retour sur la carte. */
export function distancesToCells(cells: string[], width: number, height: number, isTarget: (soil: string) => boolean) {
  const distances: number[] = cells.map((soil) => (isTarget(soil) ? 0 : FAR_FROM_WATER));
  const relax = (column: number, row: number, steps: number[][]) => {
    for (const [dx, dy] of steps) {
      const x = column + dx,
        y = row + dy;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const cell = row * width + column;
      distances[cell] = Math.min(distances[cell], distances[y * width + x] + Math.hypot(dx, dy));
    }
  };
  const before = [
      [-1, 0],
      [0, -1],
      [-1, -1],
      [1, -1],
    ],
    after = before.map(([dx, dy]) => [-dx, -dy]);
  for (let row = 0; row < height; row++) for (let column = 0; column < width; column++) relax(column, row, before);
  for (let row = height - 1; row >= 0; row--)
    for (let column = width - 1; column >= 0; column--) relax(column, row, after);
  return distances;
}

/** Distance au premier obstacle où l'on ne bâtit pas : cases d'eau, rivières tracées et ravin. */
export function readShoreDistance(cityMap: MapData, lakeDistance: (x: number, y: number) => number) {
  const rivers = cityMap.paths.filter((path) => path.t === 'riviere'),
    ravine = cityMap.cityRelief?.kind === RAVINE ? cityMap.cityRelief : null;
  return (x: number, y: number) =>
    Math.min(
      lakeDistance(x, y),
      ...rivers.map((river) => distToPolyline(x, y, river.pts) - RIVER_HALF_WIDTH * (river.w || 1)),
      ravine ? nearestOnLine(ravine.line, x, y).distance - ravine.size / 2 : FAR_FROM_WATER,
    );
}

/** La grande place (celle du centre de la ville s'il est connu, sinon la plus grande) : son rectangle, ou null. */
export function findMainPlaza(cityMap: MapData) {
  const { cells, w, cityCenter } = cityMap,
    { cellSize } = appState,
    areas = findPavedAreas(cells, w, isSquarePaving).sort((a, b) => b.length - a.length),
    centerCell = cityCenter && Math.floor(cityCenter[1] / cellSize) * w + Math.floor(cityCenter[0] / cellSize),
    mainArea = cityCenter ? areas.find((area) => area.includes(centerCell)) : areas[0];
  if (!mainArea) return null;
  const columns = mainArea.map((cell) => cell % w),
    rows = mainArea.map((cell) => Math.floor(cell / w));
  return {
    x0: Math.min(...columns) * cellSize,
    y0: Math.min(...rows) * cellSize,
    x1: (Math.max(...columns) + 1) * cellSize,
    y1: (Math.max(...rows) + 1) * cellSize,
  };
}

/** Les groupes de cases voisines qui remplissent la condition (les cases de chaque place). */
export function findPavedAreas(cells: string[], width: number, isPaved: (soil: string) => boolean): number[][] {
  const seen = new Set<number>(),
    areas: number[][] = [];
  cells.forEach((soil, start) => {
    if (seen.has(start) || !isPaved(soil)) return;
    const area = [start];
    seen.add(start);
    for (let i = 0; i < area.length; i++) {
      const cell = area[i],
        column = cell % width,
        neighbors = [
          cell - width,
          cell + width,
          ...(column ? [cell - 1] : []),
          ...(column < width - 1 ? [cell + 1] : []),
        ];
      for (const neighbor of neighbors)
        if (!seen.has(neighbor) && cells[neighbor] !== undefined && isPaved(cells[neighbor])) {
          seen.add(neighbor);
          area.push(neighbor);
        }
    }
    areas.push(area);
  });
  return areas;
}

/** Le centre de la ville : celui retenu par la génération, sinon sa grande place, son enceinte, ou le meilleur endroit au sec. */
export function findCityCenter(cityMap: MapData, radius: number, shoreDistance: (x: number, y: number) => number) {
  const { cityCenter } = cityMap;
  // un centre retenu ne vaut plus rien si l'on a depuis peint un lac dessus
  if (cityCenter && shoreDistance(cityCenter[0], cityCenter[1]) > 0) return cityCenter;
  const plaza = findMainPlaza(cityMap);
  if (plaza) return [(plaza.x0 + plaza.x1) / 2, (plaza.y0 + plaza.y1) / 2];
  const wallPoints = cityMap.paths.filter((path) => WALL_PATHS.includes(path.t)).flatMap((path) => path.pts);
  if (wallPoints.length) return middleOf(wallPoints);
  return findBestLand(cityMap, radius, shoreDistance);
}

/** Le milieu du rectangle qui entoure ces points. */
function middleOf(points: number[][]): number[] {
  const along = (axis: number) => points.map((point) => point[axis]);
  return [0, 1].map((axis) => (Math.min(...along(axis)) + Math.max(...along(axis))) / 2);
}

/** L'endroit de la carte loin de l'eau, sans trop s'écarter du milieu. */
function findBestLand(cityMap: MapData, radius: number, shoreDistance: (x: number, y: number) => number): number[] {
  const { cellSize } = appState,
    middleX = (cityMap.w * cellSize) / 2,
    middleY = (cityMap.h * cellSize) / 2;
  let best = [middleX, middleY],
    bestScore = -Infinity;
  for (let row = 0; row < cityMap.h; row += CENTER_SEARCH_STEP)
    for (let column = 0; column < cityMap.w; column += CENTER_SEARCH_STEP) {
      const x = (column + 0.5) * cellSize,
        y = (row + 0.5) * cellSize,
        score = Math.min(radius, shoreDistance(x, y)) - Math.hypot(x - middleX, y - middleY) * OFF_CENTER_PENALTY;
      if (score > bestScore) [best, bestScore] = [[x, y], score];
    }
  return best;
}

/** Rayon de l'enceinte tracée dans chaque direction, sans tenir compte de ses brèches ; null si elle est trop courte. */
export function readWallRadius(walls: MapPath[], [centerX, centerY]: number[]): ((angle: number) => number) | null {
  const radii: number[] = Array(WALL_DIRECTIONS).fill(0),
    directionOf = (angle: number) =>
      ((((angle / TAU) * WALL_DIRECTIONS) % WALL_DIRECTIONS) + WALL_DIRECTIONS) % WALL_DIRECTIONS;
  for (const [x, y] of walls.flatMap((wall) => densify(wall.pts, 4))) {
    const direction = Math.floor(directionOf(Math.atan2(y - centerY, x - centerX)));
    radii[direction] = Math.max(radii[direction], Math.hypot(x - centerX, y - centerY));
  }
  const known = radii.map((radius, direction) => ({ radius, direction })).filter(({ radius }) => radius > 0);
  if (known.length < WALL_DIRECTIONS / 4) return null;
  return (angle) => {
    const direction = directionOf(angle) - 0.5,
      ahead = (from: number, to: number) => (((to - from) % WALL_DIRECTIONS) + WALL_DIRECTIONS) % WALL_DIRECTIONS,
      next = known.reduce((a, b) => (ahead(direction, b.direction) < ahead(direction, a.direction) ? b : a)),
      previous = known.reduce((a, b) => (ahead(b.direction, direction) < ahead(a.direction, direction) ? b : a)),
      gap = ahead(previous.direction, direction) + ahead(direction, next.direction) || 1;
    return previous.radius + ((next.radius - previous.radius) * ahead(previous.direction, direction)) / gap;
  };
}
