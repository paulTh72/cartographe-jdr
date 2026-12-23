/**
 * city-district-areas
 * Calcule, sur une grille fine (quelques pixels par case), le quartier de chaque point d'un plan de ville,
 * avec des limites qui ne suivent plus les bords des cases :
 * 1. chaque point prend le quartier peint dans sa case ;
 * 2. les coins sont arrondis (chaque point prend le quartier le plus présent autour de lui) ;
 * 3. les rues découpent la ville en pâtés de maisons : un pâté entier prend le quartier le plus présent
 *    chez lui, si bien que deux quartiers se touchent au milieu d'une rue ;
 * 4. les points sous les rues prennent le quartier du pâté le plus proche ;
 * 5. la couleur qui déborde d'une enceinte fermée (rempart ou palissade) est coupée sur le tracé du mur.
 * Les places et l'eau gardent le quartier peint sur leurs cases (une place reste hors quartier).
 * Seules les données enregistrées (cases peintes, tracés) servent : rien n'est tiré au hasard.
 */
import { tracePolyline } from '../paths.drawing.js';
import { PAVING_LETTERS } from '../../models/terrain.model.js';
import type { MapData, MapPath } from '../../models/map.model.js';

/** Points de la grille fine dans le côté d'une case. */
export const DISTRICT_GRID_STEPS_PER_CELL = 4;
/** Rayon, en points de grille, du voisinage qui arrondit les coins des quartiers. */
const CORNER_ROUNDING_RADIUS = 3;
/** Un pâté plus grand que ce nombre de cases n'est pas fermé par les rues (campagne, grande place) : il garde ses cases. */
const LARGEST_BLOCK_IN_CELLS = 60;
/** Largeur des tracés qui découpent les pâtés, en unités de dessin (largeur de leur trait le plus large). */
const BLOCK_DIVIDER_WIDTHS: Record<string, number> = { rue: 17, ruelle: 9, rempart: 11, riviere: 31, quai: 18 };
/** Lettres enregistrées des dalles d'une place et de l'eau (voir CITY_TERRAINS). */
const SQUARE_PAVING = 'q';
const WATER = 'e';
/** Terrains qui gardent le quartier peint sur leurs cases : les places et l'eau ne se remplissent pas avec leur pâté. */
const TERRAINS_KEEPING_PAINTED_DISTRICT = new Set([SQUARE_PAVING, ...PAVING_LETTERS, WATER]);
/** Tracés d'enceinte : une boucle fermée de l'un d'eux borde les quartiers. */
const WALL_PATH_TYPES = new Set(['rempart', 'palissade']);
/** Deux bouts d'une enceinte plus proches que ce nombre de cases : l'enceinte est une boucle fermée. */
const CLOSED_LOOP_GAP_IN_CELLS = 1;
/** Une case peinte à moins de ce nombre de cases de l'intérieur d'une enceinte est coupée au mur. */
const WALL_SPILL_IN_CELLS = 2;
/** Nombre de quartiers possibles (codes '0' à '7', '0' : aucun). */
const DISTRICT_CODE_COUNT = 8;

/** Grille fine des quartiers : un code de quartier (0 : aucun) par point. */
export interface DistrictGrid {
  width: number;
  height: number;
  codes: Uint8Array;
  /** 1 pour les points d'une place ou de l'eau, qui gardent le quartier peint. */
  keepsPaintedDistrict: Uint8Array;
}

/** Chaque point prend le quartier peint dans sa case. */
function readPaintedDistricts(
  districts: string[],
  terrains: string[],
  cellColumns: number,
  cellRows: number,
): DistrictGrid {
  const width = cellColumns * DISTRICT_GRID_STEPS_PER_CELL,
    height = cellRows * DISTRICT_GRID_STEPS_PER_CELL,
    codes = new Uint8Array(width * height),
    keepsPaintedDistrict = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const cell =
        Math.floor(y / DISTRICT_GRID_STEPS_PER_CELL) * cellColumns + Math.floor(x / DISTRICT_GRID_STEPS_PER_CELL);
      codes[y * width + x] = Number(districts[cell]) || 0;
      keepsPaintedDistrict[y * width + x] = TERRAINS_KEEPING_PAINTED_DISTRICT.has(terrains[cell]) ? 1 : 0;
    }
  return { width, height, codes, keepsPaintedDistrict };
}

/** Chaque point prend le quartier le plus présent dans un disque autour de lui : les marches d'escalier s'arrondissent. */
function roundDistrictCorners(grid: DistrictGrid): DistrictGrid {
  const { width, height, codes } = grid,
    rounded = new Uint8Array(codes.length),
    votes = new Uint16Array(DISTRICT_CODE_COUNT),
    radius = CORNER_ROUNDING_RADIUS;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      votes.fill(0);
      for (let dy = -radius; dy <= radius; dy++)
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (dx * dx + dy * dy > radius * radius || nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          votes[codes[ny * width + nx]]++;
        }
      rounded[y * width + x] = mostVoted(votes, codes[y * width + x]);
    }
  return { ...grid, codes: rounded };
}

