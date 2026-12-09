/**
 * junctions.service
 * Raccords automatiques à la fin d'un tracé, pour des cartes propres :
 *  - une rivière qui en rencontre une autre s'y jette (affluent coupé au point de rencontre) ;
 *  - une rivière qui finit près de la mer ou d'un lac (ou qui y entre) s'y jette, avec la même
 *    embouchure que les rivières générées ;
 *  - une rivière tracée depuis la mer, un lac ou une rivière vers l'amont est retournée ;
 *  - une route ou un chemin qui finit près d'une route, d'un chemin ou d'une ville s'y raccorde ;
 *  - un pont est posé à chaque croisement entre une route et une rivière (ou un canal).
 */
import { appState } from '../core/state.js';
import { round1, segmentIntersection } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapPath } from '../models/map.model.js';
import { WATER_PATHS } from '../models/path.model.js';
import { isWater } from '../models/terrain.model.js';
import { nearestPointOnPaths } from './placement.service.js';
import { createRiverBridge } from './bridge-fitting.service.js';
import { softenPathAround } from './path-sinuosity.service.js';
import { waterTestFor } from './path-water.service.js';

const ROADS = ['route', 'chemin'];

/** Lettre du terrain lac : une rivière qui s'y jette a une embouchure de lac, pas de mer. */
const LAKE = 'l';
/** Jusqu'où on cherche la mer ou un lac autour du bout d'une rivière, en distances de raccord (environ 40 pixels à l'écran). */
const WATER_SEARCH_FACTOR = 2.5;
/**
 * Longueur dont le bout d'une rivière entre dans l'eau, en cases : assez pour que l'estuaire
 * s'ouvre dans la mer, comme pour les rivières générées.
 */
const MOUTH_REACH_CELLS = 1.5;
/** Une rivière tracée prolonge une autre si elle part de sa fin : marge en plus de l'embouchure, en distances de raccord. */
const CONTINUATION_EXTRA_REACH_FACTOR = 1;
/** Pas de la marche du bout de la rivière dans l'eau, en cases. */
const MOUTH_STEP_CELLS = 0.25;
/** Rayon de raccord d'une route à un lieu, en distances de raccord : un peu plus large qu'à une route. */
const PLACE_SEARCH_FACTOR = 1.3;
/** En deçà (unités de carte), le bout de la route est déjà sur sa cible : rien à ajouter. */
const ALREADY_CONNECTED_DISTANCE = 0.5;

/** L'autre rivière dans laquelle se jette une rivière tracée, et le point où elle la rejoint. */
interface Confluence {
  river: MapPath;
  x: number;
  y: number;
}

/** La mer ou le lac le plus proche d'un point : centre de la case d'eau et sa lettre de terrain. */
interface WaterPoint {
  x: number;
  y: number;
  distance: number;
  terrain: string;
}

/** Distance de raccord, en unités de carte (au moins 10, environ 16 pixels à l'écran). */
const snapD = () => Math.max(10, 16 / appState.viewport.s);

/**
 * Où couper une rivière qu'on vient de tracer pour en faire un affluent : le premier croisement
 * avec une autre rivière qui tombe dans la fin du tracé (on a « débordé » sur la rivière visée).
 * Les croisements au départ (tracé qui part d'une rivière) ou au milieu (on la traverse exprès)
 * sont ignorés : couper là ne laisserait qu'un petit bout de la rivière dessinée.
 */
function junctionCut(pts, types, self, D) {
  const at = [0];
  for (let i = 1; i < pts.length; i++)
    at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[at.length - 1],
    tail = Math.max(3 * D, 0.3 * L);
  let best = null;
  for (const q of appState.currentMap.paths) {
    if (q === self || !types.includes(q.t)) continue;
    for (let i = 1; i < pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segmentIntersection(pts[i - 1], pts[i], q.pts[j - 1], q.pts[j]);
        if (!X) continue;
        const a = at[i - 1] + Math.hypot(X.x - pts[i - 1][0], X.y - pts[i - 1][1]);
        if (a < Math.max(D, 0.15 * L) || L - a > tail) continue;
        if (!best || a < best.a) best = { i, x: X.x, y: X.y, a, q };
      }
  }
  return best;
}

