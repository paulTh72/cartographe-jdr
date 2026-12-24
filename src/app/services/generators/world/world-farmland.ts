/**
 * world-farmland
 * Génération du monde, la campagne qui nourrit les villes : chaque lieu habité cultive autour de lui des champs
 * en proportion de sa population, puis des fermes sont semées dans ces champs.
 *  1. listFieldCorridors   cases au bord d'une rivière ou d'une route, où l'on cultive d'abord
 *     listMountainFoot    cases au pied des montagnes, qu'on traverse sans les cultiver
 *     chooseDependentTowns environ une ville sur dix ne cultive rien : la plus proche cultive pour elle
 *  2. claimFieldsAround    pour chaque lieu, du plus peuplé au moins peuplé, les champs gagnés de proche en proche
 *  3. placeMill            un moulin pour les lieux qui cultivent assez, à eau ou à vent (world-mills)
 *  4. placeFarms           des fermes dans les champs de chaque lieu, à l'écart du bourg et des routes
 * La forme des champs suit un bruit fixé par la graine (randomAt, fractalNoise) : seuls les moulins et les fermes tirent au hasard.
 */
import { CostQueue } from '../../../core/utils/cost-queue.util.js';
import { fractalNoise, newUniqueId, randomAt } from '../../../core/utils/math.util.js';
import { TOWN_RANK } from '../../../models/asset.model.js';
import { NEIGHBORS_8 } from '../../../models/terrain.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { cellCenter } from './world-context.js';
import { placeMill } from './world-mills.js';
import type { FarmlandMap, GridCell } from './world-context.js';

/** Champs cultivés : la lettre de terrain enregistrée dans les cartes (ne pas changer). */
export const FIELDS = 'c';
/** Cases de référence cultivées par chaque rang de lieu habité, du hameau à la capitale. */
const FIELD_CELLS_BY_RANK = [6, 16, 26, 40, 60, 90];
/** Ce que coûte une case pour être cultivée, selon son terrain (prairie, savane, collines, marais à drainer,
 * forêt, taïga ou jungle à défricher, toundra).
 * Le marais d'une embouchure, lui, reste un marais. */
const FIELD_COST_BY_TERRAIN: Record<string, number> = { p: 1, s: 1.3, h: 1.6, w: 2.2, f: 2.4, t: 2.4, u: 2.6, j: 2.8 };
/** Une case au bord d'une rivière, ou d'une route, est cultivée plus tôt. */
const RIVERSIDE_DISCOUNT = 0.7;
const ROADSIDE_DISCOUNT = 0.85;
/** Largeur des bords de rivière et de route, en cases de référence. */
const CORRIDOR_WIDTH = 1.5;
/** Montagnes, pics enneigés et volcans : les champs s'arrêtent à leur pied. */
const MOUNTAINS = 'mav';
/** Cases de référence laissées sans champ autour d'une montagne. Il en faut plus derrière elle : son dessin monte
 * au-dessus de sa case et cacherait le champ. */
const MOUNTAIN_FOOT_WIDTH = 0.5;
const MOUNTAIN_FOOT_WIDTH_BEHIND = 1;
/** Taille des parcelles du bruit qui découpe les champs, et force de ce bruit. */
const FIELD_NOISE_SCALE = 5;
const FIELD_NOISE_STRENGTH = 0.9;
/** Décalage de la graine du bruit des champs, pour qu'il ne suive pas le relief. */
const FIELD_NOISE_SEED_OFFSET = 61;
/** Au-delà de ce coût (une distance en cases de référence, terrain compris), une case est trop loin pour être cultivée. */
const MAX_FIELD_COST = 11;
/** Part des lieux habités qui ne cultivent rien et dépendent d'un voisin (au moins un dès qu'il y en a tant). */
const DEPENDENT_TOWN_SHARE = 0.1;
const TOWNS_FOR_A_DEPENDENT = 5;
/** Décalage de la graine qui choisit ces lieux. */
const DEPENDENT_SEED_OFFSET = 67;
/** Aucun champ à moins de tant de cases de référence d'un lieu qui dépend d'un voisin. */
const DEPENDENT_CLEARING = 4;
/** Une ferme par tant de cases de référence cultivées ; au moins tant de cases de référence du lieu habité. */
const FIELD_CELLS_PER_FARM = 8;
const FARM_DISTANCE_FROM_TOWN = 3;
/** Écart minimal entre une ferme et tout autre lieu, en cases de référence. */
const FARM_SPACING = 3;
/** Taille des fermes par rapport à un hameau. */
const FARM_SIZE = 0.75;

