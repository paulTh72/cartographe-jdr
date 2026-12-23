/**
 * bridge-fitting.service
 * Met un pont de la carte du monde à la taille de l'eau qu'il franchit, et lui donne un modèle.
 *
 * Étapes : mesurer l'eau sous le pont (largeur dessinée de la rivière, vue en biais selon l'angle de la route),
 * regarder l'endroit (route ou sentier, montagne, forêt ou froid, grande ville proche), choisir le modèle
 * (bridge-choice.service), puis régler la longueur du pont.
 */
import { appState } from '../core/state.js';
import { newUniqueId, round1 } from '../core/utils/math.util.js';
import { RIVER_OUTLINE_WIDTH } from '../drawing/rivers/river-shape.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { type BridgeKind, shortestSpanOf, WORLD_BRIDGE_LENGTH, worldBridgeKindOf } from '../models/bridge.model.js';
import type { MapItem, MapPath } from '../models/map.model.js';
import { WATER_PATHS } from '../models/path.model.js';
import { SINGLE_SPECIES_FORESTS } from '../models/terrain.model.js';
import { type BridgeSite, chooseBridgeKind } from './bridge-choice.service.js';

/** Appui du pont sur chaque rive, au-delà de l'eau. */
const BANK_OVERLAP = 3.5;

/** Appui d'un pont sur les côtes de la mer ou d'un lac, en cases, pour les deux rives ensemble. */
const COAST_OVERLAP_CELLS = 0.9;

/** Une route qui coupe la rivière très en biais ne fait pas un pont plus de deux fois plus long que l'eau est large. */
const MINIMUM_CROSSING_SINE = 0.5;

/** Largeur d'un ruisseau : celle qu'on suppose quand le pont n'est pas sur une rivière. */
const STREAM_LENGTH = 5.5;

/** Un pont est posé sur une rivière si elle passe à moins de cette distance de son milieu. */
const ON_RIVER_DISTANCE = 6;

/** Un sentier passe à moins de cette distance du pont : le pont est sur le sentier. */
const FOOTPATH_DISTANCE = 6;

/** Cases regardées autour du pont (de chaque côté) pour connaître le pays. */
const SURROUNDING_CELLS = 3;

/** Part des cases autour du pont au-delà de laquelle le pays est montagneux, ou boisé et froid. */
const MOUNTAIN_SHARE = 0.35;
const WOODS_OR_COLD_SHARE = 0.4;

/** Une ville au moins de ce rang (voir TOWN_RANK), à moins de cette distance, rend le pont fortifié possible. */
const BIG_TOWN_RANK = 3;
const BIG_TOWN_DISTANCE = 70;

/** Terrains de montagne, et terrains boisés ou froids (lettres des cases du monde). */
const MOUNTAIN_TERRAINS = 'mahk';
const WOODS_OR_COLD_TERRAINS = 'ftjnug' + SINGLE_SPECIES_FORESTS.join('');

/** Nouveau pont posé automatiquement là où une route croise une rivière, déjà à la taille de l'eau. */
export function createRiverBridge(x: number, y: number, roadAngle: number): MapItem {
  const bridge: MapItem = {
    id: newUniqueId(),
    t: 'pont',
    x: round1(x),
    y: round1(y),
    r: roadAngle,
    s: 1,
    v: Math.random(),
    label: '',
    note: '',
    auto: true,
  };
  fitBridgeOverRiver(bridge);
  return bridge;
}

/** Met le pont à la taille de la rivière (ou du canal) qu'il franchit, et lui donne un modèle s'il n'en a pas. Le pont est déjà centré et tourné. */
export function fitBridgeOverRiver(bridge: MapItem) {
  const waterLength = measureRiverCrossing(bridge);
  fitBridge(bridge, describeBridgeSite(bridge, waterLength, false), waterLength + BANK_OVERLAP * 2);
}

/** Met le pont à la taille d'un passage de mer ou de lac de `bankToBank` de long, et lui donne un modèle s'il n'en a pas. */
export function fitBridgeOverStrait(bridge: MapItem, bankToBank: number) {
  // les côtes dessinées débordent un peu des cases : le pont va jusqu'à elles
  const deckLength = bankToBank + appState.cellSize * COAST_OVERLAP_CELLS;
  fitBridge(bridge, describeBridgeSite(bridge, bankToBank, true), deckLength);
}

/** Choisit le modèle du pont s'il n'en a pas encore, puis règle sa longueur. Un pont déplacé garde son modèle. */
function fitBridge(bridge: MapItem, site: BridgeSite, deckLength: number) {
  bridge.bridgeKind ??= chooseBridgeKind(site, bridge);
  bridge.span = spanForLength(bridge, worldBridgeKindOf(bridge), deckLength);
}

/** Le `span` qui donne cette longueur au pont, sans descendre sous le plus court de son modèle. */
function spanForLength(bridge: MapItem, kind: BridgeKind, deckLength: number): number {
  const span = deckLength / (WORLD_BRIDGE_LENGTH * (bridge.s || 1));
  return Math.max(shortestSpanOf(kind), Math.round(span * 100) / 100);
}

/**
 * Le `span` d'un pont déjà posé qui prend ce modèle : un pont allongé garde sa longueur ; un pont court devenu gué se
 * resserre sur la rivière, et un gué redevenu pont reprend la longueur ordinaire.
 */