let knownRounding: { key: string; codes: Uint8Array } | null = null;

/** Les quartiers peints, coins arrondis ; l'arrondi est long, on le garde tant que les quartiers ne changent pas. */
function roundedPaintedDistricts({ dist: districts, cells, w: width, h: height }: MapData): DistrictGrid {
  const painted = readPaintedDistricts(districts!, cells, width, height),
    key = width + '|' + districts!.join('');
  if (knownRounding?.key !== key) knownRounding = { key, codes: roundDistrictCorners(painted).codes };
  // une copie : les étapes suivantes changent les codes sur place
  return { ...painted, codes: knownRounding.codes.slice() };
}

/** Le code qui a le plus de voix ; à égalité, `favorite` garde sa place. */
function mostVoted(votes: ArrayLike<number>, favorite: number): number {
  let best = favorite;
  for (let code = 0; code < DISTRICT_CODE_COUNT; code++) if (votes[code] > votes[best]) best = code;
  return best;
}

/** Les points couverts par une rue, une ruelle, un rempart, une rivière ou un quai (1 : couvert). */
function findStreetPoints(paths: MapPath[], grid: DistrictGrid, cellSize: number): Uint8Array {
  const canvas = document.createElement('canvas');
  canvas.width = grid.width;
  canvas.height = grid.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.scale(DISTRICT_GRID_STEPS_PER_CELL / cellSize, DISTRICT_GRID_STEPS_PER_CELL / cellSize);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#000';
  for (const path of paths) {
    const width = BLOCK_DIVIDER_WIDTHS[path.t];
    if (!width || !path.pts || path.pts.length < 2) continue;
    context.lineWidth = width * (path.w || 1);
    tracePolyline(context, path.pts);
    context.stroke();
  }
  const alpha = context.getImageData(0, 0, grid.width, grid.height).data,
    street = new Uint8Array(grid.width * grid.height);
  for (let i = 0; i < street.length; i++) street[i] = alpha[i * 4 + 3] > 127 ? 1 : 0;
  return street;
}

/** Les quatre voisins d'un point de la grille qui sont dans la grille. */
function forEachNeighbor(grid: DistrictGrid, index: number, visit: (neighbor: number) => void) {
  const x = index % grid.width;
  if (x > 0) visit(index - 1);
  if (x < grid.width - 1) visit(index + 1);
  if (index >= grid.width) visit(index - grid.width);
  if (index < grid.width * (grid.height - 1)) visit(index + grid.width);
}

/** Numérote les pâtés : les morceaux de ville que les rues séparent (−1 sous les rues). */
function numberBlocks(grid: DistrictGrid, street: Uint8Array): { blockOf: Int32Array; blockSizes: number[] } {
  const blockOf = new Int32Array(street.length).fill(-1),
    blockSizes: number[] = [],
    queue = new Int32Array(street.length);
  for (let start = 0; start < street.length; start++) {
    if (street[start] || blockOf[start] >= 0) continue;
    const block = blockSizes.length;
    let head = 0,
      tail = 0;
    queue[tail++] = start;
    blockOf[start] = block;
    while (head < tail)
      forEachNeighbor(grid, queue[head++], (neighbor) => {
        if (street[neighbor] || blockOf[neighbor] >= 0) return;
        blockOf[neighbor] = block;
        queue[tail++] = neighbor;
      });
    blockSizes.push(tail);
  }
  return { blockOf, blockSizes };
}

/** Chaque pâté fermé par les rues prend en entier le quartier le plus présent chez lui. */
function fillBlocksWithTheirDistrict(grid: DistrictGrid, blockOf: Int32Array, blockSizes: number[]) {
  const votes = new Uint32Array(blockSizes.length * DISTRICT_CODE_COUNT),
    largestBlock = LARGEST_BLOCK_IN_CELLS * DISTRICT_GRID_STEPS_PER_CELL * DISTRICT_GRID_STEPS_PER_CELL;
  for (let i = 0; i < grid.codes.length; i++)
    if (blockOf[i] >= 0 && !grid.keepsPaintedDistrict[i]) votes[blockOf[i] * DISTRICT_CODE_COUNT + grid.codes[i]]++;
  const blockDistrict = blockSizes.map((size, block) =>
    size > largestBlock
      ? -1
      : mostVoted(votes.subarray(block * DISTRICT_CODE_COUNT, (block + 1) * DISTRICT_CODE_COUNT), 0),
  );
  for (let i = 0; i < grid.codes.length; i++) {
    const district = blockOf[i] >= 0 && !grid.keepsPaintedDistrict[i] ? blockDistrict[blockOf[i]] : -1;
    if (district >= 0) grid.codes[i] = district;
  }
}

