/**
 * roof-block
 * Îlot « toits serrés » : des maisons mitoyennes, coupées par un faîte, avec des tuiles et quelques cheminées.
 */
import { orientedBoxOf } from '../../core/utils/polygon.util.js';
import type { Point } from '../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { BlockPen } from './block-pen.js';

/** Largeur d'une maison, de la plus étroite à la plus large. */
const HOUSE_WIDTH = [1.7, 2.9];
/** Écart du faîte au milieu de l'îlot, en part de sa largeur : les faîtes voisins ne s'alignent pas. */
const RIDGE_SHIFT = 0.13;
/** Écart entre deux rangs de tuiles. */
const TILE_SPACING = [0.32, 0.6];
/** Part des tuiles dessinées sur le versant à l'ombre et sur le versant éclairé, au trait et en couleur. */
const TILES_IN_LINE_DRAWING = { shaded: 0.88, lit: 0.22, alpha: 0.8 };
const TILES_IN_COLOR = { shaded: 0.6, lit: 0.3, alpha: 0.5 };
/** Part des maisons qui ont une cheminée, et sa demi-largeur. */
const CHIMNEY_CHANCE = 0.4;
const CHIMNEY_HALF_WIDTH = 0.24;
/** Les maisons débordent de l'îlot, qui les coupe à son contour : aucun coin ne reste vide. */
const LENGTH_OVERFLOW = 0.72;

/** Repère d'un îlot : un point à `along` le long du faîte et `across` vers le versant à l'ombre. */
type RoofFrame = (along: number, across: number) => Point;

/** Une maison de la rangée : ses deux bouts le long du faîte, la place du faîte et la profondeur de l'îlot. */
interface RowHouse {
  start: number;
  end: number;
  ridge: number;
  depth: number;
}

/** Dessine un îlot de toits serrés. */
export function drawRoofBlock(pen: BlockPen, outline: Point[]) {
  const {
      direction: [directionX, directionY],
      center: [centerX, centerY],
      length,
      width: depth,
    } = orientedBoxOf(outline),
    // la lumière vient d'en haut à gauche : le versant du bas ou de droite est à l'ombre
    shadedSide = directionX - directionY > 0 ? 1 : -1,
    blockColor = pen.pickRoofColor(),
    halfRow = length * LENGTH_OVERFLOW;
  const at: RoofFrame = (along, across) => [
    centerX + directionX * along - directionY * across * shadedSide,
    centerY + directionY * along + directionX * across * shadedSide,
  ];
  pen.fillBlock(outline, blockColor);
  pen.clipTo(outline, () => {
    for (let start = -halfRow; start < halfRow; ) {
      const end = start + pen.random(HOUSE_WIDTH[0], HOUSE_WIDTH[1]);
      drawRowHouse(pen, at, { start, end, ridge: pen.random(-RIDGE_SHIFT, RIDGE_SHIFT) * depth, depth }, blockColor);
      start = end;
    }
  });
  pen.outline(outline, 0.62);
}

/** Une maison : son toit, son versant à l'ombre, ses tuiles, son faîte, son mur mitoyen et parfois sa cheminée. */
function drawRowHouse(pen: BlockPen, at: RoofFrame, house: RowHouse, blockColor: string) {
  const { start, end, ridge, depth } = house;
  pen.fillRoof([at(start, -depth), at(end, -depth), at(end, depth), at(start, depth)], blockColor);
  pen.fill([at(start, ridge), at(end, ridge), at(end, depth), at(start, depth)], pen.shadeColor(0.85));
  drawTileRows(pen, at, house);
  pen.line([at(start, ridge), at((start + end) / 2, ridge + 0.05), at(end, ridge)], 0.45, 0.9, 3);
  pen.line([at(end, -depth), at(end + pen.random(-0.1, 0.1), 0), at(end, depth)], 0.4, 0.85, 3);
  if (pen.random() < CHIMNEY_CHANCE) drawChimney(pen, at((start + end) / 2, ridge - 0.45));
}

/** Rangs de tuiles, du faîte vers le bas : nombreux à l'ombre, rares du côté éclairé. */
function drawTileRows(pen: BlockPen, at: RoofFrame, { start, end, ridge, depth }: RowHouse) {
  const tiles = pen.isLineDrawing ? TILES_IN_LINE_DRAWING : TILES_IN_COLOR;
  for (let row = start + 0.3; row < end; row += pen.random(TILE_SPACING[0], TILE_SPACING[1])) {
    const bow = pen.random(-0.06, 0.06);
    if (pen.random() < tiles.shaded) {
      const top = ridge + depth * pen.random(0.03, 0.12),
        bottom = ridge + depth * pen.random(0.3, 0.6);
      pen.line([at(row, top), at(row + bow, (top + bottom) / 2), at(row, bottom)], 0.22, tiles.alpha, 3);
    }
    if (pen.random() < tiles.lit)
      pen.line([at(row, ridge - depth * 0.05), at(row + bow, ridge - depth * pen.random(0.15, 0.4))], 0.2, 0.4, 1);
  }
}

/** Cheminée vue du dessus, avec son ombre. */
function drawChimney(pen: BlockPen, [x, y]: Point) {
  const half = CHIMNEY_HALF_WIDTH,
    corners: Point[] = [
      [x - half, y - half],
      [x + half, y - half],
      [x + half, y + half],
      [x - half, y + half],
    ];
  pen.fill(
    corners.map(([cornerX, cornerY]): Point => [cornerX + half, cornerY + half * 1.2]),
    pen.shadeColor(1.5),
  );
  pen.fill(corners, pen.color(SETTLEMENT_COLORS.stone));
  pen.outline(corners, 0.22);
}
