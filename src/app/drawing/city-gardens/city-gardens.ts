/**
 * city-gardens
 * Peint les jardins d'un plan de ville par-dessus l'herbe : parcelles fleuries, jardin clos ou pré fleuri. Un petit
 * jardin peut changer de modèle quand on y ajoute une case : il se repeint alors en entier (`includeWholeGardens`).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';
import type { CellBounds } from '../city-ground/city-pavings.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { drawEnclosedGarden } from './enclosed-garden.js';
import { drawFlowerMeadow } from './flower-meadow.js';
import { drawGardenParcel } from './garden-parcels.js';
import { type GardenRegion, gardenRegions } from './garden-regions.js';

/** Au-delà, un jardin est toujours en parcelles, qui se repeignent une par une. */
const LARGEST_REPAINTED_WHOLE = 120;
/** Une parcelle déborde au plus d'une case. */
const PARCEL_OVERFLOW = 1;
/** Écart entre les graines de deux lignes de cases : chaque case a sa propre suite de nombres. */
const SEEDS_PER_ROW = 1009;

/** Demi-côté de l'image d'une parcelle, en unités de plan : ses coins et sa haie débordent de la case. */
const PARCEL_IMAGE_HALF_SIZE = 18;
/** Images de parcelles gardées au plus : un plan entier de jardins. */
const MOST_PARCEL_IMAGES = 5000;

/** Parcelles déjà peintes : étaler un jardin au pinceau ne redessine que les nouvelles. */
const parcelImages = new Map<string, HTMLCanvasElement>();

/** Une plume dont la suite de nombres ne dépend que de cette case : peindre ailleurs ne change pas ce jardin. */
const penAt = (context: CanvasRenderingContext2D, column: number, row: number) =>
  new PlazaPen(context, countrysideTonesForCurrentStyle(), fixedSequence(1 + row * SEEDS_PER_ROW + column));

/** Les deux rectangles se touchent-ils, à `margin` cases près ? */
const areNear = (first: CellBounds, second: CellBounds, margin: number) =>
  first.x0 <= second.x1 + margin &&
  first.x1 >= second.x0 - margin &&
  first.y0 <= second.y1 + margin &&
  first.y1 >= second.y0 - margin;

/** L'image d'une parcelle : elle ne dépend que de sa case, des huit cases voisines, du style et de la finesse. */
function parcelImage(column: number, row: number, isInGarden: (column: number, row: number) => boolean) {
  const { terrainScale } = appState,
    around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => +isInGarden(column + dx, row + dy))).join(''),
    key = [column, row, around, activeMapStyle.current.id, terrainScale].join('|');
  let canvas = parcelImages.get(key);
  if (!canvas) {
    if (parcelImages.size >= MOST_PARCEL_IMAGES) parcelImages.clear();
    canvas = createMemoryCanvas();
    canvas.width = canvas.height = Math.ceil(2 * PARCEL_IMAGE_HALF_SIZE * terrainScale);
    const context = canvas.getContext('2d'),
      { left, top } = parcelCorner(column, row);
    context.scale(terrainScale, terrainScale);
    context.translate(-left, -top);
    drawGardenParcel(penAt(context, column, row), column, row, isInGarden);
    parcelImages.set(key, canvas);
  }
  return canvas;
}

/** Coin haut gauche de l'image d'une parcelle, en unités de plan. */
const parcelCorner = (column: number, row: number) => ({
  left: (column + 0.5) * appState.cellSize - PARCEL_IMAGE_HALF_SIZE,
  top: (row + 0.5) * appState.cellSize - PARCEL_IMAGE_HALF_SIZE,
});

/** Les parcelles d'un jardin qui touchent les cases de `bounds`. */
function drawParcels(context: CanvasRenderingContext2D, { cells }: GardenRegion, bounds: CellBounds) {
  const { w: width } = appState.currentMap,
    isInGarden = (column: number, row: number) =>
      column >= 0 && column < width && row >= 0 && cells.has(row * width + column);
  for (const cell of cells) {
    const column = cell % width,
      row = Math.floor(cell / width);
    if (!areNear({ x0: column, y0: row, x1: column, y1: row }, bounds, PARCEL_OVERFLOW)) continue;
    const { left, top } = parcelCorner(column, row),
      side = 2 * PARCEL_IMAGE_HALF_SIZE;
    context.drawImage(parcelImage(column, row, isInGarden), left, top, side, side);
  }
}

/** Peint les jardins sur les cases de `bounds` ; le dessin est déjà coupé à cette partie. */
export function paintCityGardens(context: CanvasRenderingContext2D, bounds: CellBounds) {
  for (const region of gardenRegions()) {
    if (!areNear(region.bounds, bounds, PARCEL_OVERFLOW)) continue;
    const [first] = region.cells,
      { w: width } = appState.currentMap,
      pen = penAt(context, first % width, Math.floor(first / width));
    if (region.design === 'parcels') drawParcels(context, region, bounds);
    else if (region.design === 'meadow') drawFlowerMeadow(pen, region.outline);
    else drawEnclosedGarden(pen, region.outline, region.center);
  }
}

/** Agrandit une partie à redessiner pour qu'elle prenne en entier les petits jardins qu'elle touche. */
export function includeWholeGardens(bounds: CellBounds): CellBounds {
  const whole = { ...bounds };
  for (const { cells, bounds: garden } of gardenRegions()) {
    if (cells.size > LARGEST_REPAINTED_WHOLE || !areNear(garden, bounds, PARCEL_OVERFLOW)) continue;
    whole.x0 = Math.min(whole.x0, garden.x0 - 1);
    whole.y0 = Math.min(whole.y0, garden.y0 - 1);
    whole.x1 = Math.max(whole.x1, garden.x1 + 1);
    whole.y1 = Math.max(whole.y1, garden.y1 + 1);
  }
  return whole;
}

/** Vignette « Jardin » : des parcelles sur toute une zone de cases, comme un jardin peint sur un plan de ville. */
export function drawGardenSwatch(context: CanvasRenderingContext2D, { x0, y0, x1, y1 }: CellBounds) {
  for (let row = y0 - 1; row <= y1 + 1; row++)
    for (let column = x0 - 1; column <= x1 + 1; column++)
      drawGardenParcel(penAt(context, column, row), column, row, () => true);
}
