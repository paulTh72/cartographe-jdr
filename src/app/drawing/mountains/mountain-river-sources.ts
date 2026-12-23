/**
 * mountain-river-sources
 * Trouve où poser les montagnes d'où naît une rivière : au-dessus du premier point de la rivière, si c'est de la
 * montagne et si aucune rivière ni aucune route ne passe ensuite devant le massif.
 */
import { appState } from '../../core/state.js';
import { activeMapStyle } from '../../core/render-style.js';
import { randomAt } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import type { DecorBlocks } from '../biomes/biome-landmarks.js';
import { decorBlockSize } from '../terrain-decor.js';
import { MOUNTAIN_TERRAINS, SNOWY_PEAKS, mountainHeightAt, mountainScale } from './mountain-depth.js';
import { isMountainOnRoad } from './mountain-roads.js';
import type { PlacedMountain } from './mountain-grid.js';
import { MOUNTAIN_MODELS } from './models/mountain-models.js';
import type { MountainModel } from './models/mountain-model.js';

/** Taille d'un bloc de décor, en unités de carte. */
const BLOCK_UNITS = 16;
/** Plus petite hauteur dans la chaîne pour chaque taille de source ; jamais de grande quand la hauteur est uniforme (1). */
const MIN_HEIGHTS = { small: 0, medium: 0.6, large: 1.1 };
/** La rivière de la carte commence un peu avant le bout du ruisseau dessiné, en unités de dessin : pas de trou. */
const OVERLAP = 2;
/** Un ruisseau garde au moins cette part de sa largeur : plus fin, il ne se voit plus. */
const MIN_RIVER_SHARE = 0.5;
/** Largeur d'une rivière à sa source quand elle n'a pas de largeurs enregistrées, en part de son réglage. */
const UNSET_SOURCE_WIDTH = 1.25 * 2.7;
/** Part de la demi-largeur du massif, et de sa hauteur, où aucune rivière ne doit passer. */
const CLEAR_WIDTH = 0.8;
const CLEAR_HEIGHT = 0.8;
/** Largeurs possibles d'un ruisseau : chacune demande une image de plus. */
const SHARE_STEPS = 10;
/** Part de la berge de la rivière que couvre l'eau du ruisseau : ses rives, plus fines, tombent alors sur les siennes. */
const STREAM_BANK_SHARE = 0.6;
/** Une rivière naît au pied d'une chaîne : la taille de sa montagne se lit sur les blocs du dessus. */
const CHAIN_BLOCKS_ABOVE = [0, 1, 2, 3];
/** Graine du tirage du modèle. */
const SEED_SOURCE = 251;

/** Largeur et hauteur d'un modèle, et bout de son cours d'eau, en unités de dessin. */
interface SourceModel {
  index: number;
  model: MountainModel;
  halfWidth: number;
  height: number;
  outletX: number;
  outletY: number;
  outletHalfWidth: number;
}

/** Pied d'une montagne à l'essai, et son échelle. */
interface Reach {
  x: number;
  y: number;
  scale: number;
}

/** Modèles de source, du plus grand au plus petit. */
const SOURCE_MODELS: SourceModel[] = MOUNTAIN_MODELS.map((model, index) => ({ model, index }))
  .filter(({ model }) => model.rivers)
  .map(({ model, index }) => {
    const points = model.masses.flatMap(({ crest }) => crest),
      // le cours principal est celui qui descend le plus bas
      ends = model.rivers.map((course) => course[course.length - 1]).sort((first, second) => first[1] - second[1]),
      [outletX, outletHeight, outletHalfWidth] = ends[0];
    return {
      index,
      model,
      halfWidth: Math.max(...points.map(([x]) => Math.abs(x))),
      height: Math.max(...points.map(([, height]) => height)),
      outletX,
      outletY: -outletHeight,
      outletHalfWidth,
    };
  })
  .reverse();

/** Une montagne source, sa rivière et la demi-largeur du ruisseau qui les relie, en pixels de carte. */
export interface RiverSource {
  river: MapPath;
  mountain: PlacedMountain;
  streamHalfWidth: number;
}

