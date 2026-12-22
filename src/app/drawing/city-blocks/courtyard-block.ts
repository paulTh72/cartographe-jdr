/**
 * courtyard-block
 * Îlot « à cour » : une couronne de maisons mitoyennes autour d'un jardin ou d'une cour. Un îlot trop étroit, ou avec un
 * angle rentrant, n'a pas de place pour une cour : il est fait de toits serrés.
 */
import { insetPolygon, inwardNormals, isConvex, orientedBoxOf, polygonArea } from '../../core/utils/polygon.util.js';
import type { Point } from '../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { BlockPen } from './block-pen.js';
import { drawRoofBlock } from './roof-block.js';

/** Largeur d'îlot et surface de cour à partir desquelles il y a une cour. */
const COURTYARD_MIN_WIDTH = 6.3;
const COURTYARD_MIN_AREA = 2.5;
/** Profondeur des maisons, et sa limite en part de la largeur de l'îlot. */
const HOUSE_DEPTH = 2.7;
const HOUSE_DEPTH_SHARE = 0.34;
/** Largeur d'une maison, et celle sous laquelle la dernière du côté est réunie à sa voisine. */
const HOUSE_WIDTH = [1.9, 3.1];
const NARROWEST_HOUSE = 1.4;
/** Un côté plus court n'a pas de maison à lui. */
const SHORTEST_SIDE = 1.2;
/** Angle rentrant encore accepté : le contour est tracé à la main. */
const CONVEX_TOLERANCE = 0.3;
/** Part des cours plantées d'un jardin, et leurs couleurs. */
const GARDEN_CHANCE = 0.7;
const GARDEN_COLOR = '#a3bb74';
const YARD_COLOR = '#e6d6b0';
/** Lignes de plantation, et place des arbres le long de la cour. */
const PLANTING_LINES = 5;
const TREE_POSITIONS = [-0.25, 0.22];
const TREES_MIN_AREA = 6;
const LARGEST_TREE = 0.85;

/** Un côté de l'îlot : `at(le long, vers la cour)`, sa longueur, et si son versant intérieur est à l'ombre. */
interface BlockSide {
  at: (along: number, inward: number) => Point;
  length: number;
  isInnerSlopeShaded: boolean;
}

/** Dessine un îlot de maisons autour d'une cour. */
export function drawCourtyardBlock(pen: BlockPen, outline: Point[]) {
  const { width } = orientedBoxOf(outline),
    depth = Math.min(HOUSE_DEPTH, width * HOUSE_DEPTH_SHARE),
    yard = insetPolygon(outline, depth) as Point[];
  if (
    width < COURTYARD_MIN_WIDTH ||
    yard.length < 3 ||
    polygonArea(yard) < COURTYARD_MIN_AREA ||
    !isConvex(outline, CONVEX_TOLERANCE)
  ) {
    drawRoofBlock(pen, outline);
    return;
  }
  const blockColor = pen.pickRoofColor();
  pen.fillBlock(outline, blockColor);
  pen.clipTo(outline, () => {
    for (const side of sidesOf(outline)) drawHousesOfSide(pen, side, depth, blockColor);
  });
  pen.outline(insetPolygon(outline, depth / 2) as Point[], 0.3);
  drawYard(pen, yard);
  pen.outline(outline, 0.6);
}

/** Les côtés assez longs pour porter des maisons. */
function sidesOf(outline: Point[]): BlockSide[] {
  const normals = inwardNormals(outline);
  return outline
    .map(([startX, startY], i): BlockSide => {
      const [endX, endY] = outline[(i + 1) % outline.length],
        [normalX, normalY] = normals[i],
        length = Math.hypot(endX - startX, endY - startY) || 1,
        directionX = (endX - startX) / length,
        directionY = (endY - startY) / length;
      return {
        at: (along, inward) => [
          startX + directionX * along + normalX * inward,
          startY + directionY * along + normalY * inward,
        ],
        length,
        isInnerSlopeShaded: normalX + normalY > 0,
      };
    })
    .filter(({ length }) => length >= SHORTEST_SIDE);
}

