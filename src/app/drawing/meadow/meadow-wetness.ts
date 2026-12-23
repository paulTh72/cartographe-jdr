/**
 * meadow-wetness
 * Humidité apparente des prairies (style DnD peint), de 0 (sec, ocre) à 1 (verdoyant).
 * Étapes :
 *   1. distance de chaque case à l'eau (mer, lacs, marais et rivières tracées) et aux bois ;
 *   2. relief alentour (collines et montagnes proches, lissées) : les hautes terres sèchent ;
 *   3. deux bruits fixes, un large et un plus fin, pour que les nuances ne suivent pas des cercles.
 * Tout vient de la carte et de bruits fixes : une même carte se peint toujours pareil.
 */
import { appState } from '../../core/state.js';
import { fractalNoise } from '../../core/utils/math.util.js';
import { SINGLE_SPECIES_FORESTS, TERRAIN_HEIGHT, isMarsh, isWater } from '../../models/terrain.model.js';

/** Bois qui gardent un peu d'humidité autour d'eux. */
const WOODS = 'fjt' + SINGLE_SPECIES_FORESTS.join('');
/** Humidité d'une prairie loin de tout, avant le relief et le bruit. */
const BASE_WETNESS = 0.34;
/** Gain d'humidité au bord de l'eau ; il s'éteint à WATER_REACH cases (à la taille de case de base). */
const WATER_WETNESS = 0.6;
const WATER_REACH = 5;
/** Gain au bord des bois, et sa portée. */
const WOODS_WETNESS = 0.2;
const WOODS_REACH = 4;
/** Perte d'humidité sur les hautes terres, et la hauteur moyenne alentour où elle est complète. */
const UPLAND_DRYNESS = 0.55;
const FULL_UPLAND_HEIGHT = 2.5;
/** Rayons des deux lissages du relief, en cases. */
const UPLAND_BLUR_RADII = [3, 2];
/** Taille (en cases) et force des deux bruits : grandes nappes, puis taches plus fines. */
const WIDE_NOISE = { size: 12, strength: 0.6, seed: 404, shift: 0 };
const FINE_NOISE = { size: 4, strength: 0.35, seed: 405, shift: 9 };

/** Humidité de chaque case de la carte (les cases qui ne sont pas des prairies ont aussi une valeur). */
export function meadowWetness() {
  const width = appState.currentMap.w,
    height = appState.currentMap.h,
    cells = appState.currentMap.cells,
    // les distances sont pensées pour des cases de 16 : on les allonge sur les cartes plus fines
    cellsPerUnit = Math.max(1, Math.round(16 / appState.cellSize)),
    waterDistance = distanceFromSources((i) => isWater(cells[i]) || isMarsh(cells[i]), riverCells()),
    woodsDistance = distanceFromSources((i) => WOODS.includes(cells[i])),
    upland = uplandHeight(cellsPerUnit),
    noise = meadowNoise(width, height, cellsPerUnit),
    wetness = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const nearWater = closeness(waterDistance[i], WATER_REACH * cellsPerUnit),
      nearWoods = closeness(woodsDistance[i], WOODS_REACH * cellsPerUnit),
      highland = Math.min(1, upland[i] / FULL_UPLAND_HEIGHT);
    const value =
      BASE_WETNESS + nearWater * WATER_WETNESS + nearWoods * WOODS_WETNESS - highland * UPLAND_DRYNESS + noise[i];
    wetness[i] = Math.max(0, Math.min(1, value));
  }
  return wetness;
}

/** 1 sur la source, 0 à partir de la portée (et quand il n'y a aucune source). */
function closeness(distance: number, reach: number) {
  return distance < 0 ? 0 : Math.max(0, 1 - distance / reach);
}

let knownNoise: { key: string; values: Float64Array } | null = null;

/** Les deux bruits ajoutés, pour chaque case : ils ne dépendent que de la taille de la carte, on les garde. */
function meadowNoise(width: number, height: number, cellsPerUnit: number): Float64Array {
  const key = [width, height, cellsPerUnit].join();
  if (knownNoise?.key === key) return knownNoise.values;
  const values = new Float64Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      values[y * width + x] = noiseAt(x, y, WIDE_NOISE, cellsPerUnit) + noiseAt(x, y, FINE_NOISE, cellsPerUnit);
  knownNoise = { key, values };
  return values;
}

