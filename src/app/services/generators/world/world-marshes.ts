/**
 * world-marshes
 * Génération du monde : choisit la sorte de chaque marais posé par le climat et par les rivières, selon sa latitude
 * (le nord est froid, le sud est chaud) et la part de ses cases qui touchent la mer.
 * Sans tirage au hasard, et après tout le reste : le reste du monde ne change pas.
 */
import {
  CYPRESS_SWAMP,
  isWater,
  MANGROVE,
  type MarshLetter,
  PEAT_BOG,
  REED_MARSH,
} from '../../../models/terrain.model.js';
import type { WorldGen } from './world-context.js';

/** Plus au nord (0 en haut de la carte, 1 en bas), un marais est une tourbière. */
const BOG_LATITUDE = 0.53;
/** Plus au sud, un marais de l'intérieur porte des cyprès. */
const CYPRESS_LATITUDE = 0.66;
/** Plus au sud, un marais dont cette part des cases est au bord de l'eau est une mangrove. */
const MANGROVE_LATITUDE = 0.6;
const MANGROVE_SHORE_SHARE = 0.3;
/** Distance à l'eau, en cases de référence, où une case est « au bord ». */
const SHORE_REACH = 1;
const BEACH = 'b';

/** Donne sa sorte à chaque marais d'un seul tenant. */
export function chooseMarshKinds(c: WorldGen) {
  const { cells, width, height } = c,
    isVisited = new Uint8Array(cells.length);
  cells.forEach((terrain, start) => {
    if (terrain !== REED_MARSH || isVisited[start]) return;
    const marsh = [start];
    isVisited[start] = 1;
    // le marais s'allonge pendant qu'on le parcourt, de voisine en voisine
    for (const index of marsh)
      for (const next of neighborsOf(index, width))
        if (cells[next] === REED_MARSH && !isVisited[next]) {
          isVisited[next] = 1;
          marsh.push(next);
        }
    const latitude = marsh.reduce((sum, index) => sum + Math.floor(index / width), 0) / marsh.length / height,
      shoreShare = marsh.filter((index) => isOnShore(c, index)).length / marsh.length,
      kind = marshKindAt(latitude, shoreShare);
    for (const index of marsh) cells[index] = kind;
  });
}

/** Cases voisines par un côté, sans passer d'un bord de la carte à l'autre. */
function neighborsOf(index: number, width: number): number[] {
  const neighbors = [index - width, index + width];
  if (index % width > 0) neighbors.push(index - 1);
  if (index % width < width - 1) neighbors.push(index + 1);
  return neighbors;
}

function marshKindAt(latitude: number, shoreShare: number): MarshLetter {
  if (latitude > MANGROVE_LATITUDE && shoreShare >= MANGROVE_SHORE_SHARE) return MANGROVE;
  if (latitude > CYPRESS_LATITUDE) return CYPRESS_SWAMP;
  return latitude < BOG_LATITUDE ? PEAT_BOG : REED_MARSH;
}

/** La case touche-t-elle la mer ou une plage ? Un lac ne compte pas : les palétuviers vivent dans l'eau salée. */
function isOnShore({ cells, width, height, scale }: WorldGen, index: number): boolean {
  const x = index % width,
    y = Math.floor(index / width),
    reach = SHORE_REACH * scale;
  for (let nextY = Math.max(0, y - reach); nextY <= Math.min(height - 1, y + reach); nextY++)
    for (let nextX = Math.max(0, x - reach); nextX <= Math.min(width - 1, x + reach); nextX++) {
      const terrain = cells[nextY * width + nextX];
      if (terrain === BEACH || (isWater(terrain) && terrain !== 'l')) return true;
    }
  return false;
}
