/**
 * marsh-shape
 * Forme d'un marais d'un seul tenant : profondeur dans le marais, niveau d'eau et contours de l'eau.
 * Étapes : distance de chaque case au bord du marais, niveau d'eau sur une grille fine, puis lignes de niveau.
 * Rien n'est tiré au hasard : une même carte donne toujours les mêmes rives.
 */
import { CYPRESS_SWAMP, MANGROVE, type MarshLetter, PEAT_BOG, REED_MARSH } from '../../models/terrain.model.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { type FieldGrid, levelContours } from './level-contours.js';
import { smoothNoise, smoothStep, WATER_LEVELS } from './marsh-water.js';
import { rememberNoise } from './noise-tiles.js';

/** Un marais à dessiner : ses cases, et leur taille en unités de décor. */
export interface MarshArea {
  letter: MarshLetter;
  /** Première colonne et première ligne de cases, puis leur nombre. */
  firstColumn: number;
  firstRow: number;
  columns: number;
  rows: number;
  cellUnits: number;
  contains: (cellX: number, cellY: number) => boolean;
}

/** La forme calculée d'un marais. Les longueurs sont en unités de décor. */
export interface MarshShape {
  /** Distance au bord du marais (négative dehors). */
  depthAt: (x: number, y: number) => number;
  /** Niveau d'eau : positif dans l'eau, négatif sur la terre. */
  waterAt: (x: number, y: number) => number;
  /** Contours de la vase et de l'eau. */
  mud: Point[][];
  water: Point[][];
  /** La terre détrempée et les creux de l'eau : plusieurs contours de plus en plus serrés, pour un bord fondu. */
  soaked: Point[][][];
  deep: Point[][][];
}

/** Écart entre deux mesures du niveau d'eau : plus petit, rives plus fines mais calcul plus long. */
const FIELD_STEP = 0.8;
/** Au-delà de cette distance, le bord du marais ne compte plus. */
const MAX_DEPTH = 24;
/** Le bord mesuré ondule d'autant, pour ne pas suivre les cases en escalier. */
const EDGE_WOBBLE = 4;
/** L'eau disparaît entre ces deux distances au bord, et de cette hauteur. */
const DRY_EDGE = 1;
const WET_HEART = 8;
const EDGE_DRYING = 3.2;
/** Niveaux des contours de la terre détrempée, de la vase et des creux (l'eau commence à zéro). */
const SOAKED_LEVELS = [-2.7, -2.3, -1.9, -1.5];
const MUD_LEVEL = -0.75;
const DEEP_LEVELS = [0.85, 1.15, 1.45];
/** Contours plus courts oubliés : les minuscules flaques. */
const MIN_CONTOUR = 6;
const MIN_POND_CONTOUR = 12;
const DRY_LAND = -20;

/** Bruits gardés en mémoire : le niveau d'eau de chaque sorte de marais, et l'ondulation du bord. */
const waterNoises = {
  [REED_MARSH]: rememberNoise(WATER_LEVELS[REED_MARSH], FIELD_STEP),
  [PEAT_BOG]: rememberNoise(WATER_LEVELS[PEAT_BOG], FIELD_STEP),
  [CYPRESS_SWAMP]: rememberNoise(WATER_LEVELS[CYPRESS_SWAMP], FIELD_STEP),
  [MANGROVE]: rememberNoise(WATER_LEVELS[MANGROVE], FIELD_STEP),
};
const edgeWobble = rememberNoise((x, y) => (smoothNoise(x / 12, y / 12, 200) - 0.5) * EDGE_WOBBLE, FIELD_STEP);