/** Bruit fixe centré sur 0, à l'échelle de la carte. */
function noiseAt(x: number, y: number, noise: typeof WIDE_NOISE, cellsPerUnit: number) {
  const size = noise.size * cellsPerUnit;
  return (fractalNoise(x / size + noise.shift, y / size, noise.seed) - 0.5) * noise.strength;
}

/** Pas du parcours d'une rivière, en fraction de case : assez fin pour ne sauter aucune case. */
const RIVER_SAMPLING_STEP = 0.5;

/** Marque les cases traversées par une rivière tracée (les rivières ne sont pas des cases d'eau). */
function riverCells() {
  const width = appState.currentMap.w,
    height = appState.currentMap.h,
    size = appState.cellSize,
    marked = new Uint8Array(width * height);
  for (const path of appState.currentMap.paths || []) {
    if (path.t !== 'riviere') continue;
    for (let k = 1; k < path.pts.length; k++) {
      const [startX, startY] = path.pts[k - 1],
        [endX, endY] = path.pts[k],
        steps = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / (size * RIVER_SAMPLING_STEP)));
      for (let step = 0; step <= steps; step++) {
        const x = Math.floor((startX + ((endX - startX) * step) / steps) / size),
          y = Math.floor((startY + ((endY - startY) * step) / steps) / size);
        if (x >= 0 && y >= 0 && x < width && y < height) marked[y * width + x] = 1;
      }
    }
  }
  return marked;
}

/** Distance en cases (pas à pas, sans diagonale) à la source la plus proche ; -1 s'il n'y en a aucune. */
function distanceFromSources(isSource: (index: number) => boolean, extraSources?: Uint8Array) {
  const width = appState.currentMap.w,
    height = appState.currentMap.h,
    distance = new Int16Array(width * height).fill(-1),
    queue: number[] = [];
  for (let i = 0; i < width * height; i++)
    if (isSource(i) || (extraSources && extraSources[i])) {
      distance[i] = 0;
      queue.push(i);
    }
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head],
      x = index % width,
      y = (index / width) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nextX = x + dx,
        nextY = y + dy,
        next = nextY * width + nextX;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height || distance[next] >= 0) continue;
      distance[next] = distance[index] + 1;
      queue.push(next);
    }
  }
  return distance;
}

/** Hauteur moyenne du terrain alentour (collines 3, montagnes 7…), lissée deux fois. */
function uplandHeight(cellsPerUnit: number) {
  const width = appState.currentMap.w,
    height = appState.currentMap.h,
    heights = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) heights[i] = TERRAIN_HEIGHT[appState.currentMap.cells[i]] || 0;
  return UPLAND_BLUR_RADII.reduce((field, radius) => boxBlur(field, width, height, radius * cellsPerUnit), heights);
}

/** Moyenne sur un carré de côté 2 × rayon + 1, en deux passes (lignes puis colonnes). */
function boxBlur(field: Float32Array, width: number, height: number, radius: number) {
  const rows = blurAlong(field, width, height, radius, 1, 0);
  return blurAlong(rows, width, height, radius, 0, 1);
}

/** Moyenne glissante le long d'une direction (dx, dy), en coupant au bord de la carte. */
function blurAlong(field: Float32Array, width: number, height: number, radius: number, dx: number, dy: number) {
  const out = new Float32Array(width * height),
    lineCount = dx ? height : width,
    lineLength = dx ? width : height;
  for (let line = 0; line < lineCount; line++) {
    const indexAt = (position: number) => (dx ? line * width + position : position * width + line);
    let sum = 0;
    for (let position = 0; position < Math.min(radius, lineLength); position++) sum += field[indexAt(position)];
    for (let position = 0; position < lineLength; position++) {
      // la fenêtre avance d'une case : elle prend la case qui entre et rend celle qui sort
      if (position + radius < lineLength) sum += field[indexAt(position + radius)];
      if (position - radius - 1 >= 0) sum -= field[indexAt(position - radius - 1)];
      const count = Math.min(lineLength - 1, position + radius) - Math.max(0, position - radius) + 1;
      out[indexAt(position)] = sum / count;
    }
  }
  return out;
}
