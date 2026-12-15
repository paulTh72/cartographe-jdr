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

/** Forme dessinée d'une rivière évasée : tracé lissé, largeur en chaque point, embouchure. */
export interface RiverShape {
  /** Points du tracé lissé (prolongé droit vers la mer à l'embouchure). */
  points: number[][];
  /** Largeur de l'eau en chaque point. */
  widths: number[];
  /** Indice du passage du rivage, ou -1 si la rivière ne se jette pas dans une eau. */
  mouth: number;
  /** Dernier indice dessiné. */
  end: number;
  /** Part (0 à 1) de l'eau profonde gardée en chaque point : elle s'efface avant le rivage. */
  depth: number[];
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
  const mouth = river.into ? coastIndex(points, river.into === 'l') : -1;
  const distanceToEnd = new Float32Array(count);
  for (let i = count - 2; i >= 0; i--)
    distanceToEnd[i] =
      distanceToEnd[i + 1] + Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  const shore = mouth > 0 ? distanceToEnd[mouth] : 0,
    toShore = mouth > 0 ? (i: number) => distanceToEnd[i] - shore : null,
    widths = riverWidths(river, width, count, toShore),
    depth = widths.map((_, i) => (toShore ? Math.max(0, Math.min(1, toShore(i) / MOUTH_DEPTH_FADE)) : 1));
  if (mouth > 0) extendMouthTowardSea(points, widths, depth, mouth, distanceToEnd);
  return { points, widths, mouth, end: points.length - 1, depth };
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
  // la fin du tracé file droit vers la mer, perpendiculaire à la côte dessinée (lissée, elle
  // ne suit pas les cases : sans ça le tracé peut longer la côte et faire une poche d'eau).
  // On repart d'un peu avant le rivage : de la moitié de la largeur de la rivière.
  let start = land(points[i][0], points[i][1]) ? mouth : i;
  const back = distanceToEnd[start] + Math.max(2, widths[start] * 0.5);
  while (start > 1 && distanceToEnd[start - 1] <= back) start--;
  const [x, y] = points[start],
    sea = directionTowardSea(land, x, y);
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

/** Direction (vecteur unité) et distance de la mer la plus proche autour de (x, y), ou null. */
function directionTowardSea(land: (x: number, y: number) => boolean, x: number, y: number) {
  for (let distance = 1; distance <= SEA_SEARCH_RADIUS; distance++)
    for (let k = 0; k < SEA_SEARCH_DIRECTIONS; k++) {
      const angle = (k / SEA_SEARCH_DIRECTIONS) * Math.PI * 2,
        dx = Math.cos(angle),
        dy = Math.sin(angle);
      if (!land(x + dx * distance, y + dy * distance)) return { dx, dy, distance };
    }
  return null;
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

/** Indice du premier point du tracé (depuis la source) qui tombe en mer (ou en lac) : le passage du rivage. */
function coastIndex(s: number[][], lake = false): number {
  const M = appState.currentMap,
    CS = appState.cellSize;
  if (!M || !M.cells || !CS) return -1;
  const wet = (x: number, y: number) => {
    const cx = Math.floor(x / CS),
      cy = Math.floor(y / CS);
    if (cx < 0 || cy < 0 || cx >= M.w || cy >= M.h) return true;
    const ch = M.cells[cy * M.w + cx];
    return lake ? ch === 'l' : ch !== 'l' && isWater(ch);
  };
  // premier point en mer depuis la source (un marais posé après coup peut recouvrir le bout du tracé)
  const e = s[s.length - 1];
  if (!wet(e[0], e[1])) return -1;
  for (let i = 1; i < s.length; i++)
    if (wet(s[i][0], s[i][1])) {
      // la suite du tracé doit être surtout en mer, sinon il n'y a plus de côte ici (marais, terre ajoutée)
      let k = 0;
      for (let j = i; j < s.length; j++) if (wet(s[j][0], s[j][1])) k++;
      return k >= (s.length - i) * 0.5 ? i : -1;
    }
  return -1;
}
