/**
 * path-smoothing-brush.service
 * Pinceau « Lisser » de l'outil Tracer : arrondit les tracés sous le pinceau, et fond en une seule courbe deux
 * tracés qui se rejoignent bout à bout sous le pinceau (courbe et largeur continues à la jonction).
 *
 * Étapes d'un coup de pinceau (smoothPathsAt) :
 * 1. les tracés touchés reçoivent des points serrés sous le pinceau, pour qu'il y ait de quoi arrondir
 *    (addPointsUnderBrush) ;
 * 2. les tracés du même type qui se rejoignent bout à bout sous le pinceau sont mis à la suite en une seule ligne
 *    (joinTouchingPaths) ;
 * 3. chaque ligne est lissée sous le pinceau, plus fort au centre qu'au bord (smoothLineUnderBrush) : ses bouts
 *    libres et ses points d'attache (pont, affluent, route raccordée…) ne bougent pas, une route ne gagne pas l'eau ;
 * 4. chaque ligne est rendue à ses tracés d'origine, qui partagent alors exactement leur point de jonction.
 */
import { appState } from '../core/state.js';
import { round1 } from '../core/utils/math.util.js';
import type { MapPath } from '../models/map.model.js';
import type { MapPoint } from '../models/pointer-gesture.model.js';
import { anchorPointsExcept, waterTestFor } from './path-surroundings.service.js';

/** Écart entre deux points ajoutés sous le pinceau, en cases. Plus petit, la courbe est plus fine mais plus lourde. */
const BRUSH_POINT_STEP_IN_CELLS = 0.5;
/** Part du chemin vers la moyenne de ses voisins qu'un point fait à chaque passe, au centre du pinceau. */
const SMOOTHING_STRENGTH = 0.5;
/** Passes de lissage par coup de pinceau : plus il y en a, plus un seul passage arrondit. */
const SMOOTHING_PASSES_PER_DAB = 3;
/** Deux bouts de tracés à moins de cette distance, en cases, sont considérés comme raccordés bout à bout. */
const JOINT_DISTANCE_IN_CELLS = 1;
/** Un point d'attache à moins de cette distance d'un point du tracé, en cases, le tient en place. */
const ANCHOR_DISTANCE_IN_CELLS = 0.8;
/**
 * Passes de lissage de la largeur par coup de pinceau : plus que pour la forme, pour qu'un saut de largeur entre deux
 * rivières devienne une transition douce en quelques passages.
 */
const WIDTH_SMOOTHING_PASSES_PER_DAB = 10;
/** Plus petit écart de largeur compté comme un changement. */
const MIN_VISIBLE_WIDTH_CHANGE = 0.02;
/** Plus petit déplacement compté comme un changement (sinon le coup de pinceau est retiré de l'historique). */
const MIN_VISIBLE_MOVE = 0.05;

/** Un morceau de ligne : un tracé, pris dans son sens ou à rebours. */
interface LinePart {
  path: MapPath;
  reversed: boolean;
}

/** Une ligne lissée d'un seul tenant : un tracé, ou plusieurs mis bout à bout sous le pinceau. */
interface BrushLine {
  parts: LinePart[];
  points: number[][];
  /** Largeur en chaque point (rivières), ou null si l'un des tracés n'en a pas. */
  widths: number[] | null;
}

/**
 * Un coup de pinceau « Lisser » centré en (x, y), de rayon `radius`, sur tous les tracés qu'il touche, quelle que soit
 * l'étape : lisser ne détruit rien, et seuls des tracés du même type sont fondus ensemble. Renvoie true si un tracé a changé.
 */
export function smoothPathsAt(x: number, y: number, radius: number): boolean {
  const cellSize = appState.cellSize,
    touched = appState.currentMap.paths.filter((path) => isPathUnderBrush(path, x, y, radius));
  if (!touched.length) return false;
  for (const path of touched) addPointsUnderBrush(path, x, y, radius, BRUSH_POINT_STEP_IN_CELLS * cellSize);
  let changed = false;
  for (const line of joinTouchingPaths(touched, x, y, radius, JOINT_DISTANCE_IN_CELLS * cellSize)) {
    if (smoothLineUnderBrush(line, x, y, radius)) changed = true;
    splitLineIntoPaths(line);
  }
  return changed;
}

/** Lisse un coup de pinceau tous les demi-rayons le long du trait `from` → `to`, pour ne rien sauter si le doigt va vite. */
export function smoothPathsAlong(from: MapPoint, to: MapPoint, radius: number): boolean {
  const dabs = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (radius / 2)));
  let changed = false;
  for (let k = 1; k <= dabs; k++)
    if (smoothPathsAt(from.x + ((to.x - from.x) * k) / dabs, from.y + ((to.y - from.y) * k) / dabs, radius))
      changed = true;
  return changed;
}

