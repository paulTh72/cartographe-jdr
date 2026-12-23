/**
 * world-decor
 * Pose le décor (arbres, montagnes, herbes, repères des biomes…) sur la carte du monde, bloc par bloc.
 * Étapes : lire le terrain de chaque bloc, agrandir la zone à repeindre aux repères de biome qui ont changé,
 * puis dessiner les champs, à plat sur le sol et de part et d'autre des routes, et enfin les autres blocs du fond
 * vers l'avant. Rien de haut n'est dessiné sous une route (decor-roads) : les arbres et les repères se décalent.
 */
import { appState } from '../core/state.js';
import { DecorBlocks, updateBiomeLandmarks } from '../drawing/biomes/biome-landmarks.js';
import { drawForestFloor, drawForestTrees, isWoodedTerrain } from '../drawing/forest/forest-decor.js';
import { placeTreesOffRoads } from '../drawing/forest/roadside-trees.js';
import { updateMountains } from '../drawing/mountains/mountain-placement.js';
import { decorBlockSize, drawWorldCellDecor } from '../drawing/terrain-decor.js';
import { drawWorldFields } from '../drawing/world-fields/field-drawing.js';
import { SINGLE_SPECIES_FORESTS, isWater } from '../models/terrain.model.js';
import { readFieldRoads, readRoadPoints } from './decor-roads.js';

/** Terrains couverts d'arbres : pas d'arbre dessiné là où passe une rivière. */
const TREES = 'ftj' + SINGLE_SPECIES_FORESTS.join('');
/** Terrain des champs cultivés. */
const FIELDS = 'c';
/** Hauteur dégagée sous une rivière, en part de bloc : plus petit, l'eau coupe la cime des arbres de la rive sud. */
const TREETOP_CLEARANCE = 1;
/** Blocs redessinés sous la zone repeinte : le panache d'un volcan monte jusqu'à trois blocs au-dessus du sien,
 * et une route peut le décaler de deux de plus. */
const BLOCKS_REDRAWN_BELOW = 5;
/** Blocs redessinés au-dessus : le ruisseau d'une montagne source descend de presque deux blocs, un repère décalé
 * par une route de trois. */
const BLOCKS_REDRAWN_ABOVE = 3;
/** Blocs redessinés de chaque côté : une grande montagne déborde de presque trois blocs, un repère décalé de quatre. */
const BLOCKS_REDRAWN_BESIDE = 4;

/**
 * Blocs de décor (de côté B pixels) traversés par une rivière : on n'y dessine pas d'arbres,
 * sinon la rivière les coupe ou les cache à moitié.
 */
function riverBlocks(B: number, nx: number) {
  const out = new Set<number>();
  for (const p of appState.currentMap.paths) {
    if (p.t !== 'riviere' || !p.pts || p.pts.length < 2) continue;
    const P = p.pts,
      wd = Array.isArray(p.wd) && p.wd.length === P.length ? p.wd : null;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1],
        b = P[i],
        half = (wd ? wd[i] : 2.7 * (p.w || 1)) / 2 + B * 0.3,
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.ceil(L / (B / 3)));
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          y = a[1] + ((b[1] - a[1]) * k) / n;
        for (let by = Math.floor((y - half) / B); by <= Math.floor((y + half + B * TREETOP_CLEARANCE) / B); by++)
          for (let bx = Math.floor((x - half) / B); bx <= Math.floor((x + half) / B); bx++) out.add(by * nx + bx);
      }
    }
  }
  return out;
}

/** Rectangle de cases, bords compris. */
export interface CellBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Terrain d'un bloc de décor : celui de sa case en bas à droite. Rien (null) si le bloc est à cheval sur la côte,
 * du côté le moins présent.
 */
function decorBlockTerrain(blockX: number, blockY: number, cellsPerBlock: number): string | null {
  const { w: width, h: height, cells } = appState.currentMap;
  let waterCount = 0,
    cellCount = 0,
    terrain: string | null = null;
  for (let dy = 0; dy < cellsPerBlock; dy++)
    for (let dx = 0; dx < cellsPerBlock; dx++) {
      const x = blockX * cellsPerBlock + dx,
        y = blockY * cellsPerBlock + dy;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const cell = cells[y * width + x];
      cellCount++;
      if (isWater(cell)) waterCount++;
      if (terrain === null || (dx === cellsPerBlock - 1 && dy === cellsPerBlock - 1)) terrain = cell;
    }
  if (terrain === null) return null;
  const mostlyWater = waterCount * 2 >= cellCount;
  return isWater(terrain) === mostlyWater ? terrain : null;
}

