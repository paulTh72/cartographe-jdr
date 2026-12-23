/**
 * world-pack-ice
 * Génération du monde, la banquise. Certains mondes, et pas tous, ont de la glace sur leurs mers du nord.
 *  1. listFrozenCells   les mers du bord nord, sur une largeur qui ondule, loin des navires, des noms et des vagues
 *  2. chaque banquise assez grande prend sa sorte, parmi les cinq
 * Sans tirage au hasard, et après tout le reste : le reste du monde ne change pas.
 */
import { fractalNoise, randomAt } from '../../../core/utils/math.util.js';
import { findCellAreas } from '../../../drawing/cell-areas.js';
import type { MapItem } from '../../../models/map.model.js';
import { SEA_PATHS } from '../../../models/path.model.js';
import { PACK_ICES } from '../../../models/terrain.model.js';
import type { WorldGen } from './world-context.js';

/** Part des mondes qui ont de la banquise. */
const ICY_WORLD_SHARE = 0.5;
/** Mers qui peuvent geler : ni les lacs, ni les récifs. */
const FREEZING_SEAS = 'oexz';
/** Latitude (0 en haut de la carte, 1 en bas) où s'arrête la glace, au plus et selon le bruit. */
const SOUTHERNMOST_ICE = 0.24;
/** Largeur des avancées de la glace, en cases de référence. */
const ICE_NOISE_SIZE = 11;
/** Sous ce bruit, la mer reste libre jusqu'au bord de la carte ; plus grand, la glace est plus rare. */
const ICE_NOISE_THRESHOLD = 0.4;
/** De combien le bruit doit monter pour que la glace aille jusqu'à la limite sud. */
const ICE_NOISE_RANGE = 0.25;
/** Une banquise plus petite, en cases de référence, est oubliée. */
const SMALLEST_ICE = 14;
/** Eau libre autour d'un élément posé en mer et d'une route maritime, en unités de carte. */
const ITEM_CLEARANCE = 72;
const PATH_CLEARANCE = 20;
/** Largeur et hauteur prévues d'une lettre des noms écrits, en part de leur taille. */
const LETTER_WIDTH = 0.8;
const LETTER_HEIGHT = 1.4;
const SEEDS = { world: 2001, edge: 2011, kind: 2021 };

/** Un endroit que la glace évite : une ellipse, en unités de carte. */
interface KeptClear {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
}

/** 22. Banquise des mers du nord. */
export function spreadPackIce(c: WorldGen) {
  if (randomAt(c.seed, 0, SEEDS.world) >= ICY_WORLD_SHARE) return;
  const { cells, width, scale, seed } = c,
    isFrozen = listFrozenCells(c),
    frozenMap = { cells: cells.map((_, index) => (isFrozen[index] ? 'ice' : '')), width };
  for (const area of findCellAreas(frozenMap, (mark) => mark !== '')) {
    if (area.length < SMALLEST_ICE * scale * scale) continue;
    const kind = PACK_ICES[Math.floor(randomAt(area[0], seed, SEEDS.kind) * PACK_ICES.length)];
    for (const index of area) cells[index] = kind;
  }
}

/** Les cases de mer prises par la glace. */
function listFrozenCells(c: WorldGen): boolean[] {
  const { cells, width, height, cellSize, scale, seed } = c,
    keptClear = listKeptClear(c),
    noiseSize = ICE_NOISE_SIZE * scale;
  return cells.map((terrain, index) => {
    if (!FREEZING_SEAS.includes(terrain)) return false;
    const cellX = index % width,
      cellY = Math.floor(index / width),
      noise = fractalNoise(cellX / noiseSize, cellY / noiseSize, seed + SEEDS.edge),
      reach = Math.min(1, (noise - ICE_NOISE_THRESHOLD) / ICE_NOISE_RANGE) * SOUTHERNMOST_ICE;
    if (cellY / height >= reach) return false;
    const x = (cellX + 0.5) * cellSize,
      y = (cellY + 0.5) * cellSize;
    return !keptClear.some((place) => isTooClose(place, x, y));
  });
}

/** Le point est-il trop près de `place`, ou juste au sud ? La glace descend du nord : elle ne contourne rien. */
function isTooClose({ x: placeX, y: placeY, radiusX, radiusY }: KeptClear, x: number, y: number): boolean {
  const acrossShare = (x - placeX) / radiusX,
    downShare = (y - placeY) / radiusY;
  return Math.hypot(acrossShare, Math.min(0, downShare)) < 1;
}

/** Ce qui ne doit pas se retrouver sur la glace : navires, vagues, monstres, noms écrits et routes maritimes. */
function listKeptClear({ worldMap }: WorldGen): KeptClear[] {
  // Les étapes précédentes ont pu remplacer la liste des éléments de la carte : on prend la liste actuelle.
  const places = worldMap.objs.map(clearanceOf);
  for (const path of worldMap.paths)
    if (SEA_PATHS.includes(path.t))
      for (const [x, y] of path.pts) places.push({ x, y, radiusX: PATH_CLEARANCE, radiusY: PATH_CLEARANCE });
  return places;
}

/** La place d'un élément ; un texte occupe une ellipse, dans le sens où il est écrit. */
function clearanceOf(item: MapItem): KeptClear {
  const { x, y } = item;
  if (item.t !== 'text') return { x, y, radiusX: ITEM_CLEARANCE, radiusY: ITEM_CLEARANCE };
  const halfWidth = (item.text.length * item.size * LETTER_WIDTH) / 2 + PATH_CLEARANCE,
    halfHeight = (item.size * LETTER_HEIGHT) / 2 + PATH_CLEARANCE,
    alongX = Math.abs(Math.cos(item.r || 0)),
    alongY = Math.abs(Math.sin(item.r || 0));
  return {
    x,
    y,
    radiusX: halfWidth * alongX + halfHeight * alongY,
    radiusY: halfWidth * alongY + halfHeight * alongX,
  };
}
