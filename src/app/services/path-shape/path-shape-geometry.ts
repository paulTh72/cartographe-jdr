/**
 * path-shape-geometry
 * Calculs sur les lignes pour le mode « Modifier la forme » : longueurs le long d'une ligne, point et direction
 * à une longueur donnée, courbe douce qui passe par les points de contrôle, et ligne pliée en douceur
 * entre des points qu'on déplace, sans qu'elle se replie sur elle-même.
 */

/** Un pli s'étale sur au moins ce nombre de fois le décalage : plus court, la ligne ferait un crochet ou une boucle. */
const BEND_LENGTH_PER_SHIFT = 3;

/**
 * Élan de la courbe en un point de contrôle, au plus ce nombre de fois l'écart avec son voisin le plus proche :
 * plus fort, la courbe dépasse un voisin tout proche et revient en boucle.
 */
const MAX_TANGENT_PER_GAP = 1.5;

/** Un point de la ligne dont on impose le décalage [dx, dy]. */
export interface HeldPoint {
  index: number;
  shift: number[];
}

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
 * Point à la position `position` (en nombre d'écarts entre points de contrôle, 0 au premier point) : courbe de
 * Catmull-Rom qui passe exactement par chaque point de contrôle, sans angle ni boucle entre deux points proches.
 */
export function splinePointAt(controls: number[][], position: number): number[] {
  const index = Math.max(0, Math.min(controls.length - 2, Math.floor(position))),
    t = Math.max(0, Math.min(1, position - index)),
    start = controls[index],
    end = controls[index + 1],
    startTangent = controlTangent(controls, index),
    endTangent = controlTangent(controls, index + 1),
    t2 = t * t,
    t3 = t2 * t;
  return [0, 1].map(
    (axis) =>
      (2 * t3 - 3 * t2 + 1) * start[axis] +
      (t3 - 2 * t2 + t) * startTangent[axis] +
      (3 * t2 - 2 * t3) * end[axis] +
      (t3 - t2) * endTangent[axis],
  );
}

/** Élan de la courbe au point de contrôle `index` : la moitié du trajet entre ses voisins, limité s'il en a un tout proche. */
function controlTangent(controls: number[][], index: number): number[] {
  const point = controls[index],
    before = controls[index - 1] || point,
    after = controls[index + 1] || point,
    gaps = [before, after]
      .filter((neighbor) => neighbor !== point)
      .map((neighbor) => Math.hypot(neighbor[0] - point[0], neighbor[1] - point[1])),
    tangent = [(after[0] - before[0]) / 2, (after[1] - before[1]) / 2],
    strength = Math.hypot(tangent[0], tangent[1]),
    limit = Math.min(1, (MAX_TANGENT_PER_GAP * Math.min(...gaps)) / (strength || 1));
  return [tangent[0] * limit, tangent[1] * limit];
}

/** Poids d'un point à `distance` d'un point qu'on déplace : 1 sur place, 0 au-delà de `reach`, sans cassure. */
function smoothFalloff(distance: number, reach: number): number {
  if (distance <= 0) return 1;
  if (distance >= reach) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * distance) / reach));
}

/**
 * Ligne pliée pour que chaque point de `holds` (dans l'ordre, les deux bouts compris) prenne son décalage. Entre deux
 * points tenus, chacun plie la ligne en douceur près de lui, sur `minimumReach` au moins ; s'il n'y a pas la place
 * pour les deux plis, tout le morceau est retendu entre ses deux nouveaux bouts.
 */
export function bendBetweenHolds(
  points: number[][],
  arcLengths: number[],
  holds: HeldPoint[],
  minimumReach: number,
): number[][] {
  const bent = points.map((point) => point.slice());
  for (let i = 1; i < holds.length; i++) {
    const start = holds[i - 1],
      end = holds[i],
      startReach = bendReach(start.shift, minimumReach),
      endReach = bendReach(end.shift, minimumReach),
      hasRoom = startReach + endReach <= arcLengths[end.index] - arcLengths[start.index];
    for (let index = start.index; index <= end.index; index++) {
      if (!hasRoom) {
        bent[index] = stretchedPoint(points, arcLengths, start, end, index);
        continue;
      }
      const startWeight = smoothFalloff(arcLengths[index] - arcLengths[start.index], startReach),
        endWeight = smoothFalloff(arcLengths[end.index] - arcLengths[index], endReach);
      bent[index] = [0, 1].map(
        (axis) => points[index][axis] + start.shift[axis] * startWeight + end.shift[axis] * endWeight,
      );
    }
  }
  return bent;
}

/** Longueur sur laquelle un point décalé de `shift` plie la ligne ; aucune s'il ne bouge pas. */
function bendReach(shift: number[], minimumReach: number): number {
  const distance = Math.hypot(shift[0], shift[1]);
  return distance > 0 ? Math.max(minimumReach, BEND_LENGTH_PER_SHIFT * distance) : 0;
}

/**
 * Le point `index` quand le morceau de ligne entre `start` et `end` est retendu entre leurs nouvelles positions :
 * il garde ses détours autour de la droite qui joint ses bouts, tournés avec elle, et réduits si elle raccourcit.
 */
function stretchedPoint(
  points: number[][],
  arcLengths: number[],
  start: HeldPoint,
  end: HeldPoint,
  index: number,
): number[] {
  const from = points[start.index],
    to = points[end.index],
    chord = [to[0] - from[0], to[1] - from[1]],
    newChord = [chord[0] + end.shift[0] - start.shift[0], chord[1] + end.shift[1] - start.shift[1]],
    length = arcLengths[end.index] - arcLengths[start.index],
    share = length > 0 ? (arcLengths[index] - arcLengths[start.index]) / length : 0,
    turn = Math.atan2(newChord[1], newChord[0]) - Math.atan2(chord[1], chord[0]),
    scale = Math.min(1, Math.hypot(newChord[0], newChord[1]) / (Math.hypot(chord[0], chord[1]) || 1)),
    detourX = (points[index][0] - from[0] - chord[0] * share) * scale,
    detourY = (points[index][1] - from[1] - chord[1] * share) * scale;
  return [
    from[0] + start.shift[0] + newChord[0] * share + detourX * Math.cos(turn) - detourY * Math.sin(turn),
    from[1] + start.shift[1] + newChord[1] * share + detourX * Math.sin(turn) + detourY * Math.cos(turn),
  ];
}
