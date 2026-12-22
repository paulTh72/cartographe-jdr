/**
 * city-building-footprints
 * Emprise réelle des bâtiments d'un plan de ville : un ou plusieurs rectangles tournés, d'après leur dessin
 * (city-assets). Sert à ne poser deux toits l'un sur l'autre, ni un toit sur une rue, en aucun cas :
 * le cercle d'emprise d'un bâtiment long laisse dépasser ses deux bouts.
 */
import { distToPolyline } from '../../../core/utils/math.util.js';
import { orientedBoxOf, rotatePolygon } from '../../../core/utils/polygon.util.js';
import { blockOutlineOf, CITY_BLOCK_TYPE } from '../../../models/city-block.model.js';
import type { MapItem, MapPath } from '../../../models/map.model.js';

/** Un rectangle du dessin d'un bâtiment, dans son repère (centre et demi-côtés, en unités de dessin). */
interface LocalRectangle {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}

/** Un rectangle tourné sur la carte : centre, direction de sa largeur (vecteur unité) et demi-côtés. */
export interface OrientedRectangle {
  x: number;
  y: number;
  directionX: number;
  directionY: number;
  halfWidth: number;
  halfHeight: number;
}

/**
 * Maison : le corps, où tient tout son dessin (voir drawing/city-houses/house-fitting), et la place d'un appentis tourné.
 * Aucun dessin n'a plus cet appentis : sa place reste réservée pour que les villes générées ne changent pas.
 */
const HOUSE_BODY: LocalRectangle = { x: 0, y: 0, halfWidth: 11, halfHeight: 8 };
const HOUSE_ANNEX: LocalRectangle = { x: -6, y: 5, halfWidth: 5, halfHeight: 6 };
/** Les maisons dont la variante dépasse ce seuil réservent la place d'un appentis. */
const HOUSE_ANNEX_VARIANT = 0.7;

/**
 * Rectangles du dessin de chaque bâtiment (hors maison, qui dépend de sa variante). Ceux de l'église et du temple
 * valent pour tous leurs modèles (voir drawing/sacred-buildings/models), dessinés pour y tenir.
 */
const BUILDING_RECTANGLES: Record<string, LocalRectangle[]> = {
  maisonL: [{ x: 0, y: 0, halfWidth: 17, halfHeight: 7 }],
  demeure: [
    { x: 0, y: -5, halfWidth: 21, halfHeight: 8 },
    { x: -13, y: 7, halfWidth: 7, halfHeight: 12 },
  ],
  taverne: [{ x: 0, y: 1, halfWidth: 15, halfHeight: 11 }],
  forge: [{ x: 0, y: 0, halfWidth: 12, halfHeight: 9 }],
  masure: [{ x: 0, y: 0, halfWidth: 9.5, halfHeight: 5.5 }],
  grange: [{ x: 0, y: 0, halfWidth: 20, halfHeight: 11 }],
  temple: [{ x: 0, y: 0, halfWidth: 23, halfHeight: 16 }],
  chateau: [{ x: 0, y: 0, halfWidth: 31, halfHeight: 31 }],
  eglise: [
    { x: 4, y: 0, halfWidth: 23, halfHeight: 9 },
    { x: 12, y: 0, halfWidth: 8, halfHeight: 19 },
    { x: 27, y: 0, halfWidth: 9, halfHeight: 9 },
    { x: -22, y: 0, halfWidth: 7, halfHeight: 7 },
  ],
};

/** Un rectangle du dessin, et le même de l'autre côté de l'axe du bâtiment s'il en est décalé. */
function withMirroredTwin(rectangle: LocalRectangle): LocalRectangle[] {
  return rectangle.y ? [rectangle, { ...rectangle, y: -rectangle.y }] : [rectangle];
}

/**
 * Les rectangles qui couvrent le dessin d'un élément posé, ou null s'il n'est pas un bâtiment connu.
 * Le plan est parfois retourné à la fin de la génération : un bâtiment y est tourné, pas retourné, et ses
 * parties décalées (appentis, aile) passent de l'autre côté de son axe. On réserve donc les deux côtés.
 */
export function buildingRectanglesOf(item: MapItem): OrientedRectangle[] | null {
  if (item.t === CITY_BLOCK_TYPE) return [blockRectangleOf(item)];
  const local =
    item.t === 'maison'
      ? (item.v || 0) >= HOUSE_ANNEX_VARIANT
        ? [HOUSE_BODY, HOUSE_ANNEX]
        : [HOUSE_BODY]
      : BUILDING_RECTANGLES[item.t];
  if (!local) return null;
  const scale = item.s || 1,
    directionX = Math.cos(item.r || 0),
    directionY = Math.sin(item.r || 0);
  return local.flatMap(withMirroredTwin).map((rectangle) => ({
    x: item.x + (rectangle.x * directionX - rectangle.y * directionY) * scale,
    y: item.y + (rectangle.x * directionY + rectangle.y * directionX) * scale,
    directionX,
    directionY,
    halfWidth: rectangle.halfWidth * scale,
    halfHeight: rectangle.halfHeight * scale,
  }));
}

