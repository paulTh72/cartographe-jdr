/**
 * pack-ice
 * Les cinq banquises de la carte du monde (grandes plaques, crêpes, glace craquelée, crêtes et blocs, falaise).
 * Étapes : regrouper les cases voisines d'une même banquise en zones, calculer les plaques et les blocs de chaque zone
 * (gardés en mémoire tant que la zone ne change pas), puis peindre l'eau de toutes les zones, et enfin leur glace.
 */
import { isPackIce, isWater, type PackIceLetter } from '../../models/terrain.model.js';
import { findCellAreas } from '../cell-areas.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { BLOCK_UNITS } from '../marshes/marsh-planting.js';
import { growBox } from './ice-brush.js';
import { drawIceBlock, type IceBlock } from './ice-blocks.js';
import { ICE_THICKNESS } from './ice-levels.js';
import { paintIcePlates } from './ice-plates.js';
import { placeIceBlocks } from './ice-ridges.js';
import { type IceArea, type IceShape, shapeIce, unitBoxOf } from './ice-shape.js';
import { type IceTones, iceTones } from './ice-tones.js';
import { paintIceWater } from './ice-water.js';

/** Ce qu'il faut savoir de la carte pour y placer la banquise. */
export interface IceMap {
  cells: string[];
  width: number;
  height: number;
  cellsPerBlock: number;
}

/** Rectangle de cases à repeindre, bords compris. */
interface CellRectangle {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Une banquise d'un seul tenant, prête à dessiner. */
export interface IceZone {
  letter: PackIceLetter;
  box: UnitBox;
  shape: IceShape;
  blocks: IceBlock[];
}

/** Débord d'un changement autour d'une case, en blocs : une plaque du cœur change de taille un peu plus loin. */
const REACH_BLOCKS = 3;
/** Cases de terre ajoutées autour d'une zone : la glace va jusqu'à la côte lissée, où le dessin est coupé. */
const SHORE_CELLS = 2;
/** Débord d'un bloc de glace autour de son pied, en unités de dessin. */
const ICE_BLOCK_REACH = 8;

/** Zones de la carte courante, rangées par signature (leur terrain, leurs cases et la côte). */
let zones = new Map<string, IceZone>();
/** Banquise de chaque case au dernier passage (chaîne vide ailleurs), pour savoir ce qui a changé. */
let previousIce: string[] = [];

/**
 * Recalcule les banquises de la carte (à appeler avant de peindre le décor). Renvoie les cases à repeindre parce
 * qu'une banquise y a changé.
 */
export function updatePackIce(map: IceMap): CellRectangle[] {
  const { cells, width, cellsPerBlock } = map,
    knownZones = zones;
  zones = new Map();
  for (const cellIndexes of findCellAreas(map, isPackIce)) {
    const area = createArea(map, cellIndexes),
      signature = signatureOf(map, area);
    zones.set(signature, knownZones.get(signature) ?? createIceZone(area));
  }
  const ice = cells.map((cell) => (isPackIce(cell) ? cell : '')),
    before = previousIce,
    reach = REACH_BLOCKS * cellsPerBlock;
  previousIce = ice;
  if (before.length !== ice.length) return [];
  return ice.flatMap((letter, index) => {
    if (letter === before[index]) return [];
    const x = index % width,
      y = Math.floor(index / width);
    return [{ left: x - reach, top: y - reach, right: x + reach, bottom: y + reach }];
  });
}

/** Les cases d'une zone, élargies à la côte voisine. */
function createArea(map: IceMap, cellIndexes: number[]): IceArea {
  const { cells, width, height, cellsPerBlock } = map,
    members = new Set(cellIndexes),
    columns = cellIndexes.map((index) => index % width),
    rowOf = (index: number) => Math.floor(index / width),
    firstColumn = columns.reduce((least, column) => Math.min(least, column)) - SHORE_CELLS,
    lastColumn = columns.reduce((most, column) => Math.max(most, column)) + SHORE_CELLS,
    firstRow = rowOf(cellIndexes[0]) - SHORE_CELLS,
    lastRow = rowOf(cellIndexes[cellIndexes.length - 1]) + SHORE_CELLS,
    // la banquise continue au-delà du bord de la carte : elle n'en suit pas le cadre
    indexAt = (cellX: number, cellY: number) =>
      Math.max(0, Math.min(height - 1, cellY)) * width + Math.max(0, Math.min(width - 1, cellX));
  return {
    letter: cells[cellIndexes[0]] as PackIceLetter,
    firstColumn,
    firstRow,
    columns: lastColumn - firstColumn + 1,
    rows: lastRow - firstRow + 1,
    cellUnits: BLOCK_UNITS / cellsPerBlock,
    contains: (cellX, cellY) => {
      const index = indexAt(cellX, cellY);
      return members.has(index) || !isWater(cells[index]);
    },
    containsAnyIce: (cellX, cellY) => {
      const cell = cells[indexAt(cellX, cellY)];
      return isPackIce(cell) || !isWater(cell);
    },
  };
}

/** Texte qui change dès que la forme de la zone peut changer : ses cases, la côte et les banquises voisines. */
function signatureOf({ width, cellsPerBlock }: IceMap, area: IceArea): string {
  const { letter, firstColumn, firstRow, columns, rows, contains, containsAnyIce } = area,
    marks: string[] = [];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const cellX = firstColumn + column,
        cellY = firstRow + row;
      marks.push(contains(cellX, cellY) ? '#' : containsAnyIce(cellX, cellY) ? '+' : '.');
    }
  return [letter, width, cellsPerBlock, firstColumn, firstRow, columns, marks.join('')].join();
}

/** Calcule la forme et les blocs d'une banquise. */
export function createIceZone(area: IceArea): IceZone {
  const box = unitBoxOf(area),
    shape = shapeIce(area);
  return { letter: area.letter, box, shape, blocks: placeIceBlocks(area.letter, shape, box) };
}

/** Peint les banquises qui touchent `box` : l'eau de toutes d'abord, pour qu'aucune n'assombrisse la glace d'à côté. */
export function paintPackIce(c: CanvasRenderingContext2D, box: UnitBox) {
  if (zones.size) paintIceZones(c, [...zones.values()], box, iceTones());
}

/** Peint les zones données dans le rectangle `box`. */
export function paintIceZones(c: CanvasRenderingContext2D, iceZones: IceZone[], box: UnitBox, tones: IceTones) {
  const visible = iceZones.flatMap((zone) => {
    const part = intersect(box, growBox(zone.box, BLOCK_UNITS));
    return part ? [{ zone, part }] : [];
  });
  for (const { zone, part } of visible) paintIceWater(c, zone.shape, tones, ICE_THICKNESS[zone.letter], part);
  for (const { zone, part } of visible) {
    paintIcePlates(c, { letter: zone.letter, shape: zone.shape, tones }, part);
    const { left, top, right, bottom } = growBox(part, ICE_BLOCK_REACH);
    for (const block of zone.blocks)
      if (block.x > left && block.x < right && block.y > top && block.y < bottom) drawIceBlock(c, block, tones);
  }
}

/** La partie commune à deux rectangles, ou rien. */
function intersect(first: UnitBox, second: UnitBox): UnitBox | null {
  const common = {
    left: Math.max(first.left, second.left),
    top: Math.max(first.top, second.top),
    right: Math.min(first.right, second.right),
    bottom: Math.min(first.bottom, second.bottom),
  };
  return common.left < common.right && common.top < common.bottom ? common : null;
}
