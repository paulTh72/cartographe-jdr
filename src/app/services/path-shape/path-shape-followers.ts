/**
 * path-shape-followers
 * Ce qui suit un tracé qu'on remodèle en mode « Modifier la forme », pour que la carte reste raccordée :
 *  - les autres tracés dont un bout touche le tracé (affluent, route qui s'y raccorde) : ce bout suit, et le tracé
 *    se plie en douceur jusqu'à une certaine distance de ce bout. Une route qui arrive à un lieu y reste : tirer
 *    hors d'une ville le bout d'une route ne doit pas arracher les autres routes de cette ville ;
 *  - les ponts, barrages et postes-frontière posés sur le tracé : ils suivent et tournent avec lui ;
 *  - les routes et sentiers qui passent sur un pont d'une rivière remodelée : ils se plient pour garder leur pont.
 * Un pont posé sur une route qu'on remodèle la suit pendant le geste, puis se replace sur la rivière au lâcher
 * (seatBridgesOnCrossings).
 */
import { BRIDGE_TYPE } from '../../models/city-bridge.model.js';
import { appState } from '../../core/state.js';
import { round1, segmentIntersection } from '../../core/utils/math.util.js';
import type { MapItem, MapPath } from '../../models/map.model.js';
import { WORLD_ASSET_CATEGORIES } from '../../models/asset.model.js';
import { WATER_PATHS } from '../../models/path.model.js';
import { SNAP_TO_PATHS } from '../placement.service.js';
import { followDrawnCurve, resampleEvenly } from '../path-sinuosity.service.js';
import {
  arcLengthsOf,
  bendBetweenHolds,
  nearestOnLine,
  nearestPointIndex,
  tangentAngleAt,
} from './path-shape-geometry.js';
import type { HeldPoint } from './path-shape-geometry.js';

/** Un bout de tracé, une icône ou un pont à moins de cette distance du tracé, en cases, y est raccordé. */
const ATTACH_DISTANCE_IN_CELLS = 1;
/**
 * Un bout de route à moins de cette distance d'un lieu, en cases, y reste : assez pour les petits raccords que les
 * routes automatiques font sous les maisons d'une ville.
 */
const PLACE_HOLD_DISTANCE_IN_CELLS = 2;
/** Au lâcher, un pont se replace sur un croisement de sa route avec l'eau à moins de cette distance, en cases. */
const BRIDGE_RESEAT_DISTANCE_IN_CELLS = 4;
/** En deçà de ce décalage (unités de dessin), un tracé qui suit reprend exactement ses points d'avant. */
const NO_MOVE_DISTANCE = 0.05;
/** Tracés qui passent sur les ponts. */
const ROADS = ['route', 'chemin'];
/** Lieux où arrivent les routes : lieux habités, lieux d'intérêt et campagne. */
const PLACE_TYPES = WORLD_ASSET_CATEGORIES.slice(0, 3).flatMap(([, types]) => types);

/** Endroit où un tracé qui suit est tenu : un de ses points, et la position correspondante sur le tracé remodelé. */
interface FollowerAnchor {
  /** Index du point tenu, dans les points repris du tracé qui suit. */
  index: number;
  /** Longueur, le long du tracé remodelé (à l'entrée dans le mode), de l'endroit qui le tient. */
  arcLengthOnEdited: number;
}

/** Un autre tracé raccordé au tracé remodelé. */
export interface PathFollower {
  path: MapPath;
  /** Ses points et largeurs à l'entrée dans le mode, remis tels quels tant qu'il ne bouge pas. */
  originalPoints: number[][];
  originalWidths: number[] | undefined;
  /** Les mêmes, repris à pas réguliers, pour qu'il puisse se plier en douceur. */
  evenPoints: number[][];
  evenWidths: number[] | null;
  evenArcLengths: number[];
  anchors: FollowerAnchor[];
  /** Longueur sur laquelle il se plie, au moins, de chaque côté d'un endroit tenu. */
  reach: number;
}

/** Une icône (pont, barrage, poste-frontière) posée sur le tracé remodelé. */
export interface ItemFollower {
  item: MapItem;
  x: number;
  y: number;
  angle: number;
  arcLengthOnEdited: number;
  /** Direction du tracé remodelé à cet endroit, à l'entrée dans le mode : l'icône tourne autant que lui. */
  tangentAngle: number;
}

/** Tout ce qui suit le tracé remodelé. */
export interface ShapeFollowers {
  paths: PathFollower[];
  items: ItemFollower[];
}

