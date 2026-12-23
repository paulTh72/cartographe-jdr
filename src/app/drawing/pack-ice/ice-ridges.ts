/**
 * ice-ridges
 * Place les blocs de glace : en longues crêtes sur les « crêtes et blocs », là où deux plaques se sont heurtées, et en
 * petites files rares sur les grandes plaques. Tout suit la position, sans tirage au hasard.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { ICE_FLOES, type PackIceLetter, RIDGED_ICE } from '../../models/terrain.model.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise } from '../marshes/marsh-water.js';
import { ICE_BLOCK_VARIANTS, type IceBlock } from './ice-blocks.js';
import { cellAt, indexSites, scatterSites } from './ice-sites.js';
import type { IceShape } from './ice-shape.js';

/** Écart entre deux crêtes, et entre deux places de bloc : plus petit, plus de crêtes, plus de blocs. */
const RIDGE_SPACING = 48;
const BLOCK_SPACING = 2.7;
/** Sous ce bruit, la crête s'interrompt ; au-dessus, elle s'élargit d'autant. */
const RIDGE_THRESHOLD = 0.5;
const RIDGE_WIDENING = 5.5;
/** Glace nécessaire sous un bloc. */
const FOOT_LEVEL = 1.5;
/** Les petites files des grandes plaques : écart, part des places occupées, et blocs par file. */
const ROW_SPACING = 30;
const EMPTY_ROW_SHARE = 0.55;
const BLOCKS_PER_ROW = 7;
const SHORTEST_ROW = 5;
/** Modèles bas, pour ces files. */
const LOW_BLOCKS = [0, 2, 4];
const SEEDS = { ridge: 1901, bend: 1911, width: 1921, block: 1931, row: 1951 };

/** Les blocs d'une banquise, du fond vers l'avant. */
export function placeIceBlocks(letter: PackIceLetter, shape: IceShape, box: UnitBox): IceBlock[] {
  const blocks = letter === RIDGED_ICE ? raiseRidges(shape, box) : letter === ICE_FLOES ? raiseRows(shape, box) : [];
  return blocks.sort((first, second) => first.y - second.y);
}

/** Des blocs le long des lignes où les plaques se sont heurtées. */
function raiseRidges({ levelAt }: IceShape, box: UnitBox): IceBlock[] {
  const ridgesNear = indexSites(scatterSites(box, RIDGE_SPACING, SEEDS.ridge), RIDGE_SPACING),
    blocks: IceBlock[] = [];
  for (const { x, y, chance } of scatterSites(box, BLOCK_SPACING, SEEDS.block)) {
    if (levelAt(x, y) < FOOT_LEVEL) continue;
    const bentX = x + (smoothNoise(x / 8, y / 8, SEEDS.bend) - 0.5) * 9,
      bentY = y + (smoothNoise(x / 8, y / 8, SEEDS.bend + 1) - 0.5) * 9,
      width = smoothNoise(x / 13, y / 13, SEEDS.width),
      distance = cellAt(ridgesNear(bentX, bentY), bentX, bentY)?.edgeDistance ?? Infinity;
    if (width < RIDGE_THRESHOLD || distance > 0.9 + RIDGE_WIDENING * (width - RIDGE_THRESHOLD)) continue;
    const variety = (chance * 89) % 1;
    blocks.push({
      x,
      y,
      size: (1.1 + 2.4 * chance ** 1.5) * (0.72 + 0.8 * width) * (1 - 0.14 * Math.min(4, distance)),
      variant: Math.floor(variety * ICE_BLOCK_VARIANTS),
      isMirrored: (variety * 53) % 1 < 0.5,
    });
  }
  return blocks;
}

/** Quelques petites files de blocs bas. */
function raiseRows({ levelAt }: IceShape, box: UnitBox): IceBlock[] {
  const blocks: IceBlock[] = [];
  for (const start of scatterSites(box, ROW_SPACING, SEEDS.row, EMPTY_ROW_SHARE)) {
    const row: IceBlock[] = [],
      seed = Math.floor(start.chance * 1e6);
    let { x, y } = start,
      angle = (start.chance - 0.5) * 1.2;
    for (let rank = 0; rank < BLOCKS_PER_ROW && levelAt(x, y) >= FOOT_LEVEL; rank++) {
      const chance = randomAt(seed, rank, SEEDS.row);
      row.push({
        x,
        y,
        size: 0.6 + chance * 1.3,
        variant: LOW_BLOCKS[Math.floor(((chance * 71) % 1) * LOW_BLOCKS.length)],
        isMirrored: (chance * 53) % 1 < 0.5,
      });
      angle += (((chance * 31) % 1) - 0.5) * 0.7;
      x += Math.cos(angle) * 1.7;
      y += Math.sin(angle) * 1.3;
    }
    if (row.length >= SHORTEST_ROW) blocks.push(...row);
  }
  return blocks;
}
