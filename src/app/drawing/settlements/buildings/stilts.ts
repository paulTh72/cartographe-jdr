/**
 * stilts
 * Le repaire des pirates sur l'eau : planchers et cabanes sur pilotis, passerelles, vigie, barque et ombre sur la mer.
 */
import { TAU } from '../../../core/constants.js';
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointBetween, pointsAround } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { boxFaces, DEPTH_SLOPE } from '../tools/shapes.js';
import { surfaceBetween } from '../tools/textures.js';
import { drawHouse, type HouseKind, type HouseLook } from './houses.js';
import { drawCone, drawDrum, drawFlag } from './round-towers.js';
import { drawRipple } from './ground.js';

/** Une cabane : celle d'une maison, avec la longueur de ses pilotis et un toit de chaume ou de planches. */
export interface HutLook extends HouseLook {
  kind?: HouseKind;
  legs?: number;
  isThatched?: boolean;
}

const { wood: WOOD, darkWood: DARK_WOOD, blackFlag: BLACK_FLAG } = SETTLEMENT_COLORS;
const DECK_DEPTH = 11;
const PLANK_WIDTH = 2.4;
const DEFAULT_LEGS = 10;
/** Planches d'une passerelle, et ce qu'elle pend en son milieu. */
const BRIDGE_PLANKS = 9;
const BRIDGE_SAG = 3;
/** Vigie : pieds et haut de ses quatre poteaux, puis hauteur de ses traverses. */
const LOOKOUT_FOOT = -14;
const LOOKOUT_TOP = -62;
const LOOKOUT_POSTS = [
  [-9, -5],
  [9, 5],
  [-6, -4],
  [13, 7],
];
const LOOKOUT_BRACES = [-26, -38, -50];

/** Plancher sur pilotis, son coin avant gauche en (x, y). */
export function drawDeck(pen: SettlementPen, x: number, y: number, width: number, legs: number) {
  const back = y - DECK_DEPTH * DEPTH_SLOPE,
    right = x + width,
    { top } = boxFaces(x, y, width, 0, DECK_DEPTH),
    at = surfaceBetween(top[1], top[2], top[3], top[0]),
    planks = width / PLANK_WIDTH,
    brace: Point = [x + width / 2, y + legs * 0.8];
  const feet: Point[] = [
    [x + DECK_DEPTH + 1, back],
    [right + DECK_DEPTH - 1, back],
  ];
  feet.push([x + 1.5, y], [x + width / 2, y], [right - 1.5, y]);
  for (const [footX, footY] of feet) {
    pen.post([footX, footY], [footX + 0.3, footY + legs], 2.7, 1.4, WOOD);
    pen.line(pointsAround([footX, footY + legs], '-2.6,0.4 0,1 2.8,0.3'), 0.7, 0.8, 3);
  }
  pen.segment([x + 1.5, y + 1], brace, 0.9);
  pen.segment([right - 1.5, y + 1], brace, 0.9);
  pen.face(top, WOOD, { shade: 0.3 });
  for (let i = 1; i < planks; i++) pen.segment(at(i / planks, 0), at(i / planks, 1), 0.45, 0.7);
  pen.outline(top, 1);
  const edge: Point[] = [
    [x, y],
    [x, y + 1.7],
    [right, y + 1.7],
  ];
  pen.fill([...edge, [right + DECK_DEPTH, back + 1.7], [right + DECK_DEPTH, back], [right, y]], pen.color(DARK_WOOD));
  pen.outline([...edge, [right, y]], 0.9);
}

/** Cabane de planches sur son plancher ; dimensions : largeur, hauteur du mur, hauteur du toit. */
export function drawHut(
  pen: SettlementPen,
  x: number,
  y: number,
  [width, height, roofHeight]: [number, number, number],
  { kind = 'eave', legs = DEFAULT_LEGS, isThatched, ...houseLook }: HutLook = {},
) {
  drawDeck(pen, x - 3, y + 1.5, width + 5, legs);
  drawHouse(pen, [kind, x, y, width, height, roofHeight, houseLook], {
    depth: 8,
    wall: SETTLEMENT_COLORS.hutWall,
    roof: isThatched ? SETTLEMENT_COLORS.thatch : SETTLEMENT_COLORS.brown,
    roofing: isThatched ? 'thatch' : 'plank',
    hasChimney: false,
  });
  for (let i = 1; i < 4; i++) {
    const seamY = y - (height * i) / 4;
    pen.segment([x + 0.6, seamY], [x + width - 0.6, seamY + 0.2], 0.42, 0.55);
  }
}

