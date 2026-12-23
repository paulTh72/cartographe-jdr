/**
 * quay
 * Le quai d'un port vu de trois quarts, en pierre ou en pieux de bois, son bord mouillé, et la jetée du navire avec
 * ses bittes et ses cordages.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import { drawGroundShadow, drawRipple } from '../../settlements/buildings/ground.js';
import { drawDeck } from '../../settlements/buildings/stilts.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { boxFaces, type BoxFaces, DEPTH_SLOPE } from '../../settlements/tools/shapes.js';
import { drawMasonry, surfaceBetween } from '../../settlements/tools/textures.js';
import type { PortLook } from '../port-looks.js';
import { circleAround } from './outlines.js';

/** Un quai : son coin avant gauche au ras de l'eau, et ses dimensions. */
export interface QuaySize {
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
}

const { wood, darkWood, hutWall, darkGreen } = SETTLEMENT_COLORS;
/** Rangées de pierres d'un mur, et longueur d'une pierre. */
const WALL_ROWS = 3;
const FRONT_STONE_LENGTH = 6;
const SIDE_STONE_LENGTH = 5;
/** Dallage : rangées, longueur d'une dalle et part des joints tracés. */
const PAVING_ROWS = 5;
const SLAB_LENGTH = 7;
const SLAB_JOINT_SHARE = 0.7;
/** Épaisseur de la margelle claire au bord du quai. */
const COPING_HEIGHT = 1.8;
/** Quai de bois : écart entre deux pieux, et largeur d'une planche. */
const PILE_SPACING = 3;
const PLANK_WIDTH = 2.6;
/** Une algue et une crête d'écume tous les tant d'unités de quai. */
const WEED_SPACING = 2.2;
const FOAM_SPACING = 6;
const RIPPLE_COUNT = 5;
const JETTY_LEGS = 6;

/** Dessine le quai ; `isWet` : son pied est dans l'eau (écume, algues), sinon il porte une ombre au sol. */
export function drawPortQuay(pen: SettlementPen, look: PortLook, size: QuaySize, isWet: boolean) {
  const { x, y, width, height, depth } = size,
    faces = boxFaces(x, y, width, height, depth);
  if (!isWet) drawGroundShadow(pen, x + (width + depth) / 2, y - 3, (width + depth) * 0.6, 9);
  if (look.isTimberQuay) drawTimberQuay(pen, size, faces);
  else drawStoneQuay(pen, look.quay, size, faces);
  if (!isWet) return;
  if (!look.isTimberQuay) drawWeeds(pen, size);
  for (let i = 0; i < width / FOAM_SPACING; i++) {
    const crest = pointsAround([x + pen.random(0, width), y + pen.random(0.4, 1.6)], '-3,0.3 -1,-0.3 1,0.2 3,-0.1');
    pen.taperedLine(crest, 0.8, pen.style.foam, 0.15, 3);
  }
  for (let i = 0; i < RIPPLE_COUNT; i++) drawRipple(pen, x + pen.random(4, width), y + pen.random(2.5, 5), 0.5);
}

/** Murs appareillés, dessus dallé, margelle et anneaux d'amarrage. */
function drawStoneQuay(pen: SettlementPen, hexColor: string, size: QuaySize, { front, side, top }: BoxFaces) {
  const { x, y, width, height, depth } = size;
  const drawCourses = (face: Point[], length: number) =>
    drawMasonry(pen, surfaceBetween(face[1], face[2], face[3], face[0]), WALL_ROWS, length, 0.8);
  pen.outlinedFace(side, hexColor, 1, {
    dark: 0.55,
    shade: 0.25,
    drawTexture: () => drawCourses(side, depth / SIDE_STONE_LENGTH),
  });
  pen.outlinedFace(front, hexColor, 1.1, {
    dark: 0.12,
    shade: 0.5,
    drawTexture: () => drawCourses(front, width / FRONT_STONE_LENGTH),
  });
  pen.face(top, hexColor, { shade: 0.25, drawTexture: () => drawPaving(pen, top, width) });
  drawCoping(pen, front[1], front[2], 0.45);
  drawCoping(pen, side[1], side[2], 0.2);
  pen.outline(top, 1.05);
  for (let i = 1; i < 4; i++) {
    const ringX = x + (width * i) / 4 + pen.random(-2, 2);
    pen.line(smoothCurve(pointsAround([ringX, y - height * 0.45], '0,-1 1,0 0,1.2 -1,0 0,-1'), 3), 0.55, 0.9, 1);
  }
}