/** Calcule la forme d'un marais. */
export function shapeMarsh(area: MarshArea): MarshShape {
  const depthAt = measureDepth(area),
    // les points de la grille sont les mêmes pour toute la carte : une rive ne bouge pas quand le marais grandit
    firstPointColumn = Math.floor((area.firstColumn * area.cellUnits) / FIELD_STEP),
    firstPointRow = Math.floor((area.firstRow * area.cellUnits) / FIELD_STEP),
    grid: FieldGrid = {
      columns: Math.ceil((area.columns * area.cellUnits) / FIELD_STEP) + 2,
      rows: Math.ceil((area.rows * area.cellUnits) / FIELD_STEP) + 2,
      left: firstPointColumn * FIELD_STEP,
      top: firstPointRow * FIELD_STEP,
      step: FIELD_STEP,
    },
    levels = measureWater(area.letter, grid, depthAt);
  return {
    depthAt,
    waterAt: (x, y) => {
      const column = Math.round((x - grid.left) / FIELD_STEP),
        row = Math.round((y - grid.top) / FIELD_STEP);
      const isInside = column >= 0 && row >= 0 && column < grid.columns && row < grid.rows;
      return isInside ? levels[row * grid.columns + column] : DRY_LAND;
    },
    mud: levelContours(levels, grid, MUD_LEVEL, MIN_CONTOUR),
    water: levelContours(levels, grid, 0, MIN_POND_CONTOUR),
    soaked: SOAKED_LEVELS.map((level) => levelContours(levels, grid, level, MIN_CONTOUR)),
    deep: DEEP_LEVELS.map((level) => levelContours(levels, grid, level, MIN_CONTOUR)),
  };
}

/** Niveau d'eau en chaque point de la grille, asséché vers le bord du marais. */
function measureWater(letter: MarshLetter, grid: FieldGrid, depthAt: MarshShape['depthAt']): Float32Array {
  const levels = new Float32Array(grid.columns * grid.rows).fill(DRY_LAND),
    levelAt = waterNoises[letter],
    firstColumn = Math.round(grid.left / FIELD_STEP),
    firstRow = Math.round(grid.top / FIELD_STEP);
  for (let row = 0; row < grid.rows; row++)
    for (let column = 0; column < grid.columns; column++) {
      const pointColumn = firstColumn + column,
        pointRow = firstRow + row,
        rawDepth = depthAt(pointColumn * FIELD_STEP, pointRow * FIELD_STEP);
      if (rawDepth <= 0) continue;
      const depth = rawDepth + edgeWobble(pointColumn, pointRow),
        drying = EDGE_DRYING * (1 - smoothStep(DRY_EDGE, WET_HEART, depth));
      levels[row * grid.columns + column] = Math.min(levelAt(pointColumn, pointRow) - drying, (depth - DRY_EDGE) * 0.6);
    }
  return levels;
}

/** Prépare la distance au bord du marais : mesurée au milieu des cases, puis fondue de l'une à l'autre. */
function measureDepth(area: MarshArea): MarshShape['depthAt'] {
  const { firstColumn, firstRow, columns, rows, cellUnits } = area,
    // une case de plus tout autour, pour que la distance passe sous zéro dehors
    width = columns + 2,
    cellDepths = new Float32Array(width * (rows + 2));
  for (let row = -1; row <= rows; row++)
    for (let column = -1; column <= columns; column++)
      cellDepths[(row + 1) * width + column + 1] = cellDepth(area, firstColumn + column, firstRow + row);
  return (x, y) => {
    const gridX = Math.max(0, Math.min(columns + 0.999, x / cellUnits - firstColumn + 0.5)),
      gridY = Math.max(0, Math.min(rows + 0.999, y / cellUnits - firstRow + 0.5)),
      column = Math.floor(gridX),
      row = Math.floor(gridY),
      shareX = gridX - column,
      shareY = gridY - row,
      corner = row * width + column,
      above = cellDepths[corner] * (1 - shareX) + cellDepths[corner + 1] * shareX,
      below = cellDepths[corner + width] * (1 - shareX) + cellDepths[corner + width + 1] * shareX;
    return above * (1 - shareY) + below * shareY;
  };
}

/** Distance du milieu d'une case à la première case hors du marais ; dehors, une demi-case en négatif. */
function cellDepth({ cellUnits, contains }: MarshArea, cellX: number, cellY: number): number {
  if (!contains(cellX, cellY)) return -cellUnits / 2;
  const reach = Math.ceil(MAX_DEPTH / cellUnits);
  let nearest = MAX_DEPTH / cellUnits;
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      const distance = Math.hypot(dx, dy) - 0.5;
      if (distance < nearest && !contains(cellX + dx, cellY + dy)) nearest = distance;
    }
  return nearest * cellUnits;
}