/** Nombre de cases de champs que cultive un lieu habité de ce type, sur une carte à cette échelle. */
export function fieldCellsNeededBy(settlementType: string, scale: number): number {
  return FIELD_CELLS_BY_RANK[TOWN_RANK[settlementType]] * scale * scale;
}

/** Ce que les étapes de la campagne se transmettent. */
interface FarmlandGen {
  world: FarmlandMap;
  /** Pour chaque case : 1 au bord d'une rivière, 2 au bord d'une route, 0 sinon. */
  corridors: Uint8Array;
  /** Cases du marais des embouchures, qu'on ne draine pas. */
  estuaryMarshes: Set<number>;
  /** Pour chaque case : 1 au pied d'une montagne, 0 sinon. */
  mountainFoot: Uint8Array;
  /** Lieux qui ne cultivent rien : aucun champ autour d'eux. */
  dependentTowns: Set<MapItem>;
  /** Champs de chaque lieu habité. */
  fieldsByTown: Map<MapItem, GridCell[]>;
}

const RIVER_SIDE = 1;
const ROAD_SIDE = 2;

/** 17. Champs cultivés autour des lieux habités (`settlements`, tous par défaut), puis moulins et fermes dans ces champs. */
export function sowFarmland(c: FarmlandMap, settlements: MapItem[] = c.worldMap.objs) {
  const towns = settlements
    .filter((item) => item.t in TOWN_RANK)
    .sort((first, second) => TOWN_RANK[second.t] - TOWN_RANK[first.t]);
  const farmland: FarmlandGen = {
    world: c,
    corridors: listFieldCorridors(c),
    estuaryMarshes: listEstuaryMarshes(c),
    mountainFoot: listMountainFoot(c),
    dependentTowns: chooseDependentTowns(c, towns),
    fieldsByTown: new Map(),
  };
  const wantedByTown = shareOutFieldNeeds(farmland, towns);
  for (const town of towns)
    if (!farmland.dependentTowns.has(town))
      farmland.fieldsByTown.set(town, claimFieldsAround(farmland, town, wantedByTown.get(town)));
  for (const [town, fields] of farmland.fieldsByTown) {
    placeMill(c, fields, farmland.corridors);
    placeFarms(farmland, town, fields);
  }
}

/** Les lieux qui ne cultivent rien : environ un sur dix, choisis par un bruit fixé par la graine. */
function chooseDependentTowns(c: FarmlandMap, towns: MapItem[]): Set<MapItem> {
  const count = towns.length < TOWNS_FOR_A_DEPENDENT ? 0 : Math.max(1, Math.round(towns.length * DEPENDENT_TOWN_SHARE));
  const draw = (town: MapItem) => randomAt(Math.floor(town.x), Math.floor(town.y), c.seed + DEPENDENT_SEED_OFFSET);
  return new Set([...towns].sort((first, second) => draw(first) - draw(second)).slice(0, count));
}

/** Cases de champs voulues par chaque lieu ; un lieu qui ne cultive rien passe ses besoins au voisin le plus proche. */
function shareOutFieldNeeds(farmland: FarmlandGen, towns: MapItem[]): Map<MapItem, number> {
  const { scale } = farmland.world,
    wantedByTown = new Map(towns.map((town) => [town, fieldCellsNeededBy(town.t, scale)]));
  const feeders = towns.filter((town) => !farmland.dependentTowns.has(town));
  for (const town of farmland.dependentTowns) {
    const distance = (other: MapItem) => Math.hypot(other.x - town.x, other.y - town.y),
      feeder = feeders.reduce(
        (best, other) => (!best || distance(other) < distance(best) ? other : best),
        null as MapItem,
      );
    if (feeder) wantedByTown.set(feeder, wantedByTown.get(feeder) + wantedByTown.get(town));
  }
  return wantedByTown;
}

