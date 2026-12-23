/**
 * marshes
 * Les marais de la carte du monde (roselière, tourbière, marécage aux cyprès, mangrove).
 * Étapes : regrouper les cases voisines d'un même marais en zones, calculer la forme de l'eau et les plantes de chaque
 * zone (gardées en mémoire tant que la zone ne change pas), puis peindre le sol, et les plantes ligne par ligne.
 */
import { isMarsh, type MarshLetter } from '../../models/terrain.model.js';
import { type MarshGround, paintMarshGround, type UnitBox } from './marsh-ground.js';
import { BLOCK_UNITS, plantMarsh } from './marsh-planting.js';
import { drawMarshPlant, isTree, type MarshPlant } from './marsh-plants.js';
import { courseInside, openRiverBanks, type RiverCourse } from './marsh-rivers.js';
import { type MarshArea, type MarshShape, shapeMarsh } from './marsh-shape.js';
import { marshPlantTones, marshTonesFor } from './marsh-tones.js';

/** Ce qu'il faut savoir de la carte pour y placer les marais. */
export interface MarshMap {
  cells: string[];
  width: number;
  height: number;
  cellsPerBlock: number;
  /** Une rivière ou un lieu occupe-t-il ce point, en unités de dessin ? On n'y met pas de plante. */
  hasRiverAt: (x: number, y: number) => boolean;
  hasPlaceAt: (x: number, y: number) => boolean;
  /** Une route passe-t-elle dans ce rectangle ? Elle couperait la plante. */
  hasRoadIn: (box: UnitBox) => boolean;
}

