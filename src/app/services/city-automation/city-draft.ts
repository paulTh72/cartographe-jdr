/**
 * city-draft
 * Prépare un brouillon : un contexte de génération (CityGen) rempli d'après un plan de ville existant, où les étapes
 * du générateur travaillent sans rien changer à la vraie carte. Ce qui est fait à la main y est recopié, jamais modifié.
 */
import { appState } from '../../core/state.js';
import { densify } from '../../core/utils/math.util.js';
import { CITY_MARKS, isKeptBuilding, NO_SQUARE, STREET_PATHS, WALL_PATHS } from '../../models/city-automation.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem, MapPath } from '../../models/map.model.js';
import { isSquarePaving } from '../../models/terrain.model.js';
import { assetDefinition } from '../../drawing/assets.js';
import { type CityGen, prepareItemPlacing } from '../generators/city/city-context.js';
import { ORGANIC_BLOB } from '../generators/city/city-layouts.js';
import { POPULATION_SETTINGS } from '../generators/city/city-population.js';
import { SETTLEMENT_PROFILES } from '../generators/city/city-profiles.js';
import {
  findCityCenter,
  findMainPlaza,
  readLakeDistance,
  readShoreDistance,
  readWallRadius,
} from './city-surroundings.js';

/** Rayon de la ville pour chaque taille (1 à 5), en part du plus petit côté de la carte. */
const RADIUS_SHARES = [0.18, 0.25, 0.33, 0.39, 0.44];
/** Rues secondaires pour chaque quantité (1 à 5), dans une ville de taille moyenne. */
const SIDE_STREET_COUNTS = [6, 16, 32, 46, 60];
/** Petites places et grandes places en plus de la place centrale, pour chaque quantité (1 à 5). */
const SMALL_SQUARE_COUNTS = [0, 2, 4, 6, 9];
const LARGE_SQUARE_COUNTS = [0, 0, 1, 2, 3];
const MIDDLE_SIZE = 3;
/** Le contour d'une ville vaut à peu près cette part de son rayon. */
const OUTLINE_SHARE = 0.9;

/** Écart entre les points où une route tracée à la main peut être coupée en deux. */
const SPLIT_STEP = 8;

/** Le brouillon, et ce qu'il faut savoir de la vraie carte. */
export interface CityDraft {
  c: CityGen;
  /** Les tracés de la vraie carte, recopiés : le générateur les lit, on ne les remet pas sur la carte. */
  existingStreets: MapPath[];
  /** Distance aux cases d'eau seulement : une rue passe une rivière sur un pont, pas un lac. */
  lakeDistance: (x: number, y: number) => number;
  /** Éléments que les rues et le rempart contournent. */
  keptBuildings: MapItem[];
  /** Enceinte dessinée à la main, à garder telle quelle. */
  handmadeWalls: MapPath[];
  /** Rayon de l'enceinte déjà tracée selon la direction, ou null. */
  tracedWallRadius: ((angle: number) => number) | null;
}

/** Lit la carte et prépare le brouillon, avant que rien n'y soit effacé. */
export function startCityDraft(cityMap: MapData): CityDraft {
  const { cellSize } = appState,
    smallestSide = Math.min(cityMap.w, cityMap.h) * cellSize,
    lakeDistance = readLakeDistance(cityMap),
    shoreDistance = readShoreDistance(cityMap, lakeDistance),
    chosenRadius = smallestSide * RADIUS_SHARES[toolOptions.citySize - 1],
    center = findCityCenter(cityMap, chosenRadius, shoreDistance),
    walls = cityMap.paths.filter((path) => WALL_PATHS.includes(path.t));
  return {
    c: startContext(cityMap, center, chosenRadius, shoreDistance),
    existingStreets: [],
    lakeDistance,
    keptBuildings: cityMap.objs.filter(isKeptBuilding),
    handmadeWalls: walls.filter((wall) => wall.auto !== CITY_MARKS.wall),
    tracedWallRadius: readWallRadius(walls, center),
  };
}

/** Le contexte que lisent les étapes du générateur, rempli d'après la carte et les réglages du panneau. */
function startContext(
  cityMap: MapData,
  [centerX, centerY]: number[],
  radius: number,
  shoreDistance: CityGen['shoreDistance'],
): CityGen {
  const { cellSize } = appState,
    c = {
      W: cityMap.w,
      H: cityMap.h,
      opts: {},
      organic: true,
      layout: ORGANIC_BLOB,
      turn: null,
      pond: null,
    } as CityGen;
  return Object.assign(c, {
    profile: chooseProfile(),
    population: POPULATION_SETTINGS.normale,
    // « rivière » : l'eau est lue sur la carte, quelle que soit sa forme (voir shoreDistance)
    water: cityMap.paths.some((path) => path.t === 'riviere') || cityMap.cells.includes('e') ? 'riviere' : 'aucune',
    rand: Math.random,
    widthPx: cityMap.w * cellSize,
    heightPx: cityMap.h * cellSize,
    centerX,
    centerY,
    radius,
    shoreDistance,
    relief: cityMap.cityRelief || null,
    breaches: [],
    squares: [],
    squareCells: new Set<number>(),
    usedPavings: new Set<string>(),
    usedCenterpieces: new Set<string>(),
    plaza: findMainPlaza(cityMap) || { x0: centerX, y0: centerY, x1: centerX, y1: centerY },
  });
}