/** Lettre du terrain sous un point de la carte, ou undefined hors de la carte. */
function terrainAt(x: number, y: number): string | undefined {
  const map = appState.currentMap,
    column = Math.floor(x / appState.cellSize),
    row = Math.floor(y / appState.cellSize);
  if (column < 0 || row < 0 || column >= map.w || row >= map.h) return undefined;
  return map.cells[row * map.w + column];
}

/** Point d'eau (mer, lac) le plus proche de (x, y) dans un rayon donné. */
function nearestWater(x: number, y: number, radius: number): WaterPoint | null {
  const cellSize = appState.cellSize,
    centerColumn = Math.floor(x / cellSize),
    centerRow = Math.floor(y / cellSize),
    radiusInCells = Math.ceil(radius / cellSize);
  let best: WaterPoint | null = null;
  for (let dy = -radiusInCells; dy <= radiusInCells; dy++)
    for (let dx = -radiusInCells; dx <= radiusInCells; dx++) {
      const cellX = (centerColumn + dx + 0.5) * cellSize,
        cellY = (centerRow + dy + 0.5) * cellSize,
        terrain = terrainAt(cellX, cellY);
      if (terrain === undefined || !isWater(terrain)) continue;
      const distance = Math.hypot(cellX - x, cellY - y);
      if (distance <= radius && (!best || distance < best.distance)) best = { x: cellX, y: cellY, distance, terrain };
    }
  return best;
}

/** Lieu habité ou point d'intérêt le plus proche (pour raccorder une route). */
function nearestPlace(x, y, rad) {
  let best = null;
  for (const o of appState.currentMap.objs) {
    if (o.t === 'text' || !assetDefinition(o.t)) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d <= rad && (!best || d < best.d)) best = { x: o.x, y: o.y, d };
  }
  return best;
}

/** Croisements d'un tracé avec les tracés des types donnés. */
function crossingsOf(p, types) {
  const out = [];
  for (const q of appState.currentMap.paths) {
    if (q === p || !types.includes(q.t)) continue;
    for (let i = 1; i < p.pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segmentIntersection(p.pts[i - 1], p.pts[i], q.pts[j - 1], q.pts[j]);
        if (X) out.push({ x: X.x, y: X.y, roadAng: ROADS.includes(p.t) ? X.aA : X.aB });
      }
  }
  return out;
}

/** Pose un pont à chaque croisement route / rivière qui n'en a pas encore. */
function bridges(p) {
  const types = ROADS.includes(p.t) ? WATER_PATHS : WATER_PATHS.includes(p.t) ? ROADS : null;
  if (!types || appState.currentMap.kind !== 'world') return 0;
  let n = 0;
  for (const X of crossingsOf(p, types)) {
    if (
      appState.currentMap.objs.some((o) => (o.t === 'pont' || o.t === 'gue') && Math.hypot(o.x - X.x, o.y - X.y) < 14)
    )
      continue;
    appState.currentMap.objs.push(createRiverBridge(X.x, X.y, X.roadAng));
    n++;
  }
  return n;
}

/** Largeur dessinée d'une rivière près de (x, y). */
function riverWidthAt(q, x, y) {
  const P = q.pts,
    n = P.length;
  let k = 0,
    bd = Infinity;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(P[i][0] - x, P[i][1] - y);
    if (d < bd) {
      bd = d;
      k = i;
    }
  }
  if (Array.isArray(q.wd) && q.wd.length === n) return { k, w: q.wd[k] };
  return { k, w: (0.8 + (k / Math.max(1, n - 1)) * 1.9) * (q.w || 1) };
}

/**
 * Largeur automatique d'une rivière tracée à la main : fine à la source, elle s'élargit avec la
 * longueur du cours. Si elle se jette dans une autre rivière, elle reste plus étroite qu'elle ;
 * si elle est plus abondante, c'est la rivière qui la reçoit qui grossit en aval de la confluence.
 */
