/**
 * ship-surfaces
 * Les surfaces d'un navire (coque, voile, pavillon) : une fonction qui place un point (u, v) de la matière dans le
 * dessin. Le bordage, les coutures, les hachures et les motifs suivent ainsi la forme de la coque ou de la voile.
 *
 * Repère commun : environ 132 × 118 unités, la flottaison à y = 0, la proue vers +x.
 */
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';

export type { Point };
/** Des points, ou leur écriture courte : `'-20,-10 0,-6.2 21,-11.6'`. */
export type PointList = string | Point[];
/** Place le point (u, v) d'une matière : u de 0 à 1 vers la proue, v de 0 (haut) à 1 (bas). */
export type Surface = (u: number, v: number) => Point;
/** Une ligne du navire, de 0 (poupe) à 1 (proue). */
export type ShipLine = (t: number) => Point;
/** Sens d'une ligne sur une surface : 'u' va du haut vers le bas, 'v' de la poupe vers la proue. */
export type SurfaceAxis = 'u' | 'v';

/** Points posés entre deux points de passage d'une ligne de coque. */
const LINE_STEPS = 14;
/** Le galbe d'une coque ne se voit que près de ses bouts : part de la longueur touchée. */
const HULL_END_SHARE = 0.28;

/** Lit une liste de points, écrite en texte ou déjà en tableau. */
export function readPoints(list: PointList): Point[] {
  if (typeof list !== 'string') return list;
  return list.split(' ').map((written) => written.split(',').map(Number) as Point);
}

/** Des points écrits autour de (0, 0), agrandis puis posés en (x, y). */
export function pointsAround([x, y]: Point, list: PointList, scale = 1): Point[] {
  return readPoints(list).map(([dx, dy]): Point => [x + dx * scale, y + dy * scale]);
}

/** Nombre situé entre `from` et `to` : `amount` à 0 donne le premier, à 1 le second. */
export function interpolate(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Point situé entre deux autres. */
export function pointBetween(from: Point, to: Point, amount: number): Point {
  return [interpolate(from[0], to[0], amount), interpolate(from[1], to[1], amount)];
}

/** Ligne lissée parcourue à vitesse constante. */
export function smoothLine(points: PointList): ShipLine {
  const curve = smoothCurve(readPoints(points), LINE_STEPS),
    lengths = [0];
  for (let i = 1; i < curve.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  const total = lengths[lengths.length - 1];
  return (t) => {
    const distance = Math.max(0, Math.min(1, t)) * total;
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < distance) i++;
    return pointBetween(curve[i - 1], curve[i], (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1));
  };
}

/** Forme d'une coque : plat-bord, flottaison, et bombé de l'étrave et de la poupe. */
export interface HullShape {
  top: PointList;
  bottom: PointList;
  bowBulge: number;
  sternBulge: number;
}

/** Flanc de la coque, du plat-bord à la flottaison. */
export function hullSurface({ top, bottom, bowBulge, sternBulge }: HullShape): Surface {
  const topLine = smoothLine(top),
    bottomLine = smoothLine(bottom);
  return (u, v) => {
    const [x, y] = pointBetween(topLine(u), bottomLine(u), v),
      nearBow = Math.max(0, (u - (1 - HULL_END_SHARE)) / HULL_END_SHARE) ** 2,
      nearStern = Math.max(0, (HULL_END_SHARE - u) / HULL_END_SHARE) ** 2;
    return [x + Math.sin(Math.PI * v) * (bowBulge * nearBow - sternBulge * nearStern), y];
  };
}

/** Surface tendue entre deux lignes. */
export function surfaceBetween(topLine: ShipLine, bottomLine: ShipLine): Surface {
  return (u, v) => pointBetween(topLine(u), bottomLine(u), v);
}

/** Panneau à quatre coins (haut gauche, haut droit, bas droit, bas gauche) ; `belly` le gonfle, `arch` creuse son bas. */
export function panel(corners: PointList, belly = 0, arch = 0): Surface {
  const [topLeft, topRight, bottomRight, bottomLeft] = readPoints(corners);
  return (u, v) => {
    const [x, y] = pointBetween(pointBetween(topLeft, topRight, u), pointBetween(bottomLeft, bottomRight, u), v),
      swell = Math.sin(Math.PI * (v * 0.86 + 0.02)) * (0.75 + 0.5 * u);
    return [x + belly * swell, y - arch * Math.sin(Math.PI * u) * v ** 2];
  };
}

/** Morceau d'une surface, de (u, v) sur `width` × `height`. */
export function partOf(surface: Surface, u: number, v: number, width: number, height: number): Surface {
  return (a, b) => surface(u + width * a, v + height * b);
}

/** Points le long d'une ligne de la surface où u (axe 'u') ou v (axe 'v') vaut `fixed`. */
export function lineOnSurface(
  surface: Surface,
  axis: SurfaceAxis,
  fixed: number,
  from = 0,
  to = 1,
  segments = 14,
): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = from + ((to - from) * i) / segments;
    points.push(axis === 'v' ? surface(t, fixed) : surface(fixed, t));
  }
  return points;
}
