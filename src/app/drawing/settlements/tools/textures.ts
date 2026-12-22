/**
 * textures
 * Matières posées sur les murs et les toits : appareil de pierre, tuiles, chaume, planches et colombages.
 * Chacune suit une surface (u, v), droite ou courbe.
 */
import { type Point, pointBetween, type Surface } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from './settlement-colors.js';
import type { SettlementPen } from './settlement-pen.js';

/** Couverture d'un toit. */
export type Roofing = 'tile' | 'thatch' | 'plank';

/** Taille d'une tuile, largeur d'une planche et brins de chaume par unité de largeur. */
const TILE_HEIGHT = 2.7;
const TILE_WIDTH = 2.9;
const PLANK_WIDTH = 2.6;
const THATCH_STRANDS = 1.1;
/** Largeur d'un pan de colombage. */
const TIMBER_BAY_WIDTH = 5;

/** Surface tendue entre quatre coins : haut gauche, haut droit, bas droit, bas gauche. */
export function surfaceBetween(topLeft: Point, topRight: Point, bottomRight: Point, bottomLeft: Point): Surface {
  return (u, v) => pointBetween(pointBetween(topLeft, topRight, u), pointBetween(bottomLeft, bottomRight, u), v);
}

/** Morceau d'une surface, de (u, v) à (nextU, nextV). */
export function patchOf(at: Surface, u: number, v: number, nextU: number, nextV: number): Point[] {
  return [at(u, v), at(nextU, v), at(nextU, nextV), at(u, nextV)];
}

/** Appareil de pierre : joints interrompus et quelques pierres plus claires ou plus sombres. */
export function drawMasonry(pen: SettlementPen, at: Surface, rows: number, columns: number, density = 0.4) {
  for (let row = 1; row <= rows; row++)
    for (let column = 0; column < columns; column++) {
      const u = (column + (row % 2) * 0.5) / columns,
        nextU = u + 1 / columns,
        v = (row - 1) / rows,
        nextV = row / rows,
        tone = pen.random();
      if (nextU > 1.02) continue;
      if (tone < 0.16) pen.fill(patchOf(at, u, v, nextU, nextV), tone < 0.08 ? pen.light(0.32) : pen.shadeColor(0.55));
      if (pen.random() < density) pen.line([at(u, nextV), at((u + nextU) / 2, nextV), at(nextU, nextV)], 0.42, 0.55, 2);
      if (pen.random() < density * 0.7)
        pen.line([at(nextU, v), at(nextU, (v + nextV) / 2), at(nextU, nextV)], 0.38, 0.5, 2);
    }
}

/** Tuiles : rangs festonnés, tuiles isolées plus claires ou plus sombres. */
export function drawTiles(pen: SettlementPen, at: Surface, rows: number, columns: number, density = 0.72) {
  for (let row = 1; row <= rows; row++)
    for (let column = 0; column < columns; column++) {
      const shift = (row % 2) * 0.5,
        u = Math.max(0, (column - shift) / columns),
        nextU = Math.min(1, (column + 1 - shift) / columns),
        v = (row - 1) / rows,
        nextV = row / rows,
        seamV = nextV - 0.1 / rows,
        tone = pen.random();
      if (tone < 0.3) pen.fill(patchOf(at, u, v, nextU, nextV), tone < 0.15 ? pen.light(0.24) : pen.shadeColor(0.6));
      if (row < rows && pen.random() < density)
        pen.line([at(u, seamV), at((u + nextU) / 2, nextV + 0.22 / rows), at(nextU, seamV)], 0.5, 0.62, 3);
      if (pen.random() < density * 0.3) pen.line([at(nextU, v), at(nextU, nextV)], 0.4, 0.45, 2);
    }
}

/** Brins de chaume. */
function drawThatch(pen: SettlementPen, at: Surface, count: number) {
  for (let i = 0; i < count; i++) {
    const u = (i + pen.random()) / count,
      v = pen.random(0, 0.6),
      endV = v + pen.random(0.2, 0.4);
    pen.line([at(u, v), at(u + 0.01, (v + endV) / 2), at(u - 0.01, endV)], 0.45, 0.5, 2);
  }
}

/** Joints entre des planches. */
function drawPlanks(pen: SettlementPen, at: Surface, count: number) {
  for (let i = 1; i < count; i++) {
    const u = i / count + pen.random(-0.01, 0.01);
    pen.line([at(u, 0), at(u, pen.random(0.7, 1))], 0.5, 0.6, 2);
  }
}

/** Couverture d'un pan de toit de `width` sur `height`. */
export function drawRoofing(pen: SettlementPen, roofing: Roofing, at: Surface, width: number, height: number) {
  if (roofing === 'thatch') return drawThatch(pen, at, width * THATCH_STRANDS);
  if (roofing === 'plank') return drawPlanks(pen, at, width / PLANK_WIDTH);
  const rows = Math.max(2, Math.round(height / TILE_HEIGHT)),
    columns = Math.max(3, Math.round(width / TILE_WIDTH));
  drawTiles(pen, at, rows, columns);
}

/** Colombages : poteaux, sablières et écharpes, une travée sur deux dans l'autre sens. */
export function drawTimber(pen: SettlementPen, at: Surface, width: number) {
  const bays = Math.max(2, Math.round(width / TIMBER_BAY_WIDTH)),
    color = pen.color(SETTLEMENT_COLORS.beam);
  const beam = (from: Point, to: Point, thickness = 1.15) =>
    pen.taperedLine([at(...from), at(...to)], thickness * pen.inkWidth, color, 0.85, 1);
  for (let i = 0; i <= bays; i++) beam([i / bays, 0], [i / bays, 1]);
  beam([0, 0.02], [1, 0.02]);
  beam([0, 0.5], [1, 0.5]);
  for (let i = 0; i < bays; i++) {
    const leansRight = (i + Math.round(width)) % 2 === 1;
    beam([(leansRight ? i : i + 1) / bays, 0.5], [(leansRight ? i + 1 : i) / bays, 1], 0.9);
  }
}