/** Le tracé remodelé tel qu'il était à l'entrée dans le mode : ses points repris et leurs longueurs. */
export interface EditedLine {
  path: MapPath;
  points: number[][];
  arcLengths: number[];
}

/** Ce qui est raccordé au tracé `line.path` : bouts des autres tracés, icônes posées dessus, routes de ses ponts. */
export function findShapeFollowers(line: EditedLine, reach: number, step: number): ShapeFollowers {
  const attachDistance = ATTACH_DISTANCE_IN_CELLS * appState.cellSize,
    followers: ShapeFollowers = { paths: [], items: [] },
    pathFollowerOf = (path: MapPath) => pathFollowerFor(followers, path, reach, step);
  for (const other of appState.currentMap.paths) {
    if (other === line.path || other.pts.length < 2) continue;
    for (const end of [other.pts[0], other.pts[other.pts.length - 1]]) {
      const nearest = nearestOnLine(line.points, line.arcLengths, end[0], end[1]);
      if (nearest.distance > attachDistance || staysAtPlace(other, end)) continue;
      const follower = pathFollowerOf(other);
      follower.anchors.push({
        index: nearestPointIndex(follower.evenPoints, end[0], end[1]),
        arcLengthOnEdited: nearest.arcLength,
      });
    }
  }
  for (const item of appState.currentMap.objs) addItemFollower(followers, line, item, attachDistance, pathFollowerOf);
  return followers;
}

/** Ce bout de route arrive-t-il à un lieu ? Il y reste alors, même si le tracé remodelé part du même lieu. */
function staysAtPlace(path: MapPath, end: number[]): boolean {
  if (!ROADS.includes(path.t)) return false;
  const holdDistance = PLACE_HOLD_DISTANCE_IN_CELLS * appState.cellSize;
  return appState.currentMap.objs.some(
    (item) => PLACE_TYPES.includes(item.t) && Math.hypot(item.x - end[0], item.y - end[1]) <= holdDistance,
  );
}

/** Note l'icône `item` si elle est posée sur le tracé, et, pour un pont d'une rivière, la route qui passe dessus. */
function addItemFollower(
  followers: ShapeFollowers,
  line: EditedLine,
  item: MapItem,
  attachDistance: number,
  pathFollowerOf: (path: MapPath) => PathFollower,
) {
  const attachedTypes: string[] | undefined = SNAP_TO_PATHS[item.t],
    isCrossing = item.t === BRIDGE_TYPE,
    sitsOnEditedType = !!attachedTypes && attachedTypes.includes(line.path.t),
    sitsOnEditedRoad = isCrossing && ROADS.includes(line.path.t);
  if (!sitsOnEditedType && !sitsOnEditedRoad) return;
  const nearest = nearestOnLine(line.points, line.arcLengths, item.x, item.y);
  if (nearest.distance > attachDistance) return;
  followers.items.push({
    item,
    x: item.x,
    y: item.y,
    angle: item.r || 0,
    arcLengthOnEdited: nearest.arcLength,
    tangentAngle: tangentAngleAt(line.points, line.arcLengths, nearest.arcLength),
  });
  if (!isCrossing || !WATER_PATHS.includes(line.path.t)) return;
  for (const road of appState.currentMap.paths) {
    if (!ROADS.includes(road.t) || road.pts.length < 2) continue;
    const roadFollower = pathFollowerOf(road),
      onRoad = nearestOnLine(roadFollower.evenPoints, roadFollower.evenArcLengths, item.x, item.y);
    if (onRoad.distance > attachDistance) continue;
    roadFollower.anchors.push({
      index: nearestPointIndex(roadFollower.evenPoints, item.x, item.y),
      arcLengthOnEdited: nearest.arcLength,
    });
  }
}

/** Le tracé qui suit pour `path`, créé à la première rencontre (un même tracé peut être tenu à plusieurs endroits). */
function pathFollowerFor(followers: ShapeFollowers, path: MapPath, reach: number, step: number): PathFollower {
  let follower = followers.paths.find((candidate) => candidate.path === path);
  if (follower) return follower;
  const widths = Array.isArray(path.wd) && path.wd.length === path.pts.length ? path.wd : null,
    curve = followDrawnCurve(path.pts, widths),
    even = resampleEvenly(curve.points, curve.widths, step);
  follower = {
    path,
    originalPoints: path.pts.map((point) => point.slice()),
    originalWidths: Array.isArray(path.wd) ? path.wd.slice() : undefined,
    evenPoints: even.points,
    evenWidths: even.widths,
    evenArcLengths: arcLengthsOf(even.points),
    anchors: [],
    reach,
  };
  followers.paths.push(follower);
  return follower;
}

