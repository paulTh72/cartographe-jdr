/**
 * relief-shading
 * Ombrage du relief sous un plan de ville (planche validée pour #125) : pentes claires du côté
 * de la lumière (en haut à gauche), sombres de l'autre, et courbes de niveau légères. Peint sur le terrain,
 * sous les rues et les maisons ; les courbes passent aussi sous les places et les champs (voir covered-ground).
 * Les couleurs viennent du sol peint dessous : l'ombre l'assombrit, la lumière l'éclaircit, les courbes le foncent ;
 * l'eau n'est pas ombrée.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { CLIFF, type CityRelief } from '../../models/city-relief.model.js';
import { cliffLowSide, reliefHeightAt } from '../../services/city-relief/relief-geometry.js';
import { coveredGroundPixels } from './covered-ground.js';

/** Écart entre deux points de la grille des hauteurs (unités de dessin). */
const GRID_STEP = 2;
/** Direction de la lumière (vers le haut à gauche, un peu au-dessus de l'horizon). */
const LIGHT = [-0.55, -0.62, 0.56];
const LIGHT_LENGTH = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2]);
/** Le relief est exagéré de ce facteur pour l'ombrage : sinon les pentes douces ne se verraient pas. */
const SHADING_EXAGGERATION = 3.2;
/** Ombre et lumière au plus, et leur force selon la pente. */
const MAX_SHADOW = 0.5;
const SHADOW_STRENGTH = 1.3;
const MAX_LIGHT = 0.45;
const LIGHT_STRENGTH = 0.9;
/** Couleur vers laquelle tire l'ombre (part du sol gardée, rouge, vert, bleu) : un peu froide. */
const SHADOW_KEEP = [0.45, 0.5, 0.55];
/**
 * Cartes à l'encre (pirate, encre) : sur le parchemin, une ombre grise et forte salit la carte ;
 * l'ombre y est brune et plus légère.
 */
const INK_SHADOW_KEEP = [0.7, 0.6, 0.48];
const INK_SHADOW_SHARE = 0.45;
const INK_LIGHT_SHARE = 0.6;
const LIGHT_COLOR = [255, 252, 228];
/** Courbes de niveau : écart de hauteur, une courbe marquée toutes les 5, épaisseur et force. */
const CONTOUR_INTERVAL = 8;
const MAJOR_CONTOUR_EVERY = 5;
const CONTOUR_WIDTH = [0.5, 0.9];
const CONTOUR_STRENGTH = [0.3, 0.55];
const CONTOUR_KEEP = 0.45;

/** Hauteurs et pentes précalculées sur une grille, pour ne pas recalculer le relief à chaque pixel. */
interface HeightGrid {
  key: string;
  columns: number;
  rows: number;
  height: Float32Array;
  slopeX: Float32Array;
  slopeY: Float32Array;
}
let cachedGrid: HeightGrid | null = null;

/** La grille des hauteurs du relief de la carte ouverte (gardée tant que le relief ne change pas). */
function heightGridOf(relief: CityRelief, width: number, height: number): HeightGrid {
  const key = JSON.stringify(relief) + ':' + width + 'x' + height;
  if (cachedGrid && cachedGrid.key === key) return cachedGrid;
  const columns = Math.ceil(width / GRID_STEP) + 3,
    rows = Math.ceil(height / GRID_STEP) + 3,
    heights = new Float32Array(columns * rows),
    lowSide = relief.kind === CLIFF ? cliffLowSide(relief) : undefined;
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++)
      heights[row * columns + column] = reliefHeightAt(
        relief,
        (column - 1) * GRID_STEP,
        (row - 1) * GRID_STEP,
        lowSide,
      );
  const slopeX = new Float32Array(columns * rows),
    slopeY = new Float32Array(columns * rows);
  for (let row = 1; row < rows - 1; row++)
    for (let column = 1; column < columns - 1; column++) {
      const i = row * columns + column;
      slopeX[i] = (heights[i + 1] - heights[i - 1]) / (2 * GRID_STEP);
      slopeY[i] = (heights[i + columns] - heights[i - columns]) / (2 * GRID_STEP);
    }
  cachedGrid = { key, columns, rows, height: heights, slopeX, slopeY };
  return cachedGrid;
}

