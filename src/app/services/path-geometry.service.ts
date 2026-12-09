/**
 * path-geometry.service
 * Géométrie des tracés, sans rien changer à la carte : suivre la courbe dessinée d'un tracé, la reprendre
 * à pas réguliers, la lisser, mesurer sa longueur. Sert au réglage de forme des tracés (path-sinuosity.service).
 */

/** Points pris sur chaque arc de la courbe dessinée, avant la reprise à pas réguliers. */
const POINTS_PER_CURVE_ARC = 8;
/** Limite le calcul de la ligne moyenne sur les très longs tracés. */
const MAX_SMOOTHING_PASSES = 800;

/**
 * Points de la courbe telle que le tracé est dessiné (voir tracePolyline) : un arc de parabole autour de chaque
 * point intérieur, d'un milieu de segment au suivant. Les largeurs suivent.
 */
export function followDrawnCurve(points: number[][], widths: number[] | null) {
  if (points.length < 3) return { points, widths };
  const curvePoints = [points[0]],
    curveWidths = widths ? [widths[0]] : null,
    middle = (a: number, b: number) => (a + b) / 2;
  for (let i = 1; i < points.length - 1; i++) {
    const start =
        i === 1 ? points[0] : [middle(points[i - 1][0], points[i][0]), middle(points[i - 1][1], points[i][1])],
      end = [middle(points[i][0], points[i + 1][0]), middle(points[i][1], points[i + 1][1])],
      startWidth = widths && (i === 1 ? widths[0] : middle(widths[i - 1], widths[i])),
      endWidth = widths && middle(widths[i], widths[i + 1]);
    for (let k = 1; k <= POINTS_PER_CURVE_ARC; k++) {
      const t = k / POINTS_PER_CURVE_ARC,
        u = 1 - t;
      curvePoints.push([
        u * u * start[0] + 2 * u * t * points[i][0] + t * t * end[0],
        u * u * start[1] + 2 * u * t * points[i][1] + t * t * end[1],
      ]);
      if (curveWidths) curveWidths.push(startWidth + (endWidth - startWidth) * t);
    }
  }
  curvePoints.push(points[points.length - 1]);
  if (curveWidths) curveWidths.push(widths[widths.length - 1]);
  return { points: curvePoints, widths: curveWidths };
}

/** Reprend le tracé avec des points espacés de `step`, en gardant ses deux bouts ; les largeurs suivent. */
export function resampleEvenly(points: number[][], widths: number[] | null, step: number) {
  const evenPoints = [points[0].slice()],
    evenWidths = widths ? [widths[0]] : null;
  let carried = 0;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1],
      end = points[i],
      segment = Math.hypot(end[0] - start[0], end[1] - start[1]);
    let along = step - carried;
    for (; along < segment; along += step) {
      const t = along / segment;
      evenPoints.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]);
      if (evenWidths) evenWidths.push(widths[i - 1] + (widths[i] - widths[i - 1]) * t);
    }
    carried = segment - (along - step);
  }
  evenPoints.push(points[points.length - 1].slice());
  if (evenWidths) evenWidths.push(widths[widths.length - 1]);
  return { points: evenPoints, widths: evenWidths };
}

/**
 * Ligne moyenne : le tracé lissé de nombreuses fois par la moyenne de chaque point avec ses voisins,
 * bouts fixes. `smoothingInPoints` est la portée du lissage, en nombre de points.
 */
export function smoothCenterLine(points: number[][], smoothingInPoints: number): number[][] {
  // chaque passe (¼, ½, ¼) étale comme une cloche de variance ½ : il en faut 2 × portée² pour cette portée
  const passes = Math.min(MAX_SMOOTHING_PASSES, Math.round(2 * smoothingInPoints * smoothingInPoints));
  let line = points.map((point) => point.slice());
  for (let pass = 0; pass < passes; pass++) {
    const next = line.map((point) => point.slice());
    for (let i = 1; i < line.length - 1; i++) {
      next[i][0] = (line[i - 1][0] + 2 * line[i][0] + line[i + 1][0]) / 4;
      next[i][1] = (line[i - 1][1] + 2 * line[i][1] + line[i + 1][1]) / 4;
    }
    line = next;
  }
  return line;
}

/** Direction perpendiculaire à la ligne moyenne au point `index` (longueur 1). */
export function normalAt(line: number[][], index: number): number[] {
  const before = line[Math.max(0, index - 1)],
    after = line[Math.min(line.length - 1, index + 1)],
    dx = after[0] - before[0],
    dy = after[1] - before[1],
    length = Math.hypot(dx, dy) || 1;
  return [-dy / length, dx / length];
}

/** Passage en douceur de 0 à 1 quand `t` va de 0 à 1. */
export function smoothStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** Longueur totale d'une ligne brisée. */
export function pathLength(points: number[][]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return length;
}
