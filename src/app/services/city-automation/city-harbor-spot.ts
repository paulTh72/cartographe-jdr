/**
 * city-harbor-spot
 * Cherche où bâtir le port d'une ville existante, et trace son quai le long de la vraie rive.
 * Étapes : lire une rive adoucie, classer les bords de l'eau (près du quartier du port, puis du centre), et suivre la
 * rive des deux côtés du meilleur endroit. Si l'eau n'est pas assez large pour la taille voulue, on essaie plus petit.
 */
import { appState } from '../../core/state.js';
import { round1 } from '../../core/utils/math.util.js';
import type { HarborSize } from '../../models/city-automation.model.js';
import type { MapData } from '../../models/map.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import {
  type HarborSite,
  landwardAt,
  QUAY_LENGTH,
  QUAY_POINT_SPACING,
  QUAY_SHORE_DISTANCE,
} from '../generators/city/city-harbor.js';
import { readLakeDistance, readShoreDistance } from './city-surroundings.js';

/** Code du quartier du port (voir DISTRICTS). */
const HARBOR_DISTRICT = '6';
/** De la plus grande taille à la plus petite. */
const HARBOR_SIZES: HarborSize[] = ['large', 'medium', 'small'];
/** Largeur d'eau qu'il faut devant le quai : la longueur des plus petits pontons de chaque taille, et un peu plus. */
const WATER_WIDTH: Record<HarborSize, number> = { large: 88, medium: 55, small: 30 };
/** Le bout des pontons doit être au moins à cette profondeur. */
const PIER_END_DEPTH = 5;
/** On cherche dans les cases à moins de cette distance de l'eau. */
const SEARCH_DISTANCE = 24;
/** Le port ne s'éloigne pas de la ville de plus que cette distance, en unités de dessin. */
const MAX_DISTANCE_FROM_CITY = 100;
/** Le quai reste à cette distance du bord de la carte. */
const MAP_MARGIN = 20;
/** Longueur de quai qu'il faut pour chaque taille : plus court, les pontons se touchent. */
const NEEDED_QUAY_LENGTH: Record<HarborSize, number> = { large: 270, medium: 130, small: 54 };
/** Nombre d'endroits essayés pour chaque taille. */
const MAX_TRIED_SPOTS = 40;
/** Part de hasard dans le choix de l'endroit (en part du rayon de la ville) : relancer déplace le port. */
const SPOT_JITTER = 0.35;
/** Cosinus du plus grand angle entre deux morceaux du quai : il ne tourne pas autour d'une pointe. */
const SHARPEST_TURN = 0.6;
/** Rapprochements successifs pour qu'un point soit juste à la bonne distance de l'eau. */
const SNAP_STEPS = 4;
/** Demi-largeur du quai : il s'arrête avant un bâtiment à garder. */
const QUAY_HALF_WIDTH = 9;

/** Distance à l'eau (lacs et rivières), adoucie : la rive dessinée est ronde, les cases sont carrées. */
export function readSmoothShoreDistance(cityMap: MapData): CityGen['shoreDistance'] {
  const lakeDistance = readLakeDistance(cityMap),
    { cellSize } = appState,
    smoothLakeDistance = (x: number, y: number) => {
      const column = Math.floor(x / cellSize - 0.5),
        row = Math.floor(y / cellSize - 0.5),
        shareX = x / cellSize - 0.5 - column,
        shareY = y / cellSize - 0.5 - row,
        atCell = (dx: number, dy: number) => lakeDistance((column + dx + 0.5) * cellSize, (row + dy + 0.5) * cellSize);
      return (
        (atCell(0, 0) * (1 - shareX) + atCell(1, 0) * shareX) * (1 - shareY) +
        (atCell(0, 1) * (1 - shareX) + atCell(1, 1) * shareX) * shareY
      );
    };
  // un ravin n'est pas une rive : on ne lit que l'eau
  return readShoreDistance({ ...cityMap, cityRelief: undefined }, smoothLakeDistance);
}

/** Le meilleur endroit pour un port de cette taille, ou plus petit ; null si la ville n'est pas au bord de l'eau. */
export function findHarborSite(c: CityGen, wantedSize: HarborSize): HarborSite | null {
  const spots = rankShoreSpots(c);
  for (const size of HARBOR_SIZES.slice(HARBOR_SIZES.indexOf(wantedSize))) {
    const wideSpots = spots.filter((spot) => hasWaterAhead(c, spot, WATER_WIDTH[size]));
    for (const spot of wideSpots.slice(0, MAX_TRIED_SPOTS)) {
      const quay = traceQuay(c, spot, c.radius * QUAY_LENGTH[size]);
      if ((quay.length - 1) * QUAY_POINT_SPACING >= NEEDED_QUAY_LENGTH[size])
        return {
          size,
          quay,
          shorePointAt: (along, inland) => pointBehindQuay(c, quay, along, inland),
          landwardAt: () => findQuayDirection(c, quay),
        };
    }
  }
  return null;
}

/** Les points de la rive au bord de la ville, du meilleur au moins bon. */
function rankShoreSpots(c: CityGen): number[][] {
  const { cellSize } = appState,
    { centerX, centerY, radius } = c;
  return c.cityMap.cells
    .map((_, cell) => [((cell % c.W) + 0.5) * cellSize, (Math.floor(cell / c.W) + 0.5) * cellSize])
    .filter(([x, y]) => Math.abs(c.shoreDistance(x, y) - QUAY_SHORE_DISTANCE) < SEARCH_DISTANCE)
    .map((point) => snapToShore(c, point))
    .filter((point) => canCarryQuay(c, point))
    .map((point) => {
      const farFromCenter = Math.hypot(point[0] - centerX, point[1] - centerY) / radius,
        isOutsideDistrict = isNearHarborDistrict(c, point) ? 0 : 1;
      return { point, penalty: farFromCenter + isOutsideDistrict + c.rand() * SPOT_JITTER };
    })
    .sort((a, b) => a.penalty - b.penalty)
    .map(({ point }) => point);
}

