/**
 * seen-paths
 * Les tracés que gardent les joueurs (rivières, routes, remparts…) : ceux qui passent sous le brouillard sont coupés à
 * son bord, et ce qui continue dessous n'est pas dans le fichier.
 */
import { newUniqueId, round1 } from '../../core/utils/math.util.js';
import { smoothPts } from '../../drawing/paths.drawing.js';
import type { MapData, MapPath } from '../../models/map.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import type { FogSight } from './fog-sight.js';

/** Écart entre deux points regardés le long d'un tracé, en unités de carte. */
const SAMPLE_STEP = 2;
/** Un tracé coupé continue de sa demi-largeur et de ceci sous le brouillard : son bout ne se voit pas. */
const HIDDEN_END_LENGTH = 4;

/** Un point regardé le long du tracé tel qu'il est dessiné. */
interface PathSample {
  x: number;
  y: number;
  /** Place le long du tracé, de 0 (début) à 1 (fin). */
  share: number;
  /** Point du tracé lissé, à garder pour que la courbe reste la même ; les autres ne servent qu'à couper. */
  isCurvePoint: boolean;
}

/** Les points du tracé lissé, et d'autres entre eux tous les `SAMPLE_STEP`. */
function samplePath(points: number[][]): PathSample[] {
  const curve: number[][] = smoothPts(points),
    last = curve.length - 1,
    samples: PathSample[] = [{ x: curve[0][0], y: curve[0][1], share: 0, isCurvePoint: true }];
  for (let i = 1; i <= last; i++) {
    const [startX, startY] = curve[i - 1],
      dx = curve[i][0] - startX,
      dy = curve[i][1] - startY,
      steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SAMPLE_STEP));
    for (let step = 1; step <= steps; step++) {
      const along = step / steps;
      samples.push({
        x: startX + dx * along,
        y: startY + dy * along,
        share: (i - 1 + along) / last,
        isCurvePoint: step === steps,
      });
    }
  }
  return samples;
}

/** Les bouts du tracé qu'on voit, chacun prolongé de `hiddenLength` sous le brouillard. */
function seenPieces(samples: PathSample[], sight: FogSight, hiddenLength: number): PathSample[][] {
  const extraSamples = Math.ceil(hiddenLength / SAMPLE_STEP),
    isKept = new Uint8Array(samples.length);
  samples.forEach(({ x, y }, i) => {
    if (sight.isSeen(x, y)) isKept.fill(1, Math.max(0, i - extraSamples), i + extraSamples + 1);
  });
  const pieces: PathSample[][] = [];
  samples.forEach((sample, i) => {
    if (!isKept[i]) return;
    if (!i || !isKept[i - 1]) pieces.push([]);
    pieces.at(-1)!.push(sample);
  });
  return pieces;
}

/** Largeur d'une rivière du monde à la place `share` de son cours : la même qu'avant la coupe. */
function riverWidthAt({ wd: widths, w: thickness = 1, pts: points }: MapPath, share: number): number {
  // une rivière tracée à la main s'élargit ainsi vers l'aval (voir riverWidths dans river-shape)
  if (!Array.isArray(widths) || widths.length !== points.length) return (1.25 + share) * thickness;
  const place = share * (widths.length - 1),
    before = Math.min(widths.length - 2, Math.floor(place));
  return widths[before] + (widths[before + 1] - widths[before]) * (place - before);
}

/** Les réglages d'un tracé qui servent à le dessiner ; un champ qui n'est pas ici ne part pas dans le fichier. */
const drawnSettings = ({ t, w, taper, quayKind, streetKind, crossingKind, wallStyle }: MapPath) => ({
  t,
  w,
  taper,
  quayKind,
  streetKind,
  crossingKind,
  wallStyle,
});

/** Un bout de tracé coupé, avec ses largeurs si c'est une rivière qui s'évase. */
function pathFromPiece(path: MapPath, piece: PathSample[], isWorld: boolean): MapPath {
  const kept = piece.filter(({ isCurvePoint }, i) => isCurvePoint || !i || i === piece.length - 1),
    reachesEnd = piece.at(-1)!.share === 1,
    hasWidths = isWorld && path.t === 'riviere' && path.taper !== false;
  return {
    ...drawnSettings(path),
    // rien ne doit dire que deux bouts séparés par le brouillard sont le même tracé
    id: newUniqueId(),
    pts: kept.map(({ x, y }) => [round1(x), round1(y)]),
    ...(hasWidths ? { wd: kept.map(({ share }) => Math.round(riverWidthAt(path, share) * 100) / 100) } : {}),
    // la mer où elle se jette ne se dit que si on voit l'embouchure
    ...(reachesEnd && path.into ? { into: path.into } : {}),
  };
}

/** Ce qu'on voit d'un tracé : lui-même s'il est tout entier dégagé, sinon ses bouts visibles. */
function cutPath(path: MapPath, sight: FogSight, isWorld: boolean): MapPath[] {
  const samples = samplePath(path.pts);
  if (samples.every(({ x, y }) => sight.isSeen(x, y)))
    return [{ id: path.id, ...drawnSettings(path), pts: path.pts, wd: path.wd, into: path.into }];
  const types: Record<string, { hw: number }> = isWorld ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
    halfWidth = (types[path.t]?.hw ?? 0) * (path.w || 1);
  return seenPieces(samples, sight, halfWidth + HIDDEN_END_LENGTH)
    .filter((piece) => piece.length > 1)
    .map((piece) => pathFromPiece(path, piece, isWorld));
}

/** Les tracés de la carte, coupés au bord du brouillard. */
export const keepSeenPaths = (map: MapData, paths: MapPath[], sight: FogSight): MapPath[] =>
  paths.flatMap((path) => cutPath(path, sight, map.kind === 'world'));