function autoWidth(p, into: Confluence | null) {
  const pts = p.pts,
    n = pts.length,
    U = appState.cellSize * Math.max(1, Math.round(16 / appState.cellSize)),
    at = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[n - 1] || 1,
    k = toolOptions.pathWidth || 1;
  let wEnd = Math.min(6, 0.6 + 0.9 * Math.log2(1 + L / (5 * U))) * k;
  if (into) {
    const { k: j, w: tw } = riverWidthAt(into.river, into.x, into.y),
      q = into.river;
    if (wEnd > tw * 0.8) {
      // la rivière qui reçoit grossit à partir de la confluence (débits qui s'ajoutent)
      const m = q.pts.length;
      if (!(Array.isArray(q.wd) && q.wd.length === m))
        q.wd = q.pts.map((_, i) => Math.round((0.8 + (i / Math.max(1, m - 1)) * 1.9) * (q.w || 1) * 100) / 100);
      const grown = Math.min(7, Math.hypot(tw, wEnd));
      for (let i = j; i < m; i++)
        q.wd[i] = Math.round(Math.max(q.wd[i], grown * Math.min(1, 0.6 + (i - j) * 0.2)) * 100) / 100;
      q.w = Math.round((q.wd[m - 1] / 2.7) * 100) / 100;
      wEnd = Math.min(wEnd, Math.max(tw, grown) * 0.8);
    }
  }
  const w0 = Math.min(0.55 * k, wEnd * 0.5);
  p.wd = at.map((a) => Math.round((w0 + (wEnd - w0) * Math.sqrt(a / L)) * 100) / 100);
  p.w = Math.round((wEnd / 2.7) * 100) / 100;
}

/** Vrai si un point est tout près d'une autre rivière que celle donnée. */
function isNearOtherRiver(river: MapPath, point: number[], snapDistance: number): boolean {
  const nearest = nearestPointOnPaths(point[0], point[1], ['riviere']);
  return !!nearest && nearest.p !== river && nearest.d <= snapDistance;
}

/** Vrai si un point est dans l'eau ou tout près, ou sur une autre rivière : là où une rivière se jette. */
function isDownstreamEnd(river: MapPath, point: number[], snapDistance: number): boolean {
  return (
    isNearOtherRiver(river, point, snapDistance) ||
    !!nearestWater(point[0], point[1], snapDistance * WATER_SEARCH_FACTOR)
  );
}

/** Retourne un tracé parti de l'aval (une rivière, la mer, un lac) vers l'amont : il doit s'y jeter. */
function orientRiverDownstream(river: MapPath, snapDistance: number) {
  const start = river.pts[0],
    end = river.pts[river.pts.length - 1];
  if (isDownstreamEnd(river, start, snapDistance) && !isDownstreamEnd(river, end, snapDistance)) river.pts.reverse();
}

/** Affluent : la rivière s'arrête sur l'autre rivière qu'elle croise ou frôle en fin de tracé. */
function connectTributary(river: MapPath, snapDistance: number): Confluence | null {
  const crossing = junctionCut(river.pts, ['riviere'], river, snapDistance);
  if (crossing) {
    river.pts = [...river.pts.slice(0, crossing.i), [round1(crossing.x), round1(crossing.y)]];
    return { river: crossing.q, x: crossing.x, y: crossing.y };
  }
  const end = river.pts[river.pts.length - 1],
    nearest = nearestPointOnPaths(end[0], end[1], ['riviere']);
  if (!nearest || nearest.p === river || nearest.d > snapDistance) return null;
  river.pts.push([round1(nearest.x), round1(nearest.y)]);
  return { river: nearest.p, x: nearest.x, y: nearest.y };
}

/** Vrai si un terrain est de l'eau de la même étendue que `into` : la même mer, ou un lac. */
function isSameWater(terrain: string | undefined, into: string): boolean {
  return terrain !== undefined && isWater(terrain) && (terrain === LAKE) === (into === LAKE);
}

/**
 * Bout de l'embouchure : on avance de `from` vers `toward` jusqu'à l'eau, puis on continue dedans
 * sur MOUTH_REACH_CELLS cases, sans ressortir (une crique étroite n'est pas traversée jusqu'à la
 * rive d'en face). Sans cette avance, le dessin ne trouve pas où ouvrir l'estuaire.
 */
