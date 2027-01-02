/**
 * road-course
 * La ligne d'une route du monde : des points réguliers le long de la courbe que dessine `tracePolyline`,
 * avec la direction de son côté droit.
 */
import type { Point } from '../sea-waves/wave-brush.js';

/** Écart entre deux points le long de la courbe, en unités de carte. */
export const SAMPLE_STEP = 1;
/** Morceaux de chaque courbe : assez pour qu'un virage reste rond quand on agrandit la carte. */
const STEPS_PER_CURVE = 16;

/** Un point de la route, et la direction de son côté droit (vecteur unité). */
export interface RoadSample {
  x: number;
  y: number;
  normalX: number;
  normalY: number;
}

/** Des points réguliers le long de la route, ses deux bouts compris ; vide si tous ses points sont confondus. */
export function sampleRoad(points: number[][]): RoadSample[] {
  const curve = roadCurve(points),
    samples: RoadSample[] = [];
  let distanceToNext = 0,
    lastSample: RoadSample | null = null;
  for (let i = 1; i < curve.length; i++) {
    const [startX, startY] = curve[i - 1],
      dx = curve[i][0] - startX,
      dy = curve[i][1] - startY,
      length = Math.hypot(dx, dy);
    if (!length) continue;
    const sampleAt = (distance: number): RoadSample => ({
      x: startX + (dx * distance) / length,
      y: startY + (dy * distance) / length,
      normalX: -dy / length,
      normalY: dx / length,
    });
    for (; distanceToNext < length; distanceToNext += SAMPLE_STEP) samples.push(sampleAt(distanceToNext));
    distanceToNext -= length;
    lastSample = sampleAt(length);
  }
  if (lastSample) samples.push(lastSample);
  return samples;
}

/** La même courbe que `tracePolyline` : elle passe par le milieu de chaque segment, arrondie autour des points. */
function roadCurve(points: number[][]): Point[] {
  const curve: Point[] = [points[0] as Point];
  for (let i = 1; i < points.length - 1; i++) {
    const [startX, startY] = curve[curve.length - 1],
      [cornerX, cornerY] = points[i],
      endX = (cornerX + points[i + 1][0]) / 2,
      endY = (cornerY + points[i + 1][1]) / 2;
    for (let step = 1; step <= STEPS_PER_CURVE; step++) {
      const t = step / STEPS_PER_CURVE,
        startShare = (1 - t) * (1 - t),
        cornerShare = 2 * t * (1 - t),
        endShare = t * t;
      curve.push([
        startX * startShare + cornerX * cornerShare + endX * endShare,
        startY * startShare + cornerY * cornerShare + endY * endShare,
      ]);
    }
  }
  curve.push(points[points.length - 1] as Point);
  return curve;
}

/** Le point à cette distance d'un point de la route, sur le côté (à droite si elle est positive). */
export const pointBeside = ({ x, y, normalX, normalY }: RoadSample, distance: number): Point => [
  x + normalX * distance,
  y + normalY * distance,
];
