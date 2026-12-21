/**
 * beast-points
 * Les points des dessins de monstres terrestres : lecture d'une liste de points écrite en texte, courbes lissées
 * avec angles vifs, et petits calculs de géométrie sur des formes fermées.
 *
 * Repère commun : environ 124 × 98 unités, le sol à y = 30, la bête regarde à droite.
 */

/** Un point d'un dessin ; `isCorner` à vrai donne un angle vif, sinon la courbe passe en douceur. */
export type BeastPoint = [x: number, y: number, isCorner?: boolean];

/** Des points, ou leur écriture courte : `'24,-31 21.5,-40! 29,-32'` (le `!` marque un angle vif). */
export type PointList = string | BeastPoint[];

/** Points posés entre deux points de passage d'une ligne. */
export const LINE_STEPS = 10;
/** Points posés entre deux points de passage d'un contour fermé. */
export const OUTLINE_STEPS = 8;

/** Lit une liste de points, écrite en texte ou déjà en tableau. */
export function readPoints(list: PointList): BeastPoint[] {
  if (typeof list !== 'string') return list;
  return list.split(' ').map((written): BeastPoint => {
    const [x, y] = written.replace('!', '').split(',').map(Number);
    return [x, y, written.endsWith('!')];
  });
}

/** Nombre situé entre `from` et `to` : `amount` à 0 donne le premier, à 1 le second. */
export function interpolate(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Point situé entre deux autres. */
export function pointBetween(from: BeastPoint, to: BeastPoint, amount: number): BeastPoint {
  return [interpolate(from[0], to[0], amount), interpolate(from[1], to[1], amount)];
}

/** Passe en douceur de 0 (sous `low`) à 1 (au-dessus de `high`) ; `low` peut être le plus grand des deux. */
export function smoothRamp(low: number, high: number, amount: number): number {
  const t = Math.max(0, Math.min(1, (amount - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

function catmullRom(before: number, start: number, end: number, after: number, t: number): number {
  const linear = (end - before) * t,
    square = (2 * before - 5 * start + 4 * end - after) * t * t,
    cube = (3 * start - before - 3 * end + after) * t * t * t;
  return 0.5 * (2 * start + linear + square + cube);
}

/** Courbe lisse qui passe par tous les points, et qui casse aux angles vifs. */
export function smoothPoints(points: BeastPoint[], steps = LINE_STEPS, isClosed = false): BeastPoint[] {
  const count = points.length,
    curve: BeastPoint[] = [],
    pointAt = (i: number) => (isClosed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  for (let i = 0; i < (isClosed ? count : count - 1); i++) {
    const start = pointAt(i),
      end = pointAt(i + 1),
      before = start[2] ? start : pointAt(i - 1),
      after = end[2] ? end : pointAt(i + 2);
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      curve.push([
        catmullRom(before[0], start[0], end[0], after[0], t),
        catmullRom(before[1], start[1], end[1], after[1], t),
      ]);
    }
  }
  if (!isClosed) curve.push([points[count - 1][0], points[count - 1][1]]);
  return curve;
}

/** Vrai si le contour fermé tourne dans le sens des aiguilles d'une montre, vu à l'écran. */
export function isClockwise(outline: BeastPoint[]): boolean {
  let doubleArea = 0;
  outline.forEach(([x, y], i) => {
    const next = outline[(i + 1) % outline.length];
    doubleArea += x * next[1] - next[0] * y;
  });
  return doubleArea > 0;
}

/** Vrai si le point est à l'intérieur du contour fermé. */
export function isInside(outline: BeastPoint[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, previous = outline.length - 1; i < outline.length; previous = i++) {
    const [endX, endY] = outline[i],
      [startX, startY] = outline[previous];
    if (endY > y !== startY > y && x < ((startX - endX) * (y - endY)) / (startY - endY) + endX) inside = !inside;
  }
  return inside;
}

/** Distance du point au segment qui va de `start` à `end`. */
export function distanceToSegment(start: BeastPoint, end: BeastPoint, x: number, y: number): number {
  const dx = end[0] - start[0],
    dy = end[1] - start[1],
    along = ((x - start[0]) * dx + (y - start[1]) * dy) / (dx * dx + dy * dy || 1),
    t = Math.max(0, Math.min(1, along)),
    gapX = start[0] + dx * t - x,
    gapY = start[1] + dy * t - y;
  // `Math.hypot` est bien plus lent, et cette mesure est faite des centaines de milliers de fois par dessin.
  return Math.sqrt(gapX * gapX + gapY * gapY);
}

/** Distance du point au bord du contour fermé. */
export function distanceToOutline(outline: BeastPoint[], x: number, y: number): number {
  let nearest = Infinity;
  outline.forEach((end, i) => {
    const start = outline[(i + outline.length - 1) % outline.length];
    nearest = Math.min(nearest, distanceToSegment(start, end, x, y));
  });
  return nearest;
}

/** Points répartis sur une ellipse ; `ripple` écarte un point sur deux pour un bord ondulé. */
export function ellipsePoints(radiusX: number, radiusY: number, count: number, ripple = 0): BeastPoint[] {
  return Array.from({ length: count }, (_, i): BeastPoint => {
    const angle = (i / count) * Math.PI * 2,
      stretch = 1 + ripple * (i % 2);
    return [Math.cos(angle) * radiusX * stretch, Math.sin(angle) * radiusY * stretch];
  });
}