/** Avance ou recule le point jusqu'à la distance de l'eau où passe le milieu du quai. */
function snapToShore(c: CityGen, [startX, startY]: number[]): number[] {
  let x = startX,
    y = startY;
  for (let step = 0; step < SNAP_STEPS; step++) {
    const [landwardX, landwardY] = landwardAt(c, x, y),
      tooFar = c.shoreDistance(x, y) - QUAY_SHORE_DISTANCE;
    x -= landwardX * tooFar;
    y -= landwardY * tooFar;
  }
  return [round1(x), round1(y)];
}

/** Le quai peut-il passer ici : au bord de l'eau, dans la carte, près de la ville et loin d'un bâtiment à garder ? */
function canCarryQuay(c: CityGen, [x, y]: number[]): boolean {
  const isInMap = x > MAP_MARGIN && y > MAP_MARGIN && x < c.widthPx - MAP_MARGIN && y < c.heightPx - MAP_MARGIN;
  return (
    isInMap &&
    Math.abs(c.shoreDistance(x, y) - QUAY_SHORE_DISTANCE) < QUAY_SHORE_DISTANCE / 2 &&
    c.insideWalls(x, y, -MAX_DISTANCE_FROM_CITY) &&
    c.footprints.every(([itemX, itemY, itemRadius]) => Math.hypot(itemX - x, itemY - y) > itemRadius + QUAY_HALF_WIDTH)
  );
}

/** Le quartier du port est-il juste derrière ce point de la rive ? */
function isNearHarborDistrict(c: CityGen, [x, y]: number[]): boolean {
  const [landwardX, landwardY] = landwardAt(c, x, y);
  return [1, 2, 3].some(
    (cells) =>
      c.districtAt(x + landwardX * cells * appState.cellSize, y + landwardY * cells * appState.cellSize) ===
      HARBOR_DISTRICT,
  );
}

/** L'eau est-elle encore profonde à cette distance devant le quai ? */
function hasWaterAhead(c: CityGen, [x, y]: number[], width: number): boolean {
  const [landwardX, landwardY] = landwardAt(c, x, y);
  return c.shoreDistance(x - landwardX * width, y - landwardY * width) < -PIER_END_DEPTH;
}

/** Le quai : la rive suivie des deux côtés de ce point, sur la moitié de la longueur chacun. */
function traceQuay(c: CityGen, spot: number[], length: number): number[][] {
  const quay = [spot];
  for (const side of [1, -1]) {
    for (let walked = QUAY_POINT_SPACING; walked <= length / 2; walked += QUAY_POINT_SPACING) {
      const next = followShore(c, quay, side);
      if (!next) break;
      if (side === 1) quay.push(next);
      else quay.unshift(next);
    }
  }
  return quay;
}

/** Le point suivant du quai de ce côté, ou null si la rive tourne trop court ou sort de la ville. */
function followShore(c: CityGen, quay: number[][], side: number): number[] | null {
  const last = side === 1 ? quay[quay.length - 1] : quay[0],
    [landwardX, landwardY] = landwardAt(c, last[0], last[1]),
    next = snapToShore(c, [
      last[0] - landwardY * side * QUAY_POINT_SPACING,
      last[1] + landwardX * side * QUAY_POINT_SPACING,
    ]),
    [nextLandwardX, nextLandwardY] = landwardAt(c, next[0], next[1]),
    turnsTooShort = landwardX * nextLandwardX + landwardY * nextLandwardY < SHARPEST_TURN,
    comesBack = quay.some(([x, y]) => Math.hypot(x - next[0], y - next[1]) < QUAY_POINT_SPACING / 2);
  return turnsTooShort || comesBack || !canCarryQuay(c, next) ? null : next;
}

/** Direction (unité) qui monte de l'eau vers la terre, pour tout le quai : dans une baie, les pontons ne se croisent pas. */
function findQuayDirection(c: CityGen, quay: number[][]): [number, number] {
  const directions = quay.map(([x, y]) => landwardAt(c, x, y)),
    [sumX, sumY] = [0, 1].map((axis) => directions.reduce((sum, direction) => sum + direction[axis], 0)),
    length = Math.hypot(sumX, sumY) || 1;
  return [sumX / length, sumY / length];
}

/** Le point à `inland` unités de l'eau derrière le quai, à `along` unités de son milieu (sans dépasser ses bouts). */
function pointBehindQuay(c: CityGen, quay: number[][], along: number, inland: number): number[] {
  const last = quay.length - 1,
    position = Math.max(0, Math.min(last, last / 2 + along / QUAY_POINT_SPACING)),
    index = Math.min(last - 1, Math.floor(position)),
    share = position - index,
    [x, y] = [0, 1].map((axis) => quay[index][axis] * (1 - share) + quay[index + 1][axis] * share),
    [landwardX, landwardY] = landwardAt(c, x, y);
  return [x + landwardX * (inland - QUAY_SHORE_DISTANCE), y + landwardY * (inland - QUAY_SHORE_DISTANCE)];
}
