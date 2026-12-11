/**
 * wave-brush
 * Petits outils de dessin des grandes vagues : courbes lissées, traits effilés comme un coup de plume,
 * spirales et formes fermées.
 */
import { TAU } from '../../core/constants.js';

/** Un point du dessin d'une vague. */
export type Point = [number, number];

/** Courbe lisse (Catmull-Rom) qui passe par tous les points, avec `stepsPerSegment` points par segment. */
export function smoothCurve(points: Point[], stepsPerSegment = 12): Point[] {
  const curve: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const before = points[Math.max(0, i - 1)],
      start = points[i],
      end = points[i + 1],
      after = points[Math.min(points.length - 1, i + 2)];
    for (let step = 0; step < stepsPerSegment; step++) {
      const t = step / stepsPerSegment;
      curve.push([0, 1].map((axis) => catmullRom(before[axis], start[axis], end[axis], after[axis], t)) as Point);
    }
  }
  curve.push(points[points.length - 1]);
  return curve;
}

function catmullRom(before: number, start: number, end: number, after: number, t: number) {
  const t2 = t * t;
  return (
    0.5 *
    (2 * start +
      (end - before) * t +
      (2 * before - 5 * start + 4 * end - after) * t2 +
      (3 * start - before - 3 * end + after) * t2 * t)
  );
}

/** Trait plein dont la largeur varie le long de la courbe (`widthAt` reçoit 0 au début, 1 à la fin). */
export function taperedStroke(
  c: CanvasRenderingContext2D,
  points: Point[],
  widthAt: (t: number) => number,
  color: string,
  stepsPerSegment = 14,
) {
  const curve = smoothCurve(points, stepsPerSegment),
    left: Point[] = [],
    right: Point[] = [];
  for (let i = 0; i < curve.length; i++) {
    const previous = curve[Math.max(0, i - 1)],
      next = curve[Math.min(curve.length - 1, i + 1)],
      length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1,
      normalX = -(next[1] - previous[1]) / length,
      normalY = (next[0] - previous[0]) / length,
      halfWidth = widthAt(i / (curve.length - 1)) / 2;
    left.push([curve[i][0] + normalX * halfWidth, curve[i][1] + normalY * halfWidth]);
    right.push([curve[i][0] - normalX * halfWidth, curve[i][1] - normalY * halfWidth]);
  }
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of [...left, ...right.reverse()]) c.lineTo(x, y);
  c.closePath();
  c.fill();
}

/** Trait fin de largeur constante, le long d'une courbe lissée. */
export function thinLine(
  c: CanvasRenderingContext2D,
  points: Point[],
  lineWidth: number,
  color: string,
  stepsPerSegment = 12,
) {
  c.strokeStyle = color;
  c.lineWidth = lineWidth;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (const [x, y] of smoothCurve(points, stepsPerSegment)) c.lineTo(x, y);
  c.stroke();
}

/** Spirale qui part du bord (rayon `radius`) et se resserre vers le centre ; `direction` 1 tourne dans le sens des aiguilles d'une montre. */
export function spiralPoints(
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  turns: number,
  direction: 1 | -1,
  shrink = 0.85,
  count = 30,
): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      angle = startAngle + direction * t * turns * TAU,
      distance = radius * (1 - t * shrink);
    points.push([centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance]);
  }
  return points;
}

/** Trace (sans le remplir) le contour fermé et lissé qui passe par les points. */
export function traceClosedCurve(c: CanvasRenderingContext2D, points: Point[]) {
  c.beginPath();
  for (const [x, y] of smoothCurve(points, 10)) c.lineTo(x, y);
  c.closePath();
}

/** Remplit le contour fermé et lissé qui passe par les points. */
export function fillClosedCurve(c: CanvasRenderingContext2D, points: Point[], color: string) {
  traceClosedCurve(c, points);
  c.fillStyle = color;
  c.fill();
}