/** Vrai si un point du tracé est sous le pinceau. */
function isPathUnderBrush(path: MapPath, x: number, y: number, radius: number): boolean {
  return path.pts.length > 1 && path.pts.some((point) => Math.hypot(point[0] - x, point[1] - y) <= radius);
}

/** Ajoute des points tous les `step` sur les segments qui touchent le pinceau ; les largeurs suivent. */
function addPointsUnderBrush(path: MapPath, x: number, y: number, radius: number, step: number) {
  const widths = Array.isArray(path.wd) && path.wd.length === path.pts.length ? path.wd : null,
    points = [path.pts[0]],
    newWidths = widths ? [widths[0]] : null,
    reach = radius + step;
  for (let i = 1; i < path.pts.length; i++) {
    const start = path.pts[i - 1],
      end = path.pts[i],
      nearBrush = Math.hypot(start[0] - x, start[1] - y) <= reach || Math.hypot(end[0] - x, end[1] - y) <= reach,
      count = nearBrush ? Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / step)) : 1;
    for (let k = 1; k < count; k++) {
      points.push([
        round1(start[0] + ((end[0] - start[0]) * k) / count),
        round1(start[1] + ((end[1] - start[1]) * k) / count),
      ]);
      if (newWidths) newWidths.push(widths[i - 1] + ((widths[i] - widths[i - 1]) * k) / count);
    }
    points.push(end);
    if (newWidths) newWidths.push(widths[i]);
  }
  path.pts = points;
  if (newWidths) path.wd = newWidths;
}

/**
 * Regroupe les tracés touchés en lignes : deux tracés du même type dont les bouts se touchent sous le pinceau
 * sont mis à la suite, pour être lissés comme une seule courbe.
 */
function joinTouchingPaths(
  touched: MapPath[],
  x: number,
  y: number,
  radius: number,
  jointDistance: number,
): BrushLine[] {
  const lines: BrushLine[] = [],
    used = new Set<MapPath>();
  for (const path of touched) {
    if (used.has(path)) continue;
    used.add(path);
    const parts: LinePart[] = [{ path, reversed: false }];
    for (const atEnd of [true, false]) {
      let next = findJoinedPath(parts, atEnd, touched, used, x, y, radius, jointDistance);
      while (next) {
        used.add(next.path);
        if (atEnd) parts.push(next);
        else parts.unshift(next);
        next = findJoinedPath(parts, atEnd, touched, used, x, y, radius, jointDistance);
      }
    }
    lines.push(buildLine(parts));
  }
  return lines;
}

/** Tracé encore libre, du même type, dont un bout touche le bout de la ligne (sa fin si `atEnd`) sous le pinceau. */
function findJoinedPath(
  parts: LinePart[],
  atEnd: boolean,
  touched: MapPath[],
  used: Set<MapPath>,
  x: number,
  y: number,
  radius: number,
  jointDistance: number,
): LinePart | null {
  const edgePart = atEnd ? parts[parts.length - 1] : parts[0],
    edge = endOfPart(edgePart, atEnd);
  if (Math.hypot(edge[0] - x, edge[1] - y) > radius) return null;
  for (const other of touched) {
    if (used.has(other) || other.t !== edgePart.path.t) continue;
    const first = other.pts[0],
      last = other.pts[other.pts.length - 1],
      touchesFirst = Math.hypot(first[0] - edge[0], first[1] - edge[1]) <= jointDistance,
      touchesLast = Math.hypot(last[0] - edge[0], last[1] - edge[1]) <= jointDistance;
    // à la fin de la ligne, le tracé suivant doit partir du point de jonction ; au début, y arriver
    if (touchesFirst) return { path: other, reversed: !atEnd };
    if (touchesLast) return { path: other, reversed: atEnd };
  }
  return null;
}

/** Premier ou dernier point d'un morceau de ligne, dans le sens de la ligne. */
function endOfPart(part: LinePart, atEnd: boolean): number[] {
  const points = part.path.pts,
    lastOfLine = atEnd !== part.reversed;
  return lastOfLine ? points[points.length - 1] : points[0];
}