/** Rectangle de cases à repeindre, bords compris. */
interface CellRectangle {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Un marais d'un seul tenant, prêt à dessiner. */
interface MarshZone {
  area: MarshArea;
  shape: MarshShape;
  plants: MarshPlant[];
}

/** Débord d'un changement autour d'une case, en blocs : les rives bougent, et les arbres dépassent vers le haut. */
const REACH_BESIDE = 2;
const REACH_ABOVE = 3;
const REACH_BELOW = 2;
/** Débord d'une plante de marais autour de son pied, en unités de dessin. */
const PLANT_REACH = 24;
/** Hauteur d'un arbre pour une unité de taille, et écart entre deux points où l'on cherche la rivière. */
const TREE_HEIGHT = 3;
const RIVER_CHECK_STEP = 3;
/** Hauteur d'une petite plante, puis demi-largeurs, pour une unité de taille. */
const SMALL_PLANT_HEIGHT = 5;
const SMALL_PLANT_HALF_WIDTH = 3;
const TREE_HALF_WIDTH = 1.1;

/** Zones de la carte courante, rangées par signature (leur terrain et leurs cases). */
let zones = new Map<string, MarshZone>();
/** Plantes de la carte courante, rangées par ligne de blocs puis du fond vers l'avant. */
let plantsByRow = new Map<number, MarshPlant[]>();
/** Marais de chaque case au dernier passage (chaîne vide ailleurs), pour savoir ce qui a changé. */
let previousMarshes: string[] = [];

/**
 * Recalcule les marais de la carte (à appeler avant de peindre le décor). Renvoie les cases à repeindre parce qu'un
 * marais y a changé : une rive bouge un peu plus loin que le coup de pinceau.
 */
export function updateMarshes(map: MarshMap): CellRectangle[] {
  const knownZones = zones;
  zones = new Map();
  for (const cellIndexes of findMarshAreas(map)) {
    const signature = [map.cells[cellIndexes[0]], map.width, map.cellsPerBlock, ...cellIndexes].join();
    zones.set(signature, knownZones.get(signature) ?? createZone(map, cellIndexes));
  }
  plantsByRow = sortPlantsByRow(map);
  const marshes = map.cells.map((cell) => (isMarsh(cell) ? cell : '')),
    before = previousMarshes;
  previousMarshes = marshes;
  if (before.length !== marshes.length) return [];
  return marshes.flatMap((marsh, i) => (marsh === before[i] ? [] : [reachAround(map, i)]));
}

/** Les cases qu'un changement de la case `index` oblige à repeindre. */
function reachAround({ width, cellsPerBlock }: MarshMap, index: number): CellRectangle {
  const x = index % width,
    y = Math.floor(index / width);
  return {
    left: x - REACH_BESIDE * cellsPerBlock,
    top: y - REACH_ABOVE * cellsPerBlock,
    right: x + REACH_BESIDE * cellsPerBlock,
    bottom: y + REACH_BELOW * cellsPerBlock,
  };
}

/** Numéros des cases de chaque marais d'un seul tenant (cases voisines par un côté, de même lettre). */
function findMarshAreas({ cells, width }: MarshMap): number[][] {
  const visited = new Set<number>(),
    areas: number[][] = [];
  cells.forEach((letter, start) => {
    if (!isMarsh(letter) || visited.has(start)) return;
    visited.add(start);
    const area = [start];
    // la zone s'allonge pendant qu'on la parcourt, de voisine en voisine
    for (const index of area) {
      const column = index % width,
        neighbors = [index - width, index + width];
      if (column > 0) neighbors.push(index - 1);
      if (column < width - 1) neighbors.push(index + 1);
      for (const next of neighbors)
        if (cells[next] === letter && !visited.has(next)) {
          visited.add(next);
          area.push(next);
        }
    }
    areas.push(area.sort((first, second) => first - second));
  });
  return areas;
}

/** Calcule la forme et les plantes d'un marais. */
function createZone(map: MarshMap, cellIndexes: number[]): MarshZone {
  const { width, height, cellsPerBlock } = map,
    members = new Set(cellIndexes),
    columns = cellIndexes.map((index) => index % width),
    rowOf = (index: number) => Math.floor(index / width),
    firstColumn = columns.reduce((least, column) => Math.min(least, column)),
    lastColumn = columns.reduce((most, column) => Math.max(most, column)),
    firstRow = rowOf(cellIndexes[0]),
    lastRow = rowOf(cellIndexes[cellIndexes.length - 1]);
  const area: MarshArea = {
    letter: map.cells[cellIndexes[0]] as MarshLetter,
    firstColumn,
    firstRow,
    columns: lastColumn - firstColumn + 1,
    rows: lastRow - firstRow + 1,
    cellUnits: BLOCK_UNITS / cellsPerBlock,
    // le marais continue au-delà du bord de la carte : sa rive n'en suit pas le cadre
    contains: (cellX, cellY) =>
      members.has(Math.max(0, Math.min(height - 1, cellY)) * width + Math.max(0, Math.min(width - 1, cellX))),
  };
  const shape = shapeMarsh(area),
    blockKeys = new Set(
      cellIndexes.map((index) =>
        [Math.floor((index % width) / cellsPerBlock), Math.floor(rowOf(index) / cellsPerBlock)].join(),
      ),
    ),
    blocks = [...blockKeys].map((key) => key.split(',').map(Number) as [number, number]);
  return { area, shape, plants: plantMarsh(area.letter, shape, blocks) };
}

/** Range toutes les plantes par ligne de blocs, sans celles qui gênent une rivière, une route ou un lieu. */
function sortPlantsByRow(map: MarshMap) {
  const rows = new Map<number, MarshPlant[]>();
  for (const { plants } of zones.values())
    for (const plant of plants) {
      if (map.hasPlaceAt(plant.x, plant.y) || isCutByRiver(map, plant)) continue;
      if (map.hasRoadIn(plantBox(plant))) continue;
      const blockY = Math.floor(plant.y / BLOCK_UNITS);
      if (!rows.has(blockY)) rows.set(blockY, []);
      rows.get(blockY).push(plant);
    }
  for (const plants of rows.values()) plants.sort((first, second) => first.y - second.y);
  return rows;
}

const heightOf = ({ species, size }: MarshPlant) => size * (isTree(species) ? TREE_HEIGHT : SMALL_PLANT_HEIGHT);

/** Le rectangle que couvre à peu près une plante. */
function plantBox(plant: MarshPlant): UnitBox {
  const { species, size, x, y } = plant,
    halfWidth = size * (isTree(species) ? TREE_HALF_WIDTH : SMALL_PLANT_HALF_WIDTH);
  return { left: x - halfWidth, top: y - heightOf(plant), right: x + halfWidth, bottom: y };
}

/** La rivière, dessinée par-dessus le décor, couperait-elle la plante, du pied à la cime ? */
function isCutByRiver(map: MarshMap, plant: MarshPlant): boolean {
  const { species, x, y } = plant,
    // les petites plantes poussent au bord : leur pied seul compte
    height = isTree(species) ? heightOf(plant) : 0;
  for (let rise = 0; rise <= height; rise += RIVER_CHECK_STEP) if (map.hasRiverAt(x, y - rise)) return true;
  return false;
}

/** Peint la terre et l'eau des marais qui touchent `box`. */
export function paintMarshGrounds(c: CanvasRenderingContext2D, box: UnitBox) {
  if (!zones.size) return;
  const plantTones = marshPlantTones();
  for (const { area, shape } of zones.values()) {
    const areaBox = unitBoxOf(area),
      visible: UnitBox = {
        left: Math.max(box.left, areaBox.left),
        top: Math.max(box.top, areaBox.top),
        right: Math.min(box.right, areaBox.right),
        bottom: Math.min(box.bottom, areaBox.bottom),
      };
    if (visible.left >= visible.right || visible.top >= visible.bottom) continue;
    const ground: MarshGround = { letter: area.letter, shape, tones: marshTonesFor(area.letter), plantTones };
    paintMarshGround(c, ground, visible);
  }
}

/** Le rectangle d'un marais, en unités de dessin. */
function unitBoxOf({ firstColumn, firstRow, columns, rows, cellUnits }: MarshArea): UnitBox {
  return {
    left: firstColumn * cellUnits,
    top: firstRow * cellUnits,
    right: (firstColumn + columns) * cellUnits,
    bottom: (firstRow + rows) * cellUnits,
  };
}

/** Dessine les plantes de marais d'une ligne de blocs, entre deux abscisses en unités de dessin. */
export function drawMarshPlantsInRow(c: CanvasRenderingContext2D, blockY: number, left: number, right: number) {
  const plants = plantsByRow.get(blockY);
  if (!plants) return;
  const tones = marshPlantTones();
  for (const plant of plants)
    if (plant.x > left - PLANT_REACH && plant.x < right + PLANT_REACH) drawMarshPlant(c, plant, tones);
}

/** Raccorde aux rivières l'eau de tous les marais ; `blockPixels` est la taille d'un bloc de décor sur la carte. */
export function openMarshesToRivers(c: CanvasRenderingContext2D, courses: RiverCourse[], blockPixels: number) {
  const unitScale = blockPixels / BLOCK_UNITS;
  for (const { area, shape } of zones.values()) {
    const box = unitBoxOf(area),
      crossings = courses.flatMap((course) => courseInside(course, box, unitScale));
    openRiverBanks(c, shape.water, crossings, unitScale);
  }
}
