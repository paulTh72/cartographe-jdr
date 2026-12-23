/**
 * unknown-depth
 * À quelle distance du bord des terres inconnues se trouve un point : positive dans l'inconnu, négative dans le connu,
 * en unités de carte. Tous les dessins du bord (fondu, déchirure, nuages, pointillé) partent de cette profondeur.
 */
import { valueNoise } from '../../core/utils/math.util.js';
import type { FieldGrid } from '../../drawing/marshes/level-contours.js';
import type { MapData } from '../../models/map.model.js';
import { UNKNOWN_LAND } from '../../models/terrain.model.js';

/** Cases ajoutées tout autour : l'inconnu continue hors de la carte, son bord ne longe pas celui de la feuille. */
const PADDING_CELLS = 5;
/** Une case peinte reste couverte, même seule : sa profondeur, en part d'une case, ne descend pas plus bas. */
const MIN_PAINTED_DEPTH = 0.35;
/** Ondulation du bord, pour qu'il ne suive pas les cases : sa taille, et de combien elle le déplace (unités de carte). */
const WOBBLE_SIZE = 30;
const WOBBLE_REACH = 7;
const SEED_WOBBLE = 911;
/** Distance entre deux cases voisines par un coin, en cases. */
const DIAGONAL = Math.SQRT2;

/** La profondeur en tout point, et la grille d'où elle vient (pour en tirer des lignes de niveau). */
export interface UnknownDepth {
  values: Float32Array;
  grid: FieldGrid;
  at: (x: number, y: number) => number;
}

/** Distance de chaque case à la plus proche où `isSource` est vrai, en cases (balayage aller puis retour). */
function distanceTo(isSource: Uint8Array, wanted: number, columns: number): Float32Array {
  const distances = Float32Array.from(isSource, (source) => (source === wanted ? 0 : 1e4)),
    rows = distances.length / columns;
  const relax = (index: number, column: number, row: number, step: number) => {
    const look = (dx: number, dy: number, cost: number) => {
      if (column + dx < 0 || column + dx >= columns || row + dy < 0 || row + dy >= rows) return;
      distances[index] = Math.min(distances[index], distances[index + dy * columns + dx] + cost);
    };
    look(-step, 0, 1);
    look(0, -step, 1);
    look(-step, -step, DIAGONAL);
    look(step, -step, DIAGONAL);
  };
  for (let i = 0; i < distances.length; i++) relax(i, i % columns, Math.floor(i / columns), 1);
  for (let i = distances.length - 1; i >= 0; i--) relax(i, i % columns, Math.floor(i / columns), -1);
  return distances;
}

/** Arrondit les marches d'escalier des cases : chaque valeur se mêle à ses huit voisines. */
function softened(values: Float32Array, columns: number): Float32Array {
  const last = values.length - 1,
    at = (index: number) => values[Math.max(0, Math.min(last, index))];
  return values.map((value, i) => {
    const sides = at(i - 1) + at(i + 1) + at(i - columns) + at(i + columns),
      corners = at(i - columns - 1) + at(i - columns + 1) + at(i + columns - 1) + at(i + columns + 1);
    return (4 * value + 2 * sides + corners) / 16;
  });
}

/** 1 pour chaque case inconnue, avec les cases ajoutées autour de la carte. */
function paddedUnknownCells(map: MapData, columns: number, rows: number): Uint8Array {
  const isUnknown = new Uint8Array(columns * rows),
    inside = (cell: number, count: number) => Math.max(0, Math.min(count - 1, cell - PADDING_CELLS));
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++)
      if (map.cells[inside(row, map.h) * map.w + inside(column, map.w)] === UNKNOWN_LAND)
        isUnknown[row * columns + column] = 1;
  return isUnknown;
}

/** Mesure la profondeur des terres inconnues de la carte. */
export function measureUnknownDepth(map: MapData): UnknownDepth {
  const step = map.cs || 16,
    columns = map.w + 2 * PADDING_CELLS,
    rows = map.h + 2 * PADDING_CELLS,
    origin = (0.5 - PADDING_CELLS) * step,
    isUnknown = paddedUnknownCells(map, columns, rows),
    toKnown = distanceTo(isUnknown, 0, columns),
    toUnknown = distanceTo(isUnknown, 1, columns),
    signed = toKnown.map((distance, i) => (distance ? distance - 0.5 : 0.5 - toUnknown[i]) * step);
  const values = softened(signed, columns).map((depth, i) => {
    const x = origin + (i % columns) * step,
      y = origin + Math.floor(i / columns) * step,
      wobbly = depth + (valueNoise(x / WOBBLE_SIZE, y / WOBBLE_SIZE, SEED_WOBBLE) - 0.5) * 2 * WOBBLE_REACH;
    return isUnknown[i] ? Math.max(wobbly, MIN_PAINTED_DEPTH * step) : wobbly;
  });
  const grid = { columns, rows, left: origin, top: origin, step };
  return { values, grid, at: (x, y) => interpolate(values, grid, x, y) };
}

/** Valeur de la grille au point (x, y), fondue entre les quatre cases qui l'entourent. */
function interpolate(values: Float32Array, { columns, rows, left, top, step }: FieldGrid, x: number, y: number) {
  const gridX = Math.max(0, Math.min(columns - 1.001, (x - left) / step)),
    gridY = Math.max(0, Math.min(rows - 1.001, (y - top) / step)),
    column = Math.floor(gridX),
    row = Math.floor(gridY),
    shareX = gridX - column,
    shareY = gridY - row,
    i = row * columns + column,
    above = values[i] + (values[i + 1] - values[i]) * shareX,
    below = values[i + columns] + (values[i + columns + 1] - values[i + columns]) * shareX;
  return above + (below - above) * shareY;
}
