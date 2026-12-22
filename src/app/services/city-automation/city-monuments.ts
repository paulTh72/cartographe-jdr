/**
 * city-monuments
 * Place le château, le temple et l'église dans une ville existante : le château dans le quartier noble, le temple dans
 * le quartier religieux, l'église au bord d'une place. Un monument déjà posé n'est pas doublé.
 *
 * Pour chaque monument, les cases de la ville sont classées de la meilleure à la moins bonne. Il est posé sur la première
 * case libre de son quartier, sinon sur une petite rue automatique de ce quartier (elle est alors coupée devant lui),
 * sinon ailleurs dans la ville.
 */
import { appState } from '../../core/state.js';
import { CITY_MARKS, isReplaceable } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import { castleDistanceShare, TEMPLE_DISTANCE_SHARE } from '../generators/city/city-landmark-spots.js';
import { nameWithDe, randomName } from '../names.service.js';
import { mergeNewBuildings, startBuildingDraft } from './building-draft.js';
import { piecesClearOfObstacles, removeBuildingsUnder } from './street-obstacles.js';

/** Codes des quartiers où vont le château et le temple (voir DISTRICTS). */
const NOBLE = '1';
const RELIGIOUS = '5';
/** À cette taille de ville, l'église est une cathédrale et le château un palais, plus grands. */
const CAPITAL_SIZE = 5;
const CAPITAL_LANDMARK_SCALE = 1.35;
/** Emprise des monuments, en unités de dessin. */
const CASTLE_FOOTPRINT = 30;
const TEMPLE_FOOTPRINT = 27;
const CHURCH_FOOTPRINT = 30;
/** Le cimetière est à cette distance de l'église, avec cette emprise. */
const GRAVEYARD_DISTANCE = 60;
const GRAVEYARD_FOOTPRINT = 12;
/** Part de hasard dans le choix de la case (en part du rayon de la ville) : relancer change les monuments de place. */
const SPOT_JITTER = 0.35;

/** Un monument à placer. */
interface Monument {
  type: string;
  name: string;
  scale: number;
  footprint: number;
  /** Code du quartier où il va, s'il en a un. */
  district?: string;
  /** Orientations essayées à cet endroit, dans l'ordre. */
  anglesAt: (x: number, y: number) => number[];
  /** À quel point cet endroit convient mal (0 : parfait). */
  penaltyAt: (x: number, y: number) => number;
}

/** Place les monuments choisis dans le panneau. Renvoie leur nombre. */
export function placeMonuments(cityMap: MapData): number {
  const c = startBuildingDraft(cityMap, isReplaceable),
    scale = toolOptions.citySize >= CAPITAL_SIZE ? CAPITAL_LANDMARK_SCALE : 1,
    isMissing = (type: string) => !cityMap.objs.some((item) => item.t === type);
  let placedCount = 0;
  if (toolOptions.cityHasCastle && isMissing('chateau') && placeMonument(c, describeCastle(c, scale))) placedCount++;
  if (toolOptions.cityHasTemple && isMissing('temple') && placeMonument(c, describeTemple(c))) placedCount++;
  if (toolOptions.cityHasChurch && isMissing('eglise')) {
    const church = placeMonument(c, describeChurch(c, scale));
    if (church) placedCount++;
    if (church && c.isFree(church.x + GRAVEYARD_DISTANCE * scale, church.y, GRAVEYARD_FOOTPRINT))
      c.addItem('tombes', church.x + GRAVEYARD_DISTANCE * scale, church.y, 0, 1, GRAVEYARD_FOOTPRINT);
  }
  cutStreetsUnder(cityMap, c.items);
  removeBuildingsUnder(cityMap, c.items);
  mergeNewBuildings(c, cityMap);
  return placedCount;
}

/** Le château (un palais dans une très grande ville) : dans le quartier noble, près de l'enceinte. */
function describeCastle(c: CityGen, scale: number): Monument {
  return {
    type: 'chateau',
    name: (scale > 1 ? 'Palais ' : 'Château ') + nameWithDe(randomName(2)),
    scale,
    footprint: CASTLE_FOOTPRINT * scale,
    anglesAt: (x, y) => quarterTurnsFrom(c.angleFromCenter(x, y) + Math.PI / 2),
    district: NOBLE,
    penaltyAt: (x, y) => Math.abs(distanceShare(c, x, y) - castleDistanceShare(c)),
  };
}

