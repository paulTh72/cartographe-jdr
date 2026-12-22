/**
 * mountain-relief
 * Passe de la description d'un massif à ses lignes sur le papier : crête crantée, pied irrégulier, arêtes en
 * zigzag et zones d'ombre. Ici, y descend vers le bas comme sur la carte.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { MountainMass, MountainRidge } from './mountain-model.js';

/** Longueur sous laquelle un segment de roche n'est plus cassé : plus petit, la roche est plus déchiquetée. */
const SHORTEST_BREAK = 5;
/** Écart des cassures, en part de la longueur du segment. */
const CREST_ROUGHNESS = 0.15;
const RIDGE_ROUGHNESS = 0.3;
const GULLY_ROUGHNESS = 0.22;
const FOOT_ROUGHNESS = 0.07;
/** De combien le pied du massif descend sous le sol en son milieu. */
const FOOT_BULGE = 4;

/** Une arête reste à cette distance sous la crête ; on la ramène en quelques essais au plus. */
const RIDGE_MARGIN = 3;
const MAX_PULLS = 6;

/** Une arête sur le papier, son ravin, et la zone d'ombre entre les deux. */
export interface RidgeLines {
  ridge: Point[];
  gully: Point[];
  shade: Point[];
  /** Vrai si l'ombre va jusqu'au bord du massif : elle n'a pas à se perdre avant. */
  isMassEdge: boolean;
}

/** Les lignes d'un massif, prêtes à dessiner. */
export interface MountainRelief {
  crest: Point[];
  outline: Point[];
  ridges: RidgeLines[];
  /** Points de la crête donnés par le modèle, sans les cassures. */
  corners: Point[];
  peak: Point;
}

const toPaper = ([x, height]: Point): Point => [x, -height];

/** Casse une ligne en petits segments décalés de part et d'autre, comme une arête de roche. */
export function roughen(points: Point[], roughness: number, random: () => number): Point[] {
  const line: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) line.push(...breakSegment(points[i - 1], points[i], roughness, random));
  return line;
}

/** Points d'un segment cassé, sans son premier point. */
function breakSegment(from: Point, to: Point, roughness: number, random: () => number): Point[] {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  if (Math.hypot(dx, dy) < SHORTEST_BREAK) return [to];
  const place = 0.38 + random() * 0.24,
    offset = (random() - 0.5) * roughness,
    middle: Point = [from[0] + dx * place - dy * offset, from[1] + dy * place + dx * offset];
  return [...breakSegment(from, middle, roughness, random), ...breakSegment(middle, to, roughness, random)];
}

/** Point à la part `t` (0 à 1) d'une ligne, comptée en nombre de points. */
export function pointAlong(line: Point[], t: number): Point {
  const place = Math.max(0, Math.min(1, t)) * (line.length - 1),
    index = Math.min(line.length - 2, Math.floor(place)),
    share = place - index,
    [x0, y0] = line[index],
    [x1, y1] = line[index + 1];
  return [x0 + (x1 - x0) * share, y0 + (y1 - y0) * share];
}

/** Hauteur (y) de la crête au-dessus de `x`. */
export function crestYAt(crest: Point[], x: number): number {
  for (let i = 1; i < crest.length; i++) {
    const [x0, y0] = crest[i - 1],
      [x1, y1] = crest[i];
    if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return 0;
}

/** Trace les lignes d'un massif. */
export function buildRelief(mass: MountainMass, random: () => number): MountainRelief {
  const corners = mass.crest.map(toPaper),
    crest = roughen(corners, CREST_ROUGHNESS, random),
    first = corners[0],
    last = corners[corners.length - 1],
    footMiddle: Point = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2 + FOOT_BULGE],
    foot = roughen([last, footMiddle, first], FOOT_ROUGHNESS, random);
  return {
    crest,
    corners,
    outline: [...crest, ...foot.slice(1, -1)],
    ridges: mass.ridges.map((ridge) => buildRidge(ridge, corners, crest, random)),
    peak: corners.reduce((highest, corner) => (corner[1] < highest[1] ? corner : highest)),
  };
}

function buildRidge(ridge: MountainRidge, corners: Point[], crest: Point[], random: () => number): RidgeLines {
  const summit = corners[ridge.summit],
    gullyTop = corners[ridge.gully],
    ridgeLine = roughen(bendDown(summit, toPaper(ridge.foot), 0.05), RIDGE_ROUGHNESS, random).map((point) =>
      keepInside(point, summit, crest),
    ),
    gullyFoot = toPaper(ridge.gullyFoot);
  // un ravin qui finit au bout de la crête est le bord du massif lui-même : il n'a pas de tracé propre
  const isMassEdge = ridge.gully === corners.length - 1,
    gully = isMassEdge ? [gullyTop, gullyFoot] : roughen(bendDown(gullyTop, gullyFoot, -0.08), GULLY_ROUGHNESS, random),
    crestPart = crest.slice(crest.indexOf(summit), crest.indexOf(gullyTop) + 1),
    foot: Point = [(ridgeLine[ridgeLine.length - 1][0] + gullyFoot[0]) / 2, FOOT_BULGE + 2];
  return { ridge: ridgeLine, gully, shade: [...crestPart, ...gully, foot, ...[...ridgeLine].reverse()], isMassEdge };
}

/** Ramène vers l'aplomb du sommet un point d'arête qui sortirait du massif, là où la pente est raide. */
function keepInside([x, y]: Point, summit: Point, crest: Point[]): Point {
  let insideX = x;
  for (let i = 0; i < MAX_PULLS && crestYAt(crest, insideX) > y - RIDGE_MARGIN; i++)
    insideX += (summit[0] - insideX) * 0.3;
  return [insideX, y];
}

/** Ligne qui descend en deux coudes : elle part vers la droite, puis revient (l'inverse si `bow` est négatif). */
function bendDown(from: Point, to: Point, bow: number): Point[] {
  const dx = to[0] - from[0],
    dy = to[1] - from[1];
  return [
    from,
    [from[0] + dx * 0.32 + dy * bow, from[1] + dy * 0.32],
    [from[0] + dx * 0.68 - dy * bow * 0.5, from[1] + dy * 0.68],
    to,
  ];
}