/** Les maisons d'un côté, l'une contre l'autre ; celles des bouts sont coupées en biais dans les angles. */
function drawHousesOfSide(pen: BlockPen, side: BlockSide, depth: number, blockColor: string) {
  const { at, length } = side,
    cornerCut = Math.min(depth, length * 0.2);
  for (let start = 0; start < length; ) {
    let end = start + pen.random(HOUSE_WIDTH[0], HOUSE_WIDTH[1]);
    if (length - end < NARROWEST_HOUSE) end = length;
    const innerStart = start === 0 ? cornerCut : start,
      innerEnd = end === length ? end - cornerCut : end;
    pen.fillRoof([at(start, 0), at(end, 0), at(innerEnd, depth), at(innerStart, depth)], blockColor);
    drawShadedSlope(pen, side, start, end, depth);
    if (end < length) pen.line([at(end, 0), at(end, depth)], 0.32, 0.75, 1);
    start = end;
  }
}

/** Le versant à l'ombre d'une maison (vers la cour ou vers la rue), et ses tuiles. */
function drawShadedSlope(
  pen: BlockPen,
  { at, isInnerSlopeShaded }: BlockSide,
  start: number,
  end: number,
  depth: number,
) {
  const top = isInnerSlopeShaded ? depth / 2 : 0,
    bottom = top + depth / 2;
  pen.fill([at(start, top), at(end, top), at(end, bottom), at(start, bottom)], pen.shadeColor(0.8));
  for (let row = start + 0.4; row < end; row += pen.random(0.45, 0.8)) {
    if (pen.random() > (pen.isLineDrawing ? 0.8 : 0.4)) continue;
    const tileEnd = top + depth * pen.random(0.25, 0.48);
    pen.line([at(row, top + depth * 0.05), at(row + pen.random(-0.1, 0.1), tileEnd)], 0.2, 0.6, 1);
  }
}

/** La cour : jardin ou terre battue, lignes de plantation et arbres. */
function drawYard(pen: BlockPen, yard: Point[]) {
  const {
    direction: [directionX, directionY],
    center: [centerX, centerY],
    length,
    width,
  } = orientedBoxOf(yard);
  pen.fill(yard, pen.color(pen.random() < GARDEN_CHANCE ? GARDEN_COLOR : YARD_COLOR));
  pen.clipTo(yard, () => {
    for (let i = 0; i < PLANTING_LINES; i++) {
      const along = pen.random(-0.5, 0.5) * length,
        x = centerX + directionX * along,
        y = centerY + directionY * along;
      pen.segment(
        [x - directionY * width, y + directionX * width],
        [x + directionY * width, y - directionX * width],
        0.22,
        0.5,
      );
    }
  });
  if (polygonArea(yard) > TREES_MIN_AREA)
    for (const position of TREE_POSITIONS) {
      const along = position * length;
      drawYardTree(
        pen,
        centerX + directionX * along,
        centerY + directionY * along,
        Math.min(LARGEST_TREE, width * 0.22),
      );
    }
  pen.outline(yard, 0.42);
}

/** Petit arbre vu du dessus : ombre, feuillage à bosses, touche claire. */
function drawYardTree(pen: BlockPen, x: number, y: number, radius: number) {
  const bumps = 7,
    foliage = Array.from({ length: bumps }, (_, i): Point => {
      const angle = (i / bumps) * 2 * Math.PI,
        reach = radius * pen.random(0.85, 1.12);
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    });
  pen.dot([x + radius * 0.3, y + radius * 0.4], radius, pen.shadeColor(1));
  pen.shape(foliage, SETTLEMENT_COLORS.darkGreen, { outline: 0.25, steps: 4, shade: 0.9 });
  pen.dot([x - radius * 0.35, y - radius * 0.35], radius * 0.32, pen.light(0.35));
}