export function spanForKind(bridge: MapItem, kind: BridgeKind): number {
  const span = bridge.span || 1,
    shortest = shortestSpanOf(kind);
  if (span > 1 || shortest === 1) return Math.max(shortest, span);
  const river = nearestSegment(bridge.x, bridge.y, WATER_PATHS);
  if (!river || river.distance > ON_RIVER_DISTANCE) return span;
  return Math.min(1, spanForLength(bridge, kind, measureRiverCrossing(bridge) + BANK_OVERLAP * 2));
}

/** Donne un modèle, à sa longueur ordinaire, à un pont posé loin de l'eau. */
export function fitBridgeOnLand(bridge: MapItem) {
  fitBridge(bridge, describeBridgeSite(bridge, STREAM_LENGTH, false), WORLD_BRIDGE_LENGTH);
}

/** Regarde autour du pont : sentier ou route, pays, grande ville proche. */
function describeBridgeSite(bridge: MapItem, waterLength: number, isStrait: boolean): BridgeSite {
  const road = nearestSegment(bridge.x, bridge.y, ['route', 'chemin']);
  return {
    waterLength,
    isStrait,
    onFootpath: !!road && road.distance < FOOTPATH_DISTANCE && road.path.t === 'chemin',
    inMountains: shareOfTerrainAround(bridge.x, bridge.y, MOUNTAIN_TERRAINS) > MOUNTAIN_SHARE,
    inWoodsOrCold: shareOfTerrainAround(bridge.x, bridge.y, WOODS_OR_COLD_TERRAINS) > WOODS_OR_COLD_SHARE,
    nearBigTown: appState.currentMap.objs.some(
      (town) =>
        (TOWN_RANK[town.t] ?? -1) >= BIG_TOWN_RANK &&
        Math.hypot(town.x - bridge.x, town.y - bridge.y) < BIG_TOWN_DISTANCE,
    ),
  };
}

/** Longueur d'eau que la route franchit : largeur dessinée de la rivière (contour compris), allongée si la route la coupe en biais. */
function measureRiverCrossing(bridge: MapItem) {
  const river = nearestSegment(bridge.x, bridge.y, WATER_PATHS);
  if (!river) return STREAM_LENGTH;
  const crossingSine = Math.abs(Math.sin((bridge.r || 0) - river.angle));
  return drawnWaterWidth(river) / Math.max(MINIMUM_CROSSING_SINE, crossingSine);
}

/** Largeur de l'eau telle qu'elle est dessinée à cet endroit du tracé (voir drawPath et taperRiver). */
function drawnWaterWidth(river: SegmentHit) {
  const { path, index, along } = river,
    widthScale = path.w || 1;
  // un canal est dessiné d'une largeur fixe, berges de pierre comprises
  if (path.t === 'canal') return 3.6 * widthScale;
  const widths = Array.isArray(path.wd) && path.wd.length === path.pts.length ? path.wd : null;
  if (widths) return widths[index - 1] + (widths[index] - widths[index - 1]) * along + RIVER_OUTLINE_WIDTH * 2;
  const fromSource = (index - 1 + along) / Math.max(1, path.pts.length - 1);
  // rivière tracée à la main : elle s'élargit de la source à l'embouchure
  const width = path.taper === false ? 2.2 * widthScale : (1.25 + fromSource) * widthScale;
  return width + RIVER_OUTLINE_WIDTH * 2;
}

/** Le segment de tracé le plus proche d'un point. */
export interface SegmentHit {
  path: MapPath;
  /** Le segment va du point index - 1 au point index ; `along` dit où, de 0 à 1. */
  index: number;
  along: number;
  angle: number;
  distance: number;
}

/** Cherche le segment le plus proche de (x, y) parmi les tracés des types donnés. */
export function nearestSegment(x: number, y: number, types: string[]): SegmentHit | null {
  let best: SegmentHit | null = null;
  for (const path of appState.currentMap.paths) {
    if (!types.includes(path.t)) continue;
    for (let index = 1; index < path.pts.length; index++) {
      const [ax, ay] = path.pts[index - 1],
        [bx, by] = path.pts[index],
        dx = bx - ax,
        dy = by - ay,
        along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
        distance = Math.hypot(x - ax - dx * along, y - ay - dy * along);
      if (!best || distance < best.distance) best = { path, index, along, angle: Math.atan2(dy, dx), distance };
    }
  }
  return best;
}

/** Part des cases, dans un carré autour de (x, y), dont le terrain est l'une des lettres données. */
function shareOfTerrainAround(x: number, y: number, terrainLetters: string) {
  const map = appState.currentMap,
    cellX = Math.floor(x / appState.cellSize),
    cellY = Math.floor(y / appState.cellSize);
  let matching = 0;
  for (let j = cellY - SURROUNDING_CELLS; j <= cellY + SURROUNDING_CELLS; j++)
    for (let i = cellX - SURROUNDING_CELLS; i <= cellX + SURROUNDING_CELLS; i++)
      if (i >= 0 && j >= 0 && i < map.w && j < map.h && terrainLetters.includes(map.cells[j * map.w + i])) matching++;
  return matching / (SURROUNDING_CELLS * 2 + 1) ** 2;
}