/** Passerelle de corde et de planches entre deux points. */
export function drawFootbridge(pen: SettlementPen, from: Point, to: Point) {
  const [middleX, middleY] = pointBetween(from, to, 0.5),
    rail: Point[] = [
      [from[0], from[1] - 5],
      [middleX, middleY + BRIDGE_SAG - 4.4],
      [to[0], to[1] - 5],
    ];
  pen.line([from, [middleX, middleY + BRIDGE_SAG], to], 2.2);
  pen.line(rail, 0.7);
  for (let i = 0; i <= BRIDGE_PLANKS; i++) {
    const share = i / BRIDGE_PLANKS,
      [x, straightY] = pointBetween(from, to, share),
      y = straightY + BRIDGE_SAG * 4 * share * (1 - share);
    pen.segment([x, y + 1], [x, y - 5], 0.6, 0.9);
  }
}

/** Vigie de bois sur quatre poteaux, coiffée de chaume, avec son pavillon noir. */
export function drawLookout(pen: SettlementPen) {
  for (const [footX, topX] of LOOKOUT_POSTS) pen.post([footX, LOOKOUT_FOOT], [topX, LOOKOUT_TOP], 2.4, 1.2, WOOD);
  for (const y of LOOKOUT_BRACES) {
    const inset = (4 * (LOOKOUT_FOOT - y)) / (LOOKOUT_FOOT - LOOKOUT_TOP);
    pen.segment([-9 + inset, y], [9 - inset, y], 1.2);
    pen.segment([-9 + inset, y], [8 - inset, y - 11], 0.8);
    pen.segment([9 - inset, y], [-8 + inset, y - 11], 0.8);
  }
  drawDrum(pen, 1, -61, 9, 7, WOOD, { hasStones: false });
  for (let i = 0; i < 8; i++) {
    const angle = -1.3 + i * 0.37,
      x = 1 + 9 * Math.sin(angle),
      curve = 2 * Math.cos(angle);
    pen.segment([x, -66 + curve], [x, -59.5 + curve], 0.6, 0.9);
  }
  for (const x of [-6, 8]) pen.segment([x, -66], [x, -77], 1.5);
  drawCone(pen, 1, -75, 11, 12, SETTLEMENT_COLORS.thatch);
  drawFlag(pen, 1, -87, 13, BLACK_FLAG);
  pen.dot([4, -96.4], 1, pen.color(SETTLEMENT_COLORS.parchment));
}

/** Barque à rames, son milieu en (x, y). */
export function drawRowboat(pen: SettlementPen, x: number, y: number) {
  const hull = pointsAround([x, y], '-9,-3 -6,0.8 5,0.8 10,-3.6 0,-1.4 -9,-3');
  pen.fill(smoothCurve(hull, 2), pen.color(WOOD));
  pen.line(hull, 1.1, 1, 2);
  pen.segment([x - 6, y - 0.6], [x + 6, y - 0.9], 0.6, 0.8);
  pen.segment([x - 1, y - 2], [x - 6, y + 3], 0.8);
}

/** Ombre du repaire sur l'eau, et ses rides. */
export function drawSeaShadow(pen: SettlementPen, radius: number) {
  const { context } = pen,
    gradient = context.createRadialGradient(0, 0, 8, 0, 0, radius);
  gradient.addColorStop(0, pen.shadeColor(1));
  gradient.addColorStop(0.6, pen.shadeColor(0.7));
  gradient.addColorStop(1, pen.shadeColor(0));
  context.save();
  context.translate(0, 3);
  context.scale(1.05, 0.24);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.fill();
  context.restore();
  for (let i = 0; i < radius * 0.6; i++) {
    const angle = pen.random(0, TAU),
      reach = Math.sqrt(pen.random()) * 0.9;
    drawRipple(pen, Math.cos(angle) * radius * reach, 3 + Math.sin(angle) * radius * 0.2 * reach, 0.6);
  }
}
