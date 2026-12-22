/**
 * river-shape
 * Forme dessinée d'une rivière évasée : tracé lissé, largeur en chaque point, passage du
 * rivage et embouchure qui file droit vers la mer. Calculée une fois, puis gardée tant que
 * le tracé et la côte ne changent pas (elle sert à chaque passe de dessin).
 */
import { appState } from '../../core/state.js';
import { isWater } from '../../models/terrain.model.js';
import { MapPath } from '../../models/map.model.js';
import { coastKey, coastLines } from '../../services/contour.service.js';
import { smoothPts } from '../paths.drawing.js';

/** Épaisseur du contour noir, de chaque côté de l'eau d'une rivière. */
export const RIVER_OUTLINE_WIDTH = 0.9;
/** Force du tremblé fin des bords, sur la carte du monde comme en ville. Plus haut, la rivière paraît épineuse. */
export const EDGE_ROUGHNESS_SHARE = 0.3;
/** Longueur (pixels de carte) sur laquelle l'eau profonde du milieu du lit s'efface avant le rivage. */
const MOUTH_DEPTH_FADE = 40;

/** Élargissement de l'estuaire au rivage (0,5 : moitié plus large). */
const ESTUARY_WIDENING = 0.5;
/** Longueur (pixels de carte) sur laquelle l'estuaire s'ouvre avant le rivage. */
const ESTUARY_LENGTH = 20;
/** Plus grande distance (pixels de carte) où l'on cherche la mer autour de l'embouchure. */
const SEA_SEARCH_RADIUS = 20;
/** Nombre de directions essayées à chaque distance pour trouver la mer. */
const SEA_SEARCH_DIRECTIONS = 48;
/** Points du tracé lissé, avant le passage du rivage, où l'on cherche le premier point en mer. */
const SHORE_LOOKBACK_POINTS = 12;
/** Longueur d'eau (pixels de carte) que l'embouchure doit trouver devant elle : moins, ce n'est qu'un filet d'eau. */
const MOUTH_MIN_WATER_LENGTH = 4;
/** Points du tracé lissé, avant l'embouchure, qui donnent le cours de la rivière. */
const HEADING_POINTS = 6;
/**
 * Part du tracé, après le premier point dans l'eau, qui doit y être pour que le rivage soit là :
 * en deçà, la rivière n'a fait que frôler l'eau.
 */
const MOSTLY_WET_SHARE = 0.5;
/** Lettre du terrain lac (enregistrée dans les cartes). */
const LAKE = 'l';

/** Forme dessinée d'une rivière évasée : tracé lissé, largeur en chaque point, embouchure. */
export interface RiverShape {
  /** Points du tracé lissé (prolongé droit vers la mer à l'embouchure). */
  points: number[][];
  /** Largeur de l'eau en chaque point. */
  widths: number[];
  /** Indice du passage du rivage, ou -1 si la rivière ne se jette pas dans une eau. */
  mouth: number;
  /** Indice du point où la rivière sort de l'eau d'où elle part (un lac), ou -1 si elle naît sur la terre. */
  source: number;
  /** Dernier indice dessiné. */
  end: number;
  /** Part (0 à 1) de l'eau profonde gardée en chaque point : elle s'efface avant le rivage. */
  depth: number[];
  /** Force du tremblé fin des bords : 0, un bord net ; plus haut, des petites dents. */
  edgeRoughness: number;
  /** Force de l'ondulation des berges : 1 sur la carte du monde, 0 sur un plan de ville, qui a ses propres anses. */
  edgeWaviness: number;
  /** Agrandissement des taches de l'eau : 1 sur la carte du monde, plus sur un plan de ville, vu de plus près. */
  grainScale: number;
  /** Vrai si la rivière finit par un bout rond : sur un plan de ville, elle peut s'arrêter sur la terre. */
  hasRoundEnd: boolean;
}

/** Dernière forme calculée de chaque rivière, et ce dont elle dépend (une forme par passe coûterait cher). */
const shapeCache = new WeakMap<MapPath, { points: number[][]; signature: string; shape: RiverShape }>();

