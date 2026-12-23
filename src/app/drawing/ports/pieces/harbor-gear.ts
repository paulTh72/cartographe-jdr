/**
 * harbor-gear
 * Les gros engins d'un port : la grue de bois à roue qui soulève une caisse, la grande ancre dressée, le tas de troncs
 * et la grande porte d'un entrepôt.
 */
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { drawCrate } from './goods.js';
import { circleAround } from './outlines.js';

const { wood, darkWood, hutWall, darkSlate, niche } = SETTLEMENT_COLORS;
/** Roue de la grue : rayon, aplatissement et rayons de bois. */
const WHEEL = { radius: 5, inner: 3.9, flatness: 0.62, spokes: 4 };
/** Montée de la flèche au-dessus du fût. */
const JIB_RISE = 8;
/** Pied des troncs empilés, puis de ceux du dessus. */
const LOG_FEET: Point[] = [
  [0, 0],
  [3.4, 0],
  [6.8, 0],
  [1.7, -2.9],
  [5.1, -2.9],
];

/** Grue : fût et contrefiches, flèche de portée `reach`, roue, et caisse au bout de la corde. */
export function drawCrane(pen: SettlementPen, x: number, y: number, height: number, reach: number) {
  const top = y - height;
  pen.segment([x - 6, y], [x, y - height * 0.45], 1.5);
  pen.segment([x + 6, y - 1], [x, y - height * 0.45], 1.5);
  pen.post([x, y], [x, top], 3.6, 2.3, wood);
  pen.post([x - 7, y + 0.3], [x + 7, y - 0.4], 2.6, 1.5, darkWood);
  pen.post([x - 6, y - height * 0.72], [x + reach, top - JIB_RISE], 2.9, 1.8, wood);
  pen.post([x, y - height * 0.52], [x + reach * 0.55, top - 2.2], 2, 1.1, wood);
  pen.segment([x - 5.6, y - height * 0.73], [x - 0.4, y - height * 0.3], 0.6);
  pen.segment([x, top], [x + reach * 0.8, top - 5.6], 0.5);
  drawCraneWheel(pen, [x, y - height * 0.3]);
  const hookX = x + reach - 0.6,
    loadY = y - height * 0.62;
  pen.segment([hookX, top - JIB_RISE + 0.6], [hookX, loadY], 0.6);
  pen.segment([hookX, loadY], [hookX - 2.6, loadY + 3], 0.5);
  pen.segment([hookX, loadY], [hookX + 3, loadY + 3], 0.5);
  drawCrate(pen, hookX - 2.9, loadY + 8, 5.4);
}

/** Roue à marcher de la grue. */
function drawCraneWheel(pen: SettlementPen, center: Point) {
  const { radius, inner, flatness, spokes } = WHEEL,
    [x, y] = center;
  pen.line(circleAround(center, radius * flatness, radius), 1.2, 1, 1);
  pen.line(circleAround(center, inner * flatness, inner), 0.6, 1, 1);
  for (let i = 0; i < spokes; i++) {
    const angle = (i * Math.PI) / spokes + 0.2,
      dx = Math.cos(angle) * 2.9,
      dy = Math.sin(angle) * 4.6;
    pen.segment([x - dx, y - dy], [x + dx, y + dy], 0.6);
  }
  pen.dot(center, 0.9);
}

/** Grande ancre dressée, son pied en (x, y). */
export function drawStandingAnchor(pen: SettlementPen, x: number, y: number) {
  const drawIron = (points: string, width: number) => {
    const line = pointsAround([x, y], points);
    pen.taperedLine(line, width + 1, pen.style.ink, 0.8, 5);
    pen.taperedLine(line, width * 0.8, pen.color(darkSlate), 0.8, 5);
  };
  drawIron('0,-0.9 0.2,-7.2 0,-13.5', 1.5);
  drawIron('-5.4,-5.4 -3.6,-1.6 0,-0.5 3.6,-1.6 5.4,-5.4', 1.6);
  drawIron('-4,-11.2 0,-11.5 4,-11.2', 1.4);
  for (const fluke of ['-5.4,-7.9 -7.2,-4.3 -3.4,-5', '5.4,-7.9 7.2,-4.3 3.4,-5'])
    pen.outlinedFace(pointsAround([x, y], fluke), darkSlate, 0.8);
  pen.line(circleAround([x, y - 15.1], 1.6), 1.2, 1, 1);
}

/** Troncs empilés, vus par le bout, avec leurs cernes. */
export function drawLogPile(pen: SettlementPen, x: number, y: number) {
  for (const [dx, dy] of LOG_FEET) {
    const end: Point = [x + dx, y + dy - 1.6];
    pen.post(end, [end[0] + 13, end[1] - 4.8], 3.8, 2.8, wood, 1);
    pen.dot(end, 1.95);
    pen.dot(end, 1.5, pen.color(hutWall));
    pen.line(circleAround(end, 0.75), 0.35, 0.7, 1);
  }
}

/** Grande porte d'entrepôt, ses deux battants ouverts ; (x, y) est son coin bas gauche. */
export function drawWarehouseDoor(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const right = x + width,
    top = y - height;
  const opening: Point[] = [
    [x, y],
    [x, top],
    [right, top],
    [right, y],
  ];
  pen.outlinedFace(opening, niche, 0.9);
  for (const [hingeX, outward] of [
    [x, -1],
    [right, 1],
  ]) {
    const edgeX = hingeX + outward * width * 0.42,
      leaf: Point[] = [
        [hingeX, y],
        [hingeX, top],
        [edgeX, top + 0.4],
        [edgeX, y + 0.4],
      ];
    pen.outlinedFace(leaf, wood, 0.75);
    pen.segment([hingeX + outward * 0.4, y - height * 0.3], [edgeX, y - height * 0.75], 0.5, 0.8);
  }
}
