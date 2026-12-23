/**
 * path-shape-edit.service
 * Mode « Modifier la forme » d'un tracé sélectionné (rivière, route, rue, rempart…) : des points répartis le long
 * du tracé, qu'on tire à la souris ou au doigt. La courbe passe toujours par ces points, en douceur, sans angle ;
 * entre deux points, les petits détours du tracé sont gardés. Le nombre de points règle la finesse : peu de points
 * tordent de grandes courbes, beaucoup retouchent des détails.
 *
 * Étapes :
 * 1. à l'entrée dans le mode (ou quand le nombre de points change), le tracé est repris à pas réguliers le long de
 *    la courbe dessinée, et les points de contrôle sont répartis à égale distance (startShapeEdit) ;
 * 2. ce qui est raccordé au tracé est noté : bouts des affluents et des routes, ponts, routes qui passent sur ces
 *    ponts (findShapeFollowers) ;
 * 3. tirer un point lui donne un décalage ; le tracé suit la courbe douce qui passe par les points de contrôle, et
 *    garde ses petits détours autour d'elle, réduits là où il raccourcit (moveControlPoint, shapedPointAt) ;
 * 4. les raccords suivent le décalage du tracé à leur endroit (moveShapeFollowers) ;
 * 5. au lâcher, le bout aval d'une rivière tiré dans la mer ou un lac y ouvre son embouchure, les ponts d'une route
 *    remodelée se replacent sur l'eau et des ponts sont posés aux nouveaux croisements (finishShapeDrag).
 */
import { appState } from '../../core/state.js';
import { round1 } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import { connectReshapedRiverMouth, placeBridgesOnCrossings } from '../junctions.service.js';
import { followDrawnCurve, resampleEvenly } from '../path-sinuosity.service.js';
import { findShapeFollowers, moveShapeFollowers, seatBridgesOnCrossings } from './path-shape-followers.js';
import type { ShapeFollowers } from './path-shape-followers.js';
import { arcLengthsOf, pointAtArcLength, splinePointAt, tangentAngleAt } from './path-shape-geometry.js';

/** Écart entre deux points du tracé repris, en cases : assez serré pour que la courbe pliée reste douce. */
const RESAMPLE_STEP_IN_CELLS = 0.5;
/** Nombre de points de contrôle possibles, bouts compris. */
export const MIN_SHAPE_POINTS = 3;
export const MAX_SHAPE_POINTS = 20;
/** Deux bouts plus proches que cette distance, en cases, font un tracé fermé (rempart en boucle) : ils bougent ensemble. */
const CLOSED_PATH_DISTANCE_IN_CELLS = 0.5;

/** Le mode « Modifier la forme » ouvert sur un tracé, gardé dans la sélection. */
export interface PathShapeEdit {
  path: MapPath;
  /** Nombre de points de contrôle, bouts compris. */
  pointCount: number;
  /** Le tracé repris à pas réguliers au début, ses largeurs (rivières qui s'évasent) et la longueur jusqu'à chaque point. */
  basePoints: number[][];
  baseWidths: number[] | null;
  baseArcLengths: number[];
  /** Écart entre deux points de contrôle, le long du tracé de départ. */
  spacing: number;
  /** Position de chaque point de contrôle au début. */
  baseControls: number[][];
  /** Décalage de chaque point de contrôle depuis le début [dx, dy]. */
  shifts: number[][];
  /** Tracé en boucle : le premier et le dernier point de contrôle ne font qu'un. */
  closed: boolean;
  followers: ShapeFollowers;
  /** La carte à l'entrée dans le mode (sérialisée), pour le bouton « Forme d'origine ». */
  entrySnapshot: string;
}

/** Ouvre le mode sur `path` avec `pointCount` points, à partir de sa forme actuelle. */
export function startShapeEdit(path: MapPath, pointCount: number, entrySnapshot: string): PathShapeEdit {
  const step = RESAMPLE_STEP_IN_CELLS * appState.cellSize,
    widths = Array.isArray(path.wd) && path.wd.length === path.pts.length ? path.wd : null,
    curve = followDrawnCurve(path.pts, widths),
    even = resampleEvenly(curve.points, curve.widths, step),
    baseArcLengths = arcLengthsOf(even.points),
    count = Math.max(MIN_SHAPE_POINTS, Math.min(MAX_SHAPE_POINTS, Math.round(pointCount))),
    spacing = baseArcLengths[baseArcLengths.length - 1] / (count - 1),
    first = path.pts[0],
    last = path.pts[path.pts.length - 1];
  return {
    path,
    pointCount: count,
    basePoints: even.points,
    baseWidths: even.widths,
    baseArcLengths,
    spacing,
    baseControls: Array.from({ length: count }, (_, index) =>
      pointAtArcLength(even.points, baseArcLengths, index * spacing),
    ),
    shifts: Array.from({ length: count }, () => [0, 0]),
    closed: Math.hypot(first[0] - last[0], first[1] - last[1]) < CLOSED_PATH_DISTANCE_IN_CELLS * appState.cellSize,
    followers: findShapeFollowers({ path, points: even.points, arcLengths: baseArcLengths }, spacing, step),
    entrySnapshot,
  };
}

