/**
 * river-mooring.service
 * Où amarrer la barque d'un lieu au bord d'une rivière : toujours dans le lit dessiné, au plus près des maisons,
 * sans les cacher, ni passer sous le nom ou sur un moulin. Étapes : suivre les cours d'eau proches, garder la meilleure place,
 * puis chercher la berge du côté du lieu.
 */
import { appState } from '../core/state.js';
import type { MapItem, MapPath } from '../models/map.model.js';
import { WATER_PATHS } from '../models/path.model.js';
import { followDrawnCurve, resampleEvenly } from './path-sinuosity.service.js';

type Point = [number, number];

/** Place d'une barque sur une rivière, en unités de carte. */
export interface RiverMooring {
  ship: Point;
  /** Où le chemin venu du lieu arrive à l'eau ; null si le lieu a déjà les pieds dans la rivière. */
  bank: Point | null;
}

/** Point du milieu du lit, et demi-largeur de l'eau à cet endroit. */
interface RiverbedPoint {
  x: number;
  y: number;
  halfWidth: number;
}

/** Rectangle autour du centre du lieu, en part de son rayon. */
interface CoveredBox {
  halfWidth: number;
  top: number;
  bottom: number;
}

/** Écart entre deux places essayées le long du lit. */
const RIVERBED_STEP = 2;
/** Demi-largeur du lit quand la rivière n'a pas de largeur enregistrée (tracée à la main). */
const USUAL_HALF_WIDTH = 0.9;
/** Une rivière plus loin que cela (en part du rayon du lieu) ne lui donne pas de port : la barque serait loin des maisons. */
const FARTHEST_SHIP = 1.75;
/** Ce qui se pose sur une rivière et que la barque évite, et la place à lui laisser, en unités de carte. */
const RIVER_BUILDINGS = ['moulinaeau', 'pont', 'gue', 'barrage'];
const RIVER_BUILDING_CLEARANCE = 13;
/** Demi-longueur de la barque, et ce qu'elle monte au-dessus de l'eau (coque seule), en part du rayon du lieu. */
const HULL = { halfLength: 0.35, height: 0.25 };
/** Place des maisons, puis du nom écrit dessous. */
const COVERED_BOXES: CoveredBox[] = [
  { halfWidth: 0.9, top: -0.75, bottom: 0.8 },
  { halfWidth: 1.2, top: 1, bottom: 1.8 },
];
/** Ce que coûte une barque entièrement cachée, en part du rayon : plus haut, elle s'éloigne davantage. */
const COVERED_COST = 3;
/** Le chemin part du bas du lieu : hauteur de son origine, et distance où il sort des maisons, en part du rayon. */
export const RIVER_PATH_ANCHOR_Y = 0.3;
export const RIVER_PATH_START = 0.85;

/** Milieu du lit d'un cours d'eau, tel qu'il est dessiné, en points rapprochés. */
function riverbedOf(river: MapPath): RiverbedPoint[] {
  const savedWidths = river.wd?.length === river.pts.length ? river.wd : null,
    curve = followDrawnCurve(river.pts, savedWidths),
    { points, widths } = resampleEvenly(curve.points, curve.widths, RIVERBED_STEP);
  return points.map(([x, y], i) => ({
    x,
    y,
    halfWidth: widths ? widths[i] / 2 : USUAL_HALF_WIDTH * (river.w || 1),
  }));
}

/** Part de la coque (0 à 1) que cachent les maisons ou le nom, la barque étant en (x, y), en parts du rayon. */
function coveredShare(x: number, y: number): number {
  return COVERED_BOXES.reduce((share, box) => {
    const width = Math.min(x + HULL.halfLength, box.halfWidth) - Math.max(x - HULL.halfLength, -box.halfWidth),
      height = Math.min(y, box.bottom) - Math.max(y - HULL.height, box.top);
    return share + (Math.max(0, width) * Math.max(0, height)) / (2 * HULL.halfLength * HULL.height);
  }, 0);
}

/** Premier point du lit rencontré en allant tout droit du lieu à la barque, ou null si le départ est déjà dans l'eau. */
function findBank(town: { x: number; y: number }, radius: number, ship: Point, riverbed: RiverbedPoint[]) {
  const anchorY = town.y + radius * RIVER_PATH_ANCHOR_Y,
    distance = Math.hypot(ship[0] - town.x, ship[1] - anchorY),
    isInRiver = ([x, y]: Point) => riverbed.some((point) => Math.hypot(point.x - x, point.y - y) <= point.halfWidth);
  for (let along = radius * RIVER_PATH_START; along < distance; along += 1) {
    const share = along / distance,
      place: Point = [town.x + (ship[0] - town.x) * share, anchorY + (ship[1] - anchorY) * share];
    if (isInRiver(place)) return along === radius * RIVER_PATH_START ? null : place;
  }
  return null;
}

/** Les points du lit assez près du lieu, où la barque ne touche ni moulin ni pont. */
function freeRiverbed(riverbed: RiverbedPoint[], radius: number): RiverbedPoint[] {
  const clearance = RIVER_BUILDING_CLEARANCE + radius * HULL.halfLength,
    buildings: MapItem[] = appState.currentMap.objs.filter((item: MapItem) => RIVER_BUILDINGS.includes(item.t));
  return riverbed.filter(({ x, y }) => buildings.every((item) => Math.hypot(item.x - x, item.y - y) >= clearance));
}

/** La meilleure place sur une rivière pour un lieu de ce rayon, ou null si aucune ne passe tout près. */
export function findRiverMooring(town: { x: number; y: number }, radius: number): RiverMooring | null {
  const riverbed = appState.currentMap.paths
    .filter((path: MapPath) => WATER_PATHS.includes(path.t) && path.pts.length > 1)
    .flatMap(riverbedOf)
    .filter(({ x, y }) => Math.hypot(x - town.x, y - town.y) < radius * FARTHEST_SHIP);
  let best: RiverbedPoint | null = null,
    lowestCost = Infinity;
  for (const point of freeRiverbed(riverbed, radius)) {
    const x = (point.x - town.x) / radius,
      y = (point.y - town.y) / radius,
      cost = Math.hypot(x, y) + coveredShare(x, y) * COVERED_COST;
    if (cost >= lowestCost) continue;
    best = point;
    lowestCost = cost;
  }
  if (!best) return null;
  const ship: Point = [best.x, best.y];
  return { ship, bank: findBank(town, radius, ship, riverbed) };
}