function mouthEnd(from: number[], toward: number[], into: string): number[] {
  const step = MOUTH_STEP_CELLS * appState.cellSize,
    distanceToWater = Math.hypot(toward[0] - from[0], toward[1] - from[1]) || 1,
    directionX = (toward[0] - from[0]) / distanceToWater,
    directionY = (toward[1] - from[1]) / distanceToWater,
    pointAt = (distance: number) => [from[0] + directionX * distance, from[1] + directionY * distance],
    isWaterAt = (distance: number) => {
      const [x, y] = pointAt(distance);
      return isSameWater(terrainAt(x, y), into);
    };
  let distance = step;
  while (distance < distanceToWater && !isWaterAt(distance)) distance += step;
  const reachEnd = distance + MOUTH_REACH_CELLS * appState.cellSize;
  while (distance + step <= reachEnd && isWaterAt(distance + step)) distance += step;
  const [x, y] = pointAt(distance);
  return [round1(x), round1(y)];
}

/**
 * Indice du point où le tracé entre dans l'eau pour de bon (ce point et tous les suivants y sont) :
 * la longueur du tracé s'il finit sur la terre, 0 s'il est tout entier dans l'eau.
 */
function waterEntryIndex(points: number[][]): number {
  let index = points.length;
  while (index > 0 && isWater(terrainAt(points[index - 1][0], points[index - 1][1]) ?? '')) index--;
  return index;
}

/**
 * Embouchure d'une rivière tracée à la main : si elle finit dans la mer ou un lac, ou tout près,
 * son bout file jusque dans l'eau et elle est marquée comme s'y jetant (`into`, comme les rivières
 * générées) : le dessin coupe alors le contour au trait de côte et ouvre l'estuaire.
 */
function connectRiverMouth(river: MapPath, snapDistance: number): boolean {
  const points = river.pts,
    entry = waterEntryIndex(points);
  // tracé tout entier dans l'eau : il n'y a pas de rivage où ouvrir une embouchure
  if (entry === 0) return false;
  if (entry < points.length) {
    const into = terrainAt(points[entry][0], points[entry][1]) ?? '';
    river.pts = [...points.slice(0, entry), mouthEnd(points[entry - 1], points[entry], into)];
    river.into = into;
    return true;
  }
  const end = points[points.length - 1],
    water = nearestWater(end[0], end[1], snapDistance * WATER_SEARCH_FACTOR);
  if (!water) return false;
  river.pts = [...points, mouthEnd(end, [water.x, water.y], water.terrain)];
  river.into = water.terrain;
  return true;
}

/**
 * Rivière tracée dans le prolongement d'une autre (commencée ou finie à l'un de ses bouts) : les deux n'en font
 * plus qu'une, la nouvelle, pour que la largeur et la courbe suivent sans marche à la jonction.
 * Renvoie le point de jonction, ou null.
 */
function mergeRiverContinuation(river: MapPath, snapDistance: number): number[] | null {
  for (const other of appState.currentMap.paths) {
    if (other === river || other.t !== 'riviere' || other.pts.length < 2) continue;
    const joined = joinEndToEnd(other.pts, river.pts, snapDistance);
    if (!joined) continue;
    river.pts = joined.points;
    appState.currentMap.paths = appState.currentMap.paths.filter((path) => path !== other);
    return joined.joint;
  }
  return null;
}

/**
 * Met `added` dans le prolongement de `existing` si l'un de ses bouts touche la fin ou le début de `existing`.
 * `existing` est coupé là où on le reprend : une embouchure qu'il avait poussée dans l'eau disparaît.
 */
function joinEndToEnd(existing: number[][], added: number[][], snapDistance: number) {
  const reversedAdded = added.slice().reverse();
  for (const existingInOrder of [existing, existing.slice().reverse()]) {
    for (const addedInOrder of [added, reversedAdded]) {
      const cut = indexNearEnd(existingInOrder, addedInOrder[0], snapDistance);
      if (cut < 0) continue;
      const points = [...existingInOrder.slice(0, cut + 1), ...addedInOrder.slice(1)];
      // garde le sens de la rivière existante quand on l'a prise à rebours
      return { points: existingInOrder === existing ? points : points.reverse(), joint: existingInOrder[cut] };
    }
  }
  return null;
}