/** Marque les cases au bord d'une rivière ou d'une route (la route l'emporte : on n'y pose pas de ferme). */
function listFieldCorridors(c: FarmlandMap): Uint8Array {
  const corridors = new Uint8Array(c.width * c.height),
    reach = Math.ceil(CORRIDOR_WIDTH * c.scale);
  for (const path of c.worldMap.paths) {
    const side = path.t === 'riviere' ? RIVER_SIDE : path.t === 'route' || path.t === 'chemin' ? ROAD_SIDE : 0;
    if (!side) continue;
    for (const [x, y] of pathCells(c, path.pts))
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const cellX = x + dx,
            cellY = y + dy;
          if (cellX < 0 || cellY < 0 || cellX >= c.width || cellY >= c.height) continue;
          const index = cellY * c.width + cellX;
          corridors[index] = Math.max(corridors[index], side);
        }
  }
  return corridors;
}

/** Marque les cases trop près d'une montagne pour être cultivées. */
function listMountainFoot(c: FarmlandMap): Uint8Array {
  const { width, height, cells, scale } = c,
    mountainFoot = new Uint8Array(width * height),
    around = Math.ceil(MOUNTAIN_FOOT_WIDTH * scale),
    behind = Math.ceil(MOUNTAIN_FOOT_WIDTH_BEHIND * scale);
  cells.forEach((terrain, index) => {
    if (!MOUNTAINS.includes(terrain)) return;
    const mountainX = index % width,
      mountainY = Math.floor(index / width);
    for (let y = Math.max(0, mountainY - behind); y <= Math.min(height - 1, mountainY + around); y++)
      for (let x = Math.max(0, mountainX - around); x <= Math.min(width - 1, mountainX + around); x++)
        mountainFoot[y * width + x] = 1;
  });
  return mountainFoot;
}

/** Les cases du marais posé par les rivières à leur embouchure. */
function listEstuaryMarshes(c: FarmlandMap): Set<number> {
  const marshes = new Set<number>();
  for (const path of c.worldMap.paths)
    if (Array.isArray(path.marsh)) for (const [index] of path.marsh) marshes.add(index);
  return marshes;
}

/** Les cases traversées par un tracé, à une demi-case près. */
function pathCells(c: FarmlandMap, points: number[][]): GridCell[] {
  const cells: GridCell[] = [];
  for (let i = 1; i < points.length; i++) {
    const [startX, startY] = points[i - 1],
      [endX, endY] = points[i],
      steps = Math.max(1, Math.ceil(Math.hypot(endX - startX, endY - startY) / (c.cellSize / 2)));
    for (let step = 0; step <= steps; step++)
      cells.push([
        Math.floor((startX + ((endX - startX) * step) / steps) / c.cellSize),
        Math.floor((startY + ((endY - startY) * step) / steps) / c.cellSize),
      ]);
  }
  return cells;
}

/**
 * Ce que coûte le pas vers la case (x, y) : alourdi par le terrain, allégé au bord de l'eau ou d'une route,
 * modulé par le bruit qui découpe les champs. Infini si on ne peut pas y cultiver (eau, montagne, marais…).
 */
function stepCost(farmland: FarmlandGen, x: number, y: number): number {
  const { cells, width, scale, seed } = farmland.world,
    terrain = cells[y * width + x];
  if (terrain === FIELDS) return 1 / scale;
  const terrainCost = FIELD_COST_BY_TERRAIN[terrain];
  if (!terrainCost || farmland.estuaryMarshes.has(y * width + x) || isNearDependentTown(farmland, x, y))
    return Infinity;
  const corridor = farmland.corridors[y * width + x],
    discount = corridor === RIVER_SIDE ? RIVERSIDE_DISCOUNT : corridor === ROAD_SIDE ? ROADSIDE_DISCOUNT : 1,
    noiseScale = FIELD_NOISE_SCALE * scale,
    noise = fractalNoise(x / noiseScale, y / noiseScale, seed + FIELD_NOISE_SEED_OFFSET);
  return (terrainCost * discount * (1 - FIELD_NOISE_STRENGTH / 2 + noise * FIELD_NOISE_STRENGTH)) / scale;
}