/** Les blocs de décor de la carte du monde courante. */
export function readDecorBlocks(): DecorBlocks {
  const cellsPerBlock = decorBlockSize(),
    columns = Math.ceil(appState.currentMap.w / cellsPerBlock),
    rows = Math.ceil(appState.currentMap.h / cellsPerBlock),
    blockSize = cellsPerBlock * appState.cellSize,
    rivers = riverBlocks(blockSize, columns + 2),
    placeBlocks = findPlaceBlocks(blockSize, columns);
  return {
    columns,
    rows,
    terrainAt: (blockX, blockY) => decorBlockTerrain(blockX, blockY, cellsPerBlock),
    hasRiver: (blockX, blockY) => rivers.has(blockY * (columns + 2) + blockX),
    hasPlace: (blockX, blockY) => placeBlocks.has(blockY * columns + blockX),
    roadPointsIn: readRoadPoints(blockSize),
  };
}

/** Blocs couverts par les lieux de la carte : celui de leur pied, ses voisins et ceux du dessus. */
function findPlaceBlocks(blockSize: number, columns: number) {
  const placeBlocks = new Set<number>();
  for (const place of appState.currentMap.objs) {
    const blockX = Math.floor(place.x / blockSize),
      blockY = Math.floor(place.y / blockSize);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) placeBlocks.add((blockY + dy) * columns + blockX + dx);
  }
  return placeBlocks;
}

/** Agrandit la zone à repeindre aux repères des biomes et aux montagnes qui viennent d'apparaître ou de disparaître. */
export function includeChangedLandmarks(decorBlocks: DecorBlocks, box: CellBox): CellBox {
  const cellsPerBlock = decorBlockSize(),
    larger = { ...box };
  for (const { left, top, right, bottom } of [...updateBiomeLandmarks(decorBlocks), ...updateMountains(decorBlocks)]) {
    larger.x0 = Math.min(larger.x0, left * cellsPerBlock);
    larger.y0 = Math.min(larger.y0, top * cellsPerBlock);
    larger.x1 = Math.max(larger.x1, (right + 1) * cellsPerBlock - 1);
    larger.y1 = Math.max(larger.y1, (bottom + 1) * cellsPerBlock - 1);
  }
  return larger;
}

/** Dessine le décor (arbres, montagnes, repères…) des blocs qui touchent la zone à repeindre. */
export function paintWorldDecor(c: CanvasRenderingContext2D, blocks: DecorBlocks, box: CellBox) {
  const cellsPerBlock = decorBlockSize(),
    decorScale = appState.cellSize >= 16 ? 1 : appState.currentMap.dscale || 1,
    firstX = Math.max(0, Math.floor(box.x0 / cellsPerBlock) - BLOCKS_REDRAWN_BESIDE),
    lastX = Math.min(blocks.columns - 1, Math.floor(box.x1 / cellsPerBlock) + BLOCKS_REDRAWN_BESIDE),
    firstY = Math.max(0, Math.floor(box.y0 / cellsPerBlock) - BLOCKS_REDRAWN_ABOVE),
    lastY = Math.min(blocks.rows - 1, Math.floor(box.y1 / cellsPerBlock) + BLOCKS_REDRAWN_BELOW);
  c.save();
  if (decorScale !== 1) {
    const unitScale = (cellsPerBlock * appState.cellSize) / 16;
    c.scale(unitScale, unitScale);
  }
  // les champs d'abord : une parcelle déborde de son bloc, et recouvrirait le pied d'une montagne déjà dessinée
  drawWorldFields(
    c,
    { firstX, firstY, lastX, lastY },
    (blockX, blockY) => blocks.terrainAt(blockX, blockY) === FIELDS,
    readFieldRoads(cellsPerBlock * appState.cellSize),
  );
  const treesAt = placeTreesOffRoads(blocks, { left: firstX, top: firstY, right: lastX, bottom: lastY });
  for (let blockY = firstY; blockY <= lastY; blockY++)
    for (let blockX = firstX; blockX <= lastX; blockX++) {
      const terrain = blocks.terrainAt(blockX, blockY);
      if (terrain === null || (TREES.includes(terrain) && blocks.hasRiver(blockX, blockY))) continue;
      if (isWoodedTerrain(terrain)) drawForestFloor(c, terrain, blockX, blockY);
      else if (terrain !== FIELDS) drawWorldCellDecor(c, terrain, blockX, blockY);
      // aussi hors des bois : une route a pu pousser un arbre jusqu'ici
      drawForestTrees(c, treesAt(blockX, blockY));
    }
  c.restore();
}
