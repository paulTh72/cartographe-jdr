/**
 * small-props
 * Petits éléments de la vie d'un lieu : puits, meule de foin, clôture, champ, étal de marché, ponts de pierre.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { rectangle } from '../tools/shapes.js';
import { drawMasonry, patchOf, surfaceBetween } from '../tools/textures.js';
import { drawDrum } from './round-towers.js';

const WHEAT = '#d3b45f';
const FURROWS = 8;
/** Rayures d'un étal. */
const STALL_STRIPES = 5;

/** Puits couvert. */
export function drawWell(pen: SettlementPen, x: number, y: number) {
  drawDrum(pen, x, y, 3.6, 3.4, SETTLEMENT_COLORS.stone);
  const mouth = Array.from({ length: 16 }, (_, i): Point => {
    const angle = (i * Math.PI) / 8;
    return [x + 2.8 * Math.cos(angle), y - 3.3 + 0.8 * Math.sin(angle)];
  });
  pen.fill(mouth, pen.color(SETTLEMENT_COLORS.opening));
  for (const dx of [-3, 3]) pen.segment([x + dx, y - 2.6], [x + dx, y - 9], 1.2);
  pen.outlinedFace(pointsAround([x, y], '-5,-8.4 -1,-12 5,-12 5.4,-8.4'), SETTLEMENT_COLORS.brown, 0.9);
}

/** Meule de foin. */
export function drawHaystack(pen: SettlementPen, x: number, y: number) {
  const outline = smoothCurve(pointsAround([x, y], '-5,0 -4.4,-5 0,-9.5 4.4,-5 5,0 0,1 -5,0'), 5);
  pen.face(outline, SETTLEMENT_COLORS.thatch, {
    shade: 0.9,
    drawTexture: () => {
      for (let i = 0; i < 16; i++) {
        const dx = pen.random(-4, 4),
          strawY = y - pen.random(0, 7);
        pen.line(
          [
            [x + dx, strawY],
            [x + dx * 1.1, strawY + 1.4],
            [x + dx * 1.2, strawY + 2.6],
          ],
          0.5,
          0.6,
          2,
        );
      }
    },
  });
  pen.line(outline, 1.05, 1, 1);
}

/** Clôture de bois. */
export function drawFence(pen: SettlementPen, x: number, y: number, spans: number) {
  for (let i = 0; i <= spans; i++) pen.segment([x + i * 4, y + i * 0.5], [x + i * 4 + 0.2, y - 4.6 + i * 0.5], 1.2);
  for (const height of [1.6, 3.5]) {
    const railY = y - height;
    pen.line(
      [
        [x - 1, railY],
        [x + spans * 2, railY + spans * 0.25 + 0.3],
        [x + spans * 4 + 1, railY + spans * 0.5],
      ],
      0.8,
      1,
      3,
    );
  }
}

/** Champ de blé, fondu sur ses deux côtés. */
export function drawField(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const at = surfaceBetween([x + 5, y - height], [x + width + 5, y - height], [x + width, y], [x, y]);
  const drawFurrows = () => {
    pen.fill(patchOf(at, 0, 0, 1, 1), pen.color(WHEAT));
    for (let furrow = 0; furrow < FURROWS; furrow++) {
      const u = furrow / (FURROWS - 1);
      pen.line([at(u, 0), at(u + 0.01, 0.5), at(u, 1)], 0.55, 0.65, 2);
      for (let i = 0; i < 4; i++) {
        const ear = at((furrow + 0.5) / FURROWS, (i + pen.random(0.1, 0.9)) / 4);
        pen.line(pointsAround(ear, '-0.8,-1.4 0,0 0.8,-1.4'), 0.45, 0.6, 2);
      }
    }
  };
  pen.drawFaded(drawFurrows, {
    from: [x, 0],
    to: [x + width + 5, 0],
    stops: [
      [0, 0.2],
      [0.2, 1],
      [0.8, 1],
      [1, 0.2],
    ],
  });
}

/** Étal de marché sous une toile rayée. */
export function drawStall(pen: SettlementPen, x: number, y: number, hexColor: string) {
  const counter = rectangle(x, y, 10, 6);
  pen.fill(counter, pen.color(SETTLEMENT_COLORS.wood));
  pen.outline(counter, 0.9);
  for (let i = 0; i < STALL_STRIPES; i++) {
    const front = x - 1 + i * 2.4,
      back = x + 1 + i * 1.8,
      stripe: Point[] = [
        [front, y - 5.5],
        [back, y - 11],
        [back + 1.8, y - 11],
        [front + 2.4, y - 5.5],
      ];
    pen.fill(stripe, pen.color(i % 2 ? SETTLEMENT_COLORS.white : hexColor));
  }
  pen.outline(pointsAround([x, y], '-1,-5.5 1,-11 10,-11 11,-5.5'), 1);
}

/** Pont de pierre à deux arches qui part de (x, y) vers la gauche et vers nous. */
export function drawStoneBridge(pen: SettlementPen, x: number, y: number, width: number, length: number) {
  const endX = x - length,
    endY = y + length * 0.42,
    deck = surfaceBetween([x, y], [x + width, y], [endX + width, endY], [endX, endY]),
    side = surfaceBetween(
      [x + width, y - 2.6],
      [endX + width, endY - 2.6],
      [endX + width, endY + 2.4],
      [x + width, y + 6.4],
    ),
    parapet: Point[] = [
      [x, y - 2.6],
      [endX, endY - 2.6],
      [endX, endY],
      [x, y],
    ];
  pen.face(patchOf(deck, 0, 0, 1, 1), SETTLEMENT_COLORS.earth, { shade: 0.2 });
  for (let i = 1; i < 9; i++) pen.segment(deck(0.08, i / 9), deck(0.92, i / 9), 0.5, 0.5);
  pen.outlinedFace(parapet, SETTLEMENT_COLORS.stone, 0.95, { shade: 0.2 });
  pen.face(patchOf(side, 0, 0, 1, 1), SETTLEMENT_COLORS.stone, {
    dark: 0.2,
    shade: 0.3,
    drawTexture: () => drawMasonry(pen, side, 3, 9, 0.6),
  });
  for (const center of [0.3, 0.7]) {
    const arch = pointsAround([center, 0], '-0.13,1 -0.1,0.6 0,0.42 0.1,0.62 0.13,1').map(([u, v]) => side(u, v));
    pen.fill(arch, pen.color(SETTLEMENT_COLORS.opening));
    pen.line(arch, 0.9);
  }
  pen.outline(patchOf(side, 0, 0, 1, 1), 1.1);
}
