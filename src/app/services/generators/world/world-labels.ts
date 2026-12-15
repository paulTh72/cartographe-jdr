/**
 * world-labels
 * Génération du monde, les noms écrits sur la carte : royaume, mer, chaîne de montagnes, forêt,
 * et la rose des vents.
 */
import { INK } from '../../../core/constants.js';
import { GENERATED_KINGDOM_COLOR, GENERATED_SEA_COLOR, type NameKind } from '../../../models/name-colors.model.js';
import { appState } from '../../../core/state.js';
import { newUniqueId, pickRandom, round1 } from '../../../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../../../models/terrain.model.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { WorldGen } from './world-context.js';
import { connectedCells, shapeAlongChain } from './world-label-shapes.js';

/** Taille des noms : largeur de la carte (en cases de référence) divisée par ce nombre. */
const KINGDOM_SIZE_DIVISOR = 3.4;
const SEA_SIZE_DIVISOR = 4.5;
/** Le nom de la mer se cherche à distance des bords (en cases de référence : haut / bas, puis gauche / droite). */
const SEA_LABEL_MARGIN_Y = 4;
const SEA_LABEL_MARGIN_X = 8;
/** La mer n'est nommée que si elle s'étend à plus de tant de cases de référence de la terre. */
const SEA_LABEL_MIN_OPEN_WATER = 3;
/** Courbure des noms de mer (en arc bombé vers le haut, de 0 à 100). */
const SEA_NAME_CURVE = 22;
/** Terrains qui forment une chaîne de montagnes (montagnes et sommets enneigés). */
const MOUNTAIN_LETTERS = 'ma';
/** Taille du nom d'une chaîne de montagnes. */
const RANGE_NAME_SIZE = 15;
/** Distance de la rose des vents au coin bas droit, en pixels. */
export const COMPASS_ROSE_INSET = 96;

/** Écrit sur la carte le nom de ce que désigne `nameKind` : il prendra la couleur que le style donne à ce type. */
function addLabel(
  c: WorldGen,
  nameKind: NameKind,
  text: string,
  x: number,
  y: number,
  size: number,
  font: string,
  color?: string,
) {
  const position = { x: round1(x), y: round1(y), r: 0 };
  c.items.push({ id: newUniqueId(), t: 'text', ...position, text, size, font, col: color || INK, nameKind });
}

/** Centre d'une case, en pixels (sans arrondi). */
const cellCenterX = (c: WorldGen, i: number) => ((i % c.width) + 0.5) * appState.cellSize;
const cellCenterY = (c: WorldGen, i: number) => (((i / c.width) | 0) + 0.5) * appState.cellSize;

/** 10. Le nom du royaume, en grand, un peu au-dessus du centre des terres. */
export function writeKingdomName(c: WorldGen) {
  const { landCells, scale, width } = c;
  let sumX = 0,
    sumY = 0,
    count = 0;
  for (const [x, y] of landCells) {
    sumX += x;
    sumY += y;
    count++;
  }
  if (count)
    addLabel(
      c,
      'kingdom',
      c.kingdom.toUpperCase(),
      (sumX / count + 0.5) * appState.cellSize,
      (sumY / count - 4 * scale) * appState.cellSize,
      Math.round(width / scale / KINGDOM_SIZE_DIVISOR),
      'titre',
      GENERATED_KINGDOM_COLOR,
    );
}