/** Réglages du générateur d'après ceux du panneau ; les monuments sont l'affaire de l'étape Bâtiments. */
function chooseProfile() {
  const { citySize, cityStreetAmount, citySquareAmount, cityWallKind } = toolOptions,
    sizeFactor = (RADIUS_SHARES[citySize - 1] / RADIUS_SHARES[MIDDLE_SIZE - 1]) ** 2;
  return {
    ...SETTLEMENT_PROFILES[cityWallKind === 'palisade' ? 'bourg' : 'ville'],
    walls: cityWallKind,
    sideStreetCount: Math.round(SIDE_STREET_COUNTS[cityStreetAmount - 1] * sizeFactor),
    smallSquareCount: Math.round(SMALL_SQUARE_COUNTS[citySquareAmount - 1] * Math.min(1, sizeFactor)),
    largeSquareCount: LARGE_SQUARE_COUNTS[citySquareAmount - 1],
    hasChurchSquare: false,
    hasCastle: false,
    hasTemple: false,
  };
}

/** Recopie dans le brouillon la carte débarrassée de ce qu'on refait : sols, rues restantes et grandes directions. */
export function copyMapIntoDraft(draft: CityDraft, cityMap: MapData) {
  const { c } = draft,
    copyOf = (path: MapPath): MapPath => ({ ...path, pts: path.pts.map((point) => point.slice()) }),
    // les venelles d'un faubourg ne sont pas des rues de la ville : l'enceinte ne les entoure pas
    remaining = cityMap.paths
      .filter((path) => STREET_PATHS.includes(path.t) && path.auto !== CITY_MARKS.suburb)
      .map(copyOf),
    automaticMainStreets = remaining.filter((path) => path.auto === CITY_MARKS.mainStreet),
    // sans grande rue automatique, les rues pavées tracées à la main servent de grandes rues
    mainStreets = automaticMainStreets.length
      ? automaticMainStreets
      : remaining.filter((path) => path.t === 'rue' && !path.auto).flatMap((path) => splitNearCenter(c, path)),
    streets = [...mainStreets, ...remaining.filter((path) => !mainStreets.some((street) => street.id === path.id))];
  draft.existingStreets = streets;
  c.cityMap = { ...cityMap, cells: cityMap.cells.slice(), objs: [], paths: streets.slice() };
  c.paths = c.cityMap.paths;
  c.streets = streets.map((path) => ({ t: path.t, pts: path.pts, w: path.w || 1 }));
  c.axes = mainStreets.map(({ pts }) => directionAwayFromCenter(c, pts));
  c.angleDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const underSquares = cityMap.terrainUnderSquares;
  c.squareCells = new Set(
    c.cityMap.cells.flatMap((soil, cell) =>
      isSquarePaving(soil) || (underSquares && underSquares[cell] !== NO_SQUARE) ? [cell] : [],
    ),
  );
  // la grande place vient d'être effacée : les rues partent du point où elle sera reposée
  if (!hasCentralPlaza(c)) c.plaza = { x0: c.centerX, y0: c.centerY, x1: c.centerX, y1: c.centerY };
  prepareItemPlacing(c);
}

/** Y a-t-il une place pavée au centre de la ville ? */
export function hasCentralPlaza(c: CityGen): boolean {
  const { cellSize } = appState;
  return c.squareCells.has(Math.floor(c.centerY / cellSize) * c.W + Math.floor(c.centerX / cellSize));
}

/** Une route qui traverse la ville compte pour deux grandes rues, une de chaque côté du centre : chacune a sa porte. */
function splitNearCenter(c: CityGen, path: MapPath): MapPath[] {
  const points = densify(path.pts, SPLIT_STEP),
    distances = points.map(([x, y]) => Math.hypot(x - c.centerX, y - c.centerY)),
    nearest = distances.indexOf(Math.min(...distances));
  if (distances[0] < c.radius || distances[distances.length - 1] < c.radius) return [path];
  return [points.slice(0, nearest + 1), points.slice(nearest)].map((pts) => ({ ...path, pts }));
}

/** Direction, vue du centre de la ville, du bout le plus lointain d'une rue. */
function directionAwayFromCenter(c: CityGen, points: number[][]): number {
  const distance = ([x, y]: number[]) => Math.hypot(x - c.centerX, y - c.centerY),
    farthest = points.reduce((a, b) => (distance(b) > distance(a) ? b : a));
  return Math.atan2(farthest[1] - c.centerY, farthest[0] - c.centerX);
}

/** La ville a déjà une enceinte : le brouillon en prend le contour, et sa taille. */
export function followTracedWall(draft: CityDraft) {
  const { c, tracedWallRadius } = draft;
  if (!tracedWallRadius) return;
  const directions = [0, 1, 2, 3, 4, 5, 6, 7].map((eighth) => (eighth * Math.PI) / 4);
  c.radius = directions.reduce((sum, angle) => sum + tracedWallRadius(angle), 0) / directions.length / OUTLINE_SHARE;
  c.wallRadius = tracedWallRadius;
  c.outerRadius = tracedWallRadius;
}

/** Rayon au sol d'un élément posé, en unités de dessin. */
export const groundRadiusOf = (item: MapItem) => (assetDefinition(item.t, 'city')?.r || 0) * (item.s || 1);
