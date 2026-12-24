/**
 * city-water-automation
 * L'eau automatique d'un plan de ville : une rivière, la mer ou un lac, du côté choisi, avec les formes du générateur.
 * Elle passe au bord de la ville ; si des rues ou des bâtiments sont déjà là, elle s'écarte assez pour ne pas les noyer.
 */
import { appState } from '../../core/state.js';
import { densify, newUniqueId, round1, shuffle } from '../../core/utils/math.util.js';
import {
  type AutomaticWaterKind,
  CITY_MARKS,
  isReplaceable,
  STREET_PATHS,
  WALL_PATHS,
  type WaterSide,
} from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { WATER_AND_SAND } from '../../models/terrain.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import { REEDS } from '../generators/city/city-pond-plants.js';
import { BEACH_WIDTH, riverPoints, shapeWater } from '../generators/city/city-water.js';
import { readCity, squarePoints } from './city-outline.js';
import { readLakeDistance, readShoreDistance } from './city-surroundings.js';
import { paintGround, restoreGround } from './painted-ground.js';
import { turnDraft } from './turned-draft.js';

/** Sortes d'eau tirées au hasard. */
const WATER_KINDS: Exclude<AutomaticWaterKind, 'hasard'>[] = ['riviere', 'mer', 'lac'];
/** Direction de chaque côté, vue du centre de la ville. */
const SIDE_ANGLES: Record<Exclude<WaterSide, 'hasard'>, number> = {
  nord: -Math.PI / 2,
  est: 0,
  sud: Math.PI / 2,
  ouest: Math.PI,
};
/** L'eau s'écarte au plus de cet angle du côté choisi, pour ne pas être toujours bien droite. */
const SIDE_TILT = 0.2;
/** L'eau reste à cette distance de ce qui est déjà bâti, et s'en écarte par ce pas. */
const CLEARANCE_FROM_CITY = 24;
const SHIFT_STEP = 16;
/** Une eau qui couvre moins de cases que cela ne se verrait presque pas. */
const SMALLEST_WATER = 40;
/** Une rue plus loin que cette part du rayon sort de la ville : l'eau peut la couper. */
const CITY_REACH = 1.4;
/** Écart entre les points testés le long d'une rue ou d'un mur. */
const TEST_STEP = 12;
/** La rivière dépasse du bord de la carte de cette longueur. */
const RIVER_OVERFLOW = 60;
/** Un arbre ou une maison automatique à moins de cette distance de l'eau est ôté. */
const DRY_DISTANCE = 6;

/** Plus grande distance des quenouilles à l'eau. */
const REED_REACH = 28;

/** Une eau possible : ses distances, et les points et la largeur de la rivière. */
interface WaterPlan {
  kind: string;
  distanceAt: (x: number, y: number) => number;
  river: Pick<MapPath, 'pts' | 'w'> | null;
  /** De combien elle a dû s'écarter de sa place habituelle. */
  shift: number;
}

/** Met l'eau choisie dans le panneau. Renvoie faux si elle ne tient d'aucun côté permis. */
export function layAutomaticWater(cityMap: MapData): boolean {
  const { c } = readCity(cityMap),
    { cityWaterKind, cityWaterSide } = toolOptions,
    kind = cityWaterKind === 'hasard' ? shuffle(WATER_KINDS.slice())[0] : cityWaterKind,
    angles = cityWaterSide === 'hasard' ? shuffle(Object.values(SIDE_ANGLES)) : [SIDE_ANGLES[cityWaterSide]],
    builtPoints = findBuiltPoints(c, cityMap),
    plans = angles
      .map((angle) => planWater(c, kind, angle + (c.rand() - 0.5) * 2 * SIDE_TILT, builtPoints))
      .filter((plan): plan is WaterPlan => !!plan);
  if (!plans.length) return false;
  paintPlan(
    cityMap,
    plans.reduce((best, plan) => (plan.shift < best.shift ? plan : best)),
  );
  removeDrownedItems(cityMap);
  cityMap.cityCenter ??= [round1(c.centerX), round1(c.centerY)];
  return true;
}

/** Efface l'eau automatique, et remet le sol d'avant. Renvoie faux s'il n'y en avait pas. */
export function clearAutomaticWater(cityMap: MapData): boolean {
  const pathCountBefore = cityMap.paths.length,
    distanceBefore = readLakeDistance(cityMap);
  cityMap.paths = cityMap.paths.filter((path) => path.auto !== CITY_MARKS.water);
  const hasRestored = restoreGround(cityMap, 'terrainUnderWater', WATER_AND_SAND);
  if (hasRestored) removeDryReeds(cityMap, distanceBefore);
  return hasRestored || cityMap.paths.length < pathCountBefore;
}