/** 11. Le nom de la mer, au point d'eau le plus loin de toute terre. */
export function writeSeaName(c: WorldGen) {
  const { width, height, scale, cells } = c;
  const distanceToLand = measureDistanceToLand(c);
  let farthest = -1,
    farthestDistance = 0;
  for (let y = SEA_LABEL_MARGIN_Y * scale; y < height - SEA_LABEL_MARGIN_Y * scale; y++)
    for (let x = SEA_LABEL_MARGIN_X * scale; x < width - SEA_LABEL_MARGIN_X * scale; x++) {
      const i = y * width + x;
      if (isWater(cells[i]) && distanceToLand[i] > farthestDistance) {
        farthestDistance = distanceToLand[i];
        farthest = i;
      }
    }
  if (farthest >= 0 && farthestDistance > SEA_LABEL_MIN_OPEN_WATER * scale)
    addLabel(
      c,
      'water',
      'Mer ' + nameWithDe(randomName(2)),
      cellCenterX(c, farthest),
      cellCenterY(c, farthest),
      Math.round(width / scale / SEA_SIZE_DIVISOR),
      'plume',
      GENERATED_SEA_COLOR,
    );
  // le nom de la mer s'arrondit, comme écrit à la plume sur la houle
  if (farthest >= 0 && farthestDistance > SEA_LABEL_MIN_OPEN_WATER * scale) c.items[c.items.length - 1].curve = SEA_NAME_CURVE;
}

/** Pour chaque case, le nombre de pas (sans diagonale) jusqu'à la terre la plus proche. */
function measureDistanceToLand(c: WorldGen): Int32Array {
  const { width, height, cells } = c;
  const distance = new Int32Array(width * height).fill(-1),
    queue = [];
  for (let i = 0; i < width * height; i++)
    if (!isWater(cells[i])) {
      distance[i] = 0;
      queue.push(i);
    }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k],
      x = i % width,
      y = (i / width) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const j = ny * width + nx;
      if (distance[j] < 0) {
        distance[j] = distance[i] + 1;
        queue.push(j);
      }
    }
  }
  return distance;
}

/** Les cases de terrain `letter` (loin des bords) dont les voisines, à une case de référence, vérifient `neighborsOk`. */
function findCellsAmong(
  c: WorldGen,
  letter: string,
  neighborsOk: (isSame: (dx: number, dy: number) => boolean) => boolean,
) {
  const { width, height, scale, cells } = c;
  const found = [];
  for (let i = width * scale + scale; i < width * height - width * scale - scale; i++)
    if (cells[i] === letter && neighborsOk((dx, dy) => cells[i + dy * width * scale + dx * scale] === letter))
      found.push(i);
  return found;
}

/** 12. Le nom d'une chaîne de montagnes, sous une montagne entourée de montagnes. */
export function writeMountainRangeName(c: WorldGen) {
  const mountainCells = findCellsAmong(c, 'm', (isSame) => NEIGHBORS_8.filter(([dx, dy]) => isSame(dx, dy)).length > 4);
  if (!mountainCells.length) return;
  const i = pickRandom(mountainCells),
    name = 'Monts ' + randomName(2),
    shape = shapeAlongChain(c, connectedCells(c, i, MOUNTAIN_LETTERS), name.length, RANGE_NAME_SIZE);
  addLabel(c, 'relief', name, shape.x, shape.y, RANGE_NAME_SIZE, 'plume');
  const label = c.items[c.items.length - 1];
  // le nom suit l'axe de la chaîne et se courbe avec elle
  label.r = round1(shape.angle * 100) / 100;
  label.curve = shape.curve;
  // nom de chaîne : il disparaît si ses montagnes sont effacées
  label.auto = 'range';
}

/** 13. Le nom d'une forêt, au cœur d'un bois. */
export function writeForestName(c: WorldGen) {
  const forestCells = findCellsAmong(c, 'f', (isSame) => NEIGHBORS_8.every(([dx, dy]) => isSame(dx, dy)));
  if (!forestCells.length) return;
  const i = pickRandom(forestCells);
  addLabel(c, 'forest', 'Forêt ' + nameWithDe(randomName(2)), cellCenterX(c, i), cellCenterY(c, i), 14, 'plume');
}

/** 14. La rose des vents, dans le coin en bas à droite. */
export function addCompassRose(c: WorldGen) {
  const { width, height } = c;
  c.items.push({
    id: newUniqueId(),
    t: 'rose',
    x: width * appState.cellSize - COMPASS_ROSE_INSET,
    y: height * appState.cellSize - COMPASS_ROSE_INSET,
    r: 0,
    s: 0.9,
    v: 0.5,
    label: '',
  });
}
