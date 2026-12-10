/**
 * path-shape-geometry
 * Calculs sur les lignes pour le mode « Modifier la forme » : longueurs le long d'une ligne, point et direction
 * à une longueur donnée, courbe douce qui passe par les décalages des points de contrôle, et ligne pliée en douceur
 * autour d'un point qu'on déplace.
 */

/** Longueur parcourue depuis le début de la ligne jusqu'à chacun de ses points. */
export function arcLengthsOf(points: number[][]): number[] {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return lengths;
}

/** Index du segment de la ligne où se trouve la longueur `arcLength` (le segment va de l'index à l'index + 1). */
function segmentIndexAt(arcLengths: number[], arcLength: number): number {
  let low = 0,
    high = arcLengths.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (arcLengths[middle] <= arcLength) low = middle;
    else high = middle;
  }
  return low;
}

/** Point de la ligne à la longueur `arcLength` depuis son début. */
export function pointAtArcLength(points: number[][], arcLengths: number[], arcLength: number): number[] {
  if (points.length < 2) return points[0].slice();
  const index = segmentIndexAt(arcLengths, arcLength),
    segment = arcLengths[index + 1] - arcLengths[index],
    t = segment > 0 ? Math.min(1, Math.max(0, (arcLength - arcLengths[index]) / segment)) : 0,
    start = points[index],
    end = points[index + 1];
  return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
}

/** Direction de la ligne (angle en radians) à la longueur `arcLength` depuis son début. */
export function tangentAngleAt(points: number[][], arcLengths: number[], arcLength: number): number {
  if (points.length < 2) return 0;
  const index = segmentIndexAt(arcLengths, arcLength),
    before = points[Math.max(0, index - 1)],
    after = points[Math.min(points.length - 1, index + 2)];
  return Math.atan2(after[1] - before[1], after[0] - before[0]);
}

/** Point de la ligne le plus proche de (x, y) : sa longueur depuis le début, et sa distance à (x, y). */
export function nearestOnLine(points: number[][], arcLengths: number[], x: number, y: number) {
  let best = { arcLength: 0, distance: Infinity };
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1],
      dx = points[i][0] - start[0],
      dy = points[i][1] - start[1],
      squaredLength = dx * dx + dy * dy,
      t = squaredLength ? Math.max(0, Math.min(1, ((x - start[0]) * dx + (y - start[1]) * dy) / squaredLength)) : 0,
      distance = Math.hypot(x - start[0] - t * dx, y - start[1] - t * dy);
    if (distance < best.distance)
      best = { arcLength: arcLengths[i - 1] + t * (arcLengths[i] - arcLengths[i - 1]), distance };
  }
  return best;
}

/** Index du point de la ligne le plus proche de (x, y). */
export function nearestPointIndex(points: number[][], x: number, y: number): number {
  let bestIndex = 0;
  points.forEach((point, index) => {
    if (Math.hypot(point[0] - x, point[1] - y) < Math.hypot(points[bestIndex][0] - x, points[bestIndex][1] - y))
      bestIndex = index;
  });
  return bestIndex;
}

/**
 * Décalage à la position `position` (en nombre d'écarts entre points de contrôle, 0 au premier point) :
 * courbe de Catmull-Rom qui passe exactement par le décalage de chaque point de contrôle, sans angle.
 */
export function splineShiftAt(shifts: number[][], position: number): number[] {
  const last = shifts.length - 1,
    index = Math.max(0, Math.min(last - 1, Math.floor(position))),
    t = Math.max(0, Math.min(1, position - index)),
    before = shifts[Math.max(0, index - 1)],
    start = shifts[index],
    end = shifts[index + 1],
    after = shifts[Math.min(last, index + 2)],
    t2 = t * t,
    t3 = t2 * t;
  return [0, 1].map(
    (axis) =>
      0.5 *
      (2 * start[axis] +
        (end[axis] - before[axis]) * t +
        (2 * before[axis] - 5 * start[axis] + 4 * end[axis] - after[axis]) * t2 +
        (3 * start[axis] - before[axis] - 3 * end[axis] + after[axis]) * t3),
  );
}

/** Poids d'un point à `distance` d'un point qu'on déplace : 1 sur place, 0 au-delà de `reach`, sans cassure. */
export function smoothFalloff(distance: number, reach: number): number {
  if (distance <= 0) return 1;
  if (distance >= reach) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * distance) / reach));
}