/** Rangées de dalles, aux joints décalés. */
function drawPaving(pen: SettlementPen, top: Point[], width: number) {
  const at = surfaceBetween(top[1], top[2], top[3], top[0]),
    slabs = width / SLAB_LENGTH;
  for (let row = 0; row < PAVING_ROWS; row++) {
    const v = row / PAVING_ROWS;
    if (row) pen.line([at(0.01, v), at(0.5, v + 0.01), at(0.99, v)], 0.4, 0.45, 2);
    for (let i = 0; i < slabs; i++) {
      const u = (i + (row % 2) / 2) / slabs;
      if (pen.random() < SLAB_JOINT_SHARE && u > 0 && u < 1)
        pen.segment(at(u, v), at(u, v + 1 / PAVING_ROWS), 0.4, 0.45);
    }
  }
}

/** Margelle claire le long d'une arête du quai. */
function drawCoping(pen: SettlementPen, from: Point, to: Point, lightness: number) {
  const lower = ([x, y]: Point): Point => [x, y + COPING_HEIGHT];
  pen.fill([from, to, lower(to), lower(from)], pen.light(lightness));
  pen.segment(lower(from), lower(to), 0.6, 0.8);
}

/** Algues au ras de l'eau. */
function drawWeeds(pen: SettlementPen, { x, y, width }: QuaySize) {
  for (let i = 0; i < width / WEED_SPACING; i++) {
    const rootX = x + pen.random(1, width - 1),
      length = pen.random(0.6, 2.2),
      weed: Point[] = [
        [rootX, y],
        [rootX + 0.2, y - length / 2],
        [rootX + pen.random(-0.4, 0.4), y - length],
      ];
    pen.taperedLine(weed, 0.8, pen.color(darkGreen), 0.3, 2);
  }
}

/** Pieux serrés, plancher et moise en travers. */
function drawTimberQuay(pen: SettlementPen, size: QuaySize, { front, side, top }: BoxFaces) {
  const { x, y, width, height, depth } = size,
    at = surfaceBetween(top[1], top[2], top[3], top[0]);
  pen.face(side, wood, { dark: 0.5 });
  pen.face(front, wood, { shade: 0.5 });
  for (let reach = 0; reach <= depth; reach += PILE_SPACING) {
    const pileX = x + width + reach,
      pileY = y - reach * DEPTH_SLOPE;
    pen.post([pileX, pileY + pen.random(0.3, 1.6)], [pileX, pileY - height - pen.random(0, 0.9)], 2.6, 1.5, darkWood);
  }
  pen.face(top, hutWall, { shade: 0.3 });
  for (let u = PLANK_WIDTH / width; u < 1; u += PLANK_WIDTH / width) pen.segment(at(u, 0), at(u, 1), 0.42, 0.55);
  pen.outline(top, 1);
  for (let pileX = x; pileX <= x + width; pileX += PILE_SPACING) {
    const topX = pileX + pen.random(-0.2, 0.2);
    pen.post([pileX, y + pen.random(0.3, 1.8)], [topX, y - height - pen.random(-0.2, 1.2)], 2.9, 1.8, wood);
  }
  const waleY = y - height * 0.45;
  pen.line(
    [
      [x, waleY],
      [x + width / 2, waleY + 0.3],
      [x + width, waleY],
    ],
    1.3,
  );
}

/** Bitte d'amarrage. */
export function drawBollard(pen: SettlementPen, x: number, y: number) {
  const outline = '-1.1,0 -1,-3 -1.6,-3.6 -1,-4.4 1,-4.4 1.6,-3.6 1,-3 1.1,0';
  pen.outlinedFace(pointsAround([x, y], outline), darkWood, 0.7);
}

/** Cordage lové sur le quai. */
export function drawRopeCoil(pen: SettlementPen, x: number, y: number) {
  for (const radius of [2.6, 1.8, 1]) pen.line(circleAround([x, y], radius, radius * 0.45), 0.75, 0.9, 1);
}

/** Jetée de planches qui part du quai en (x, y) vers le navire, sur la droite. */
export function drawJetty(pen: SettlementPen, x: number, y: number, length: number) {
  drawDeck(pen, x, y, length, JETTY_LEGS);
  for (const share of [0.3, 0.95]) drawBollard(pen, x + length * share + 3, y - 0.6);
  drawRopeCoil(pen, x + length * 0.62 + 4, y - 2.4);
}