/** Les montagnes sources de la carte, une par rivière au plus. */
export function findRiverSources(blocks: DecorBlocks, paths: MapPath[]): RiverSource[] {
  const unitsPerPixel = BLOCK_UNITS / (decorBlockSize() * appState.cellSize),
    bankWidth = activeMapStyle.current.coast.line[1],
    rivers = paths
      .filter(({ t: type, pts: points }) => type === 'riviere' && points?.length > 1)
      .map((path) => ({
        river: path,
        points: path.pts.map(([x, y]) => [x * unitsPerPixel, y * unitsPerPixel]),
        streamHalfWidth: (path.wd?.[0] ?? (path.w || 1) * UNSET_SOURCE_WIDTH) / 2 + bankWidth * STREAM_BANK_SHARE,
      })),
    allPoints = rivers.flatMap(({ points }) => points);
  return rivers
    .map(({ river, points, streamHalfWidth }) => ({
      river,
      mountain: sourceMountain(blocks, points[0], streamHalfWidth * unitsPerPixel, allPoints),
      streamHalfWidth,
    }))
    .filter(({ mountain }) => mountain !== null);
}

/** La plus grande montagne source qui tient au-dessus de `source`, ou null. */
function sourceMountain(
  blocks: DecorBlocks,
  [sourceX, sourceY]: number[],
  streamHalfWidth: number,
  riverPoints: number[][],
): PlacedMountain | null {
  const blockX = Math.floor(sourceX / BLOCK_UNITS),
    blockY = findMountainBlock(blocks, blockX, Math.floor(sourceY / BLOCK_UNITS));
  if (blockY === null) return null;
  const height = Math.max(...CHAIN_BLOCKS_ABOVE.map((above) => mountainHeightAt(blockX, blockY - above))),
    first = Math.floor(randomAt(Math.round(sourceX), Math.round(sourceY), SEED_SOURCE) * 2),
    // les deux modèles d'une même taille s'échangent au hasard, l'ordre des tailles reste
    candidates = [...SOURCE_MODELS].sort((one, other) =>
      one.model.size === other.model.size ? (first ? one.index - other.index : other.index - one.index) : 0,
    );
  for (const candidate of candidates) {
    const { size } = candidate.model,
      scale = mountainScale(size, height),
      x = sourceX - candidate.outletX * scale,
      y = sourceY - (candidate.outletY - OVERLAP) * scale,
      reach = { x, y, scale };
    if (height < MIN_HEIGHTS[size] || hidesPlace(blocks, candidate, reach)) continue;
    if (riverPoints.some((point) => isInFront(point, candidate, reach))) continue;
    if (isMountainOnRoad(blocks.roadPointsIn, { modelIndex: candidate.index, ...reach })) continue;
    const riverShare = Math.max(MIN_RIVER_SHARE, Math.min(1, streamHalfWidth / scale / candidate.outletHalfWidth));
    return {
      blockX,
      blockY,
      x,
      y,
      size,
      scale,
      modelIndex: candidate.index,
      snowy: blocks.terrainAt(blockX, blockY) === SNOWY_PEAKS,
      // arrondie : les sources de largeurs voisines partagent la même image
      riverShare: Math.round(riverShare * SHARE_STEPS) / SHARE_STEPS,
    };
  }
  return null;
}

/** Le bloc de montagne de la source, ou celui juste au-dessus : une rivière naît souvent au pied d'une chaîne. */
function findMountainBlock(blocks: DecorBlocks, blockX: number, sourceBlockY: number): number | null {
  for (const blockY of [sourceBlockY, sourceBlockY - 1]) {
    const terrain = blocks.terrainAt(blockX, blockY);
    if (terrain && MOUNTAIN_TERRAINS.includes(terrain)) return blockY;
  }
  return null;
}

/** Une ville ou un château derrière le massif serait dessiné par-dessus lui. */
function hidesPlace(blocks: DecorBlocks, { halfWidth, height }: SourceModel, { x, y, scale }: Reach) {
  const lastX = Math.floor((x + halfWidth * scale * CLEAR_WIDTH) / BLOCK_UNITS);
  for (let blockY = Math.floor((y - height * scale) / BLOCK_UNITS); blockY <= Math.floor(y / BLOCK_UNITS); blockY++)
    for (let blockX = Math.floor((x - halfWidth * scale * CLEAR_WIDTH) / BLOCK_UNITS); blockX <= lastX; blockX++)
      if (blocks.hasPlace(blockX, blockY)) return true;
  return false;
}

/** Une rivière qui passe là serait dessinée par-dessus le massif. */
function isInFront([pointX, pointY]: number[], { halfWidth, height }: SourceModel, { x, y, scale }: Reach) {
  return (
    Math.abs(pointX - x) < halfWidth * scale * CLEAR_WIDTH && pointY < y && pointY > y - height * scale * CLEAR_HEIGHT
  );
}