/** Vrai si la case est autour d'un lieu qui ne cultive rien. */
function isNearDependentTown(farmland: FarmlandGen, x: number, y: number): boolean {
  const { cellSize, scale } = farmland.world,
    clearing = DEPENDENT_CLEARING * scale;
  for (const town of farmland.dependentTowns)
    if (Math.hypot(town.x / cellSize - x - 0.5, town.y / cellSize - y - 0.5) < clearing) return true;
  return false;
}

/**
 * Les champs d'un lieu : on avance de proche en proche depuis le lieu, toujours par la case la moins chère à
 * atteindre, et on cultive les cases atteintes jusqu'à en avoir assez pour son rang. Les champs restent donc
 * d'un seul tenant autour du lieu, et s'arrêtent au pied des montagnes, à l'eau et trop loin.
 */
function claimFieldsAround(farmland: FarmlandGen, town: MapItem, wanted: number): GridCell[] {
  const { width, height, cellSize, cells, scale } = farmland.world,
    // un lieu qui nourrit aussi un voisin va chercher ses champs plus loin
    ownNeed = fieldCellsNeededBy(town.t, scale),
    maxCost = MAX_FIELD_COST * Math.sqrt(Math.max(1, wanted / ownNeed)),
    start = Math.floor(town.y / cellSize) * width + Math.floor(town.x / cellSize),
    reached = new Map<number, number>([[start, 0]]),
    frontier = new CostQueue(),
    fields: GridCell[] = [];
  frontier.push(start, 0);
  while (frontier.size && fields.length < wanted) {
    const [index, cost] = frontier.pop();
    if (cost > reached.get(index) || cost > maxCost) continue;
    const x = index % width,
      y = (index - x) / width;
    // le pied d'une montagne se traverse sans être cultivé : un lieu de montagne garde les champs de sa vallée
    if (index !== start && cells[index] !== FIELDS && !farmland.mountainFoot[index]) fields.push([x, y]);
    for (const [dx, dy] of NEIGHBORS_8) {
      const nextX = x + dx,
        nextY = y + dy;
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
      const next = nextY * width + nextX,
        nextCost = cost + stepCost(farmland, nextX, nextY) * Math.hypot(dx, dy);
      if (nextCost < (reached.get(next) ?? Infinity)) {
        reached.set(next, nextCost);
        frontier.push(next, nextCost);
      }
    }
  }
  for (const [x, y] of fields) cells[y * width + x] = FIELDS;
  return fields;
}

/** Vrai si aucun lieu n'est à moins de `spacing` cases de référence du point (x, y), en pixels. */
function isFarFromItems(c: FarmlandMap, x: number, y: number, spacing: number): boolean {
  const minimum = spacing * c.scale * c.cellSize;
  return c.worldMap.objs.every((item) => item.t === 'text' || Math.hypot(item.x - x, item.y - y) >= minimum);
}

/** Les fermes d'un lieu, dans ses champs, loin de lui, des routes, des rivières et des autres lieux. */
function placeFarms(farmland: FarmlandGen, town: MapItem, fields: GridCell[]) {
  const c = farmland.world,
    wanted = Math.floor(fields.length / (FIELD_CELLS_PER_FARM * c.scale * c.scale)),
    farthestFirst = [...fields].reverse();
  let placed = 0;
  for (const [x, y] of farthestFirst) {
    if (placed >= wanted) break;
    if (farmland.corridors[y * c.width + x]) continue;
    const [pixelX, pixelY] = cellCenter(x, y);
    if (Math.hypot(pixelX - town.x, pixelY - town.y) < FARM_DISTANCE_FROM_TOWN * c.scale * c.cellSize) continue;
    if (!isFarFromItems(c, pixelX, pixelY, FARM_SPACING)) continue;
    c.worldMap.objs.push({
      id: newUniqueId(),
      t: 'ferme',
      x: pixelX,
      y: pixelY,
      r: 0,
      s: FARM_SIZE,
      v: c.random(),
      label: '',
    });
    placed++;
  }
}
