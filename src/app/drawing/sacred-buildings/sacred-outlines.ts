/**
 * sacred-outlines
 * Le contour au sol de chaque morceau : il sert à le dessiner et à porter son ombre.
 */
import { TAU } from '../../core/constants.js';
import { boxPoints, type Point, roundPoints } from '../city-houses/house-pen.js';
import type { ApsePart, HullRoofPart, SacredPart, SpirePart, StandingStonePart } from './sacred-parts.js';

/** Points d'un cercle dont l'ombre doit paraître ronde. */
const ROUND_POINTS = 30;
/** Points de chaque bord d'une coque ; plus serrés vers la proue et la poupe, où elle tourne. */
const HULL_POINTS = 26;
/** Place de la plus grande largeur (moins de 1 : vers la proue, à gauche), et rondeur des flancs. */
const HULL_SKEW = 0.8;
const HULL_FULLNESS = 0.62;
/** Bosses d'une pierre levée. */
const STONE_POINTS = 9;

/** Déplace et tourne des points. */
const placePoints = (points: Point[], x: number, y: number, angle: number): Point[] =>
  points.map(([dx, dy]) => [
    x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ]);

/** Le bord extérieur d'une abside, d'un mur à l'autre. */
export const apseRim = ({ x, y, radius, facets, angle }: ApsePart): Point[] =>
  Array.from({ length: facets + 1 }, (_, i) => {
    const direction = angle - Math.PI / 2 + (i / facets) * Math.PI;
    return [x + Math.cos(direction) * radius, y + Math.sin(direction) * radius];
  });

/** La base d'une flèche ; carrée, `radius` est sa demi-largeur. */
export const spireBase = ({ x, y, radius, sides }: SpirePart): Point[] =>
  roundPoints(x, y, sides === 4 ? radius * Math.SQRT2 : radius, sides, Math.PI / sides);

/** Une ligne de la coque, de la proue à la poupe : `share` va de la quille (0) au plat-bord (1). */
export const hullLine = ({ x, y, width, height }: HullRoofPart, share: number, side: number): Point[] =>
  Array.from({ length: HULL_POINTS + 1 }, (_, i) => {
    const along = (1 - Math.cos((Math.PI * i) / HULL_POINTS)) / 2,
      breadth = Math.pow(Math.sin(Math.PI * Math.pow(along, HULL_SKEW)), HULL_FULLNESS);
    return [x + (along - 0.5) * width, y + ((side * share * height) / 2) * (breadth || 0)];
  });

/** Tout le tour de la coque. */
export const hullOutline = (part: HullRoofPart): Point[] => [
  ...hullLine(part, 1, -1),
  ...hullLine(part, 1, 1).slice(1, -1).reverse(),
];

/** Une pierre bosselée, aux angles usés ; sa forme ne dépend que de sa place. */
export function stoneOutline({ x, y, width, height, angle }: StandingStonePart): Point[] {
  const corners = Array.from({ length: STONE_POINTS }, (_, i): Point => {
    const direction = (i / STONE_POINTS) * TAU,
      reach = 1 + 0.07 * Math.sin(3 * direction + x) + 0.07 * Math.sin(2 * direction + y);
    return [((Math.cos(direction) * width) / 2) * reach, ((Math.sin(direction) * height) / 2) * reach];
  });
  const worn = corners.flatMap((from, i): Point[] => {
    const to = corners[(i + 1) % corners.length];
    return [0.25, 0.75].map(
      (share): Point => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share],
    );
  });
  return placePoints(worn, x, y, angle);
}

/** Les contours d'un morceau ; aucun pour les petits objets, qui portent eux-mêmes leur ombre. */
export function outlinesOf(part: SacredPart): Point[][] {
  switch (part.kind) {
    case 'roof':
    case 'stairs':
      return [placePoints(boxPoints(0, 0, part.width, part.height), part.x, part.y, part.angle)];
    case 'block':
    case 'platform':
    case 'deck':
      return [boxPoints(part.x, part.y, part.width, part.height)];
    case 'apse':
      return [apseRim(part)];
    case 'spire':
      return [spireBase(part)];
    case 'hullRoof':
      return [hullOutline(part)];
    case 'standingStone':
      return [stoneOutline(part)];
    case 'dome':
      return [roundPoints(part.x, part.y, part.radius + part.drum, ROUND_POINTS)];
    case 'roundPlatform':
      return [
        roundPoints(part.x, part.y, part.radius, part.sides || ROUND_POINTS, Math.PI / (part.sides || ROUND_POINTS)),
      ];
    case 'columns':
      return part.points.map(([x, y]) => roundPoints(x, y, part.radius, 12));
    case 'buttresses':
      return part.points.map(([x, y]) => boxPoints(x, y, part.width, part.length));
    case 'statue':
      return [boxPoints(part.x, part.y, part.size * 2, part.size * 2)];
    case 'brazier':
    case 'totem':
      return [roundPoints(part.x, part.y, part.size, 14)];
    default:
      return [];
  }
}