/**
 * Fait suivre les raccords : `shiftAt` donne le décalage du tracé remodelé à une longueur le long de sa forme
 * d'entrée, `tangentAt` sa nouvelle direction à cette longueur.
 */
export function moveShapeFollowers(
  followers: ShapeFollowers,
  shiftAt: (arcLength: number) => number[],
  tangentAt: (arcLength: number) => number,
) {
  for (const follower of followers.paths) bendFollower(follower, shiftAt);
  for (const follower of followers.items) {
    const shift = shiftAt(follower.arcLengthOnEdited);
    follower.item.x = round1(follower.x + shift[0]);
    follower.item.y = round1(follower.y + shift[1]);
    follower.item.r = follower.angle + tangentAt(follower.arcLengthOnEdited) - follower.tangentAngle;
  }
}

/** Plie en douceur un tracé qui suit autour de chacun de ses endroits tenus ; s'il ne bouge pas, il reste intact. */
function bendFollower(follower: PathFollower, shiftAt: (arcLength: number) => number[]) {
  const shifts = follower.anchors.map((anchor) => shiftAt(anchor.arcLengthOnEdited));
  if (shifts.every((shift) => Math.hypot(shift[0], shift[1]) < NO_MOVE_DISTANCE)) {
    follower.path.pts = follower.originalPoints.map((point) => point.slice());
    if (follower.originalWidths) follower.path.wd = follower.originalWidths.slice();
    return;
  }
  const holds = follower.anchors.map((anchor, anchorIndex) => ({ index: anchor.index, shift: shifts[anchorIndex] })),
    bent = bendBetweenHolds(
      follower.evenPoints,
      follower.evenArcLengths,
      withFreeEnds(holds, follower),
      follower.reach,
    );
  follower.path.pts = bent.map((point) => [round1(point[0]), round1(point[1])]);
  if (follower.evenWidths) follower.path.wd = follower.evenWidths.slice();
}

/** Les endroits tenus dans l'ordre du tracé, un seul par point ; un bout que rien ne tire est tenu sur place. */
function withFreeEnds(holds: HeldPoint[], follower: PathFollower): HeldPoint[] {
  const lastIndex = follower.evenPoints.length - 1,
    ends = [0, lastIndex].map((index) => ({ index, shift: [0, 0] }));
  return [...holds, ...ends]
    .filter((hold, order, all) => all.findIndex((other) => other.index === hold.index) === order)
    .sort((a, b) => a.index - b.index);
}

/**
 * Au lâcher, sur une route remodelée : chaque pont qui la suivait se replace sur le croisement le plus proche
 * de la route avec une rivière ou un canal, tourné dans le sens de la route. Sans croisement proche, il reste où il est.
 */
export function seatBridgesOnCrossings(road: MapPath, followers: ShapeFollowers) {
  if (!ROADS.includes(road.t)) return;
  const reseatDistance = BRIDGE_RESEAT_DISTANCE_IN_CELLS * appState.cellSize,
    crossings = waterCrossingsOf(road);
  for (const follower of followers.items) {
    if (follower.item.t !== BRIDGE_TYPE) continue;
    const item = follower.item,
      closest = crossings
        .map((crossing) => ({ ...crossing, distance: Math.hypot(crossing.x - item.x, crossing.y - item.y) }))
        .sort((a, b) => a.distance - b.distance)[0];
    if (!closest || closest.distance > reseatDistance) continue;
    item.x = round1(closest.x);
    item.y = round1(closest.y);
    item.r = closest.roadAngle;
  }
}

/** Croisements d'une route avec les rivières et canaux : position et direction de la route. */
function waterCrossingsOf(road: MapPath) {
  const crossings: { x: number; y: number; roadAngle: number }[] = [];
  for (const water of appState.currentMap.paths) {
    if (!WATER_PATHS.includes(water.t)) continue;
    for (let i = 1; i < road.pts.length; i++)
      for (let j = 1; j < water.pts.length; j++) {
        const crossing = segmentIntersection(road.pts[i - 1], road.pts[i], water.pts[j - 1], water.pts[j]);
        if (crossing) crossings.push({ x: crossing.x, y: crossing.y, roadAngle: crossing.aA });
      }
  }
  return crossings;
}
