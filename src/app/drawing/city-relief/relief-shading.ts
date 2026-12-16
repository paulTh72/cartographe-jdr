/**
 * relief-shading
 * Ombrage du relief sous un plan de ville (planche validée par Paul pour #125) : pentes claires du côté
 * de la lumière (en haut à gauche), sombres de l'autre, et courbes de niveau légères. Peint sur le terrain,
 * sous les rues et les maisons. Les couleurs viennent du sol peint dessous : l'ombre l'assombrit, la lumière
 * l'éclaircit, les courbes le foncent ; l'eau n'est pas ombrée.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import type { CityRelief } from '../../models/city-relief.model.js';
import { reliefHeightAt } from '../../services/city-relief/relief-geometry.js';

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
    heights = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++)
      heights[row * columns + column] = reliefHeightAt(relief, (column - 1) * GRID_STEP, (row - 1) * GRID_STEP);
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

/** Valeur de la grille en (x, y), lissée entre ses quatre points voisins. */
function sampleGrid(grid: HeightGrid, values: Float32Array, x: number, y: number): number {
  const u = x / GRID_STEP + 1,
    v = y / GRID_STEP + 1,
    column = Math.max(0, Math.min(grid.columns - 2, Math.floor(u))),
    row = Math.max(0, Math.min(grid.rows - 2, Math.floor(v))),
    fx = u - column,
    fy = v - row,
    i = row * grid.columns + column;
  return (
    (values[i] * (1 - fx) + values[i + 1] * fx) * (1 - fy) +
    (values[i + grid.columns] * (1 - fx) + values[i + grid.columns + 1] * fx) * fy
  );
}

/** Part de terre ferme autour du point (0 dans l'eau, 1 sur la terre), lissée entre les cases. */
function drynessAt(x: number, y: number): number {
  const map = appState.currentMap,
    cellSize = appState.cellSize,
    isDry = (column: number, row: number) =>
      map.cells[Math.max(0, Math.min(map.h - 1, row)) * map.w + Math.max(0, Math.min(map.w - 1, column))] === 'e'
        ? 0
        : 1,
    u = x / cellSize - 0.5,
    v = y / cellSize - 0.5,
    column = Math.floor(u),
    row = Math.floor(v),
    fx = u - column,
    fy = v - row;
  const top = isDry(column, row) * (1 - fx) + isDry(column + 1, row) * fx,
    bottom = isDry(column, row + 1) * (1 - fx) + isDry(column + 1, row + 1) * fx,
    dryness = top * (1 - fy) + bottom * fy;
  return Math.max(0, Math.min(1, (dryness - 0.3) / 0.4));
}

/** Ombre (négatif) ou lumière (positif) d'une pente, d'après sa normale et la direction de la lumière. */
function shadeOfSlope(slopeX: number, slopeY: number): number {
  const normalX = -slopeX * SHADING_EXAGGERATION,
    normalY = -slopeY * SHADING_EXAGGERATION,
    normalLength = Math.hypot(normalX, normalY, 1);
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

/** Ombre un pixel du sol : couleur [r, g, b] changée en place, d'après [ombre, courbe de niveau, terre ferme]. */
function shadePixel(pixels: Uint8ClampedArray, i: number, [shade, contour, dryness]: number[], tone: ShadingTone) {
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

/** Ombre le relief sur les cases x0..x1, y0..y1 du canevas du terrain. */
export function paintReliefShading(context: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const map = appState.currentMap,
    relief = map.cityRelief;
  if (!relief) return;
  const scale = appState.terrainScale,
    cellSize = appState.cellSize,
    grid = heightGridOf(relief, map.w * cellSize, map.h * cellSize),
    left = Math.max(0, Math.floor(x0 * cellSize * scale)),
    top = Math.max(0, Math.floor(y0 * cellSize * scale)),
    right = Math.min(context.canvas.width, Math.ceil((x1 + 1) * cellSize * scale)),
    bottom = Math.min(context.canvas.height, Math.ceil((y1 + 1) * cellSize * scale));
  if (right <= left || bottom <= top) return;
  const image = context.getImageData(left, top, right - left, bottom - top),
    tone = shadingToneOfStyle();
  for (let py = top; py < bottom; py++)
    for (let px = left; px < right; px++) {
      const x = (px + 0.5) / scale,
        y = (py + 0.5) / scale,
        dryness = drynessAt(x, y);
      if (!dryness) continue;
      const slopeX = sampleGrid(grid, grid.slopeX, x, y),
        slopeY = sampleGrid(grid, grid.slopeY, x, y),
        contour = contourStrength(sampleGrid(grid, grid.height, x, y), Math.hypot(slopeX, slopeY));
      shadePixel(
        image.data,
        ((py - top) * image.width + (px - left)) * 4,
        [shadeOfSlope(slopeX, slopeY), contour, dryness],
        tone,
      );
    }
  context.putImageData(image, left, top);
}
