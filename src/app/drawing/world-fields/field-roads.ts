/**
 * field-roads
 * Les routes et les chemins vus par les champs : où est la route la plus proche d'un point, et où elle croise le
 * bord d'une parcelle. Les morceaux de route sont rangés par bloc de décor, pour ne chercher que tout près.
 */

/** Un point, en unités de décor (un bloc = 16). */
export interface FieldPoint {
  x: number;
  y: number;
}

/** Une route telle qu'elle est dessinée, virages arrondis, en unités de décor. */
export interface FieldRoad {
  points: FieldPoint[];
  /** Largeur laissée libre entre les champs : la route et ses bas-côtés d'herbe. */
  gapWidth: number;
}

/** Les morceaux de route, rangés par bloc. */
export type RoadSegments = Map<string, [FieldPoint, FieldPoint][]>;

/** Côté d'un bloc de décor, en unités de décor. */
export const BLOCK_UNITS = 16;
/** Un morceau de route est rangé dans tous les blocs à moins de cette distance : la moitié du plus long bord de parcelle. */
const SEARCH_DISTANCE = 16;
/** Un croisement trop près d'un coin (en part du bord) ne compte pas : il laisserait un éclat de champ. */
const CORNER_SHARE = 0.08;

const blockOf = (position: number) => Math.floor(position / BLOCK_UNITS);

/** Range les morceaux de toutes les routes par bloc. */
export function indexRoadSegments(roads: FieldRoad[]): RoadSegments {
  const segments: RoadSegments = new Map();
  for (const { points } of roads)
    for (let i = 1; i < points.length; i++) {
      const start = points[i - 1],
        end = points[i],
        lastX = blockOf(Math.max(start.x, end.x) + SEARCH_DISTANCE),
        lastY = blockOf(Math.max(start.y, end.y) + SEARCH_DISTANCE);
      for (let blockY = blockOf(Math.min(start.y, end.y) - SEARCH_DISTANCE); blockY <= lastY; blockY++)
        for (let blockX = blockOf(Math.min(start.x, end.x) - SEARCH_DISTANCE); blockX <= lastX; blockX++) {
          const key = `${blockX},${blockY}`,
            blockSegments = segments.get(key);
          if (blockSegments) blockSegments.push([start, end]);
          else segments.set(key, [[start, end]]);
        }
    }
  return segments;
}

const segmentsNear = (segments: RoadSegments, { x, y }: FieldPoint) =>
  segments.get(`${blockOf(x)},${blockOf(y)}`) ?? [];

/** Le point de route le plus proche, s'il est à moins de `maxDistance` (16 au plus). */
export function nearestRoadPoint(segments: RoadSegments, point: FieldPoint, maxDistance: number): FieldPoint | null {
  let nearest: FieldPoint | null = null,
    nearestDistance = maxDistance;
  for (const [start, end] of segmentsNear(segments, point)) {
    const alongX = end.x - start.x,
      alongY = end.y - start.y,
      squaredLength = alongX * alongX + alongY * alongY || 1,
      share = ((point.x - start.x) * alongX + (point.y - start.y) * alongY) / squaredLength,
      clampedShare = Math.max(0, Math.min(1, share)),
      candidate = { x: start.x + alongX * clampedShare, y: start.y + alongY * clampedShare },
      distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance >= nearestDistance) continue;
    nearestDistance = distance;
    nearest = candidate;
  }
  return nearest;
}

/** Le point où une route croise le bord d'une parcelle, loin de ses deux coins. */
export function findRoadCrossing(segments: RoadSegments, from: FieldPoint, to: FieldPoint): FieldPoint | null {
  const edgeX = to.x - from.x,
    edgeY = to.y - from.y,
    middle = { x: from.x + edgeX / 2, y: from.y + edgeY / 2 };
  for (const [start, end] of segmentsNear(segments, middle)) {
    const roadX = end.x - start.x,
      roadY = end.y - start.y,
      determinant = edgeX * roadY - edgeY * roadX;
    if (determinant === 0) continue; // route parallèle au bord
    const offsetX = start.x - from.x,
      offsetY = start.y - from.y,
      edgeShare = (offsetX * roadY - offsetY * roadX) / determinant,
      roadShare = (offsetX * edgeY - offsetY * edgeX) / determinant;
    if (edgeShare < CORNER_SHARE || edgeShare > 1 - CORNER_SHARE || roadShare < 0 || roadShare > 1) continue;
    return { x: from.x + edgeX * edgeShare, y: from.y + edgeY * edgeShare };
  }
  return null;
}
