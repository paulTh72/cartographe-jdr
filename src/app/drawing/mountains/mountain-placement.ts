/**
 * mountain-placement
 * Choisit la montagne de chaque endroit des chaînes de la carte du monde.
 * Étapes :
 *   1. une montagne source là où naît une rivière (mountain-river-sources) ;
 *   2. les grandes montagnes au cœur des chaînes, puis les moyennes, puis les petites dans les places qui restent ;
 *   3. pour chacune, un modèle de sa taille que ses voisines n'ont pas ; si une route passerait dessus, la place reste
 *      à une plus petite, ou vide.
 * Tout suit des tirages fixés par la position : une même carte se dessine toujours pareil.
 */
import { appState } from '../../core/state.js';
import { randomAt } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import { type DecorBlocks, isSwatchDrawing } from '../biomes/biome-landmarks.js';
import { MOUNTAIN_TERRAINS, SNOWY_PEAKS, mountainHeightAt, mountainScale } from './mountain-depth.js';
import { drawMountainImage } from './models/mountain-image.js';
import { MOUNTAIN_MODELS } from './models/mountain-models.js';
import type { MountainSize } from './models/mountain-model.js';
import { findRiverSources } from './mountain-river-sources.js';
import { isMountainOnRoad } from './mountain-roads.js';
import { MountainGrid, type PlacedMountain } from './mountain-grid.js';

/** Règle de pose d'une taille de montagne. */
interface SizeRule {
  size: MountainSize;
  /** Hauteur dans la chaîne à partir de laquelle cette taille est permise. */
  minHeight: number;
  /** Blocs sans rivière ni lieu, de chaque côté et au-dessus du pied. */
  beside: number;
  above: number;
}

/** Les tailles, dans l'ordre de pose. */
const SIZE_RULES: SizeRule[] = [
  { size: 'large', minHeight: 1.2, beside: 1, above: 1 },
  { size: 'medium', minHeight: 0.7, beside: 1, above: 0 },
  { size: 'small', minHeight: 0, beside: 0, above: 0 },
];
/** Une montagne n'a pas le modèle de ses voisines jusqu'à cette distance, en blocs. */
const SAME_MODEL_DISTANCE = 5;
/** Taille d'un bloc de décor, en unités de carte, et pied d'une montagne dans son bloc, avec son écart au hasard. */
const BLOCK_UNITS = 16;
const FOOT_X = 8;
const FOOT_Y = 13;
const FOOT_SHIFT_X = 11;
const FOOT_SHIFT_Y = 6;
/** Graines des tirages. */
const SEEDS = { order: 241, model: 242, x: 243, y: 244 };

/** Montagnes de la carte courante. */
let mountains = new MountainGrid(0, 0);
/** Rivières qui naissent dans une montagne source, et la demi-largeur (pixels de carte) du ruisseau qui en descend. */
let streamHalfWidths = new WeakMap<MapPath, number>();

/** Demi-largeur du ruisseau de montagne qui rejoint la source de la rivière, ou undefined s'il n'y en a pas. */
export const mountainStreamHalfWidth = (river: MapPath) => streamHalfWidths.get(river);

/** Modèles qui ne sont pas des sources, par taille. */
const modelsOfSize = (size: MountainSize) =>
  MOUNTAIN_MODELS.map((model, index) => ({ model, index }))
    .filter(({ model }) => model.size === size && !model.rivers)
    .map(({ index }) => index);
const MODELS: Record<MountainSize, number[]> = {
  small: modelsOfSize('small'),
  medium: modelsOfSize('medium'),
  large: modelsOfSize('large'),
};

/**
 * Choisit de nouveau les montagnes de toute la carte (à appeler avant de peindre le décor). Renvoie les blocs à
 * repeindre parce qu'une montagne y a changé : agrandir une chaîne peut en changer une hors du coup de pinceau.
 */
export function updateMountains(blocks: DecorBlocks) {
  const chosen = new MountainGrid(blocks.columns, blocks.rows),
    sites = findMountainSites(blocks);
  streamHalfWidths = new WeakMap();
  for (const { river, mountain, streamHalfWidth } of findRiverSources(blocks, appState.currentMap.paths)) {
    if (!chosen.isFree(mountain)) continue;
    chosen.add(mountain);
    streamHalfWidths.set(river, streamHalfWidth);
  }
  for (const rule of SIZE_RULES) for (const site of sites) placeMountain(blocks, chosen, rule, site);
  const changed = mountains.changesTo(chosen);
  mountains = chosen;
  return changed;
}

