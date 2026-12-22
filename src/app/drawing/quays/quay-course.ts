/**
 * quay-course
 * Le tracé d'un quai déroulé en bande : `along` mesure la distance depuis son départ, `across` l'écart à son milieu.
 * L'eau est à droite quand on suit le tracé (écart positif) : `services/quay-side.service.ts` met les quais dans ce sens.
 */
import { smoothPts } from '../paths.drawing.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Un point du tracé lissé : sa distance au départ et la direction du tracé (unité). */
interface CoursePoint {
  x: number;
  y: number;
  along: number;
  directionX: number;
  directionY: number;
}

export class QuayCourse {
  private readonly points: CoursePoint[] = [];
  readonly length: number;

  constructor(path: number[][]) {
    let along = 0;
    const smooth = smoothPts(path).filter(
      ([x, y], i, all) => i === 0 || Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) > 0.01,
    );
    smooth.forEach(([x, y], i) => {
      const before = smooth[Math.max(0, i - 1)],
        after = smooth[Math.min(smooth.length - 1, i + 1)],
        distance = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
      if (i) along += Math.hypot(x - before[0], y - before[1]);
      this.points.push({
        x,
        y,
        along,
        directionX: (after[0] - before[0]) / distance,
        directionY: (after[1] - before[1]) / distance,
      });
    });
    this.length = along;
  }

  /** Point de la carte à `along` du départ et à `across` du milieu ; au-delà des bouts, tout droit. */
  pointAt(along: number, across: number): Point {
    const next = this.indexAfter(along),
      start = this.points[next - 1],
      end = this.points[next],
      span = end.along - start.along,
      share = Math.min(1, Math.max(0, (along - start.along) / span)),
      blend = (from: number, to: number) => from + (to - from) * share,
      directionX = blend(start.directionX, end.directionX),
      directionY = blend(start.directionY, end.directionY),
      beyond = Math.min(0, along) + Math.max(0, along - this.length);
    return [
      blend(start.x, end.x) + directionX * beyond - directionY * across,
      blend(start.y, end.y) + directionY * beyond + directionX * across,
    ];
  }

  /** Indice (1 au moins) du premier point situé après cette distance. */
  private indexAfter(along: number): number {
    let low = 1,
      high = this.points.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.points[middle].along < along) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