/** Forme de la rivière, recalculée seulement si son tracé, sa largeur ou la côte ont changé. */
export function cachedRiverShape(river: MapPath, width: number): RiverShape {
  let pointSum = 0;
  for (const point of river.pts) pointSum += point[0] * 3 + point[1] * 7;
  const signature = [
      river.pts.length,
      pointSum,
      width,
      river.into,
      JSON.stringify(river.wd || null),
      coastKey(),
      appState.cellSize,
    ].join('|'),
    cached = shapeCache.get(river);
  if (cached && cached.points === river.pts && cached.signature === signature) return cached.shape;
  const shape = riverShape(river, width);
  shapeCache.set(river, { points: river.pts, signature, shape });
  return shape;
}

/** Tracé lissé, largeurs et embouchure d'une rivière évasée. */
function riverShape(river: MapPath, width: number): RiverShape {
  const points: number[][] = smoothPts(river.pts),
    count = points.length;
  // premier point du tracé qui tombe dans l'eau où la rivière se jette (là où passe le rivage)
  let mouth = river.into ? coastIndex(points, river.into === LAKE) : -1;
  const distanceToEnd = new Float32Array(count);
  for (let i = count - 2; i >= 0; i--)
    distanceToEnd[i] =
      distanceToEnd[i + 1] + Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  const shore = mouth > 0 ? distanceToEnd[mouth] : 0,
    toShore = mouth > 0 ? (i: number) => distanceToEnd[i] - shore : null,
    widths = riverWidths(river, width, count, toShore),
    depth = widths.map((_, i) => (toShore ? Math.max(0, Math.min(1, toShore(i) / MOUTH_DEPTH_FADE)) : 1));
  if (mouth > 0) {
    extendMouthTowardSea(points, widths, depth, mouth, distanceToEnd);
    // le bout refait peut avoir moins de points que l'ancien : le rivage reste sur un point qui existe
    mouth = Math.min(mouth, points.length - 1);
  }
  let source = sourceExitIndex(points, mouth);
  if (source > 0) {
    // le début du tracé est refait : les indices qui suivent se décalent d'autant
    const shift = startSourceInWater(points, widths, depth, source);
    source += shift;
    if (mouth > 0) mouth += shift;
    fadeDepthFromSource(points, depth, source);
  }
  return {
    points,
    widths,
    mouth,
    source,
    end: points.length - 1,
    depth,
    edgeRoughness: EDGE_ROUGHNESS_SHARE,
    edgeWaviness: 1,
    grainScale: 1,
    hasRoundEnd: false,
  };
}

/**
 * Indice du premier point à terre d'une rivière qui sort d'un lac (ou part de la mer) : son tracé
 * commence dans l'eau. -1 si elle naît sur la terre, ou si elle ne sort de l'eau qu'à son embouchure.
 */
function sourceExitIndex(points: number[][], mouth: number): number {
  const isInWater = (point: number[]) => {
    const terrain = terrainUnder(point);
    return terrain !== undefined && isWater(terrain);
  };
  if (!isInWater(points[0])) return -1;
  const exit = points.findIndex((point) => !isInWater(point));
  return exit > 0 && (mouth <= 0 || exit < mouth) ? exit : -1;
}

/** À la sortie du lac, l'eau profonde du milieu du lit s'efface vers le rivage, comme à l'embouchure. Modifie depth. */
function fadeDepthFromSource(points: number[][], depth: number[], source: number) {
  let distanceFromShore = 0;
  for (let i = source; i >= 0; i--) depth[i] = 0;
  for (let i = source + 1; i < points.length && distanceFromShore < MOUTH_DEPTH_FADE; i++) {
    distanceFromShore += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    depth[i] = Math.min(depth[i], distanceFromShore / MOUTH_DEPTH_FADE);
  }
}

/**
 * Largeur de l'eau en chaque point du tracé lissé. `toShore` donne la distance au rivage
 * (null sans embouchure) : l'estuaire s'ouvre un peu juste avant.
 */
function riverWidths(river: MapPath, width: number, count: number, toShore: ((i: number) => number) | null): number[] {
  const pointWidths = Array.isArray(river.wd) && river.wd.length === river.pts.length ? river.wd : null;
  const baseWidth = (i: number) => {
    const t = i / (count - 1);
    // rivière tracée à la main : elle s'élargit doucement (×1,8 de la source à l'embouchure)
    if (!pointWidths) return (1.25 + t * 1.0) * width;
    const u = t * (pointWidths.length - 1),
      k = Math.min(pointWidths.length - 2, Math.floor(u));
    return pointWidths[k] + (pointWidths[k + 1] - pointWidths[k]) * (u - k);
  };
  const widths: number[] = [];
  for (let i = 0; i < count; i++) {
    const opening = toShore ? Math.min(1, Math.max(0, 1 - toShore(i) / ESTUARY_LENGTH)) : 0;
    widths.push(baseWidth(i) * (1 + opening * opening * ESTUARY_WIDENING));
  }
  return widths;
}

