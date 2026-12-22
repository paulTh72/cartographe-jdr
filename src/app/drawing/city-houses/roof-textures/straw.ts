/**
 * straw
 * Toits de foin : chaume peigné avec sa couture en zigzag sous le faîte, et rangs de palmes du style pirate.
 */
import { type HousePen, type Point, shiftTone } from '../house-pen.js';
import type { DrawRoofTexture, RoofArea } from './roof-area.js';

/** Brins de paille teintés, et brins à l'encre, par unité de surface ; l'ombre en ajoute. */
const TINTED_STRAWS = 0.55;
const INKED_STRAWS = 0.16;
/** Couture du faîte : largeur d'un zigzag, et place de son bord, en part de la pente. */
const SEAM_STEP = 1.25;
const SEAM_EDGE = 0.24;
/** Palmes : hauteur minimale d'un rang, nombre de rangs, écart entre deux folioles. */
const SHORTEST_PALM_ROW = 1.5;
const PALM_ROWS = 4;
const LEAFLET_STEP = 0.95;

export const drawThatch: DrawRoofTexture = (pen, area) => {
  const { startU, endU, depth, shadow, tone } = area,
    surface = (endU - startU) * depth;
  for (let i = 0; i < surface * TINTED_STRAWS; i++) {
    const u = pen.random(startU, endU),
      v = pen.random(-0.5, depth),
      end: Point = [u + pen.random(-0.35, 0.35), v + pen.random(1.2, 3.4)];
    pen.stroke([u, v], end, pen.random(0.25, 0.6), shiftTone(tone, pen.chance(0.5) ? 0.25 : -0.17), 0.1);
  }
  for (let i = 0; i < surface * INKED_STRAWS * (1 + shadow); i++) {
    const u = pen.random(startU, endU),
      v = pen.random(0.5, depth);
    pen.detail([u, v], [u + pen.random(-0.3, 0.3), v + pen.random(0.9, 2.4)], 1, 0.7, 0.1);
  }
  sewRidge(pen, area);
};

/** La couture qui tient le chaume sous le faîte. */
function sewRidge(pen: HousePen, { startU, endU, depth }: RoofArea) {
  const edge = depth * SEAM_EDGE;
  for (let u = startU; u < endU; u += SEAM_STEP) {
    pen.stroke([u, 0.5], [u + SEAM_STEP / 2, edge], 0.24, pen.ink(0.85), 0);
    pen.stroke([u + SEAM_STEP / 2, edge], [u + SEAM_STEP, 0.5], 0.24, pen.ink(0.85), 0);
  }
  pen.stroke([startU, edge + 0.15], [endU, edge + 0.15], 0.3, pen.ink(0.9), 0.004);
}

export const drawPalms: DrawRoofTexture = (pen, area) => {
  const height = Math.max(SHORTEST_PALM_ROW, area.depth / PALM_ROWS);
  // de la gouttière vers le faîte : chaque rang couvre le haut de celui d'en dessous
  for (let v = area.depth - height * 0.8; v > -height; v -= height) drawPalmRow(pen, area, v, height);
};

/** Un rang de palmes : son bord en dents, puis la nervure et les bords de chaque foliole. */
function drawPalmRow(pen: HousePen, { startU, endU, tone }: RoofArea, v: number, height: number) {
  const fringe: Point[] = [];
  for (let u = startU - 1; u < endU + 1; u += LEAFLET_STEP)
    fringe.push([u, v + height * 1.45 + pen.random(-0.45, 0.45)], [u + LEAFLET_STEP / 2, v + height * 0.75]);
  pen.fill([[endU + 1, v], [startU - 1, v], ...fringe], shiftTone(tone, pen.random(-0.12, 0.12)));
  for (let i = 0; i < fringe.length; i += 2) {
    const tip = fringe[i],
      [u] = tip;
    pen.detail([u + pen.random(-0.3, 0.3), Math.max(v, 0)], tip, 1.1, 0.75, 0.08);
    if (pen.chance(0.75)) pen.detail(tip, fringe[i + 1], 1, 0.8);
    if (i && pen.chance(0.75)) pen.detail(fringe[i - 1], tip, 1, 0.8);
    if (pen.chance(0.4)) pen.stroke([u + 0.4, v + 0.2], [u + 0.3, v + height * 0.9], 0.4, shiftTone(tone, 0.3), 0.05);
  }
}
