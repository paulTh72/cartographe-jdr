/**
 * terrain-shade
 * Ombrage du relief du monde. Étapes : la hauteur de chaque case (son terrain, et sa distance à l'eau), deux lissages,
 * puis une image d'un pixel par case, claire sur les versants éclairés et sombre à l'ombre, que terrain-render
 * agrandit et adoucit. Tout se calcule seulement autour des cases à repeindre.
 */
import { appState } from '../core/state.js';
import { randomAt } from '../core/utils/math.util.js';
import { TERRAIN_HEIGHT, isWater } from '../models/terrain.model.js';
import { distanceField } from './editing/land-shape.service.js';
import { growBox } from './terrain-changes.js';
import type { CellBox } from './world-decor.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

/** Hauteur gagnée par case en s'éloignant de l'eau, et distance où elle s'arrête (cases de 16). */
const HEIGHT_PER_CELL_FROM_WATER = 0.35;
const FARTHEST_WATER = 10;
/** Petite variation de hauteur d'une case à l'autre. */
const HEIGHT_VARIATION = 0.08;
const SEED_HEIGHT = 91;
/** Hauteur d'une case d'eau. */
const WATER_HEIGHT = -1;
/** Force de l'éclairage selon la pente. */
const LIGHT_STRENGTH = 1.6;
/** Un versant éclairé et un versant à l'ombre : couleur, opacité selon la pente, opacité la plus forte. */
const LIT_SLOPE = { color: [255, 248, 228], opacityPerSlope: 55, maxOpacity: 150 };
const SHADED_SLOPE = { color: [45, 32, 22], opacityPerSlope: 70, maxOpacity: 170 };

const shadeCanvas = createMemoryCanvas(),
  shadeContext = shadeCanvas.getContext('2d')!;

/** Hauteurs des cases de `box`, avant lissage. */
function rawHeights(box: CellBox): Float32Array {
  const { w: width, h: height, cells } = appState.currentMap,
    waterDistance = distanceField(isWater),
    cellsPerUnit = 16 / appState.cellSize,
    heights = new Float32Array(width * height);
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      const i = y * width + x;
      heights[i] = isWater(cells[i])
        ? WATER_HEIGHT
        : Math.min(waterDistance[i] / cellsPerUnit, FARTHEST_WATER) * HEIGHT_PER_CELL_FROM_WATER +
          (TERRAIN_HEIGHT[cells[i]] || 0) +
          randomAt(i, 0, SEED_HEIGHT) * HEIGHT_VARIATION;
    }
  return heights;
}

/** Moyenne de chaque case de `box` avec ses huit voisines : adoucit les marches entre cases. */
function smoothHeights(heights: Float32Array, box: CellBox): Float32Array {
  const { w: width, h: height } = appState.currentMap,
    smoothed = new Float32Array(width * height);
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      let sum = 0,
        count = 0;
      for (let nearY = Math.max(0, y - 1); nearY <= Math.min(height - 1, y + 1); nearY++)
        for (let nearX = Math.max(0, x - 1); nearX <= Math.min(width - 1, x + 1); nearX++) {
          sum += heights[nearY * width + nearX];
          count++;
        }
      smoothed[y * width + x] = sum / count;
    }
  return smoothed;
}

/** Hauteurs lissées du relief : une valeur par case, juste sur les cases de `box` seulement. */
export function smoothedHeights(box: CellBox): Float32Array {
  const heights = rawHeights(growBox(box, 2));
  return smoothHeights(smoothHeights(heights, growBox(box, 1)), growBox(box, 0));
}

/** L'image de l'ombrage, un pixel par case, juste sur les cases de `box` seulement. */
export function paintShade(box: CellBox): HTMLCanvasElement {
  const { w: width, h: height, cells } = appState.currentMap,
    { x0, y0, x1, y1 } = growBox(box, 0),
    heights = smoothedHeights(growBox(box, 1)),
    strength = LIGHT_STRENGTH / (16 / appState.cellSize),
    image = shadeContext.createImageData(x1 - x0 + 1, y1 - y0 + 1);
  if (shadeCanvas.width !== width) shadeCanvas.width = width;
  if (shadeCanvas.height !== height) shadeCanvas.height = height;
  for (let y = Math.max(1, y0); y <= Math.min(height - 2, y1); y++)
    for (let x = Math.max(1, x0); x <= Math.min(width - 2, x1); x++) {
      const i = y * width + x;
      if (isWater(cells[i])) continue;
      const slope = (heights[i - width - 1] - heights[i + width + 1]) * strength,
        { color, opacityPerSlope, maxOpacity } = slope > 0 ? LIT_SLOPE : SHADED_SLOPE,
        opacity = Math.min(maxOpacity, Math.abs(slope) * opacityPerSlope);
      image.data.set([...color, opacity], ((y - y0) * image.width + x - x0) * 4);
    }
  shadeContext.putImageData(image, x0, y0);
  return shadeCanvas;
}
