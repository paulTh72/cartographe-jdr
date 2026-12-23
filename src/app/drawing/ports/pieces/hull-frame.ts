/**
 * hull-frame
 * Le navire en construction d'un chantier naval : cale et étais, bordé à mi-hauteur, membrures nues, étrave et échelle.
 */
import { type Point, type Surface } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';

const { wood, darkWood, hutWall } = SETTLEMENT_COLORS;
/** Le bordé monte jusqu'à cette hauteur (0 : haut des membrures, 1 : quille). */
const PLANKING_TOP = 0.42;
const PLANK_SEAMS = [0.52, 0.63, 0.74, 0.86];
const PLANK_BUTTS = 16;
const RIB_COUNT = 13;
const FAR_RIB_COUNT = 12;
const EDGE_POINTS = 16;
const LADDER_RUNGS = 6;

/** Ce que dépasse `share` au-delà de `start` : la coque se relève vers l'étrave. */
const beyond = (share: number, start: number) => Math.max(0, share - start);

/** Dessine la coque, le milieu de sa cale en (x, y). */
export function drawHullFrame(pen: SettlementPen, x: number, y: number) {
  drawSlipway(pen, x, y);
  const flank = flankAt(x, y);
  for (let i = 1; i < FAR_RIB_COUNT; i++) {
    const u = i / FAR_RIB_COUNT,
      [ribX, ribY] = flank(u, 0);
    pen.taperedLine([[ribX + 3.4, ribY + 1.4], [ribX + 3, ribY + 7], flank(u, 0.62)], 1.5, pen.color(darkWood), 0.7, 3);
  }
  drawPlanking(pen, flank);
  for (let i = 0; i < RIB_COUNT; i++) {
    const u = i / (RIB_COUNT - 1);
    drawTimberCurve(pen, [flank(u, -0.04), flank(u, 0.12), flank(u, 0.27), flank(u, 0.44)], 1.35, hutWall);
  }
  pen.line(edgeOf(flank, 0.14), 1.2, 1, 2);
  drawTimberCurve(pen, [flank(1, 0.9), flank(1.02, 0.5), flank(1.03, 0.1), flank(1.05, -0.22)], 1.7, wood);
  drawLadder(pen, x, y);
}

/** Étais, quille de la cale et traverses. */
function drawSlipway(pen: SettlementPen, x: number, y: number) {
  for (const dx of [-17, -6, 6, 17]) pen.post([x + dx, y + 2], [x + dx + 3, y - 6], 2, 1.1, darkWood);
  pen.post([x - 25, y + 1.4], [x + 25, y + 1.4], 2.6, 1.5, darkWood);
  for (let dx = -22; dx < 22; dx += 5.4) pen.post([x + dx, y + 2.4], [x + dx + 1.4, y + 0.2], 2, 1.1, wood);
}

/** Flanc de la coque : u de la poupe à l'étrave, v du haut des membrures à la quille. */
function flankAt(x: number, y: number): Surface {
  return (u, v) => {
    const topX = x - 24 + 50 * u,
      topY = y - 13 - 7 * (2 * u - 1) ** 2 - beyond(u, 0.8) * 22,
      keelX = x - 19 + 36 * u + beyond(u, 0.85) * 20,
      keelY = y - 1.2 - beyond(u, 0.85) * 24,
      bulge = u > 0.7 ? 2.2 : u < 0.2 ? -1 : 0;
    return [topX + (keelX - topX) * v + Math.sin(v * Math.PI) * bulge, topY + (keelY - topY) * v];
  };
}

/** Ligne de la coque à la hauteur `v`. */
function edgeOf(flank: Surface, v: number): Point[] {
  return Array.from({ length: EDGE_POINTS + 1 }, (_, i) => flank(i / EDGE_POINTS, v));
}

/** Bordé déjà posé, avec ses virures et ses abouts. */
function drawPlanking(pen: SettlementPen, flank: Surface) {
  const outline = [...edgeOf(flank, PLANKING_TOP), ...edgeOf(flank, 1).reverse()],
    rows = [PLANKING_TOP, ...PLANK_SEAMS];
  pen.face(outline, wood, {
    shade: 0.9,
    drawTexture: () => {
      for (const v of PLANK_SEAMS) pen.line(edgeOf(flank, v), 0.5, 0.8, 2);
      for (let i = 0; i < PLANK_BUTTS; i++) {
        const u = pen.random(0.05, 0.95),
          v = rows[i % rows.length];
        pen.segment(flank(u, v), flank(u, v + 0.11), 0.4, 0.7);
      }
    },
  });
  pen.line(outline, 1.1, 1, 1);
}

/** Pièce de bois courbe : une âme de couleur entre deux bords d'encre. */
function drawTimberCurve(pen: SettlementPen, points: Point[], width: number, hexColor: string) {
  pen.taperedLine(points, (width + 1.2) * pen.inkWidth, pen.style.ink, 0.8, 4);
  pen.taperedLine(points, width, pen.color(hexColor), 0.8, 4);
}

/** Échelle appuyée contre la coque. */
function drawLadder(pen: SettlementPen, x: number, y: number) {
  for (const dx of [-9, -6.4]) pen.segment([x + dx, y + 2], [x + dx + 1.9, y - 13], 0.8);
  for (let i = 1; i <= LADDER_RUNGS; i++) {
    const rungX = x - 9 + i * 0.28,
      rungY = y + 2 - i * 2.1;
    pen.segment([rungX, rungY], [rungX + 2.6, rungY], 0.55);
  }
}
