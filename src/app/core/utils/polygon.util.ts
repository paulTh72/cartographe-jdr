/**
 * polygon.util
 * Géométrie des polygones fermés (listes de points [x, y], le dernier relié au premier).
 */

/** Rectangle tourné le plus petit autour d'un polygone : direction de sa longueur, longueur et largeur. */
export interface OrientedBox {
  direction: number[];
  length: number;
  width: number;
  /** Milieu du rectangle. */
  center: number[];
}

/** Aire signée : positive dans un sens de parcours, négative dans l'autre. */
function signedArea(polygon: number[][]): number {
  return (
    polygon.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = polygon[(i + 1) % polygon.length];
      return sum + x * nextY - nextX * y;
    }, 0) / 2
  );
}

/** Aire d'un polygone. */
export const polygonArea = (polygon: number[][]) => Math.abs(signedArea(polygon));

/** Centre de gravité d'un polygone. */
export function polygonCenter(polygon: number[][]): number[] {
  const area = signedArea(polygon);
  let sumX = 0,
    sumY = 0;
  polygon.forEach(([x, y], i) => {
    const [nextX, nextY] = polygon[(i + 1) % polygon.length],
      weight = x * nextY - nextX * y;
    sumX += (x + nextX) * weight;
    sumY += (y + nextY) * weight;
  });
  return area ? [sumX / (6 * area), sumY / (6 * area)] : polygon[0];
}

/** Direction (vecteur unité) qui va vers l'intérieur du polygone depuis chacun de ses côtés. */
export function inwardNormals(polygon: number[][]): number[][] {
  const turn = signedArea(polygon) > 0 ? 1 : -1;
  return polygon.map(([x, y], i) => {
    const [nextX, nextY] = polygon[(i + 1) % polygon.length],
      length = Math.hypot(nextX - x, nextY - y) || 1;
    return [(-(nextY - y) / length) * turn, ((nextX - x) / length) * turn];
  });
}

/** Le polygone n'a-t-il aucun angle rentrant (à `tolerance` près, en unités de dessin) ? */
export function isConvex(polygon: number[][], tolerance: number): boolean {
  const normals = inwardNormals(polygon);
  return polygon.every(([startX, startY], i) =>
    polygon.every(([x, y]) => (x - startX) * normals[i][0] + (y - startY) * normals[i][1] > -tolerance),
  );
}

/** La partie du polygone du côté de `normal`, à partir d'un point. */
function keepSide(polygon: number[][], [originX, originY]: number[], [normalX, normalY]: number[]): number[][] {
  const kept: number[][] = [],
    depthOf = ([x, y]: number[]) => (x - originX) * normalX + (y - originY) * normalY;
  polygon.forEach((point, i) => {
    const next = polygon[(i + 1) % polygon.length],
      depth = depthOf(point),
      nextDepth = depthOf(next);
    if (depth >= 0) kept.push(point);
    if (depth >= 0 === nextDepth >= 0) return;
    const share = depth / (depth - nextDepth);
    kept.push([point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share]);
  });
  return kept;
}

/** Polygone rétréci de `margin` de chaque côté (vide s'il n'en reste rien). */
export function insetPolygon(polygon: number[][], margin: number): number[][] {
  const normals = inwardNormals(polygon);
  return polygon.reduce((kept, [x, y], i) => {
    const [normalX, normalY] = normals[i];
    return kept.length ? keepSide(kept, [x + normalX * margin, y + normalY * margin], normals[i]) : kept;
  }, polygon);
}

/** Étendue de points le long d'une direction (vecteur unité) : du plus petit au plus grand. */
export function extentAlong(points: number[][], [directionX, directionY]: number[]): [number, number] {
  let smallest = Infinity,
    largest = -Infinity;
  for (const [x, y] of points) {
    const position = x * directionX + y * directionY;
    if (position < smallest) smallest = position;
    if (position > largest) largest = position;
  }
  return [smallest, largest];
}

/** Le rectangle tourné autour de points, dans l'une des directions données : celui qui a la plus petite aire. */
export function smallestBox(points: number[][], directions: number[][]): OrientedBox {
  let best: OrientedBox | null = null;
  for (const [x, y] of directions) {
    const along = extentAlong(points, [x, y]),
      across = extentAlong(points, [-y, x]),
      length = along[1] - along[0],
      width = across[1] - across[0];
    if (best && length * width >= best.length * best.width) continue;
    const middleAlong = (along[0] + along[1]) / 2,
      middleAcross = (across[0] + across[1]) / 2;
    best = {
      direction: length >= width ? [x, y] : [-y, x],
      length: Math.max(length, width),
      width: Math.min(length, width),
      center: [x * middleAlong - y * middleAcross, y * middleAlong + x * middleAcross],
    };
  }
  return best;
}

/** Le plus petit rectangle tourné autour d'un polygone, aligné sur un de ses côtés. */
export function orientedBoxOf(polygon: number[][]): OrientedBox {
  return smallestBox(polygon, inwardNormals(polygon));
}

/** Polygone tourné autour de l'origine (angle en radians). */
export function rotatePolygon(polygon: number[][], angle: number): number[][] {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  return polygon.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
}
