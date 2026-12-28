/**
 * mountain-depth
 * Place de chaque montagne dans sa chaîne : au bord, dans la pente ou au cœur. C'est elle qui fait les grandes
 * montagnes au centre et les petites autour, avec parfois un sommet qui dépasse.
 */
import { appState } from '../../core/state.js';
import { randomAt } from '../../core/utils/math.util.js';
import { decorBlockSize } from '../terrain-decor.js';
import type { MountainSize } from './models/mountain-model.js';

/** Terrains couverts de montagnes : montagnes et pics enneigés. */
export const MOUNTAIN_TERRAINS = 'ma';
/** Terrain des pics enneigés. */
export const SNOWY_PEAKS = 'a';
/** Terrains qui font une chaîne : montagnes, pics enneigés et volcans. */
const RANGE_TERRAINS = 'mav';
/** Unités de carte pour une unité de dessin, à la hauteur 1 : plus grand, toutes les montagnes grandissent. */
const DRAWING_SCALE = 0.396;
/** Ce que la hauteur dans la chaîne ajoute à la taille d'une montagne, autour de la hauteur moyenne de sa taille. */
const HEIGHT_EFFECT = 0.3;
const USUAL_HEIGHTS: Record<MountainSize, number> = { small: 0.6, medium: 0.95, large: 1.6 };
/** Hauteur, dans la chaîne, au bord, puis à deux et trois blocs du bord. */
const EDGE_HEIGHTS = [0.5, 0.75, 1];
/** Hauteur au-delà, ce qu'elle gagne par bloc, et son gain le plus grand. */
const CORE_HEIGHT = 1.28;
const CORE_GAIN = 0.1;
const MAX_CORE_GAIN = 0.4;
/** Supplément des sommets de la ligne de crête, et des rares sommets qui dépassent tous les autres. */
const RIDGE_BONUS = 0.3;
const OUTSTANDING_BONUS = 0.45;
const OUTSTANDING_SHARE = 0.2;
/** Profondeur à partir de laquelle un sommet peut dépasser les autres. */
const OUTSTANDING_MIN_DEPTH = 2.5;
/** Écart de hauteur au hasard entre deux voisines. */
const HEIGHT_SPREAD = 0.14;
/** Graines des tirages. */
const SEED_OUTSTANDING = 97;
const SEED_HEIGHT = 98;

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const CORNERS = [
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];

/** Calcule la distance de chaque case de montagne au bord de sa chaîne, en cases (à chaque rendu : c'est rapide). */
export function updateMountainDepth() {
  const { w: width, h: height, cells } = appState.currentMap,
    depth = new Int16Array(width * height),
    isRange = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < width && y < height && RANGE_TERRAINS.includes(cells[y * width + x]),
    reached: [number, number][] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (isRange(x, y) && SIDES.some(([dx, dy]) => !isRange(x + dx, y + dy))) {
        depth[y * width + x] = 1;
        reached.push([x, y]);
      }
  // la liste s'allonge pendant qu'on la parcourt, du bord vers le cœur
  for (const [x, y] of reached)
    for (const [dx, dy] of SIDES) {
      const nextIndex = (y + dy) * width + x + dx;
      if (!isRange(x + dx, y + dy) || depth[nextIndex]) continue;
      depth[nextIndex] = depth[y * width + x] + 1;
      reached.push([x + dx, y + dy]);
    }
  appState.mountainDepth = depth;
}

/** Profondeur (en blocs de décor) du bloc dans sa chaîne ; 0 hors montagne. */
function depthAt(blockX: number, blockY: number) {
  const cellsPerBlock = decorBlockSize(),
    { w: width, h: height } = appState.currentMap;
  if (blockX < 0 || blockY < 0 || blockX * cellsPerBlock >= width || blockY * cellsPerBlock >= height) return 0;
  const x = Math.min(width - 1, blockX * cellsPerBlock + cellsPerBlock - 1),
    y = Math.min(height - 1, blockY * cellsPerBlock + cellsPerBlock - 1);
  return appState.mountainDepth[y * width + x] / cellsPerBlock;
}

/** Hauteur d'une montagne du bloc, de 0,5 au bord à plus de 2 au cœur ; 1 partout si la carte a une hauteur uniforme. */
export function mountainHeightAt(blockX: number, blockY: number) {
  if (appState.currentMap.relief === 'plat' || !appState.mountainDepth) return 1;
  const depth = depthAt(blockX, blockY);
  if (!depth) return 1;
  const isOnRidge =
      depth >= 2 && [...SIDES, ...CORNERS].every(([dx, dy]) => depthAt(blockX + dx, blockY + dy) <= depth),
    isOutstanding = depth > OUTSTANDING_MIN_DEPTH && randomAt(blockX, blockY, SEED_OUTSTANDING) < OUTSTANDING_SHARE,
    coreGain = Math.max(0, Math.min(MAX_CORE_GAIN, (depth - EDGE_HEIGHTS.length - 1) * CORE_GAIN));
  return (
    (EDGE_HEIGHTS[Math.ceil(depth) - 1] ?? CORE_HEIGHT + coreGain) +
    (isOnRidge ? RIDGE_BONUS : 0) +
    (isOutstanding ? OUTSTANDING_BONUS : 0) +
    (randomAt(blockX, blockY, SEED_HEIGHT) - 0.5) * HEIGHT_SPREAD
  );
}

/** Échelle d'une montagne de cette taille, à cette hauteur dans la chaîne. */
export function mountainScale(size: MountainSize, height: number) {
  return DRAWING_SCALE * (1 + (height - USUAL_HEIGHTS[size]) * HEIGHT_EFFECT);
}
