/**
 * block-outline
 * Îlots d'une ville, étape 3 : le contour d'un îlot, d'après ses cases. On suit le bord des cases, on gomme les marches
 * d'escalier, puis on ne garde que les vrais angles.
 */
import { distToSegment } from '../../../../core/utils/math.util.js';
import { polygonArea } from '../../../../core/utils/polygon.util.js';
import { type BlockGround, GROUND_STEP } from './block-ground.js';
import type { GroundPiece } from './block-cutting.js';

/** Un point plus près que cela de la ligne entre ses voisins n'est pas un angle. */
const CORNER_TOLERANCE = 2;
/** Cases d'écart permises entre la surface du contour et celle de l'îlot : au-delà, il entoure un bâtiment. */
const HOLE_TOLERANCE_CELLS = 2;

/** Le contour d'un îlot sur la carte, ou null s'il entoure quelque chose (un puits, une tour…). */
export function traceBlockOutline(ground: BlockGround, piece: GroundPiece): number[][] | null {
  const border = followBorder(ground, piece);
  if (polygonArea(border) > piece.length + HOLE_TOLERANCE_CELLS) return null;
  // le milieu de chaque bord de case : une ligne en biais devient droite au lieu de monter en escalier
  const smoothed = border.map(([x, y], i) => {
    const [nextX, nextY] = border[(i + 1) % border.length];
    return [ground.left + ((x + nextX) / 2) * GROUND_STEP, ground.top + ((y + nextY) / 2) * GROUND_STEP];
  });
  const corners = keepCorners(smoothed);
  return corners.length > 2 ? corners : null;
}

/** Le bord extérieur d'un îlot, d'un coin de case au suivant, en cases. */
function followBorder({ columns }: BlockGround, piece: GroundPiece): number[][] {
  const cells = new Set(piece),
    has = (column: number, row: number) => column >= 0 && column < columns && cells.has(row * columns + column),
    first = piece.reduce((smallest, cell) => Math.min(smallest, cell), Infinity),
    start = [first % columns, Math.floor(first / columns)],
    border: number[][] = [];
  // la première case est la plus haute : on part vers la droite, l'îlot à main droite
  let [x, y] = start,
    [dx, dy] = [1, 0];
  do {
    border.push([x, y]);
    x += dx;
    y += dy;
    const isCellAhead = (sideX: number, sideY: number) => has(x + (dx + sideX - 1) / 2, y + (dy + sideY - 1) / 2);
    const hasLeft = isCellAhead(dy, -dx),
      hasRight = isCellAhead(-dy, dx);
    // en diagonale, deux cases ne se touchent pas : on tourne à droite d'abord
    if (!hasRight) [dx, dy] = [-dy, dx];
    else if (hasLeft) [dx, dy] = [dy, -dx];
  } while (x !== start[0] || y !== start[1]);
  return border;
}

/** Ne garde que les angles d'une ligne fermée. */
function keepCorners(points: number[][]): number[][] {
  const farthestFrom = (origin: number[]) =>
    points.reduce(
      (best, [x, y], i) => {
        const distance = Math.hypot(x - origin[0], y - origin[1]);
        return distance > best.distance ? { index: i, distance } : best;
      },
      { index: 0, distance: -1 },
    ).index;
  // on part d'un vrai angle, le point le plus loin d'un autre, pour ne pas couper un côté en deux
  const start = farthestFrom(points[0]),
    ordered = [...points.slice(start), ...points.slice(0, start)],
    opposite = (farthestFrom(points[start]) - start + points.length) % points.length;
  return [...simplify(ordered.slice(0, opposite + 1)), ...simplify([...ordered.slice(opposite), ordered[0]])];
}

/** Les angles d'une ligne ouverte, sans son dernier point. */
function simplify(line: number[][]): number[][] {
  const first = line[0],
    last = line[line.length - 1];
  let farthest = 0,
    largestGap = 0;
  line.forEach(([x, y], i) => {
    const gap = distToSegment(x, y, first[0], first[1], last[0], last[1]);
    if (gap <= largestGap) return;
    largestGap = gap;
    farthest = i;
  });
  if (largestGap < CORNER_TOLERANCE) return [first];
  return [...simplify(line.slice(0, farthest + 1)), ...simplify(line.slice(farthest))];
}
