/**
 * terrain-ground
 * Couleur du sol du monde : une image d'un pixel par case, que terrain-render agrandit et adoucit.
 * Étapes, pour chaque case : la couleur de son terrain (dégradé des prairies, biomes, marais, toundra), les
 * profondeurs de la mer fondues entre elles, l'eau plus claire le long des côtes, puis une petite variation.
 */
import { worldTerrainColor } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { randomAt } from '../core/utils/math.util.js';
import { isModeledBiome } from '../drawing/biomes/biome-models.js';
import { MeadowColoring, mixMeadowTone } from '../drawing/meadow/meadow-tones.js';
import { NEIGHBORS_8, WORLD_TERRAINS, isMarsh, isWater } from '../models/terrain.model.js';
import { biomeGroundPainter, marshGroundPainter } from './biome-ground.js';
import { seaUnderPackIce } from './pack-ice-ground.js';
import { growBox } from './terrain-changes.js';
import { tundraGroundColor, updateTundraSnowCover } from './tundra-ground.js';
import type { CellBox } from './world-decor.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

/** Terrains qui prennent le dégradé des prairies (la toundra a ses plaques de neige, voir tundra-ground). */
export const MEADOW = 'pc';
const FIELDS = 'c';
const TUNDRA = 'u';
const OCEAN = 'o';
/** Eau peu profonde, dont la mer se rapproche le long des côtes, et part de cette couleur. */
const SHALLOW_WATER = 'e';
const SHALLOW_SHARE = 0.55;
/** Océan, haute mer et abysses : leurs teintes se fondent entre elles, jusqu'à cette distance en cases. */
const DEPTHS = 'oxz';
const DEPTH_BLEND_REACH = 2;
/** Écart de clarté au hasard d'une case à l'autre. */
const CELL_VARIATION = 9;
const SEED_VARIATION = 5;

type GroundPainter = (cellX: number, cellY: number) => number[];

/** Ce qu'il faut savoir pour colorer une case. */
interface GroundColoring {
  /** Terrain de chaque case ; sous la banquise, la mer qui l'entoure. */
  cells: string[];
  /** Humidité et tons des prairies en dégradé (DnD peint), ou null. */
  meadow: MeadowColoring | null;
  tundraTones: number[][];
  /** Couleurs du style déjà lues, par terrain. */
  terrainColors: Map<string, number[]>;
  groundPainters: Map<string, GroundPainter>;
}

const groundCanvas = createMemoryCanvas(),
  groundContext = groundCanvas.getContext('2d')!;

/** Couleur RVB d'un terrain du monde dans le style courant. */
function terrainColor(coloring: Pick<GroundColoring, 'terrainColors'>, terrain: string): number[] {
  let color = coloring.terrainColors.get(terrain);
  if (!color) {
    const known = terrain in WORLD_TERRAINS ? terrain : OCEAN;
    color = hexToRgb(worldTerrainColor(known, WORLD_TERRAINS[known].c));
    coloring.terrainColors.set(terrain, color);
  }
  return color;
}

/** Prépare la coloration du sol de la carte courante. */
function prepareColoring(meadow: MeadowColoring | null): GroundColoring {
  const terrainColors = new Map<string, number[]>(),
    colorOf = (terrain: string) => terrainColor({ terrainColors }, terrain);
  updateTundraSnowCover();
  return {
    cells: seaUnderPackIce(appState.currentMap.cells, appState.currentMap.w),
    meadow,
    // dans les styles à prairies en dégradé, la toundra verte reprend les verts de ces prairies
    tundraTones: meadow ? [meadow.tones.mid, meadow.tones.lush, colorOf('n')] : ['u', 'p', 'n'].map(colorOf),
    terrainColors,
    groundPainters: new Map(),
  };
}

/** Le peintre du sol d'un biome ou d'un marais, préparé une fois par rendu ; rien pour les autres terrains. */
function groundPainterOf({ groundPainters }: GroundColoring, terrain: string): GroundPainter | undefined {
  if (!groundPainters.has(terrain)) {
    if (isModeledBiome(terrain)) groundPainters.set(terrain, biomeGroundPainter(terrain));
    else if (isMarsh(terrain)) groundPainters.set(terrain, marshGroundPainter(terrain));
  }
  return groundPainters.get(terrain);
}