/**
 * Embouchure : la rivière s'arrête dès que ses deux berges sont passées en mer, selon le trait
 * de côte dessiné (lissé), pas selon les cases. L'eau couvre ainsi le trait de côte à
 * l'embouchure, et le contour, découpé par la côte, s'y raccroche pile.
 * Modifie points, widths et depth.
 */
function extendMouthTowardSea(
  points: number[][],
  widths: number[],
  depth: number[],
  mouth: number,
  distanceToEnd: Float32Array,
) {
  const land = landTester(),
    count = points.length;
  let i = Math.max(1, mouth - SHORE_LOOKBACK_POINTS);
  while (i < count - 1 && land(points[i][0], points[i][1])) i++;
  // la fin du tracé file droit vers l'eau la plus proche devant elle, selon la côte dessinée (lissée,
  // elle ne suit pas les cases : sans ça le tracé peut longer la côte et faire une poche d'eau).
  // On repart d'un peu avant le rivage : de la moitié de la largeur de la rivière.
  let start = land(points[i][0], points[i][1]) ? mouth : i;
  const back = distanceToEnd[start] + Math.max(2, widths[start] * 0.5);
  while (start > 1 && distanceToEnd[start - 1] <= back) start--;
  const [x, y] = points[start],
    sea = directionTowardSea(land, x, y, headingBetween(points[Math.max(0, start - HEADING_POINTS)], points[start]));
  if (!sea) return;
  const mouthWidth = widths[start],
    length = sea.distance + mouthWidth / 2 + RIVER_OUTLINE_WIDTH + 2;
  points.length = widths.length = depth.length = start + 1;
  for (let d = 1; d <= length; d += 1) {
    points.push([x + sea.dx * d, y + sea.dy * d]);
    widths.push(mouthWidth);
    depth.push(0);
  }
}

/**
 * Direction (vecteur unité) de l'embouchure depuis (x, y), et distance jusqu'à l'eau dans cette direction, ou null.
 * C'est la direction moyenne de l'eau qui entoure le point, pesée par la longueur d'eau vue dans chaque direction :
 * face à une côte droite, elle lui est perpendiculaire ; au coin d'un lac, elle entre dans le lac au lieu de longer
 * sa rive. Seule l'eau vue devant la rivière (dans le sens du courant, `heading`) compte, si elle en voit.
 */
function directionTowardSea(land: (x: number, y: number) => boolean, x: number, y: number, heading: number[]) {
  const ahead = meanWaterDirection(land, x, y, (dx, dy) => dx * heading[0] + dy * heading[1] > 0),
    mean = ahead || meanWaterDirection(land, x, y, () => true);
  if (!mean) return null;
  // l'eau doit continuer un peu : un mince filet d'eau (un recoin du lac à peine dessiné) ne compte pas
  const isWaterFrom = (distance: number) => {
    for (let further = 0; further <= MOUTH_MIN_WATER_LENGTH; further++)
      if (land(x + mean.dx * (distance + further), y + mean.dy * (distance + further))) return false;
    return true;
  };
  for (let distance = 1; distance <= SEA_SEARCH_RADIUS; distance++)
    if (isWaterFrom(distance)) return { ...mean, distance };
  return null;
}

/** Direction moyenne de l'eau autour de (x, y), parmi les directions acceptées, ou null si elles ne voient pas d'eau. */
function meanWaterDirection(
  land: (x: number, y: number) => boolean,
  x: number,
  y: number,
  isAccepted: (dx: number, dy: number) => boolean,
) {
  let sumX = 0,
    sumY = 0;
  for (let k = 0; k < SEA_SEARCH_DIRECTIONS; k++) {
    const angle = (k / SEA_SEARCH_DIRECTIONS) * Math.PI * 2,
      dx = Math.cos(angle),
      dy = Math.sin(angle);
    if (!isAccepted(dx, dy)) continue;
    for (let distance = 1; distance <= SEA_SEARCH_RADIUS; distance++)
      if (!land(x + dx * distance, y + dy * distance)) {
        sumX += dx;
        sumY += dy;
      }
  }
  const length = Math.hypot(sumX, sumY);
  return length > 0 ? { dx: sumX / length, dy: sumY / length } : null;
}