/** Le temple : dans le quartier religieux, entre la place et l'enceinte. */
function describeTemple(c: CityGen): Monument {
  return {
    type: 'temple',
    name: 'Temple ' + nameWithDe(randomName(2)),
    scale: 1,
    footprint: TEMPLE_FOOTPRINT,
    anglesAt: (x, y) => quarterTurnsFrom(c.angleFromCenter(x, y)),
    district: RELIGIOUS,
    penaltyAt: (x, y) => Math.abs(distanceShare(c, x, y) - TEMPLE_DISTANCE_SHARE),
  };
}

/** L'église (une cathédrale dans une très grande ville) : le plus près possible d'une place. */
function describeChurch(c: CityGen, scale: number): Monument {
  const { cellSize } = appState,
    squareCenters = [...c.squareCells].map((cell) => [
      ((cell % c.W) + 0.5) * cellSize,
      (Math.floor(cell / c.W) + 0.5) * cellSize,
    ]);
  return {
    type: 'eglise',
    name: (scale > 1 ? 'Cathédrale Saint-' : 'Église Saint-') + randomName(2),
    scale,
    footprint: CHURCH_FOOTPRINT * scale,
    anglesAt: () => [0],
    penaltyAt: (x, y) =>
      squareCenters.reduce(
        (nearest, [squareX, squareY]) => Math.min(nearest, Math.hypot(squareX - x, squareY - y)),
        c.radius,
      ) / c.radius,
  };
}

/** Une orientation et ses trois quarts de tour, la voulue d'abord. */
const quarterTurnsFrom = (angle: number) => [0, 1, 2, 3].map((turn) => angle + (turn * Math.PI) / 2);

/** Distance au centre, en part du rayon de la ville dans cette direction. */
const distanceShare = (c: CityGen, x: number, y: number) =>
  Math.hypot(x - c.centerX, y - c.centerY) / c.wallRadius(c.angleFromCenter(x, y));

/** Une rue secondaire automatique : un monument a le droit de la couper. */
const canBeCut = (path: MapPath) => path.auto === CITY_MARKS.street;

/** Pose le monument au meilleur endroit libre de la ville ; null s'il n'a de place nulle part. */
function placeMonument(c: CityGen, monument: Monument): MapItem | null {
  const { cellSize } = appState,
    { district, footprint, penaltyAt } = monument,
    { paths } = c,
    spots = c.cityMap.cells
      .map((_, cell) => [((cell % c.W) + 0.5) * cellSize, (Math.floor(cell / c.W) + 0.5) * cellSize])
      .filter(([x, y]) => c.insideWalls(x, y, footprint))
      .map(([x, y]) => ({ x, y, penalty: penaltyAt(x, y) + c.rand() * SPOT_JITTER }))
      .sort((a, b) => a.penalty - b.penalty),
    districtSpots = spots.filter(({ x, y }) => district && c.districtAt(x, y) === district);
  for (const choices of [districtSpots, spots])
    for (const avoidedPaths of [paths, paths.filter((path) => !canBeCut(path))]) {
      c.paths = avoidedPaths;
      const placed = placeOnFirstFreeSpot(c, monument, choices);
      c.paths = paths;
      if (placed) return placed;
    }
  return null;
}

/** Pose le monument au premier de ces endroits où il ne touche rien. */
function placeOnFirstFreeSpot(c: CityGen, monument: Monument, spots: { x: number; y: number }[]): MapItem | null {
  const { type, name, scale, footprint, anglesAt } = monument;
  for (const { x, y } of spots)
    for (const angle of anglesAt(x, y)) {
      const placed = c.tryPlaceBuilding(type, x, y, angle, scale, footprint, name);
      if (placed) return placed;
    }
  return null;
}

/** Coupe devant les nouveaux monuments les rues secondaires automatiques qu'ils recouvrent. */
function cutStreetsUnder(cityMap: MapData, monuments: MapItem[]) {
  cityMap.paths = cityMap.paths.flatMap((path) =>
    canBeCut(path) ? piecesClearOfObstacles({ keptBuildings: monuments, lakeDistance: () => Infinity }, path) : [path],
  );
}