/** Ôte les roseaux de la rive d'un étang ou d'un lac qui vient de disparaître. */
function removeDryReeds(cityMap: MapData, distanceBefore: (x: number, y: number) => number) {
  const distanceAfter = readLakeDistance(cityMap);
  cityMap.deco = cityMap.deco?.filter(
    ([type, x, y]) => type !== REEDS || distanceBefore(x, y) > REED_REACH || distanceAfter(x, y) <= REED_REACH,
  );
}

/** Les points que l'eau doit laisser au sec : le centre, les places, les murs, les rues de la ville et ses bâtiments. */
function findBuiltPoints(c: CityGen, cityMap: MapData): number[][] {
  const isInCity = ([x, y]: number[]) => Math.hypot(x - c.centerX, y - c.centerY) < c.radius * CITY_REACH,
    movesWithWater: MapItem['auto'][] = [CITY_MARKS.countryside, CITY_MARKS.harbor, CITY_MARKS.bridge],
    items = cityMap.objs.filter(
      (item) => item.t !== 'text' && item.t !== 'pont' && !movesWithWater.includes(item.auto),
    ),
    streets = cityMap.paths.filter(
      (path) => [...STREET_PATHS, ...WALL_PATHS].includes(path.t) && path.auto !== CITY_MARKS.mainStreet,
    );
  return [
    [c.centerX, c.centerY],
    ...squarePoints(c),
    ...items.map((item) => [item.x, item.y]),
    ...streets.flatMap((path) => densify(path.pts, TEST_STEP)).filter(isInCity),
  ];
}

/** L'eau de cette sorte dans cette direction, écartée de la ville autant qu'il faut ; null si elle sort de la carte. */
function planWater(c: CityGen, kind: string, angle: number, builtPoints: number[][]): WaterPlan | null {
  const { c: turned, toTurned, toMap } = turnDraft(c, angle),
    dryPoints = builtPoints.map(toTurned);
  Object.assign(turned, { water: kind });
  shapeWater(turned);
  let shift = 0;
  while (dryPoints.some(([x, y]) => turned.shoreDistance(x - shift, y) < CLEARANCE_FROM_CITY)) {
    shift += SHIFT_STEP;
    if (shift > turned.widthPx) return null;
  }
  const distanceAt = (x: number, y: number) => {
      const [turnedX, turnedY] = toTurned([x, y]);
      return turned.shoreDistance(turnedX - shift, turnedY);
    },
    isNearMap = ([x, y]: number[]) =>
      x > -RIVER_OVERFLOW && y > -RIVER_OVERFLOW && x < c.widthPx + RIVER_OVERFLOW && y < c.heightPx + RIVER_OVERFLOW,
    river = {
      pts: riverPoints(turned)
        .map(([x, y]) => toMap([x + shift, y]))
        .filter(isNearMap),
      w: round1(turned.riverWidth * 100) / 100,
    },
    waterCellCount = c.cityMap.cells.filter((_, cell) => distanceAt(...cellCenter(c.W, cell)) < 0).length;
  if (waterCellCount < SMALLEST_WATER) return null;
  return { kind, distanceAt, river: kind === 'riviere' ? river : null, shift };
}

/** Le milieu d'une case, en unités de dessin. */
const cellCenter = (width: number, cell: number): [number, number] => [
  ((cell % width) + 0.5) * appState.cellSize,
  (Math.floor(cell / width) + 0.5) * appState.cellSize,
];

/** Trace la rivière, ou peint la mer et sa plage, ou le lac. */
function paintPlan(cityMap: MapData, { kind, distanceAt, river }: WaterPlan) {
  if (river) {
    cityMap.paths.push({ id: newUniqueId(), t: 'riviere', ...river, auto: CITY_MARKS.water });
    return;
  }
  const [water, sand] = WATER_AND_SAND,
    beachWidth = kind === 'mer' ? BEACH_WIDTH : 0,
    cells = cityMap.cells.map((soil, cell) => {
      const distance = distanceAt(...cellCenter(cityMap.w, cell));
      return distance < 0 ? water : distance < beachWidth ? sand : soil;
    });
  paintGround(cityMap, 'terrainUnderWater', cells, WATER_AND_SAND);
}

/** Ôte les arbres et les autres éléments automatiques qui se retrouvent dans l'eau. */
function removeDrownedItems(cityMap: MapData) {
  const waterDistance = readShoreDistance({ ...cityMap, cityRelief: undefined }, readLakeDistance(cityMap));
  cityMap.objs = cityMap.objs.filter((item) => !isReplaceable(item) || waterDistance(item.x, item.y) > DRY_DISTANCE);
}
