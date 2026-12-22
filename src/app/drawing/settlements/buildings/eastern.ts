/**
 * eastern
 * Architecture d'Orient : maison à toit plat, coupole renflée, arc brisé, minaret, tour à vent et palais du désert.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawDoor, drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { boxFaces, DEPTH_SLOPE, rectangle } from '../tools/shapes.js';
import { drawMasonry, patchOf, surfaceBetween } from '../tools/textures.js';
import { drawSquareTower } from './square-towers.js';

/** Réglages d'une maison à toit plat. */
export interface FlatHouseLook {
  depth?: number;
  wall?: string;
  hasDoor?: boolean;
  /** Fenêtres éclairées. */
  lit?: boolean;
  /** Couleur des rayures d'une toile tendue devant la façade. */
  awning?: string;
}

/** Une maison à toit plat écrite sur une ligne : position, largeur, hauteur et réglages. */
export type FlatHouseRow = [number, number, number, number, FlatHouseLook?];

const FLAT_ROOF = '#f5e6c2';
/** Largeur de façade par fenêtre. */
const BAY_WIDTH = 5.5;
const AWNING_STRIPES = 6;
/** Arc brisé : x en part de la largeur, y en part de la hauteur ; la pointe sépare les deux moitiés. */
const ARCH_LEFT = '-0.5,0 -0.5,0.35 -0.47,0.62 -0.28,0.86 0,1';
const ARCH_RIGHT = '0,1 0.28,0.86 0.47,0.62 0.5,0.35 0.5,0';

/** Maison à toit plat bordée d'un parapet, son coin avant gauche en (x, y). */
export function drawFlatHouse(pen: SettlementPen, [x, y, width, height, look = {}]: FlatHouseRow) {
  const { depth = 9, wall = SETTLEMENT_COLORS.sand } = look,
    { front, side, top } = boxFaces(x, y, width, height, depth),
    rise = depth * DEPTH_SLOPE,
    roofY = y - height;
  const rough = (face: Point[], columns: number) => () => {
    const at = surfaceBetween(face[1], face[2], face[3], face[0]);
    drawMasonry(pen, at, Math.max(2, Math.round(height / 4)), columns, 0.16);
  };
  pen.outlinedFace(side, wall, 1, { dark: 0.55, shade: 0.2, drawTexture: rough(side, 3) });
  pen.outlinedFace(top, FLAT_ROOF, 0.8, { shade: 0.25 });
  pen.outlinedFace(front, wall, 1.1, { shade: 0.4, drawTexture: rough(front, Math.round(width / 4)) });
  pen.segment([x + 0.6, roofY + 1.8], [x + width - 0.6, roofY + 1.8], 0.55, 0.6);
  const behindParapet: Point[] = [
    [x + 1.6, roofY - 0.7],
    [x + depth + 0.6, roofY - rise + 1.2],
  ];
  behindParapet.push([x + width + depth - 1.8, roofY - rise + 1.2], [x + width - 0.6, roofY - 0.7]);
  pen.fill(behindParapet, pen.shadeColor(0.5));
  drawFlatHouseOpenings(pen, x, y, width, height, look);
}

/** Fenêtres, bouts de poutres sous le toit, porte à droite et toile tendue. */
function drawFlatHouseOpenings(
  pen: SettlementPen,
  x: number,
  y: number,
  width: number,
  height: number,
  look: FlatHouseLook,
) {
  const bays = Math.max(1, Math.round(width / BAY_WIDTH)),
    bayX = (i: number) => x + (width * (i + 0.5)) / bays;
  for (let i = 0; i < bays; i++)
    if (!look.hasDoor || i < bays - 1)
      drawWindow(pen, bayX(i), y - height * 0.52, 2, 2.8, { lit: look.lit && i % 2 === 0 });
  for (let i = 0; i < bays; i++) pen.segment([bayX(i) + 1.6, y - height + 3], [bayX(i) + 1.8, y - height + 1.6], 1.3);
  if (look.hasDoor) drawDoor(pen, bayX(bays - 1), y, 3, Math.min(5.4, height * 0.55));
  if (!look.awning) return;
  const awningY = y - height * 0.42,
    left: Point = [x + 0.6, awningY],
    right: Point = [x + width * 0.6, awningY],
    frontRight: Point = [x + width * 0.64, awningY + 4],
    frontLeft: Point = [x - 1.6, awningY + 4];
  drawStripes(pen, [left, right, frontRight, frontLeft], AWNING_STRIPES, look.awning);
  pen.outline([left, right, frontRight, frontLeft], 0.9);
}

