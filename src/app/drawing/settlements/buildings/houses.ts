/**
 * houses
 * Les maisons, vues de trois quarts : toit tourné vers nous (« eave ») ou pignon tourné vers nous (« gable »).
 * Ordre du dessin : côté à l'ombre, façade, cheminée, toit, puis portes et fenêtres.
 */
import { interpolate, type Point } from '../../ships/ship-surfaces.js';
import { drawDoor, drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { DEPTH_SLOPE, rectangle } from '../tools/shapes.js';
import { drawRoofing, drawTimber, type Roofing, surfaceBetween } from '../tools/textures.js';

/** Côté de la maison tourné vers nous : le long pan du toit ou le pignon. */
export type HouseKind = 'eave' | 'gable';

/** Réglages d'une maison ; les absents prennent les valeurs d'une maison enduite au toit de tuiles. */
export interface HouseLook {
  depth?: number;
  wall?: string;
  roof?: string;
  roofing?: Roofing;
  timber?: boolean;
  hasChimney?: boolean;
  hasDoor?: boolean;
  /** Fenêtres éclairées. */
  lit?: boolean;
  /** Fenêtres en arc. */
  arched?: boolean;
  /** Pignon à redents. */
  stepped?: boolean;
  floors?: number;
}

/** Une maison écrite sur une ligne : sens, position, largeur, hauteur du mur, hauteur du toit et réglages. */
export type HouseRow = [HouseKind, number, number, number, number, number, HouseLook?];

/** Position et dimensions d'une maison ; (x, y) est le coin avant gauche. */
interface HouseBody {
  x: number;
  y: number;
  width: number;
  height: number;
  roofHeight: number;
  look: HouseLook;
  depth: number;
  wall: string;
  roof: string;
  floors: number;
}

const DEFAULT_DEPTH: Record<HouseKind, number> = { eave: 8, gable: 10 };
/** Au-delà de cette hauteur de mur, une maison a deux étages de fenêtres. */
const TWO_FLOORS_ABOVE = 11;
/** Largeur de façade par fenêtre. */
const BAY_WIDTH = 6;
const DOOR_WIDTH = 2.9;
const MAX_DOOR_HEIGHT = 5;
const WINDOW_WIDTH = 1.9;
const WINDOW_HEIGHT = 2.7;
/** Marches d'un demi-pignon à redents. */
const GABLE_STEPS = 4;

/** Dessine une maison et ses ouvertures. */
export function drawHouse(
  pen: SettlementPen,
  [kind, x, y, width, height, roofHeight, ownLook]: HouseRow,
  sharedLook: HouseLook = {},
) {
  const look = { ...sharedLook, ...ownLook },
    house: HouseBody = {
      x,
      y,
      width,
      height,
      roofHeight,
      look,
      depth: look.depth ?? DEFAULT_DEPTH[kind],
      wall: look.wall ?? SETTLEMENT_COLORS.plaster,
      roof: look.roof ?? SETTLEMENT_COLORS.red,
      floors: look.floors ?? (height > TWO_FLOORS_ABOVE ? 2 : 1),
    };
  if (kind === 'eave') drawEaveHouse(pen, house);
  else drawGableHouse(pen, house);
}

/** Range des maisons parmi les éléments du lieu, chacune à la profondeur de son pied. */
export function addHouses(pen: SettlementPen, sharedLook: HouseLook, rows: HouseRow[]) {
  for (const row of rows) pen.addPart(row[2], () => drawHouse(pen, row, sharedLook));
}

/** Maison au toit tourné vers nous, son pignon à droite. */
function drawEaveHouse(pen: SettlementPen, house: HouseBody) {
  const { x, y, width, height, roofHeight, look, depth } = house,
    ridgeY = y - (depth * DEPTH_SLOPE) / 2 - height - roofHeight,
    ridgeStart: Point = [x + depth / 2 - 1.2, ridgeY],
    ridgeEnd: Point = [x + width + depth / 2 + 0.9, ridgeY],
    eaveEnd: Point = [x + width + 1.3, y - height + 1.6],
    eaveStart: Point = [x - 1.8, y - height + 1.6],
    sag: Point = [(ridgeStart[0] + ridgeEnd[0]) / 2, ridgeY + 0.5];
  drawEaveWalls(pen, house);
  if (look.hasChimney ?? true) drawChimney(pen, interpolate(ridgeStart[0], ridgeEnd[0], 0.62), ridgeY + 2);
  pen.outlinedFace([eaveStart, ridgeStart, sag, ridgeEnd, eaveEnd], house.roof, 1.25, {
    shade: 0.6,
    drawTexture: () => {
      const slope = surfaceBetween(ridgeStart, ridgeEnd, eaveEnd, eaveStart);
      drawRoofing(pen, look.roofing ?? 'tile', slope, width, Math.hypot(roofHeight + 1.6, depth / 2));
    },
  });
  drawEaveOpenings(pen, house);
}

/** Pignon à l'ombre, puis façade. */
function drawEaveWalls(pen: SettlementPen, { x, y, width, height, roofHeight, look, depth, wall }: HouseBody) {
  const right = x + width,
    back = right + depth,
    rise = depth * DEPTH_SLOPE,
    peak: Point = [right + depth / 2, y - rise / 2 - height - roofHeight],
    side: Point[] = [[right, y], [back, y - rise], [back, y - rise - height], peak, [right, y - height]],
    front = rectangle(x, y, width, height);
  pen.face(side, wall, { dark: 0.62, shade: 0.25 });
  if (look.timber) drawTimber(pen, surfaceBetween(side[4], side[2], side[1], side[0]), depth);
  pen.outline(side, 1.05);
  if (height > 5)
    drawWindow(pen, right + depth * 0.5, y - rise * 0.5 - height * 0.62, 1.7, 2.6, { arched: look.arched });
  pen.face(front, wall, { shade: 0.45 });
  if (look.timber) drawTimber(pen, surfaceBetween(front[1], front[2], front[3], front[0]), width);
  pen.outline(front, 1.1);
}

/** Fenêtres de chaque étage, et la porte au rez-de-chaussée. */
function drawEaveOpenings(pen: SettlementPen, { x, y, width, height, look, floors }: HouseBody) {
  const hasDoor = look.hasDoor ?? true,
    windows = Math.max(1, Math.round(width / BAY_WIDTH)),
    bays = windows + (hasDoor ? 1 : 0);
  for (let floor = 0; floor < floors; floor++)
    for (let i = 0; i < bays; i++) {
      const bayX = x + (width * (i + 0.5)) / bays,
        isTopFloor = floor === floors - 1,
        sill = floors === 1 ? 0.36 : isTopFloor ? 0.6 : 0.17,
        lit = look.lit && (i + floor) % 2 === 0;
      if (hasDoor && floor === 0 && i === Math.floor(windows / 2)) drawHouseDoor(pen, bayX, y, height);
      else drawWindow(pen, bayX, y - height * sill, WINDOW_WIDTH, WINDOW_HEIGHT, { ...look, lit });
    }
}

/** Porte d'une maison, jamais plus haute qu'une personne à cheval. */
function drawHouseDoor(pen: SettlementPen, x: number, y: number, wallHeight: number) {
  drawDoor(pen, x, y, DOOR_WIDTH, Math.min(MAX_DOOR_HEIGHT, wallHeight * 0.72));
}

/** Maison au pignon tourné vers nous, le toit fuyant vers la droite. */
function drawGableHouse(pen: SettlementPen, house: HouseBody) {
  const { x, y, width, height, roofHeight, look, depth, wall } = house,
    right = x + width,
    rise = depth * DEPTH_SLOPE,
    ridgeStart: Point = [x + width / 2, y - height - roofHeight - 0.8],
    ridgeEnd: Point = [ridgeStart[0] + depth, ridgeStart[1] - rise],
    eaveEnd: Point = [right + depth + 1.2, y - height - rise + 1.4],
    eaveStart: Point = [right + 1.6, y - height + 1.6],
    side: Point[] = [
      [right, y],
      [right + depth, y - rise],
      [right + depth, y - rise - height],
      [right, y - height],
    ];
  pen.outlinedFace(side, wall, 1, { dark: 0.62, shade: 0.25 });
  if (depth > 8)
    drawWindow(pen, right + depth * 0.5, y - rise * 0.5 - height * 0.38, 1.6, 2.4, { arched: look.arched });
  if (look.hasChimney) drawChimney(pen, (ridgeStart[0] + ridgeEnd[0]) / 2, ridgeStart[1] - rise * 0.5 + 2);
  pen.outlinedFace([eaveStart, ridgeStart, ridgeEnd, eaveEnd], house.roof, 1.2, {
    dark: 0.25,
    shade: 0.5,
    drawTexture: () => {
      const slope = surfaceBetween(ridgeStart, ridgeEnd, eaveEnd, eaveStart);
      drawRoofing(pen, look.roofing ?? 'tile', slope, depth, Math.hypot(width / 2, roofHeight));
    },
  });
  drawGableFront(pen, house);
  if (!look.stepped) drawRakeBoards(pen, house);
  drawGableOpenings(pen, house);
}

/** Mur pignon, droit ou à redents, avec ses colombages. */
function drawGableFront(pen: SettlementPen, house: HouseBody) {
  const { x, y, width, height, roofHeight, look, wall } = house,
    right = x + width,
    middle = x + width / 2,
    eaveY = y - height,
    peak: Point = [middle, eaveY - roofHeight],
    front: Point[] = look.stepped ? steppedGable(house) : [[x, y], [x, eaveY], peak, [right, eaveY], [right, y]];
  pen.face(front, wall, { shade: 0.45 });
  if (look.timber) {
    drawTimber(pen, surfaceBetween([x, eaveY], [right, eaveY], [right, y], [x, y]), width);
    for (const share of [0.3, 0.7]) {
      const strut: Point[] = [
        [interpolate(x, right, share), eaveY],
        [middle, eaveY - roofHeight * 0.8],
      ];
      pen.taperedLine(strut, 0.9 * pen.inkWidth, pen.color(SETTLEMENT_COLORS.beam), 0.85, 1);
    }
  }
  pen.outline(front, 1.1);
}

/** Contour d'un pignon à redents : une moitié en escalier, puis son reflet. */
function steppedGable({ x, y, width, height, roofHeight }: HouseBody): Point[] {
  const middle = x + width / 2,
    half: Point[] = [[x, y]];
  for (let i = 0; i < GABLE_STEPS; i++) {
    const stepY = y - height - (roofHeight * (i + 0.9)) / GABLE_STEPS;
    half.push([interpolate(x, middle, i / GABLE_STEPS), stepY]);
    half.push([interpolate(x, middle, (i + 1) / GABLE_STEPS), stepY]);
  }
  const mirrored = half.map(([halfX, halfY]): Point => [2 * middle - halfX, halfY]).reverse();
  return [...half, [middle, y - height - roofHeight - 1.4], ...mirrored];
}

/** Planches de rive : la tranche du toit, au-dessus du pignon. */
function drawRakeBoards(pen: SettlementPen, { x, y, width, height, roofHeight, roof }: HouseBody) {
  const middle = x + width / 2,
    eaveY = y - height,
    peakY = eaveY - roofHeight;
  for (const side of [-1, 1]) {
    const endX = middle + side * (width / 2 + 1.7),
      top: Point = [middle, peakY - 1.6],
      bottom: Point = [middle, peakY + 0.7],
      endTop: Point = [endX, eaveY + 1.1],
      endBottom: Point = [endX, eaveY + 2.7];
    pen.fill([top, endTop, endBottom, bottom], pen.color(roof));
    pen.line([top, [middle + side * width * 0.27, eaveY - roofHeight * 0.45 - 0.7], endTop], 1.25);
    pen.line([bottom, endBottom], 0.7);
  }
}

/** Ouvertures d'un pignon : lucarne, porte et fenêtres. */
function drawGableOpenings(pen: SettlementPen, { x, y, width, height, roofHeight, look, floors }: HouseBody) {
  const middle = x + width / 2,
    isWide = width > 9;
  if (roofHeight > 5) drawWindow(pen, middle, y - height - roofHeight * 0.22, 1.8, 2.6, look);
  if (look.hasDoor ?? true) drawHouseDoor(pen, middle - (isWide ? width * 0.2 : 0), y, height);
  if (isWide) drawWindow(pen, middle + width * 0.22, y - height * 0.32, WINDOW_WIDTH, WINDOW_HEIGHT, look);
  if (floors < 2) return;
  for (const share of [0.28, 0.72]) {
    const lit = look.lit && share < 0.5;
    drawWindow(pen, x + width * share, y - height * 0.64, WINDOW_WIDTH, WINDOW_HEIGHT, { ...look, lit });
  }
}

/** Souche de cheminée et son couronnement ; (x, y) est le bas de sa face avant. */
function drawChimney(pen: SettlementPen, x: number, y: number) {
  const height = 4.6,
    top = y - height,
    side: Point[] = [
      [x + 2.4, y],
      [x + 3.7, y - 0.6],
      [x + 3.7, top - 0.6],
      [x + 2.4, top],
    ];
  const front = rectangle(x, y, 2.4, height);
  pen.face(side, SETTLEMENT_COLORS.darkStone, { dark: 0.7 });
  pen.face(front, SETTLEMENT_COLORS.darkStone);
  pen.outline(side, 0.7);
  pen.outline(front, 0.8);
  pen.line(
    [
      [x - 0.6, top],
      [x + 2.4, top],
      [x + 4, top - 0.7],
    ],
    1.3,
    1,
    1,
  );
}
