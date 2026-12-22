/**
 * square-towers
 * Tours carrées : fût de pierre, encorbellement, puis créneaux ou flèche. Et l'église, faite d'une tour et d'une nef.
 */
import { type Point, pointBetween } from '../../ships/ship-surfaces.js';
import { drawDoor, drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { boxFaces, DEPTH_SLOPE } from '../tools/shapes.js';
import { drawMasonry, drawTiles, surfaceBetween } from '../tools/textures.js';
import { drawHouse } from './houses.js';
import { drawCross, drawFinial, drawFlag, PLATFORM_FLAG_HEIGHT } from './round-towers.js';

/** Réglages d'une tour carrée. */
export interface SquareTowerLook {
  depth?: number;
  wall?: string;
  top?: 'crenel' | 'spire';
  roof?: string;
  roofHeight?: number;
  flag?: string;
  hasStones?: boolean;
  windows?: number;
  arched?: boolean;
  hasClock?: boolean;
  hasCross?: boolean;
  /** Baies ouvertes du clocher, en haut du fût. */
  hasBelfry?: boolean;
}

/** Réglages d'une église ; les tailles absentes sont celles d'une église de ville moyenne. */
export interface ChurchLook {
  wall?: string;
  roof?: string;
  spire?: string;
  naveWidth?: number;
  naveHeight?: number;
  towerWidth?: number;
  towerHeight?: number;
  spireHeight?: number;
  hasStones?: boolean;
}

/** Hauteur d'une assise et d'un merlon, largeur qu'occupe un merlon et son créneau. */
const COURSE_HEIGHT = 3.6;
const MERLON_HEIGHT = 3;
const MERLON_SPACING = 4.6;
/** Encorbellement au sommet du fût. */
const CORBEL_HEIGHT = 3;
const SPIRE_FLAG_HEIGHT = 8;
const CLOCK_FACE = '#f6edd2';
const ROSE_WINDOW = '#7f9fb4';

/** Position, dimensions et mur d'une boîte de pierre. */
interface TowerBox {
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  wall: string;
}

/** Tour carrée, son coin avant gauche en (x, y). */
export function drawSquareTower(
  pen: SettlementPen,
  x: number,
  y: number,
  width: number,
  height: number,
  look: SquareTowerLook = {},
) {
  const { depth = width * 0.6, wall = SETTLEMENT_COLORS.stone, windows = 2, hasStones = true, arched = true } = look,
    shaft = { x, y, width, height, depth, wall },
    corbel = { x: x - 1.2, y: y - height + 0.6, width: width + 2, height: CORBEL_HEIGHT, depth: depth + 0.8, wall };
  drawTowerBox(pen, shaft, hasStones);
  for (let i = 0; i < windows; i++)
    drawWindow(pen, x + width * 0.5, y - height * (0.34 + i * 0.27), Math.min(2, width * 0.2), 3.2, { arched });
  if (look.hasBelfry)
    for (const share of [0.3, 0.7])
      drawWindow(pen, x + width * share, y - height + 7.6, width * 0.2, 5.6, { arched: true });
  if (look.hasClock) drawClock(pen, [x + width / 2, y - height * 0.77], width);
  drawTowerBox(pen, corbel, false);
  const platform = { ...corbel, y: corbel.y - CORBEL_HEIGHT };
  if (look.top === 'spire') drawSpire(pen, platform, look.roofHeight ?? width * 1.6, look);
  else drawCrenels(pen, platform, look.flag);
}

/** Fût : le côté à l'ombre, puis la face. */
function drawTowerBox(pen: SettlementPen, { x, y, width, height, depth, wall }: TowerBox, hasStones: boolean) {
  const { front, side } = boxFaces(x, y, width, height, depth),
    rows = Math.max(1, Math.round(height / COURSE_HEIGHT));
  const stones = (face: Point[], bayWidth: number, length: number, density: number) => () => {
    if (!hasStones) return;
    const at = surfaceBetween(face[1], face[2], face[3], face[0]);
    drawMasonry(pen, at, rows, Math.max(2, Math.round(length / bayWidth)), density);
  };
  pen.outlinedFace(side, wall, 1.15, { dark: 0.62, shade: 0.25, drawTexture: stones(side, 4.5, depth, 0.3) });
  pen.outlinedFace(front, wall, 1.2, { shade: 0.4, drawTexture: stones(front, 4, width, 0.36) });
}

/** Cadran d'horloge d'un beffroi. */
function drawClock(pen: SettlementPen, center: Point, width: number) {
  const [x, y] = center;
  pen.dot(center, width * 0.24, pen.style.ink);
  pen.dot(center, width * 0.19, pen.color(CLOCK_FACE));
  pen.line([[x, y - width * 0.13], center, [x + width * 0.1, y + 0.4]], 0.6, 1, 1);
}

/** Plate-forme crénelée : merlons du fond, des côtés, puis de l'avant. */
function drawCrenels(pen: SettlementPen, { x, y, width, depth, wall }: TowerBox, flag?: string) {
  const rise = depth * DEPTH_SLOPE,
    along = Math.max(2, Math.round(width / MERLON_SPACING)),
    across = Math.max(2, Math.round(depth / MERLON_SPACING));
  const merlon = (from: Point, to: Point, dark: number) => {
    const outline: Point[] = [from, [from[0], from[1] - MERLON_HEIGHT], [to[0], to[1] - MERLON_HEIGHT], to];
    pen.outlinedFace(outline, wall, 0.8, { dark, shade: 0.2 });
  };
  const sideMerlon = (sideX: number, from: number, to: number, dark: number) =>
    merlon([sideX + depth * from, y - rise * from], [sideX + depth * to, y - rise * to], dark);
  pen.fill(boxFaces(x, y, width, 0, depth).top, pen.color(SETTLEMENT_COLORS.walkway));
  for (let i = 0; i < along; i++) {
    const start = x + depth + (width * (i + 0.18)) / along,
      end = x + depth + (width * (i + 0.78)) / along;
    merlon([start, y - rise], [end, y - rise], 0.7);
  }
  for (let i = across - 1; i >= 0; i--) sideMerlon(x, (i + 0.8) / across, (i + 0.2) / across, 0.45);
  for (let i = across - 1; i >= 0; i--) sideMerlon(x + width, (i + 0.2) / across, (i + 0.8) / across, 0.62);
  for (let i = 0; i < along; i++)
    merlon([x + (width * (i + 0.12)) / along, y], [x + (width * (i + 0.76)) / along, y], 0);
  if (flag) drawFlag(pen, x + (width + depth) / 2, y - 1, PLATFORM_FLAG_HEIGHT, flag);
}

/** Flèche à deux pans visibles, un peu creusée, avec sa croix, son drapeau ou sa boule. */
function drawSpire(pen: SettlementPen, { x, y, width, depth }: TowerBox, roofHeight: number, look: SquareTowerLook) {
  const { roof = SETTLEMENT_COLORS.slate } = look,
    rise = depth * DEPTH_SLOPE,
    left: Point = [x - 1.2, y + 0.8],
    middle: Point = [x + width + 0.4, y + 0.8],
    right: Point = [x + width + depth + 1.2, y - rise + 0.6],
    peak: Point = [x + (width + depth) / 2, y - rise / 2 - roofHeight],
    rows = Math.round(roofHeight / 2.8);
  const hollow = (corner: Point): Point => {
    const [hollowX, hollowY] = pointBetween(corner, peak, 0.45);
    return [hollowX, hollowY + 1.4];
  };
  pen.outlinedFace([middle, hollow(middle), peak, hollow(right), right], roof, 1, {
    dark: 0.55,
    shade: 0.25,
    drawTexture: () => drawTiles(pen, surfaceBetween(peak, peak, right, middle), rows, 3, 0.5),
  });
  pen.outlinedFace([left, hollow(left), peak, hollow(middle), middle], roof, 1.2, {
    shade: 0.45,
    drawTexture: () => drawTiles(pen, surfaceBetween(peak, peak, middle, left), rows, 4, 0.62),
  });
  if (look.hasCross) drawCross(pen, ...peak);
  else if (look.flag) drawFlag(pen, peak[0], peak[1] + 1, SPIRE_FLAG_HEIGHT, look.flag);
  else drawFinial(pen, ...peak);
}

/** Église : nef à contreforts, puis clocher à flèche, rosace et porte. */
export function drawChurch(pen: SettlementPen, x: number, y: number, look: ChurchLook = {}) {
  const { wall = SETTLEMENT_COLORS.cream, roof = SETTLEMENT_COLORS.red, spire = SETTLEMENT_COLORS.slate } = look,
    { naveWidth = 22, naveHeight = 12, towerWidth = 10, towerHeight = 27, spireHeight = 22, hasStones = false } = look,
    nave = { depth: 10, wall, roof, hasChimney: false, hasDoor: false, arched: true, floors: 1 };
  drawHouse(pen, ['eave', x + towerWidth - 1, y - 1, naveWidth, naveHeight, 9], nave);
  for (let i = 1; i < 3; i++) {
    const buttressX = x + towerWidth + (naveWidth * i) / 3 + 1,
      top = y - naveHeight * 0.8;
    const buttress: Point[] = [
      [buttressX, y - 1],
      [buttressX, top],
      [buttressX + 1.6, y - naveHeight * 0.6],
    ];
    buttress.push([buttressX + 1.9, y - 1]);
    pen.fill(buttress, pen.color(SETTLEMENT_COLORS.darkStone));
    pen.outline(buttress, 0.7);
  }
  drawSquareTower(pen, x, y, towerWidth, towerHeight, {
    depth: 7,
    wall,
    top: 'spire',
    roof: spire,
    roofHeight: spireHeight,
    windows: 0,
    hasBelfry: true,
    hasCross: true,
    hasStones,
  });
  drawRoseWindow(pen, [x + towerWidth / 2, y - towerHeight * 0.52], 2.3, 1.65, ROSE_WINDOW, 3);
  drawDoor(pen, x + towerWidth / 2, y, 4.2, 6.6);
}

/** Rosace : un vitrail rond, traversé de `spokes` traits. */
export function drawRoseWindow(
  pen: SettlementPen,
  center: Point,
  frameRadius: number,
  glassRadius: number,
  hexColor: string,
  spokes: number,
) {
  const [x, y] = center;
  pen.dot(center, frameRadius, pen.style.ink);
  pen.dot(center, glassRadius, pen.color(hexColor));
  for (let i = 0; i < spokes; i++) {
    const angle = (i * Math.PI) / spokes,
      dx = Math.cos(angle) * glassRadius * 1.08,
      dy = Math.sin(angle) * glassRadius * 1.08;
    pen.segment([x - dx, y - dy], [x + dx, y + dy], 0.4);
  }
}