/** Un bloc de montagne et sa hauteur dans la chaîne. */
interface MountainSite {
  blockX: number;
  blockY: number;
  height: number;
}

/** Tous les blocs de montagne, dans un ordre au hasard : la pose ne suit pas les lignes de la carte. */
function findMountainSites(blocks: DecorBlocks): MountainSite[] {
  const sites: (MountainSite & { order: number })[] = [];
  for (let blockY = 0; blockY < blocks.rows; blockY++)
    for (let blockX = 0; blockX < blocks.columns; blockX++) {
      const terrain = blocks.terrainAt(blockX, blockY);
      if (!terrain || !MOUNTAIN_TERRAINS.includes(terrain)) continue;
      const height = mountainHeightAt(blockX, blockY);
      sites.push({ blockX, blockY, height, order: randomAt(blockX, blockY, SEEDS.order) });
    }
  return sites.sort((first, second) => first.order - second.order);
}

/** Pose une montagne de la taille de la règle sur un bloc, si elle y tient. */
function placeMountain(
  blocks: DecorBlocks,
  placed: MountainGrid,
  rule: SizeRule,
  { blockX, blockY, height }: MountainSite,
) {
  if (height < rule.minHeight || !isClear(blocks, rule, blockX, blockY)) return;
  const shift = (seed: number, range: number) => (randomAt(blockX, blockY, seed) - 0.5) * range,
    mountain: PlacedMountain = {
      blockX,
      blockY,
      x: blockX * BLOCK_UNITS + FOOT_X + shift(SEEDS.x, FOOT_SHIFT_X),
      y: blockY * BLOCK_UNITS + FOOT_Y + shift(SEEDS.y, FOOT_SHIFT_Y),
      size: rule.size,
      scale: mountainScale(rule.size, height),
      modelIndex: 0,
      snowy: blocks.terrainAt(blockX, blockY) === SNOWY_PEAKS,
    };
  if (!placed.isFree(mountain)) return;
  mountain.modelIndex = chooseModel(placed, mountain);
  if (isMountainOnRoad(blocks.roadPointsIn, mountain)) return;
  placed.add(mountain);
}

/** Ni rivière ni lieu sous la montagne : ils seraient dessinés par-dessus elle. */
function isClear(blocks: DecorBlocks, rule: SizeRule, blockX: number, blockY: number) {
  for (let y = blockY - rule.above; y <= blockY; y++)
    for (let x = blockX - rule.beside; x <= blockX + rule.beside; x++)
      if (blocks.hasRiver(x, y) || blocks.hasPlace(x, y)) return false;
  return true;
}

/** Modèle tiré au hasard, puis le suivant tant qu'une voisine l'a déjà. */
function chooseModel(placed: MountainGrid, { blockX, blockY, size }: PlacedMountain) {
  const models = MODELS[size],
    used = new Set(placed.near(blockX, blockY, SAME_MODEL_DISTANCE).map(({ modelIndex }) => modelIndex)),
    first = Math.floor(randomAt(blockX, blockY, SEEDS.model) * models.length),
    inOrder = [...models.slice(first), ...models.slice(0, first)];
  return inOrder.find((modelIndex) => !used.has(modelIndex)) ?? inOrder[0];
}

/** Dessine la montagne du bloc, de terrain `terrain`, s'il en porte une. */
export function drawMountainAt(c: CanvasRenderingContext2D, terrain: string, blockX: number, blockY: number) {
  if (isSwatchDrawing()) return drawSwatchMountain(c, terrain === SNOWY_PEAKS, blockX, blockY);
  for (const { modelIndex, snowy, riverShare, x, y, scale } of mountains.at(blockX, blockY))
    drawMountainImage(c, modelIndex, { snowy, riverShare }, { x, y, scale });
}

/** Sur une vignette, qui n'a pas de chaînes : un modèle moyen tous les deux blocs, en quinconce. */
function drawSwatchMountain(c: CanvasRenderingContext2D, snowy: boolean, blockX: number, blockY: number) {
  if ((blockX + blockY) % 2) return;
  const modelIndex = MODELS.medium[(blockX * 2 + blockY * 3) % MODELS.medium.length],
    place = { x: blockX * BLOCK_UNITS + FOOT_X, y: blockY * BLOCK_UNITS + FOOT_Y, scale: mountainScale('medium', 1) };
  drawMountainImage(c, modelIndex, { snowy }, place);
}