/** Le rectangle qui entoure un îlot. */
function blockRectangleOf(item: MapItem): OrientedRectangle {
  const { center, direction, length, width } = orientedBoxOf(rotatePolygon(blockOutlineOf(item), item.r || 0)),
    scale = item.s || 1;
  return {
    x: item.x + center[0] * scale,
    y: item.y + center[1] * scale,
    directionX: direction[0],
    directionY: direction[1],
    halfWidth: (length / 2) * scale,
    halfHeight: (width / 2) * scale,
  };
}

/** Demi-longueur et demi-profondeur du corps d'un bâtiment (son premier rectangle), dans son repère. */
export function buildingBodyOf(type: string): { halfWidth: number; halfHeight: number } | null {
  return type === 'maison' ? HOUSE_BODY : (BUILDING_RECTANGLES[type]?.[0] ?? null);
}

/** Demi-largeur d'un rectangle vue le long d'un axe (vecteur unité). */
function halfExtentAlong(rectangle: OrientedRectangle, axisX: number, axisY: number): number {
  const along = Math.abs(rectangle.directionX * axisX + rectangle.directionY * axisY),
    across = Math.abs(-rectangle.directionY * axisX + rectangle.directionX * axisY);
  return rectangle.halfWidth * along + rectangle.halfHeight * across;
}

/** Deux rectangles tournés sont-ils à moins de `gap` l'un de l'autre ? (test des axes séparateurs) */
export function rectanglesTouch(first: OrientedRectangle, second: OrientedRectangle, gap: number): boolean {
  const dx = second.x - first.x,
    dy = second.y - first.y;
  for (const [axisX, axisY] of [
    [first.directionX, first.directionY],
    [-first.directionY, first.directionX],
    [second.directionX, second.directionY],
    [-second.directionY, second.directionX],
  ]) {
    const distance = Math.abs(dx * axisX + dy * axisY);
    if (distance > halfExtentAlong(first, axisX, axisY) + halfExtentAlong(second, axisX, axisY) + gap) return false;
  }
  return true;
}

/** Distance d'un point à un rectangle tourné (0 à l'intérieur). */
export function distanceToRectangle(rectangle: OrientedRectangle, x: number, y: number): number {
  const dx = x - rectangle.x,
    dy = y - rectangle.y,
    along = Math.abs(dx * rectangle.directionX + dy * rectangle.directionY) - rectangle.halfWidth,
    across = Math.abs(-dx * rectangle.directionY + dy * rectangle.directionX) - rectangle.halfHeight;
  return Math.hypot(Math.max(0, along), Math.max(0, across));
}

/** Points répartis sur le bord d'un rectangle (coins, et tous les `spacing` le long des côtés). */
function pointsOnEdge(rectangle: OrientedRectangle, spacing: number): number[][] {
  const points: number[][] = [];
  const at = (u: number, v: number) => [
    rectangle.x + u * rectangle.directionX - v * rectangle.directionY,
    rectangle.y + u * rectangle.directionY + v * rectangle.directionX,
  ];
  const stepsAlong = Math.max(1, Math.ceil((2 * rectangle.halfWidth) / spacing)),
    stepsAcross = Math.max(1, Math.ceil((2 * rectangle.halfHeight) / spacing));
  for (let i = 0; i <= stepsAlong; i++) {
    const u = -rectangle.halfWidth + (2 * rectangle.halfWidth * i) / stepsAlong;
    points.push(at(u, -rectangle.halfHeight), at(u, rectangle.halfHeight));
  }
  for (let i = 1; i < stepsAcross; i++) {
    const v = -rectangle.halfHeight + (2 * rectangle.halfHeight * i) / stepsAcross;
    points.push(at(-rectangle.halfWidth, v), at(rectangle.halfWidth, v));
  }
  return points;
}

/** Écart entre deux points du bord testés contre les rues : plus petit qu'une ruelle, aucune ne passe entre eux. */
const EDGE_POINT_SPACING = 4;

/** Un des rectangles mord-il sur un tracé (rue, rempart, quai…), écart compris ? */
export function rectanglesTouchPaths(
  rectangles: OrientedRectangle[],
  paths: MapPath[],
  halfWidthOf: (path: MapPath) => number,
  gap: number,
): boolean {
  return rectangles.some((rectangle) => {
    const edge = pointsOnEdge(rectangle, EDGE_POINT_SPACING);
    return paths.some((path) => {
      const limit = halfWidthOf(path) + gap;
      if (distToPolyline(rectangle.x, rectangle.y, path.pts) > limit + rectangle.halfWidth + rectangle.halfHeight)
        return false;
      return edge.some(([x, y]) => distToPolyline(x, y, path.pts) < limit);
    });
  });
}
