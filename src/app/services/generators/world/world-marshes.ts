/**
 * world-marshes
 * Génération du monde, les marais. Ils se forment là où l'eau ralentit et s'étale, pas tout le long des rivières.
 *  1. drainThinMarshes  les bandes étroites que le climat pose sur les berges redeviennent la plaine voisine
 *  2. growRiverMarshes  plaines inondées au bas des grands fleuves (world-marsh-sites)
 *  3. growPeatBog       une tourbière au nord, loin des rivières (world-marsh-sites)
 *  4. chooseMarshKinds  la sorte de chaque marais, selon la latitude, la mer et les rivières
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
import { growPeatBog, growRiverMarshes, isLowland, listRiverCells, neighborsOf } from './world-marsh-sites.js';

/** Un marais plus étroit que deux fois cette distance, en cases de référence, est asséché. */
const MIN_HALF_WIDTH = 1.5;
/** Plus au nord (0 en haut de la carte, 1 en bas), un marais loin des rivières est une tourbière. */
const BOG_LATITUDE = 0.53;
/** Plus au sud, un marais de l'intérieur porte des cyprès. */
const CYPRESS_LATITUDE = 0.62;
/** Plus au sud, un marais dont cette part des cases est au bord de la mer est une mangrove. */
const MANGROVE_LATITUDE = 0.55;
const MANGROVE_SHORE_SHARE = 0.12;
/** Distance à la mer, en cases de référence, où une case est « au bord ». */
const SHORE_REACH = 1;
const BEACH = 'b';
/** Terrain d'un marais asséché qui ne touche aucune terre basse. */
const PLAINS = 'p';

/** 20. Marais du monde. */
export function settleMarshes(c: WorldGen) {
  drainThinMarshes(c);
  growRiverMarshes(c);
  growPeatBog(c);
  chooseMarshKinds(c);
}

/** Garde les marais assez larges ; les autres prennent le terrain de la terre basse la plus proche. */
function drainThinMarshes({ cells, width, height, scale }: WorldGen) {
  const reach = Math.round(MIN_HALF_WIDTH * scale),
    isKept = new Uint8Array(cells.length);
  const eachAround = (index: number, visit: (next: number) => void) => {
    const x = index % width,
      y = Math.floor(index / width);
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++)
        if (Math.hypot(dx, dy) <= reach && x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height)
          visit(index + dy * width + dx);
  };
  cells.forEach((terrain, index) => {
    if (terrain !== REED_MARSH) return;
    const disk: number[] = [];
    eachAround(index, (next) => disk.push(next));
    if (disk.every((next) => cells[next] === REED_MARSH)) for (const next of disk) isKept[next] = 1;
  });
  let waiting = cells.flatMap((terrain, index) => (terrain === REED_MARSH && !isKept[index] ? [index] : []));
  while (waiting.length) {
    // de proche en proche : chaque tour assèche les cases qui touchent déjà une terre basse
    const drained = waiting.flatMap((index): [number, string][] => {
      const next = neighborsOf(index, width).find((neighbor) => cells[neighbor] && isLowland(cells[neighbor]));
      return next === undefined ? [] : [[index, cells[next]]];
    });
    if (!drained.length) for (const index of waiting) drained.push([index, PLAINS]);
    for (const [index, terrain] of drained) cells[index] = terrain;
    waiting = waiting.filter((index) => cells[index] === REED_MARSH);
  }
}

/** Donne sa sorte à chaque marais d'un seul tenant. */
function chooseMarshKinds(c: WorldGen) {
  const { cells, width, height } = c,
    riverCells = listRiverCells(c),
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
      kind = marshKindAt(
        latitude,
        shoreShare,
        marsh.some((index) => riverCells.has(index)),
      );
    for (const index of marsh) cells[index] = kind;
  });
}

function marshKindAt(latitude: number, shoreShare: number, hasRiver: boolean): MarshLetter {
  if (latitude > MANGROVE_LATITUDE && shoreShare >= MANGROVE_SHORE_SHARE) return MANGROVE;
  if (latitude > CYPRESS_LATITUDE) return CYPRESS_SWAMP;
  // l'eau d'une tourbière ne coule pas : traversé par une rivière, c'est une roselière
  return latitude < BOG_LATITUDE && !hasRiver ? PEAT_BOG : REED_MARSH;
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