/**
 * Indice du point de `points`, parmi ceux de sa fin, le plus proche de `target` s'il en est à moins d'une distance
 * de raccord ; -1 sinon. La fin compte l'embouchure qu'une rivière a pu pousser jusque dans l'eau.
 */
function indexNearEnd(points: number[][], target: number[], snapDistance: number): number {
  const reach =
    (WATER_SEARCH_FACTOR + CONTINUATION_EXTRA_REACH_FACTOR) * snapDistance + MOUTH_REACH_CELLS * appState.cellSize;
  let bestIndex = -1,
    bestDistance = snapDistance,
    fromEnd = 0;
  for (let i = points.length - 1; i >= 0 && fromEnd <= reach; i--) {
    const distance = Math.hypot(points[i][0] - target[0], points[i][1] - target[1]);
    if (distance <= bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
    if (i > 0) fromEnd += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return bestIndex;
}

/** Rivière tracée : soudée à celle qu'elle prolonge, dans le bon sens, puis jetée dans une autre rivière ou la mer. */
function finishRiverTrace(river: MapPath, snapDistance: number, messages: string[]) {
  const joint = mergeRiverContinuation(river, snapDistance);
  if (joint) {
    messages.push('rivière prolongée');
    softenPathAround(river, appState.cellSize, joint, null);
  }
  orientRiverDownstream(river, snapDistance);
  const confluence = connectTributary(river, snapDistance);
  if (confluence) {
    messages.push('affluent raccordé');
    softenPathAround(river, appState.cellSize, river.pts[river.pts.length - 1], null);
  } else if (connectRiverMouth(river, snapDistance)) messages.push('embouchure');
  autoWidth(river, confluence);
}

/** Raccorde les deux bouts d'une route ou d'un chemin à une route proche, sinon à un lieu proche, sans cran. */
function connectRoadEnds(road: MapPath, snapDistance: number) {
  for (const atEnd of [false, true]) {
    const point = atEnd ? road.pts[road.pts.length - 1] : road.pts[0],
      nearestRoad = nearestPointOnPaths(point[0], point[1], ROADS),
      nearestLocation = nearestPlace(point[0], point[1], snapDistance * PLACE_SEARCH_FACTOR),
      isUsefulTarget = (target: { d: number } | null) => !!target && target.d > ALREADY_CONNECTED_DISTANCE;
    let target: { x: number; y: number; d: number } | null =
      nearestRoad && nearestRoad.p !== road && nearestRoad.d <= snapDistance && isUsefulTarget(nearestRoad)
        ? nearestRoad
        : null;
    if (isUsefulTarget(nearestLocation) && (!target || nearestLocation.d < target.d)) target = nearestLocation;
    if (!target) continue;
    if (atEnd) road.pts.push([round1(target.x), round1(target.y)]);
    else road.pts.unshift([round1(target.x), round1(target.y)]);
    softenPathAround(road, appState.cellSize, [target.x, target.y], waterTestFor(road));
  }
}

/**
 * Ajuste un tracé qu'on vient de finir (raccords des rivières et des routes) et pose les ponts.
 * Renvoie un petit compte rendu à afficher (ou une chaîne vide).
 */
export function finishTrace(path: MapPath): string {
  if (toolOptions.autoConnectPaths === false) return '';
  const messages: string[] = [],
    snapDistance = snapD();
  if (path.t === 'riviere' && appState.currentMap.kind === 'world') finishRiverTrace(path, snapDistance, messages);
  if (ROADS.includes(path.t)) connectRoadEnds(path, snapDistance);
  const bridgeCount = bridges(path);
  if (bridgeCount)
    messages.push(bridgeCount + ' pont' + (bridgeCount > 1 ? 's' : '') + ' posé' + (bridgeCount > 1 ? 's' : ''));
  return messages.join(', ');
}
