/**
 * river-width.service
 * Largeur d'une rivière tracée à la main, posée point par point (`wd`) à la fin du tracé :
 *  - une rivière neuve est fine à la source et s'élargit avec la longueur de son cours ;
 *  - une rivière qui en prolonge une autre (tracée depuis son bout aval) part de la largeur de celle-ci et continue
 *    de s'élargir : pas de saut de largeur à la jonction ;
 *  - une rivière qui se jette dans une autre reste plus étroite qu'elle ; si elle est plus abondante, c'est la
 *    rivière qui la reçoit qui grossit en aval de la confluence.
 */
import { appState } from '../core/state.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapPath } from '../models/map.model.js';

/** Largeur de la source d'une rivière neuve, avant le réglage d'épaisseur du tracé. */
const SOURCE_WIDTH = 0.55;
/** Largeur la plus grande qu'une rivière tracée atteint d'elle-même, avant le réglage d'épaisseur. */
const MAX_TRACED_WIDTH = 6;
/** Largeur la plus grande d'une rivière qui grossit en recevant un affluent. */
const MAX_GROWN_WIDTH = 7;
/** Rapport entre la largeur au bout d'une rivière et son échelle `w` (largeur dessinée sans `wd`). */
const WIDTH_TO_SCALE = 2.7;
/** Un affluent reste plus étroit que ce rapport de la rivière qui le reçoit. */
const TRIBUTARY_RATIO = 0.8;

/** L'autre rivière dans laquelle se jette une rivière tracée, et le point où elle la rejoint. */
export interface Confluence {
  river: MapPath;
  x: number;
  y: number;
}

/**
 * Rivière que prolonge un tracé partant de `point` : une autre rivière dont le bout aval est là, et qui ne se jette
 * encore nulle part (ni dans la mer, ni dans un lac). Null s'il n'y en a pas.
 */
export function riverEndingAt(river: MapPath, point: number[], snapDistance: number): MapPath | null {
  return (
    appState.currentMap.paths.find((other) => {
      if (other === river || other.t !== 'riviere' || other.into || other.pts.length < 2) return false;
      const end = other.pts[other.pts.length - 1];
      return Math.hypot(end[0] - point[0], end[1] - point[1]) <= snapDistance;
    }) || null
  );
}

/** Largeur dessinée d'une rivière près de (x, y), et l'indice de son point le plus proche. */
export function riverWidthAt(river: MapPath, x: number, y: number): { k: number; w: number } {
  const points = river.pts,
    count = points.length;
  let k = 0,
    bestDistance = Infinity;
  for (let i = 0; i < count; i++) {
    const distance = Math.hypot(points[i][0] - x, points[i][1] - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      k = i;
    }
  }
  if (Array.isArray(river.wd) && river.wd.length === count) return { k, w: river.wd[k] };
  return { k, w: (0.8 + (k / Math.max(1, count - 1)) * 1.9) * (river.w || 1) };
}

/**
 * Pose la largeur d'une rivière tracée à la main. `into` : la rivière dans laquelle elle se jette ;
 * `continued` : la rivière qu'elle prolonge, dont elle reprend la largeur à la jonction.
 */
export function setTracedRiverWidths(river: MapPath, into: Confluence | null, continued: MapPath | null) {
  const distances = distancesAlong(river.pts),
    length = distances[distances.length - 1] || 1,
    upstreamLength = continued ? distancesAlong(continued.pts).pop() || 0 : 0,
    thickness = toolOptions.pathWidth || 1;
  let endWidth = naturalWidth(upstreamLength + length) * thickness;
  const startWidth = continued
    ? riverWidthAt(continued, river.pts[0][0], river.pts[0][1]).w
    : Math.min(SOURCE_WIDTH * thickness, endWidth / 2);
  if (continued) endWidth = Math.max(endWidth, startWidth);
  if (into) endWidth = widenReceivingRiver(into, endWidth);
  // une rivière neuve s'élargit vite près de la source ; un prolongement s'élargit régulièrement
  river.wd = distances.map((distance) => {
    const progress = continued ? distance / length : Math.sqrt(distance / length);
    return roundWidth(startWidth + (endWidth - startWidth) * progress);
  });
  river.w = roundWidth(endWidth / WIDTH_TO_SCALE);
}

/** Largeur au bout d'un cours de cette longueur : elle croît de moins en moins vite. */
function naturalWidth(courseLength: number): number {
  const unit = appState.cellSize * Math.max(1, Math.round(16 / appState.cellSize));
  return Math.min(MAX_TRACED_WIDTH, 0.6 + 0.9 * Math.log2(1 + courseLength / (5 * unit)));
}

/**
 * Affluent : si son débit approche celui de la rivière qui le reçoit, celle-ci grossit à partir de la confluence
 * (les débits s'ajoutent). Renvoie la largeur de l'affluent à son bout, plus étroite que la rivière qui le reçoit.
 */
function widenReceivingRiver(into: Confluence, endWidth: number): number {
  const { k: confluenceIndex, w: receivingWidth } = riverWidthAt(into.river, into.x, into.y),
    receiving = into.river;
  if (endWidth <= receivingWidth * TRIBUTARY_RATIO) return endWidth;
  const count = receiving.pts.length;
  if (!(Array.isArray(receiving.wd) && receiving.wd.length === count))
    receiving.wd = receiving.pts.map((_, i) =>
      roundWidth((0.8 + (i / Math.max(1, count - 1)) * 1.9) * (receiving.w || 1)),
    );
  const grown = Math.min(MAX_GROWN_WIDTH, Math.hypot(receivingWidth, endWidth));
  for (let i = confluenceIndex; i < count; i++)
    receiving.wd[i] = roundWidth(Math.max(receiving.wd[i], grown * Math.min(1, 0.6 + (i - confluenceIndex) * 0.2)));
  receiving.w = roundWidth(receiving.wd[count - 1] / WIDTH_TO_SCALE);
  return Math.min(endWidth, Math.max(receivingWidth, grown) * TRIBUTARY_RATIO);
}

/** Distance parcourue le long du tracé jusqu'à chaque point. */
function distancesAlong(points: number[][]): number[] {
  const distances = [0];
  for (let i = 1; i < points.length; i++)
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return distances;
}

/** Arrondit une largeur au centième, comme les largeurs enregistrées. */
function roundWidth(width: number): number {
  return Math.round(width * 100) / 100;
}