/** Où tombe chaque pixel d'une ligne (ou d'une colonne) entre les points d'une grille : le point d'avant, et la part vers le suivant. */
interface AxisSamples {
  index: Int32Array;
  share: Float64Array;
}

/** Relève d'avance, pour les pixels `from` à `to`, leur place `positionOf` dans une grille : c'est la même à chaque ligne. */
function sampleAxis(
  from: number,
  to: number,
  positionOf: (pixel: number) => number,
  lastIndex = Infinity,
): AxisSamples {
  const index = new Int32Array(to - from),
    share = new Float64Array(to - from);
  for (let pixel = from; pixel < to; pixel++) {
    const position = positionOf(pixel),
      before = Math.min(lastIndex, Math.floor(position));
    index[pixel - from] = before;
    share[pixel - from] = position - before;
  }
  return { index, share };
}

/** Valeur lissée entre quatre points voisins d'une grille ; `i` : celui en haut à gauche. */
const blendCorners = (values: Float32Array, i: number, columns: number, fx: number, fy: number): number =>
  (values[i] * (1 - fx) + values[i + 1] * fx) * (1 - fy) +
  (values[i + columns] * (1 - fx) + values[i + columns + 1] * fx) * fy;

/** Terre ferme (1) ou eau (0) de chaque case, avec une case de plus tout autour, pareille à celle du bord. */
function drynessGrid(): Float32Array {
  const { w: width, h: height, cells } = appState.currentMap,
    columns = width + 2,
    dryness = new Float32Array(columns * (height + 2));
  for (let row = 0; row < height + 2; row++)
    for (let column = 0; column < columns; column++) {
      const cellX = Math.max(0, Math.min(width - 1, column - 1)),
        cellY = Math.max(0, Math.min(height - 1, row - 1));
      dryness[row * columns + column] = cells[cellY * width + cellX] === 'e' ? 0 : 1;
    }
  return dryness;
}

/** Part de terre ferme (0 dans l'eau, 1 sur la terre) d'après la moyenne des cases voisines : la rive est adoucie. */
const drynessOf = (average: number) => Math.max(0, Math.min(1, (average - 0.3) / 0.4));

/** Ombre (négatif) ou lumière (positif) d'une pente, d'après sa normale et la direction de la lumière. */
function shadeOfSlope(slopeX: number, slopeY: number): number {
  const normalX = -slopeX * SHADING_EXAGGERATION,
    normalY = -slopeY * SHADING_EXAGGERATION,
    // Math.hypot ferait pareil, bien plus lentement : ce calcul se fait pour chaque pixel
    normalLength = Math.sqrt(normalX * normalX + normalY * normalY + 1);
  return (normalX * LIGHT[0] + normalY * LIGHT[1] + LIGHT[2]) / (normalLength * LIGHT_LENGTH) - LIGHT[2] / LIGHT_LENGTH;
}

/** Force de la courbe de niveau qui passe près de ce point (0 si aucune). */
function contourStrength(height: number, slope: number): number {
  const level = height / CONTOUR_INTERVAL,
    nearestLevel = Math.round(level),
    major = nearestLevel % MAJOR_CONTOUR_EVERY === 0 ? 1 : 0,
    distance = (Math.abs(level - nearestLevel) * CONTOUR_INTERVAL) / (slope || 1e-6);
  return Math.max(0, 1 - distance / CONTOUR_WIDTH[major]) * CONTOUR_STRENGTH[major];
}

/** Les tons de l'ombrage selon le style de la carte. */
interface ShadingTone {
  shadowKeep: number[];
  shadowShare: number;
  lightShare: number;
}

/** Les tons de l'ombrage du style de la carte ouverte. */
function shadingToneOfStyle(): ShadingTone {
  return activeMapStyle.current.icon === 'ink'
    ? { shadowKeep: INK_SHADOW_KEEP, shadowShare: INK_SHADOW_SHARE, lightShare: INK_LIGHT_SHARE }
    : { shadowKeep: SHADOW_KEEP, shadowShare: 1, lightShare: 1 };
}