/** Les points sous les rues prennent le quartier du point hors rue le plus proche : la limite passe au milieu de la rue. */
function extendBlocksUnderStreets(grid: DistrictGrid, street: Uint8Array) {
  const queue = new Int32Array(street.length),
    reached = new Uint8Array(street.length);
  let head = 0,
    tail = 0;
  for (let i = 0; i < street.length; i++)
    if (!street[i]) {
      reached[i] = 1;
      queue[tail++] = i;
    }
  while (head < tail) {
    const from = queue[head++];
    forEachNeighbor(grid, from, (neighbor) => {
      if (reached[neighbor] || grid.keepsPaintedDistrict[neighbor]) return;
      reached[neighbor] = 1;
      grid.codes[neighbor] = grid.codes[from];
      queue[tail++] = neighbor;
    });
  }
}

/** Les enceintes fermées du plan : rempart ou palissade dont les deux bouts se rejoignent. */
function findClosedWalls(paths: MapPath[], cellSize: number): MapPath[] {
  return paths.filter((path) => {
    if (!WALL_PATH_TYPES.has(path.t) || !path.pts || path.pts.length < 3) return false;
    const first = path.pts[0],
      last = path.pts[path.pts.length - 1];
    return Math.hypot(first[0] - last[0], first[1] - last[1]) <= CLOSED_LOOP_GAP_IN_CELLS * cellSize;
  });
}

/** Les points à l'intérieur d'une enceinte fermée (1 : dedans), d'après le tracé dessiné du mur. */
function findPointsInsideWalls(walls: MapPath[], grid: DistrictGrid, cellSize: number): Uint8Array {
  const canvas = document.createElement('canvas');
  canvas.width = grid.width;
  canvas.height = grid.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.scale(DISTRICT_GRID_STEPS_PER_CELL / cellSize, DISTRICT_GRID_STEPS_PER_CELL / cellSize);
  context.fillStyle = '#000';
  for (const wall of walls) {
    tracePolyline(context, wall.pts);
    context.closePath();
    context.fill();
  }
  const alpha = context.getImageData(0, 0, grid.width, grid.height).data,
    inside = new Uint8Array(grid.width * grid.height);
  for (let i = 0; i < inside.length; i++) inside[i] = alpha[i * 4 + 3] > 127 ? 1 : 0;
  return inside;
}

/**
 * Les cases proches de l'intérieur d'une enceinte (1 : une case à moins de WALL_SPILL_IN_CELLS cases a
 * un point dedans). Le mur dessiné coupe ses angles : des cases peintes par la génération restent juste dehors.
 */
function findCellsNearInside(inside: Uint8Array, grid: DistrictGrid, cellColumns: number): Uint8Array {
  const steps = DISTRICT_GRID_STEPS_PER_CELL,
    cellRows = Math.ceil(grid.height / steps),
    near = new Uint8Array(cellColumns * cellRows);
  for (let i = 0; i < inside.length; i++) {
    if (!inside[i]) continue;
    const cellX = Math.floor((i % grid.width) / steps),
      cellY = Math.floor(i / grid.width / steps);
    for (
      let y = Math.max(0, cellY - WALL_SPILL_IN_CELLS);
      y <= Math.min(cellRows - 1, cellY + WALL_SPILL_IN_CELLS);
      y++
    )
      for (
        let x = Math.max(0, cellX - WALL_SPILL_IN_CELLS);
        x <= Math.min(cellColumns - 1, cellX + WALL_SPILL_IN_CELLS);
        x++
      )
        near[y * cellColumns + x] = 1;
  }
  return near;
}

/**
 * Hors des murs, un point garde son quartier seulement si sa case est loin du mur (quartier peint exprès
 * hors des murs) : la couleur des cases que le mur coupe, ou qu'il laisse juste dehors, s'arrête sur le mur.
 */
function clipDistrictsToWalls(grid: DistrictGrid, cityMap: MapData, cellSize: number) {
  const walls = findClosedWalls(cityMap.paths, cellSize);
  if (!walls.length) return;
  const inside = findPointsInsideWalls(walls, grid, cellSize),
    cellNearInside = findCellsNearInside(inside, grid, cityMap.w),
    steps = DISTRICT_GRID_STEPS_PER_CELL;
  for (let y = 0; y < grid.height; y++)
    for (let x = 0; x < grid.width; x++) {
      const index = y * grid.width + x,
        cell = Math.floor(y / steps) * cityMap.w + Math.floor(x / steps);
      const paintedOutside = !cellNearInside[cell] && Number(cityMap.dist![cell]) > 0;
      if (!inside[index] && !paintedOutside) grid.codes[index] = 0;
    }
}

/** Le quartier de chaque point du plan, sur la grille fine : coins arrondis, limites au milieu des rues et sur le mur. */
export function computeDistrictGrid(cityMap: MapData, cellSize: number): DistrictGrid {
  const grid = roundedPaintedDistricts(cityMap);
  const street = findStreetPoints(cityMap.paths, grid, cellSize);
  const { blockOf, blockSizes } = numberBlocks(grid, street);
  fillBlocksWithTheirDistrict(grid, blockOf, blockSizes);
  extendBlocksUnderStreets(grid, street);
  clipDistrictsToWalls(grid, cityMap, cellSize);
  return grid;
}
