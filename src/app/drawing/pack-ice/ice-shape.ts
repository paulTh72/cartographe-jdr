/**
 * ice-shape
 * Forme d'une banquise d'un seul tenant : niveau de glace sur une grille fine, puis contours des plaques.
 * Le bord des plaques est déformé par un bruit fin, pour qu'elles aient l'air cassées.
 * Rien n'est tiré au hasard : une même carte donne toujours les mêmes plaques.
 */
import { ICE_CLIFF, PANCAKE_ICE, type PackIceLetter } from '../../models/terrain.model.js';
import { type CellArea, measureDepth } from '../cell-areas.js';
import { type FieldGrid, levelContours } from '../marshes/level-contours.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise } from '../marshes/marsh-water.js';
import { rememberNoise } from '../marshes/noise-tiles.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { ICE_THICKNESS, type IceLevel, iceLevelFor } from './ice-levels.js';

/** Une banquise à dessiner. */
export interface IceArea extends CellArea {
  letter: PackIceLetter;
  /** Comme `contains`, mais les autres banquises en font partie : le bord ne s'émiette que vers l'eau libre. */
  containsAnyIce: (cellX: number, cellY: number) => boolean;
}

/** Un contour, avec le rectangle qui l'entoure. */
export interface IceContour {
  points: Point[];
  box: UnitBox;
}

/** La forme calculée d'une banquise. Les longueurs sont en unités de décor. */
export interface IceShape {
  /** Niveau de glace : positif sur la glace, négatif sur l'eau. */
  levelAt: IceLevel;
  /** Bords des plaques. */
  plates: IceContour[];
  /** Pour les crêpes : le bas du bourrelet, puis le creux du milieu. */
  rims: IceContour[];
  hollows: IceContour[];
}

/** Écart entre deux mesures du niveau de glace : plus petit, bords plus fins mais calcul plus long. */
const FIELD_STEP = 0.6;
/** Force de la déformation des bords : par petites dents, puis par grandes ondulations. */
const FINE_ROUGHNESS = 1.6;
const BROAD_ROUGHNESS = 2.6;
const FINE_NOISE_SIZE = 3.1;
const BROAD_NOISE_SIZE = 11;
/** Les crêpes, frottées les unes contre les autres, sont plus lisses. */
const PANCAKE_ROUGHNESS = 0.6;
/** Passes de lissage des contours : des bords cassés, ou des ronds. */
const BROKEN_SMOOTHING = 2;
const PANCAKE_SMOOTHING = 4;
/** Contours plus courts oubliés : les miettes de glace et les trous d'eau minuscules. */
const MIN_CONTOUR = 5;
const MIN_PANCAKE_CONTOUR = 3;
/** Eau laissée entre la glace et le bord de sa zone. */
const ZONE_MARGIN = 1;
/** Niveaux du bas du bourrelet et du creux d'une crêpe. */
const RIM_LEVEL = 0.75;
const HOLLOW_LEVEL = 1.35;
const FAR_FROM_ICE = -9;
/** Niveau le plus haut : au-delà, on est loin de tout bord. */
const MAX_LEVEL = 18;
const SEEDS = { fineX: 1211, fineY: 1212, broadX: 1213, broadY: 1214 };

/** Décalage en x ou en y d'un point de la grille, gardé en mémoire. */
const roughness = (fineSeed: number, broadSeed: number) =>
  rememberNoise(
    (x, y) =>
      (smoothNoise(x / FINE_NOISE_SIZE, y / FINE_NOISE_SIZE, fineSeed) - 0.5) * FINE_ROUGHNESS +
      (smoothNoise(x / BROAD_NOISE_SIZE, y / BROAD_NOISE_SIZE, broadSeed) - 0.5) * BROAD_ROUGHNESS,
    FIELD_STEP,
  );
const shiftX = roughness(SEEDS.fineX, SEEDS.broadX);
const shiftY = roughness(SEEDS.fineY, SEEDS.broadY);

/** Le rectangle d'une zone, en unités de décor. */
export function unitBoxOf({ firstColumn, firstRow, columns, rows, cellUnits }: CellArea): UnitBox {
  return {
    left: firstColumn * cellUnits,
    top: firstRow * cellUnits,
    right: (firstColumn + columns) * cellUnits,
    bottom: (firstRow + rows) * cellUnits,
  };
}

