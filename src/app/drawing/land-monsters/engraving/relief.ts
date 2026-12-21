/**
 * relief
 * Le relief d'un groupe de volumes et l'ombre qu'il reçoit d'une lumière venue d'en haut à gauche.
 *
 * Étapes : chaque volume est bombé d'après la distance à son bord, le plus haut gagne à chaque case ; le relief est
 * adouci ; la pente donne l'ombre, et les creux entre deux volumes sont un peu plus sombres.
 */
import { areaAround, CELL_SIZE, CellArea, measureDepths } from './outline-depth.js';
import { reliefOutline, Volume } from './volumes.js';

/** Aucune partie du corps dans cette case. */
export const NO_VOLUME = -1;

/** Direction de la lumière : part venue de la gauche, d'en haut, et de face. */
const LIGHT = { fromLeft: 0.5, fromAbove: 0.62, fromFront: 0.6 };
/** Force de la lumière : plus haut, l'ombre recule. */
const LIGHT_STRENGTH = 0.98;
/** Clarté ajoutée partout, pour que le plein milieu d'un volume reste nu. */
const AMBIENT_LIGHT = 0.12;
/** Rayon (en cases) du flou qui repère les creux entre deux volumes. */
const HOLLOW_RADIUS = 7;
/** Noirceur des creux. */
const HOLLOW_STRENGTH = 0.09;
/** Les volumes du fond sont assombris d'une partie seulement de leur réglage, pour une ombre douce. */
const BACKGROUND_DARKENING = 0.45;
/** Cases vides gardées autour du groupe : le flou des creux y déborde. */
const MARGIN = 2 * HOLLOW_RADIUS + 2;

/** Relief d'un groupe de volumes, case par case. */
export interface Relief {
  area: CellArea;
  heights: Float32Array;
  /** Ombre de 0 (pleine lumière) à 1 (ombre profonde). */
  darkness: Float32Array;
  /** Rang du volume visible dans la case, ou `NO_VOLUME`. */
  owners: Int16Array;
}

/** Calcule le relief et l'ombre d'un groupe ; `smoothing` est le rayon du flou, en cases. */
export function computeRelief(volumes: Volume[], smoothing: number): Relief {
  const area = areaAround(volumes.map(reliefOutline), MARGIN),
    count = area.columns * area.rows,
    raw = new Float32Array(count),
    owners = new Int16Array(count).fill(NO_VOLUME);
  volumes.forEach((volume, rank) => raiseVolume(volume, rank, area, raw, owners));
  const heights = blurTwice(raw, area.columns, smoothing),
    surroundings = blurTwice(raw, area.columns, HOLLOW_RADIUS),
    darkness = new Float32Array(count);
  for (let cell = 0; cell < count; cell++) {
    if (owners[cell] === NO_VOLUME) continue;
    const hollow = Math.max(0, surroundings[cell] - heights[cell]) * HOLLOW_STRENGTH,
      background = (volumes[owners[cell]].darkening || 0) * BACKGROUND_DARKENING,
      shade = 1 - lightOnSlope(heights, cell, area.columns) * LIGHT_STRENGTH - AMBIENT_LIGHT + hollow + background;
    darkness[cell] = Math.max(0, Math.min(1, shade));
  }
  return { area, heights, darkness, owners };
}

/** Ajoute un volume bombé au relief, là où il dépasse les autres. */
function raiseVolume(volume: Volume, rank: number, area: CellArea, raw: Float32Array, owners: Int16Array) {
  const depthMap = measureDepths(reliefOutline(volume)),
    radius = volume.roundness || depthMap.deepest,
    base = volume.height || 0,
    { columns, left, top } = depthMap.area;
  depthMap.depths.forEach((depth, i) => {
    if (depth < 0) return;
    const towardEdge = 1 - Math.min(1, depth / radius),
      height = base + radius * (volume.bulge ?? 1) * Math.sqrt(1 - towardEdge * towardEdge),
      row = Math.floor(i / columns) + top - area.top,
      cell = row * area.columns + (i % columns) + left - area.left;
    if (owners[cell] !== NO_VOLUME && height <= raw[cell]) return;
    raw[cell] = height;
    owners[cell] = rank;
  });
}

/** Lumière reçue par la pente du relief à cette case. */
function lightOnSlope(heights: Float32Array, cell: number, columns: number): number {
  const slopeX = (heights[cell + 1] - heights[cell - 1]) / (2 * CELL_SIZE),
    slopeY = (heights[cell + columns] - heights[cell - columns]) / (2 * CELL_SIZE),
    facing = LIGHT.fromLeft * slopeX + LIGHT.fromAbove * slopeY + LIGHT.fromFront;
  return facing / Math.sqrt(slopeX * slopeX + slopeY * slopeY + 1);
}

function blurTwice(source: Float32Array, columns: number, radius: number): Float32Array {
  return blur(blur(source, columns, radius), columns, radius);
}

/** Flou : moyenne des cases voisines, sur les lignes puis sur les colonnes. */
function blur(source: Float32Array, columns: number, radius: number): Float32Array {
  const rows = source.length / columns,
    alongRows = new Float32Array(source.length),
    blurred = new Float32Array(source.length);
  for (let row = 0; row < rows; row++) averageLine(source, alongRows, row * columns, 1, columns, radius);
  for (let column = 0; column < columns; column++) averageLine(alongRows, blurred, column, columns, rows, radius);
  return blurred;
}

/** Moyenne glissante le long d'une ligne de cases ; hors de la grille, le relief vaut 0. */
function averageLine(
  source: Float32Array,
  target: Float32Array,
  first: number,
  stride: number,
  length: number,
  radius: number,
) {
  let sum = 0;
  for (let i = 0; i < Math.min(radius, length); i++) sum += source[first + i * stride];
  for (let i = 0; i < length; i++) {
    if (i + radius < length) sum += source[first + (i + radius) * stride];
    if (i - radius - 1 >= 0) sum -= source[first + (i - radius - 1) * stride];
    target[first + i * stride] = sum / (2 * radius + 1);
  }
}

/** Rang de la case qui contient ce point, ou -1 en dehors du relief. */
export function cellAt(relief: Relief, x: number, y: number): number {
  const column = Math.round(x / CELL_SIZE) - relief.area.left,
    row = Math.round(y / CELL_SIZE) - relief.area.top;
  if (column < 0 || row < 0 || column >= relief.area.columns || row >= relief.area.rows) return -1;
  return row * relief.area.columns + column;
}

/** Rang du volume visible en ce point, ou `NO_VOLUME`. */
export function ownerAt(relief: Relief, x: number, y: number): number {
  return relief.owners[cellAt(relief, x, y)] ?? NO_VOLUME;
}

/** Ombre en ce point, de 0 à 1. */
export function darknessAt(relief: Relief, x: number, y: number): number {
  return relief.darkness[cellAt(relief, x, y)] || 0;
}

/** Hauteur du relief en ce point. */
export function heightAt(relief: Relief, x: number, y: number): number {
  return relief.heights[cellAt(relief, x, y)] || 0;
}