/** Ombre un pixel du sol : couleur changée en place, d'après son ombre, sa courbe de niveau et sa part de terre ferme. */
function shadePixel(
  pixels: Uint8ClampedArray,
  i: number,
  shade: number,
  contour: number,
  dryness: number,
  tone: ShadingTone,
) {
  for (let channel = 0; channel < 3; channel++) {
    let color = pixels[i + channel];
    if (shade < 0) {
      const amount = dryness * tone.shadowShare * Math.min(MAX_SHADOW, -shade * SHADOW_STRENGTH);
      color += (color * tone.shadowKeep[channel] - color) * amount;
    } else
      color += (LIGHT_COLOR[channel] - color) * dryness * tone.lightShare * Math.min(MAX_LIGHT, shade * LIGHT_STRENGTH);
    color += (color * CONTOUR_KEEP - color) * contour * dryness;
    pixels[i + channel] = color;
  }
}

/** Ombre tous les pixels de `image`, dont le coin est à (left, top) sur le canevas du terrain. */
function shadeImage(image: ImageData, left: number, top: number, grid: HeightGrid, tone: ShadingTone) {
  const { terrainScale: scale, cellSize, currentMap } = appState,
    { width, height, data } = image,
    onGrid = (pixel: number) => (pixel + 0.5) / scale / GRID_STEP + 1,
    // la grille des cases a une case de plus autour : le milieu de la première case y est au rang 1
    onCells = (pixel: number) => (pixel + 0.5) / scale / cellSize - 0.5 + 1,
    gridX = sampleAxis(left, left + width, onGrid, grid.columns - 2),
    gridY = sampleAxis(top, top + height, onGrid, grid.rows - 2),
    cellX = sampleAxis(left, left + width, onCells),
    cellY = sampleAxis(top, top + height, onCells),
    coveredPixels = coveredGroundPixels({ left, top, width, height }),
    dryCells = drynessGrid(),
    cellColumns = currentMap.w + 2;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const cell = cellY.index[y] * cellColumns + cellX.index[x],
        dryness = drynessOf(blendCorners(dryCells, cell, cellColumns, cellX.share[x], cellY.share[y]));
      if (!dryness) continue;
      const i = gridY.index[y] * grid.columns + gridX.index[x],
        fx = gridX.share[x],
        fy = gridY.share[y],
        slopeX = blendCorners(grid.slopeX, i, grid.columns, fx, fy),
        slopeY = blendCorners(grid.slopeY, i, grid.columns, fx, fy),
        pixel = (y * width + x) * 4,
        bareShare = coveredPixels ? 1 - coveredPixels[pixel + 3] / 255 : 1,
        contour = contourStrength(
          blendCorners(grid.height, i, grid.columns, fx, fy),
          Math.sqrt(slopeX * slopeX + slopeY * slopeY),
        );
      shadePixel(data, pixel, shadeOfSlope(slopeX, slopeY), contour * bareShare, dryness, tone);
    }
}

/** Ombre le relief sur les cases x0..x1, y0..y1 du canevas du terrain. */
export function paintReliefShading(context: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const map = appState.currentMap,
    relief = map.cityRelief;
  if (!relief) return;
  const scale = appState.terrainScale,
    cellSize = appState.cellSize,
    left = Math.max(0, Math.floor(x0 * cellSize * scale)),
    top = Math.max(0, Math.floor(y0 * cellSize * scale)),
    right = Math.min(context.canvas.width, Math.ceil((x1 + 1) * cellSize * scale)),
    bottom = Math.min(context.canvas.height, Math.ceil((y1 + 1) * cellSize * scale));
  if (right <= left || bottom <= top) return;
  const image = context.getImageData(left, top, right - left, bottom - top);
  shadeImage(image, left, top, heightGridOf(relief, map.w * cellSize, map.h * cellSize), shadingToneOfStyle());
  context.putImageData(image, left, top);
}