/** Calcule la forme d'une banquise. */
export function shapeIce(area: IceArea): IceShape {
  const box = unitBoxOf(area),
    // les points de la grille sont les mêmes pour toute la carte : une plaque ne bouge pas quand la banquise grandit
    grid: FieldGrid = {
      columns: Math.ceil((box.right - box.left) / FIELD_STEP) + 2,
      rows: Math.ceil((box.bottom - box.top) / FIELD_STEP) + 2,
      left: Math.floor(box.left / FIELD_STEP) * FIELD_STEP,
      top: Math.floor(box.top / FIELD_STEP) * FIELD_STEP,
      step: FIELD_STEP,
    },
    levels = measureIce(area, grid, box),
    isPancake = area.letter === PANCAKE_ICE,
    contoursAt = (level: number, minLength: number) =>
      levelContours(levels, grid, level, minLength, isPancake ? PANCAKE_SMOOTHING : BROKEN_SMOOTHING).map(withBox);
  return {
    levelAt: (x, y) => {
      const column = Math.round((x - grid.left) / FIELD_STEP),
        row = Math.round((y - grid.top) / FIELD_STEP),
        isInside = column >= 0 && row >= 0 && column < grid.columns && row < grid.rows;
      return isInside ? levels[row * grid.columns + column] : FAR_FROM_ICE;
    },
    plates: contoursAt(0, isPancake ? MIN_PANCAKE_CONTOUR : MIN_CONTOUR),
    rims: isPancake ? contoursAt(RIM_LEVEL, 0) : [],
    hollows: isPancake ? contoursAt(HOLLOW_LEVEL, 0) : [],
  };
}

/** Dit si un point est assez près d'une case de la zone pour que son bord, même déformé par le bruit, y passe. */
function findCellsNearZone({ firstColumn, firstRow, columns, rows, cellUnits, contains }: IceArea) {
  const reach = Math.ceil((FINE_ROUGHNESS + BROAD_ROUGHNESS) / 2 / cellUnits + 0.5),
    // une case de plus tout autour, comme dans `measureDepth`
    width = columns + 2,
    height = rows + 2,
    isNear = new Uint8Array(width * height);
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      if (!contains(firstColumn + column - 1, firstRow + row - 1)) continue;
      for (let y = Math.max(0, row - reach); y <= Math.min(height - 1, row + reach); y++)
        for (let x = Math.max(0, column - reach); x <= Math.min(width - 1, column + reach); x++)
          isNear[y * width + x] = 1;
    }
  return (x: number, y: number): boolean => {
    const column = Math.max(0, Math.min(width - 1, Math.floor(x / cellUnits) - firstColumn + 1)),
      row = Math.max(0, Math.min(height - 1, Math.floor(y / cellUnits) - firstRow + 1));
    return isNear[row * width + column] === 1;
  };
}

/** Niveau de glace en chaque point de la grille. */
function measureIce(area: IceArea, grid: FieldGrid, box: UnitBox): Float32Array {
  // au large, loin de toute case de la zone, la distance au bord ne descend plus : pas besoin de la mesurer
  const openWaterLevel = Math.max(-area.cellUnits / 2 - ZONE_MARGIN, FAR_FROM_ICE),
    levels = new Float32Array(grid.columns * grid.rows).fill(openWaterLevel),
    isNearZone = findCellsNearZone(area),
    zoneDepthAt = measureDepth(area),
    levelAt = iceLevelFor(area.letter, box, measureDepth({ ...area, contains: area.containsAnyIce })),
    isPancake = area.letter === PANCAKE_ICE,
    strength = isPancake ? PANCAKE_ROUGHNESS : 1,
    // le pied de la falaise reste aussi dans la zone
    footDrop = area.letter === ICE_CLIFF ? ICE_THICKNESS[ICE_CLIFF] : 0,
    firstColumn = Math.round(grid.left / FIELD_STEP),
    firstRow = Math.round(grid.top / FIELD_STEP);
  for (let row = 0; row < grid.rows; row++)
    for (let column = 0; column < grid.columns; column++) {
      if (!isNearZone(grid.left + column * FIELD_STEP, grid.top + row * FIELD_STEP)) continue;
      const x = (firstColumn + column) * FIELD_STEP + shiftX(firstColumn + column, firstRow + row) * strength,
        y = (firstRow + row) * FIELD_STEP + shiftY(firstColumn + column, firstRow + row) * strength,
        zoneDepth = Math.min(zoneDepthAt(x, y), zoneDepthAt(x, y + footDrop)) - ZONE_MARGIN;
      // hors de la zone, inutile de chercher la plaque
      levels[row * grid.columns + column] =
        zoneDepth <= 0 ? Math.max(zoneDepth, FAR_FROM_ICE) : Math.min(levelAt(x, y), zoneDepth, MAX_LEVEL);
    }
  return levels;
}

/** Ajoute à un contour le rectangle qui l'entoure. */
function withBox(points: Point[]): IceContour {
  const box: UnitBox = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const [x, y] of points) {
    box.left = Math.min(box.left, x);
    box.top = Math.min(box.top, y);
    box.right = Math.max(box.right, x);
    box.bottom = Math.max(box.bottom, y);
  }
  return { points, box };
}