/** Profondeurs fondues entre elles : moyenne des teintes du large alentour. */
function blendedDepth(coloring: GroundColoring, x: number, y: number): number[] {
  const { w: width, h: height } = appState.currentMap,
    { cells } = coloring,
    terrain = cells[y * width + x],
    sum = [0, 0, 0];
  let totalWeight = 0,
    isMixed = false;
  for (let dy = -DEPTH_BLEND_REACH; dy <= DEPTH_BLEND_REACH; dy++)
    for (let dx = -DEPTH_BLEND_REACH; dx <= DEPTH_BLEND_REACH; dx++) {
      if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height) continue;
      const near = cells[(y + dy) * width + x + dx];
      if (!DEPTHS.includes(near)) continue;
      if (near !== terrain) isMixed = true;
      const weight = DEPTH_BLEND_REACH + 1 - Math.max(Math.abs(dx), Math.abs(dy)),
        color = terrainColor(coloring, near);
      for (let channel = 0; channel < 3; channel++) sum[channel] += color[channel] * weight;
      totalWeight += weight;
    }
  return isMixed ? sum.map((channel) => channel / totalWeight) : terrainColor(coloring, terrain);
}

/** Une case voisine est-elle à terre ? */
function touchesLand(cells: string[], x: number, y: number): boolean {
  const { w: width, h: height } = appState.currentMap;
  return NEIGHBORS_8.some(
    ([dx, dy]) =>
      x + dx >= 0 && y + dy >= 0 && x + dx < width && y + dy < height && !isWater(cells[(y + dy) * width + x + dx]),
  );
}

/** Couleur RVB du sol d'une case, avant la petite variation. */
function groundColorAt(coloring: GroundColoring, x: number, y: number): number[] {
  const { cells, meadow, tundraTones } = coloring,
    cell = y * appState.currentMap.w + x,
    terrain = cells[cell];
  if (DEPTHS.includes(terrain)) {
    const color = blendedDepth(coloring, x, y);
    if (terrain !== OCEAN || !touchesLand(cells, x, y)) return color;
    const shallow = terrainColor(coloring, SHALLOW_WATER);
    return color.map((value, channel) => value + (shallow[channel] - value) * SHALLOW_SHARE);
  }
  if (terrain === TUNDRA) return tundraGroundColor(cell, tundraTones[0], tundraTones[1], tundraTones[2]);
  const paintGround = groundPainterOf(coloring, terrain);
  if (paintGround) return paintGround(x, y);
  // dégradé sec → verdoyant selon l'eau et le relief (voir meadow-wetness)
  if (meadow && MEADOW.includes(terrain)) return mixMeadowTone(meadow.tones, meadow.wetness[cell]);
  // sous les champs, le sol est celui de la prairie : les parcelles apportent la couleur
  return terrainColor(coloring, terrain === FIELDS ? 'p' : terrain);
}

/** L'image du sol, un pixel par case, juste sur les cases de `box` seulement. */
export function paintGroundColors(meadow: MeadowColoring | null, box: CellBox): HTMLCanvasElement {
  const { w: width, h: height } = appState.currentMap,
    { x0, y0, x1, y1 } = growBox(box, 0),
    image = groundContext.createImageData(x1 - x0 + 1, y1 - y0 + 1),
    coloring = prepareColoring(meadow);
  if (groundCanvas.width !== width) groundCanvas.width = width;
  if (groundCanvas.height !== height) groundCanvas.height = height;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const color = groundColorAt(coloring, x, y),
        variation = (randomAt(x, y, SEED_VARIATION) - 0.5) * CELL_VARIATION,
        first = ((y - y0) * image.width + x - x0) * 4;
      for (let channel = 0; channel < 3; channel++) image.data[first + channel] = color[channel] + variation;
      image.data[first + 3] = 255;
    }
  groundContext.putImageData(image, x0, y0);
  return groundCanvas;
}
