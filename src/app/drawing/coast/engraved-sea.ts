/**
 * engraved-sea
 * Mer gravée de DnD encre : des traits horizontaux partent des côtes et se perdent vers le large, comme sur les
 * cartes imprimées à la plaque. Les traits ne dépendent que de leur place : repeindre un bout de carte ne les bouge pas.
 * Étapes : distance à la côte de chaque case, puis les traits, ligne par ligne.
 */
import { valueNoise } from '../../core/utils/math.util.js';
import { taperedStroke } from '../sea-waves/wave-brush.js';

/** Écart entre deux lignes, en unités de carte : plus petit, la mer est plus sombre. */
const LINE_GAP = 1.7;
/** Épaisseur d'un trait en son milieu. */
const LINE_WIDTH = 0.6;
/** Distance moyenne à la côte où les traits s'arrêtent, en unités de carte. */
const REACH = 25;
/** Les bouts des traits sont irréguliers : distance la plus courte et variation, en part de `REACH`. */
const SHORTEST_REACH = 0.45;
const REACH_VARIATION = 1.1;
/** Une ligne sur deux est plus courte de cette part, pour un bord en dents de peigne. */
const SHORT_LINE_SHARE = 0.62;
/** En dessous de cette valeur du bruit, le trait s'interrompt : plus grand, plus de trous. */
const BREAK_LEVEL = 0.2;
/** Un trait plus court ne se verrait que comme une poussière. */
const SHORTEST_LINE = 3;
/** Pas de lecture de la distance le long d'une ligne. */
const STEP = 1.5;
/** Taille des variations du bruit : bord des traits, puis interruptions. */
const REACH_NOISE = { x: 0.05, y: 0.13, seed: 811 };
const BREAK_NOISE = { x: 0.2, y: 0.75, seed: 812 };
/** Longueur d'un pas en diagonale entre deux cases. */
const DIAGONAL = Math.SQRT2;

/** Ce qu'il faut savoir de la carte pour graver sa mer. */
export interface EngravedSeaMap {
  /** Nombre de cases en largeur et en hauteur, et taille d'une case. */
  columns: number;
  rows: number;
  cellSize: number;
  isSea: (cell: number) => boolean;
}

/** Grave la mer entre les hauteurs `top` et `bottom` ; le contexte est déjà limité à l'eau. */
export function engraveSea(
  context: CanvasRenderingContext2D,
  map: EngravedSeaMap,
  color: string,
  { top, bottom }: { top: number; bottom: number },
) {
  const distances = distancesToLand(map);
  for (let line = Math.floor(top / LINE_GAP); line * LINE_GAP <= bottom; line++)
    engraveLine(context, map, distances, line, color);
}

/** Les traits d'une même hauteur, d'un bord à l'autre de la carte. */
function engraveLine(
  context: CanvasRenderingContext2D,
  map: EngravedSeaMap,
  distances: Float32Array,
  line: number,
  color: string,
) {
  const y = line * LINE_GAP,
    width = map.columns * map.cellSize,
    lineReach = REACH * (line % 2 ? 1 : SHORT_LINE_SHARE);
  let start: number | null = null;
  for (let x = 0; x <= width + STEP; x += STEP) {
    const reach =
        lineReach *
        (SHORTEST_REACH + REACH_VARIATION * valueNoise(x * REACH_NOISE.x, y * REACH_NOISE.y, REACH_NOISE.seed)),
      isDrawn =
        x <= width &&
        distanceAt(map, distances, x, y) < reach &&
        valueNoise(x * BREAK_NOISE.x, y * BREAK_NOISE.y, BREAK_NOISE.seed) > BREAK_LEVEL;
    if (isDrawn) start ??= x;
    else if (start !== null) {
      if (x - start > SHORTEST_LINE) strokeLine(context, start, x, y, color);
      start = null;
    }
  }
}

/** Un trait effilé aux deux bouts. */
function strokeLine(context: CanvasRenderingContext2D, from: number, to: number, y: number, color: string) {
  const widthAt = (t: number) => LINE_WIDTH * (0.3 + 0.7 * Math.sin(Math.PI * t));
  taperedStroke(
    context,
    [
      [from, y],
      [(from + to) / 2, y + 0.2],
      [to, y],
    ],
    widthAt,
    color,
    5,
  );
}

/** Distance à la terre en un point, fondue entre les milieux des quatre cases voisines ; nulle sur la terre. */
function distanceAt(
  { columns, rows, cellSize }: EngravedSeaMap,
  distances: Float32Array,
  x: number,
  y: number,
): number {
  const column = Math.max(0, Math.min(columns - 1.001, x / cellSize - 0.5)),
    row = Math.max(0, Math.min(rows - 1.001, y / cellSize - 0.5)),
    cell = Math.floor(row) * columns + Math.floor(column),
    right = column % 1,
    down = row % 1,
    above = distances[cell] * (1 - right) + distances[cell + 1] * right,
    below = distances[cell + columns] * (1 - right) + distances[cell + columns + 1] * right;
  return above * (1 - down) + below * down;
}

/** Distance de chaque case à la terre la plus proche, en unités de carte : un passage dans chaque sens. */
function distancesToLand({ columns, rows, cellSize, isSea }: EngravedSeaMap): Float32Array {
  const distances = new Float32Array(columns * rows);
  for (let cell = 0; cell < distances.length; cell++) distances[cell] = isSea(cell) ? Infinity : 0;
  const shorten = (cell: number, column: number, row: number, step: number) => {
    if (column < 0 || row < 0 || column >= columns || row >= rows) return;
    distances[cell] = Math.min(distances[cell], distances[row * columns + column] + step * cellSize);
  };
  const visit = (cell: number, side: 1 | -1) => {
    const column = cell % columns,
      row = Math.floor(cell / columns);
    shorten(cell, column - side, row, 1);
    shorten(cell, column, row - side, 1);
    shorten(cell, column - side, row - side, DIAGONAL);
    shorten(cell, column + side, row - side, DIAGONAL);
  };
  for (let cell = 0; cell < distances.length; cell++) visit(cell, 1);
  for (let cell = distances.length - 1; cell >= 0; cell--) visit(cell, -1);
  return distances;
}