/** Toile rayée, une bande sur deux blanche. */
export function drawStripes(
  pen: SettlementPen,
  corners: [Point, Point, Point, Point],
  count: number,
  hexColor: string,
) {
  const at = surfaceBetween(...corners);
  for (let i = 0; i < count; i++)
    pen.fill(patchOf(at, i / count, 0, (i + 1) / count, 1), pen.color(i % 2 ? SETTLEMENT_COLORS.white : hexColor));
}

/** Niche ou porte en arc brisé ; `slope` est la montée du mur quand il fuit vers la droite. */
export function drawPointedArch(
  pen: SettlementPen,
  x: number,
  y: number,
  width: number,
  height: number,
  { slope = 0, fill = SETTLEMENT_COLORS.niche }: { slope?: number; fill?: string } = {},
): Point[] {
  const half = (points: string) => smoothCurve(readPoints(points), 4),
    arch = [...half(ARCH_LEFT), ...half(ARCH_RIGHT)].map(
      ([u, v]): Point => [x + width * u, y - height * v - width * u * slope],
    );
  pen.fill(arch, pen.color(fill));
  pen.line(arch, 0.8, 1, 1);
  pen.segment(arch[0], arch[arch.length - 1], 0.8);
  return arch;
}

/** Tour à vent du désert : trois fentes hautes sur la face, et des bois qui dépassent. */
export function drawWindTower(pen: SettlementPen, x: number, y: number, width: number, height: number, flag?: string) {
  const slits = 3,
    look = { depth: width * 0.7, wall: SETTLEMENT_COLORS.darkSand, windows: 1, arched: false, hasStones: false, flag };
  drawSquareTower(pen, x, y, width, height, look);
  for (let i = 0; i < slits; i++) {
    const slit = rectangle(x + (width * (i + 0.5)) / slits - 1, y - height + 10, 2, 7.4);
    pen.fill(slit, pen.color(SETTLEMENT_COLORS.niche));
    pen.outline(slit, 0.5);
  }
  for (const level of [0.35, 0.6])
    for (const share of [0.2, 0.8])
      pen.segment(
        [x + width * share - 1, y - height * level],
        [x + width * share + 1.6, y - height * level + 0.3],
        1.1,
      );
}

/** Verdure qui retombe d'une terrasse, de `x` à `x + width`. */
export function drawHangingGreens(pen: SettlementPen, x: number, y: number, width: number) {
  for (let i = 0; i < width / 2.5; i++) {
    const stemX = x + i * 2.5 + pen.random(-0.4, 0.4),
      length = pen.random(2, 5.2),
      top: Point = [stemX, y - 1],
      shadowMiddle: Point = [stemX + pen.random(-1, 1), y + length * 0.5],
      shadowEnd: Point = [stemX + pen.random(-0.6, 0.6), y + length],
      middle: Point = [stemX + pen.random(-0.6, 0.6), y + length * 0.5],
      color = i % 2 ? SETTLEMENT_COLORS.green : SETTLEMENT_COLORS.darkGreen;
    pen.taperedLine([top, shadowMiddle, shadowEnd], 3.2, pen.style.ink, 0.5, 4);
    pen.taperedLine([top, middle, [stemX, y + length - 0.7]], 2.1, pen.color(color), 0.5, 4);
    pen.line(
      pointsAround(
        [stemX, y + length * 0.3],
        [
          [-0.8, 0],
          [0, length * 0.15],
          [0.8, 0],
        ],
      ),
      0.45,
      0.6,
      2,
    );
  }
}

/** Palais du désert : trois terrasses plantées entre deux tours à vent, sous un dais rayé. */
export function drawDesertPalace(pen: SettlementPen) {
  drawWindTower(pen, -31, -30, 9, 40);
  drawWindTower(pen, 23, -31, 9, 47, SETTLEMENT_COLORS.red);
  drawFlatHouse(pen, [-19, -30, 35, 17, { depth: 15, wall: SETTLEMENT_COLORS.darkSand }]);
  drawHangingGreens(pen, -18, -47.5, 34);
  drawFlatHouse(pen, [-12, -48, 25, 14, { depth: 11 }]);
  drawHangingGreens(pen, -11, -62.5, 24);
  drawFlatHouse(pen, [-5, -64, 14, 13, { depth: 8, wall: SETTLEMENT_COLORS.clay }]);
  for (const [x, y] of readPoints('-5,-77 9,-77 16,-80.5')) pen.segment([x, y], [x, y - 7], 1.2);
  const canopy: [Point, Point, Point, Point] = [
    [-7, -83],
    [9.5, -83],
    [18, -87.4],
    [2, -87.4],
  ];
  drawStripes(pen, canopy, 7, SETTLEMENT_COLORS.red);
  pen.outline(canopy, 1.1);
  drawDoor(pen, -2, -30, 6, 9);
}
