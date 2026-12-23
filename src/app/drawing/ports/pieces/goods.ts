/**
 * goods
 * Les marchandises d'un port : caisses, tonneaux, sacs et paniers de poissons.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { boxFaces } from '../../settlements/tools/shapes.js';
import { circleAround } from './outlines.js';

const { wood, brown, hutWall, parchment, thatch } = SETTLEMENT_COLORS;
export const FISH_COLOR = '#a9bcc0';
const CRATE_DEPTH = 0.6;
const BARREL_HEIGHT = 2.5;

/** Caisse de planches, avec ses barres et son écharpe clouées. */
export function drawCrate(pen: SettlementPen, x: number, y: number, size: number) {
  const { front, side, top } = boxFaces(x, y, size, size, size * CRATE_DEPTH),
    right = x + size;
  pen.outlinedFace(side, wood, 0.7, { dark: 0.5 });
  pen.outlinedFace(top, hutWall, 0.7, { shade: 0.3 });
  pen.outlinedFace(front, wood, 0.8);
  for (const share of [0.2, 0.8]) pen.segment([x + 0.6, y - size * share], [right - 0.6, y - size * share], 0.5, 0.8);
  pen.segment([x + 0.7, y - size * 0.25], [right - 0.7, y - size * 0.75], 0.6, 0.85);
  for (const share of [0.35, 0.68])
    pen.segment([x + size * share, y - 0.4], [x + size * share, y - size + 0.4], 0.3, 0.5);
}

/** Tonneau bombé, cerclé deux fois. */
export function drawBarrel(pen: SettlementPen, x: number, y: number, radius = 2.1) {
  const height = radius * BARREL_HEIGHT,
    foot = radius * 0.85,
    belly = radius * 1.12,
    staves: Point[] = [
      [x - foot, y],
      [x - belly, y - height / 2],
      [x - foot, y - height],
      [x + foot, y - height],
      [x + belly, y - height / 2],
      [x + foot, y],
      [x - foot, y],
    ],
    outline = smoothCurve(staves, 5),
    lid = circleAround([x, y - height], foot, radius * 0.32);
  pen.face(outline, brown, { shade: 0.9 });
  for (const share of [-0.45, 0, 0.45]) {
    const dx = share * radius;
    pen.line(pointsAround([x, y], `${dx},-0.2 ${dx * 1.3},${-height / 2} ${dx},${0.2 - height}`), 0.35, 0.6, 3);
  }
  for (const share of [0.22, 0.78]) {
    const hoop = `${-radius},0 0,0.6 ${radius},0`;
    pen.line(pointsAround([x, y - height * share], hoop), 0.8, 1, 3);
  }
  pen.line(outline, 0.8, 1, 1);
  pen.fill(lid, pen.color(hutWall));
  pen.line(lid, 0.65, 1, 1);
}

/** Sac noué. */
export function drawSack(pen: SettlementPen, x: number, y: number) {
  const profile = '-2.6,0 -2.8,-2.4 -1,-4 -0.7,-5.2 0.9,-5.1 1,-4 2.8,-2.2 2.6,0 0,0.4 -2.6,0',
    outline = smoothCurve(pointsAround([x, y], profile), 4);
  pen.face(outline, parchment, { shade: 0.9 });
  pen.line(outline, 0.75, 1, 1);
  pen.segment([x - 1.1, y - 4], [x + 1.1, y - 4], 0.7);
  pen.line(pointsAround([x, y], '-0.4,-3.6 -1,-2 -0.8,-0.8'), 0.4, 0.6);
}

/** Panier d'osier rempli de poissons. */
export function drawFishBasket(pen: SettlementPen, x: number, y: number) {
  pen.outlinedFace(pointsAround([x, y], '-2.2,0 -3,-2.8 3,-2.8 2.2,0'), thatch, 0.75);
  for (let i = 0; i < 4; i++) pen.segment([x - 2 + i * 1.3, y - 0.3], [x - 2.3 + i * 1.5, y - 2.5], 0.35, 0.7);
  for (let i = 0; i < 4; i++) {
    const fish = pointsAround([x - 1.9 + i * 1.2, y - 2.8], '-1,0 0,-1.2 1.2,-0.2 0,0.5');
    pen.shape(fish, FISH_COLOR, { outline: 0.6, steps: 3 });
  }
}