/** Position actuelle de chaque point de contrôle sur la carte. */
export function controlPointPositions(edit: PathShapeEdit): number[][] {
  return edit.baseControls.map((base, index) => [base[0] + edit.shifts[index][0], base[1] + edit.shifts[index][1]]);
}

/** Index du point de contrôle le plus proche de (x, y) à moins de `maxDistance`, ou -1. */
export function controlPointAt(edit: PathShapeEdit, x: number, y: number, maxDistance: number): number {
  let bestIndex = -1,
    bestDistance = maxDistance;
  controlPointPositions(edit).forEach((point, index) => {
    if (edit.closed && index === edit.pointCount - 1) return;
    const distance = Math.hypot(point[0] - x, point[1] - y);
    if (distance <= bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
}

/** Donne au point de contrôle `index` le décalage `shift` depuis le début, puis remodèle le tracé et ses raccords. */
export function moveControlPoint(edit: PathShapeEdit, index: number, shift: number[]) {
  edit.shifts[index] = shift.slice();
  if (edit.closed && (index === 0 || index === edit.pointCount - 1)) {
    edit.shifts[0] = shift.slice();
    edit.shifts[edit.pointCount - 1] = shift.slice();
  }
  applyShapeShifts(edit);
}

/**
 * Nouvelle position du point `base` du tracé de départ, à la longueur `arcLength` : sur la courbe des points de
 * contrôle `controls`, avec son petit détour d'origine, réduit si l'écart entre ses deux points de contrôle a
 * raccourci (sinon les détours se tasseraient en gribouillis).
 */
function shapedPointAt(edit: PathShapeEdit, controls: number[][], base: number[], arcLength: number): number[] {
  const position = arcLength / (edit.spacing || 1),
    index = Math.max(0, Math.min(edit.pointCount - 2, Math.floor(position))),
    gapIn = (points: number[][]) =>
      Math.hypot(points[index + 1][0] - points[index][0], points[index + 1][1] - points[index][1]),
    detourScale = Math.min(1, gapIn(controls) / (gapIn(edit.baseControls) || 1)),
    baseCurve = splinePointAt(edit.baseControls, position),
    curve = splinePointAt(controls, position);
  return [0, 1].map((axis) => curve[axis] + (base[axis] - baseCurve[axis]) * detourScale);
}

/** Remodèle le tracé selon les décalages des points de contrôle, et fait suivre ses raccords. */
function applyShapeShifts(edit: PathShapeEdit) {
  const path = edit.path,
    controls = controlPointPositions(edit);
  path.pts = edit.basePoints.map((point, index) =>
    shapedPointAt(edit, controls, point, edit.baseArcLengths[index]).map(round1),
  );
  if (edit.baseWidths) path.wd = edit.baseWidths.slice();
  const newArcLengths = arcLengthsOf(path.pts),
    totalBase = edit.baseArcLengths[edit.baseArcLengths.length - 1] || 1,
    totalNew = newArcLengths[newArcLengths.length - 1];
  moveShapeFollowers(
    edit.followers,
    (arcLength) => {
      const base = pointAtArcLength(edit.basePoints, edit.baseArcLengths, arcLength),
        shaped = shapedPointAt(edit, controls, base, arcLength);
      return [shaped[0] - base[0], shaped[1] - base[1]];
    },
    // la direction se lit sur la nouvelle forme, à la même part de la longueur
    (arcLength) => tangentAngleAt(path.pts, newArcLengths, (arcLength / totalBase) * totalNew),
  );
}

/** Points actuels du tracé entre les deux voisins du point de contrôle `index` : la partie qu'il fait bouger. */
export function portionMovedBy(edit: PathShapeEdit, index: number): number[][] {
  const from = (index - 1) * edit.spacing,
    to = (index + 1) * edit.spacing;
  return edit.path.pts.filter((point, pointIndex) => {
    const arcLength = edit.baseArcLengths[pointIndex];
    return arcLength !== undefined && arcLength >= from && arcLength <= to;
  });
}

/** Ce que le lâcher d'un point a fait en plus du remodelage. */
export interface ShapeDragOutcome {
  /** Ponts posés aux nouveaux croisements route / rivière. */
  bridgesPlaced: number;
  /** Le bout aval de la rivière a été raccordé à la mer ou à un lac : ses points ont changé. */
  mouthConnected: boolean;
}

/**
 * Au lâcher du point `pointIndex` : si c'est le bout aval d'une rivière, il se jette dans la mer ou le lac proche
 * (comme une rivière tracée à la main) ; les ponts d'une route remodelée se replacent sur l'eau, et des ponts sont
 * posés aux nouveaux croisements route / rivière.
 */
export function finishShapeDrag(edit: PathShapeEdit, pointIndex: number): ShapeDragOutcome {
  const mouthConnected = pointIndex === edit.pointCount - 1 && connectReshapedRiverMouth(edit.path);
  seatBridgesOnCrossings(edit.path, edit.followers);
  return { bridgesPlaced: placeBridgesOnCrossings(edit.path), mouthConnected };
}
