/**
 * block-cutting
 * Îlots d'une ville, étape 2 : couper le sol libre en îlots. Chaque morceau entre les rues est coupé en deux par une
 * ruelle, en travers de sa longueur, puis chaque moitié à son tour, jusqu'à la taille d'un îlot.
 */
import { type OrientedBox, smallestBox } from '../../../../core/utils/polygon.util.js';
import { type BlockGround, cellCenter, GROUND_STEP } from './block-ground.js';

/** Un morceau de sol : ses cases. */
export type GroundPiece = number[];

/** Largeur d'une ruelle entre deux îlots, et d'une ruelle plus passante qui coupe un grand morceau. */
const ALLEY_WIDTH = 4;
const WIDE_ALLEY_WIDTH = 6.5;
/** Un morceau plus grand que tant d'îlots est coupé par une ruelle large. */
const WIDE_ALLEY_ABOVE_BLOCKS = 10;
/** Taille d'un îlot fini, en part de la taille voulue : tirée entre ces deux bornes. */
const FINISHED_SIZE = [0.75, 1.65];
/** Un îlot fini n'est pas plus long que tant de fois sa largeur… */
const LONGEST_SHAPE = 3.2;
/** … et remplit au moins cette part de son rectangle : sinon il a un angle rentrant, et on le coupe encore. */
const LEAST_BOX_SHARE = 0.62;
/** Place de la ruelle autour du milieu (part de la longueur), et son biais (radians). */
const CUT_SHIFT = 0.28;
const CUT_LEAN = 0.24;
/** Surface sous laquelle un reste de terrain n'est pas bâti, et largeur minimale d'un îlot, en unités de dessin. */
const SMALLEST_AREA = 95;
const SMALLEST_WIDTH = 7;
/** Directions essayées pour la longueur d'un morceau, sur un quart de tour. */
const DIRECTIONS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * (Math.PI / 2);
  return [Math.cos(angle), Math.sin(angle)];
});

const CELL_AREA = GROUND_STEP * GROUND_STEP;

/** Coupe le sol libre en îlots d'environ `blockArea` (unités de dessin au carré). */
export function cutIntoBlocks(ground: BlockGround, blockArea: number, rand: () => number): GroundPiece[] {
  const waiting = splitConnected(
      ground,
      Array.from(ground.free.keys()).filter((cell) => ground.free[cell]),
    ),
    blocks: GroundPiece[] = [];
  while (waiting.length) {
    const piece = waiting.pop(),
      box = boxOf(ground, piece),
      area = piece.length * CELL_AREA;
    if (area < SMALLEST_AREA || box.width < SMALLEST_WIDTH) continue;
    if (isFinished(box, area, blockArea * (FINISHED_SIZE[0] + rand() * (FINISHED_SIZE[1] - FINISHED_SIZE[0]))))
      blocks.push(piece);
    else waiting.push(...cutPiece(ground, piece, box, area > blockArea * WIDE_ALLEY_ABOVE_BLOCKS, rand));
  }
  return blocks;
}

/** Ce morceau est-il un îlot : assez petit, pas trop long et sans grand angle rentrant ? */
function isFinished({ length, width }: OrientedBox, area: number, wantedArea: number): boolean {
  if (area < 2 * SMALLEST_AREA) return true;
  return area < wantedArea && length < width * LONGEST_SHAPE && area > length * width * LEAST_BOX_SHARE;
}

/** Le plus petit rectangle autour d'un morceau, bord des cases compris. */
function boxOf(ground: BlockGround, piece: GroundPiece): OrientedBox {
  const box = smallestBox(
    piece.map((cell) => cellCenter(ground, cell)),
    DIRECTIONS,
  );
  return { ...box, length: box.length + GROUND_STEP, width: box.width + GROUND_STEP };
}

/** Ouvre une ruelle en travers d'un morceau, et rend les morceaux qui restent. */
function cutPiece(
  ground: BlockGround,
  piece: GroundPiece,
  { direction, center, length }: OrientedBox,
  isWide: boolean,
  rand: () => number,
): GroundPiece[] {
  const shift = (rand() - 0.5) * CUT_SHIFT * length,
    lean = (rand() - 0.5) * CUT_LEAN,
    acrossX = direction[0] * Math.cos(lean) - direction[1] * Math.sin(lean),
    acrossY = direction[0] * Math.sin(lean) + direction[1] * Math.cos(lean),
    alleyX = center[0] + direction[0] * shift,
    alleyY = center[1] + direction[1] * shift,
    halfAlley = (isWide ? WIDE_ALLEY_WIDTH : ALLEY_WIDTH) / 2,
    before: GroundPiece = [],
    after: GroundPiece = [];
  for (const cell of piece) {
    const [x, y] = cellCenter(ground, cell),
      distance = (x - alleyX) * acrossX + (y - alleyY) * acrossY;
    if (distance < -halfAlley) before.push(cell);
    else if (distance > halfAlley) after.push(cell);
  }
  return [...splitConnected(ground, before), ...splitConnected(ground, after)];
}

/** Sépare des cases en morceaux d'un seul tenant. */
function splitConnected({ columns }: BlockGround, cells: number[]): GroundPiece[] {
  const remaining = new Set(cells),
    pieces: GroundPiece[] = [];
  for (const first of cells) {
    if (!remaining.delete(first)) continue;
    const piece = [first];
    // la liste s'allonge pendant qu'on la parcourt : chaque case ajoutée est visitée à son tour
    for (const cell of piece) {
      const column = cell % columns,
        neighbors = [cell - columns, cell + columns];
      if (column > 0) neighbors.push(cell - 1);
      if (column < columns - 1) neighbors.push(cell + 1);
      for (const neighbor of neighbors) if (remaining.delete(neighbor)) piece.push(neighbor);
    }
    pieces.push(piece);
  }
  return pieces;
}
