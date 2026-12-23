/**
 * roadside-trees
 * Range les arbres d'une zone de la carte du monde par bloc de décor, en décalant ceux que toucherait une route.
 * Un arbre décalé est rangé dans le bloc où il arrive : il est dessiné avec ses nouveaux voisins, du fond vers l'avant.
 */
import { isWater } from '../../models/terrain.model.js';
import type { DecorBlocks } from '../biomes/biome-landmarks.js';
import { MOUNTAIN_TERRAINS } from '../mountains/mountain-depth.js';
import type { BlockBox } from '../mountains/mountain-grid.js';
import { findShiftOffRoad } from '../road-shift.js';
import { type ForestTree, forestTreesAt, isWoodedTerrain, treeBox } from './forest-decor.js';

/** Côté d'un bloc de décor, en unités de dessin. */
const BLOCK_UNITS = 16;
/** Blocs lus autour de la zone : un arbre qui se décale peut y entrer. */
const BLOCKS_AROUND = 3;
/** Lettre des champs cultivés : un arbre n'y est pas poussé, il cacherait les parcelles. */
const FARMLAND = 'c';

/** Un arbre peut-il être poussé sur ce bloc ? */
function canReceiveTree(blocks: DecorBlocks, blockX: number, blockY: number) {
  const terrain = blocks.terrainAt(blockX, blockY);
  return (
    terrain !== null &&
    !isWater(terrain) &&
    terrain !== FARMLAND &&
    !MOUNTAIN_TERRAINS.includes(terrain) &&
    !blocks.hasRiver(blockX, blockY) &&
    !blocks.hasPlace(blockX, blockY)
  );
}

/** L'arbre, décalé au bord de la route s'il le faut ; null s'il n'y a pas de place assez près. */
function moveOffRoad(blocks: DecorBlocks, tree: ForestTree): ForestTree | null {
  const shift = findShiftOffRoad((shiftX, shiftY) => {
    const x = tree.x + shiftX,
      y = tree.y + shiftY,
      isMoved = shiftX !== 0 || shiftY !== 0;
    if (isMoved && !canReceiveTree(blocks, Math.floor(x / BLOCK_UNITS), Math.floor(y / BLOCK_UNITS))) return false;
    return !blocks.roadPointsIn(treeBox({ ...tree, x, y })).length;
  });
  return shift && { ...tree, x: tree.x + shift[0], y: tree.y + shift[1] };
}

/** Les arbres à dessiner dans chaque bloc de la zone `box` (en blocs), du fond vers l'avant. */
export function placeTreesOffRoads(
  blocks: DecorBlocks,
  box: BlockBox,
): (blockX: number, blockY: number) => ForestTree[] {
  const treesByBlock = new Map<string, ForestTree[]>();
  for (let blockY = box.top - BLOCKS_AROUND; blockY <= box.bottom + BLOCKS_AROUND; blockY++)
    for (let blockX = box.left - BLOCKS_AROUND; blockX <= box.right + BLOCKS_AROUND; blockX++) {
      const terrain = blocks.terrainAt(blockX, blockY);
      if (terrain === null || !isWoodedTerrain(terrain) || blocks.hasRiver(blockX, blockY)) continue;
      for (const tree of forestTreesAt(terrain, blockX, blockY)) {
        const placed = moveOffRoad(blocks, tree);
        if (!placed) continue;
        const isMoved = placed.x !== tree.x || placed.y !== tree.y,
          key = isMoved
            ? `${Math.floor(placed.x / BLOCK_UNITS)},${Math.floor(placed.y / BLOCK_UNITS)}`
            : `${blockX},${blockY}`;
        treesByBlock.set(key, [...(treesByBlock.get(key) ?? []), placed]);
      }
    }
  for (const trees of treesByBlock.values()) trees.sort((first, second) => first.y - second.y);
  return (blockX, blockY) => treesByBlock.get(`${blockX},${blockY}`) ?? [];
}