/** Met les morceaux bout à bout : le premier point de chaque morceau suivant est remplacé par la jonction. */
function buildLine(parts: LinePart[]): BrushLine {
  const points: number[][] = [];
  let widths: number[] | null = [];
  parts.forEach((part, index) => {
    const partPoints = part.reversed ? part.path.pts.slice().reverse() : part.path.pts,
      wd = part.path.wd,
      partWidths =
        Array.isArray(wd) && wd.length === part.path.pts.length ? (part.reversed ? wd.slice().reverse() : wd) : null;
    if (!partWidths) widths = null;
    points.push(...(index ? partPoints.slice(1) : partPoints).map((point) => point.slice()));
    if (widths && partWidths) widths.push(...(index ? partWidths.slice(1) : partWidths));
  });
  return { parts, points, widths };
}

/**
 * Lisse la ligne sous le pinceau : chaque point s'approche de la moyenne de ses voisins, d'autant plus qu'il est
 * près du centre. Les bouts de la ligne et ses points d'attache restent fixes ; une route ne gagne pas l'eau.
 */
function smoothLineUnderBrush(line: BrushLine, x: number, y: number, radius: number): boolean {
  const paths = line.parts.map((part) => part.path),
    anchorDistance = ANCHOR_DISTANCE_IN_CELLS * appState.cellSize,
    anchors = anchorPointsExcept(paths).filter(
      (anchor) => Math.hypot(anchor[0] - x, anchor[1] - y) <= radius + anchorDistance,
    ),
    isWaterAt = waterTestFor(paths[0]),
    isHeld = line.points.map((point) =>
      anchors.some((anchor) => Math.hypot(anchor[0] - point[0], anchor[1] - point[1]) <= anchorDistance),
    );
  let changed = false;
  for (let pass = 0; pass < SMOOTHING_PASSES_PER_DAB; pass++) {
    const before = line.points.map((point) => point.slice());
    for (let i = 1; i < before.length - 1; i++) {
      const weight = isHeld[i] ? 0 : SMOOTHING_STRENGTH * brushFalloff(before[i], x, y, radius);
      if (weight === 0) continue;
      const target = [
          before[i][0] + weight * ((before[i - 1][0] + before[i + 1][0]) / 2 - before[i][0]),
          before[i][1] + weight * ((before[i - 1][1] + before[i + 1][1]) / 2 - before[i][1]),
        ],
        // une route qui entrerait dans l'eau garde sa place
        blocked = isWaterAt && isWaterAt(target[0], target[1]) && !isWaterAt(before[i][0], before[i][1]);
      if (blocked) continue;
      if (Math.hypot(target[0] - before[i][0], target[1] - before[i][1]) > MIN_VISIBLE_MOVE) changed = true;
      line.points[i] = target;
    }
  }
  if (line.widths && smoothWidthsUnderBrush(line.points, line.widths, isHeld, x, y, radius)) changed = true;
  return changed;
}

/**
 * Égalise la largeur (rivières) sous le pinceau, de la même façon que la forme : chaque largeur s'approche de la
 * moyenne de ses voisines. Les bouts de la ligne et ses points d'attache gardent la leur. Renvoie true si elle change.
 */
function smoothWidthsUnderBrush(
  points: number[][],
  widths: number[],
  isHeld: boolean[],
  x: number,
  y: number,
  radius: number,
): boolean {
  const original = widths.slice();
  for (let pass = 0; pass < WIDTH_SMOOTHING_PASSES_PER_DAB; pass++) {
    const before = widths.slice();
    for (let i = 1; i < before.length - 1; i++) {
      const weight = isHeld[i] ? 0 : SMOOTHING_STRENGTH * brushFalloff(points[i], x, y, radius);
      widths[i] = before[i] + weight * ((before[i - 1] + before[i + 1]) / 2 - before[i]);
    }
  }
  return widths.some((width, i) => Math.abs(width - original[i]) > MIN_VISIBLE_WIDTH_CHANGE);
}

/** Force du pinceau en un point : 1 au centre, 0 au bord et au-delà, en douceur. */
function brushFalloff(point: number[], x: number, y: number, radius: number): number {
  const distance = Math.hypot(point[0] - x, point[1] - y) / radius;
  return distance >= 1 ? 0 : 1 - distance * distance;
}

/** Rend à chaque tracé sa part de la ligne lissée ; deux tracés voisins gardent le même point de jonction. */
function splitLineIntoPaths(line: BrushLine) {
  let start = 0;
  for (const part of line.parts) {
    const count = part.path.pts.length,
      points = line.points.slice(start, start + count).map((point) => [round1(point[0]), round1(point[1])]),
      widths = line.widths && line.widths.slice(start, start + count).map((width) => Math.round(width * 100) / 100);
    part.path.pts = part.reversed ? points.reverse() : points;
    if (widths) part.path.wd = part.reversed ? widths.reverse() : widths;
    // le morceau suivant commence sur le dernier point de celui-ci : la jonction
    start += count - 1;
  }
}
