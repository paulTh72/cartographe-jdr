/**
 * city-ground-outlines
 * Contour lisse d'une zone de cases d'un plan de ville (eau, sable, terre battue…) :
 * 1. on suit le bord de la zone entre les centres des cases (méthode des « carrés qui marchent ») ;
 * 2. on relie les morceaux en boucles ;
 * 3. on lisse chaque boucle en escalier (moyenne avec les voisins, puis coins arrondis).
 * Le contour passe sur le bord des cases quand il est droit, et coupe les marches d'escalier ailleurs.
 * Hors de la carte, la zone continue comme la case du bord : une rive qui touche le cadre le traverse.
 */

/** Passes de lissage par moyenne avec les deux voisins : plus, des rives plus droites et plus molles. */
const AVERAGING_PASSES = 4;
/** Passes d'arrondi des coins (Chaikin) après la moyenne. */
const CORNER_ROUNDING_PASSES = 2;
/** Cases ajoutées autour de la carte, où la zone continue comme au bord, avant de la fermer. */
const OUTSIDE_MARGIN_IN_CELLS = 2;

/** Un point, en cases (0 : bord gauche ou haut de la carte). */
type OutlinePoint = [number, number];
/** Les côtés d'un carré de quatre centres de cases. */
type SquareSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * Côtés reliés dans un carré, selon ses coins dans la zone (haut gauche 8, haut droit 4, bas droit 2,
 * bas gauche 1). Deux coins opposés seuls sont reliés entre eux : l'eau passe d'une case à l'autre en diagonale.
 */
const SIDES_LINKED_BY_CORNERS: [SquareSide, SquareSide][][] = [
  [],
  [['bottom', 'left']],
  [['right', 'bottom']],
  [['left', 'right']],
  [['top', 'right']],
  [
    ['top', 'left'],
    ['bottom', 'right'],
  ],
  [['top', 'bottom']],
  [['top', 'left']],
  [['top', 'left']],
  [['top', 'bottom']],
  [
    ['top', 'right'],
    ['bottom', 'left'],
  ],
  [['top', 'right']],
  [['left', 'right']],
  [['right', 'bottom']],
  [['bottom', 'left']],
  [],
];

/** La case (x, y) est-elle dans la zone ? Juste hors de la carte, comme la case du bord ; plus loin, non. */
function isInRegion(cells: string[], width: number, height: number, codes: Set<string>, x: number, y: number) {
  const margin = OUTSIDE_MARGIN_IN_CELLS;
  if (x < -margin || y < -margin || x >= width + margin || y >= height + margin) return false;
  return codes.has(cells[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))]);
}

/** Milieu d'un côté du carré dont le coin haut gauche est le centre de la case (x, y), en demi-cases. */
function sideMiddle(side: SquareSide, x: number, y: number): OutlinePoint {
  if (side === 'top') return [2 * x + 2, 2 * y + 1];
  if (side === 'right') return [2 * x + 3, 2 * y + 2];
  if (side === 'bottom') return [2 * x + 2, 2 * y + 3];
  return [2 * x + 1, 2 * y + 2];
}

/** Les morceaux du bord de la zone, chacun entre deux milieux de côtés (en demi-cases). */
function findOutlineSegments(cells: string[], width: number, height: number, codes: Set<string>) {
  const segments: [OutlinePoint, OutlinePoint][] = [],
    margin = OUTSIDE_MARGIN_IN_CELLS + 1;
  for (let y = -margin; y < height + margin; y++)
    for (let x = -margin; x < width + margin; x++) {
      const corners =
        (isInRegion(cells, width, height, codes, x, y) ? 8 : 0) |
        (isInRegion(cells, width, height, codes, x + 1, y) ? 4 : 0) |
        (isInRegion(cells, width, height, codes, x + 1, y + 1) ? 2 : 0) |
        (isInRegion(cells, width, height, codes, x, y + 1) ? 1 : 0);
      for (const [from, to] of SIDES_LINKED_BY_CORNERS[corners])
        segments.push([sideMiddle(from, x, y), sideMiddle(to, x, y)]);
    }
  return segments;
}

/** Relie les morceaux en boucles fermées (chaque milieu de côté touche exactement deux morceaux). */
function joinSegmentsIntoLoops(segments: [OutlinePoint, OutlinePoint][]): OutlinePoint[][] {
  const key = (point: OutlinePoint) => point[0] + ',' + point[1];
  const neighbors = new Map<string, OutlinePoint[]>();
  for (const [from, to] of segments) {
    (neighbors.get(key(from)) ?? neighbors.set(key(from), []).get(key(from))!).push(to);
    (neighbors.get(key(to)) ?? neighbors.set(key(to), []).get(key(to))!).push(from);
  }
  const visited = new Set<string>(),
    loops: OutlinePoint[][] = [];
  for (const [from] of segments) {
    if (visited.has(key(from))) continue;
    const loop: OutlinePoint[] = [];
    let current: OutlinePoint | undefined = from;
    while (current && !visited.has(key(current))) {
      visited.add(key(current));
      loop.push([current[0] / 2, current[1] / 2]);
      current = neighbors.get(key(current))!.find((next) => !visited.has(key(next)));
    }
    loops.push(loop);
  }
  return loops;
}

/** Chaque point prend la moyenne de lui-même (compté deux fois) et de ses deux voisins : les marches s'effacent. */
function averageWithNeighbors(loop: OutlinePoint[]): OutlinePoint[] {
  return loop.map((point, i) => {
    const previous = loop[(i + loop.length - 1) % loop.length],
      next = loop[(i + 1) % loop.length];
    return [(previous[0] + 2 * point[0] + next[0]) / 4, (previous[1] + 2 * point[1] + next[1]) / 4];
  });
}

/** Coupe chaque coin au quart et aux trois quarts de ses côtés (méthode de Chaikin) : les angles s'arrondissent. */
function roundCorners(loop: OutlinePoint[]): OutlinePoint[] {
  const rounded: OutlinePoint[] = [];
  loop.forEach((point, i) => {
    const next = loop[(i + 1) % loop.length];
    rounded.push([0.75 * point[0] + 0.25 * next[0], 0.75 * point[1] + 0.25 * next[1]]);
    rounded.push([0.25 * point[0] + 0.75 * next[0], 0.25 * point[1] + 0.75 * next[1]]);
  });
  return rounded;
}

/** Les boucles lisses qui bordent les cases dont le terrain est dans `codes`, en cases. */
export function traceSmoothOutlines(cells: string[], width: number, height: number, codes: Set<string>) {
  return joinSegmentsIntoLoops(findOutlineSegments(cells, width, height, codes)).map((loop) => {
    let smooth = loop;
    for (let i = 0; i < AVERAGING_PASSES; i++) smooth = averageWithNeighbors(smooth);
    for (let i = 0; i < CORNER_ROUNDING_PASSES; i++) smooth = roundCorners(smooth);
    return smooth;
  });
}