/** Direction (vecteur unité) de `from` vers `to`. */
function headingBetween(from: number[], to: number[]): number[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
}

/**
 * Sortie du lac : le début du tracé, jusqu'au premier point à terre (`source`), est remplacé par un
 * bout droit qui part de l'eau, selon le trait de côte dessiné (lissé), comme l'embouchure file
 * droit vers la mer. Sans ça, le tracé peut partir d'un recoin du lac que le trait lissé ne montre pas,
 * et la rivière commence par un bout rond sur la terre. Modifie points, widths et depth ; renvoie
 * de combien les indices qui suivent se décalent.
 */
function startSourceInWater(points: number[][], widths: number[], depth: number[], source: number): number {
  const land = landTester(),
    [x, y] = points[source],
    upstream = headingBetween(points[Math.min(points.length - 1, source + HEADING_POINTS)], points[source]),
    water = directionTowardSea(land, x, y, upstream);
  if (!water) return 0;
  const sourceWidth = widths[source],
    length = water.distance + sourceWidth / 2 + RIVER_OUTLINE_WIDTH + 2,
    startPoints: number[][] = [];
  for (let distance = Math.floor(length); distance >= 1; distance--)
    startPoints.push([x + water.dx * distance, y + water.dy * distance]);
  points.splice(0, source, ...startPoints);
  widths.splice(0, source, ...startPoints.map(() => sourceWidth));
  depth.splice(0, source, ...startPoints.map(() => 0));
  return startPoints.length - source;
}

/** Test « ce point est-il à terre ? » selon le trait de côte lissé (mis en cache tant que la côte ne change pas). */
let landCache: { key: string; path: Path2D; ctx: CanvasRenderingContext2D } | null = null;
function landTester(): (x: number, y: number) => boolean {
  const lines = coastLines(),
    key = coastKey();
  if (!landCache || landCache.key !== key) {
    const path = new Path2D();
    for (const l of lines) {
      if (l.pts.length < 2) continue;
      path.moveTo(l.pts[0][0], l.pts[0][1]);
      for (let i = 1; i < l.pts.length; i++) path.lineTo(l.pts[i][0], l.pts[i][1]);
      path.closePath();
    }
    const ctx = landCache?.ctx || document.createElement('canvas').getContext('2d')!;
    landCache = { key, path, ctx };
  }
  const { path, ctx } = landCache;
  return (x, y) => ctx.isPointInPath(path, x, y, 'evenodd');
}

/** Lettre du terrain sous un point de la carte, ou undefined hors de la carte (ou sans carte). */
function terrainUnder([x, y]: number[]): string | undefined {
  const map = appState.currentMap,
    cellSize = appState.cellSize;
  if (!map || !map.cells || !cellSize) return undefined;
  const column = Math.floor(x / cellSize),
    row = Math.floor(y / cellSize);
  if (column < 0 || row < 0 || column >= map.w || row >= map.h) return undefined;
  return map.cells[row * map.w + column];
}

/**
 * Indice du passage du rivage : le premier point du tracé (depuis la source) qui tombe dans
 * l'eau où la rivière se jette, la mer ou un lac. -1 si le tracé ne finit pas dans cette eau.
 */
function coastIndex(points: number[][], lake = false): number {
  if (!appState.currentMap?.cells || !appState.cellSize || points.length < 2) return -1;
  // hors de la carte, c'est de l'eau
  const isInWater = (point: number[]) => {
    const terrain = terrainUnder(point);
    if (terrain === undefined) return true;
    return lake ? terrain === LAKE : terrain !== LAKE && isWater(terrain);
  };
  // un marais posé après coup peut recouvrir le bout du tracé : il n'y a plus d'embouchure
  if (!isInWater(points[points.length - 1])) return -1;
  const firstWet = points.findIndex((point, i) => i > 0 && isInWater(point));
  let wetCount = 0;
  for (let i = firstWet; i < points.length; i++) if (isInWater(points[i])) wetCount++;
  if (wetCount >= (points.length - firstWet) * MOSTLY_WET_SHARE) return firstWet;
  // le tracé frôle l'eau (ou part de l'eau) bien avant de s'y jeter : le rivage est là où il y entre pour de bon
  let finalEntry = points.length - 1;
  while (finalEntry > 1 && isInWater(points[finalEntry - 1])) finalEntry--;
  return finalEntry;
}
