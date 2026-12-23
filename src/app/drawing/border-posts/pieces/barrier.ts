/**
 * barrier
 * Ce qui arrête les voyageurs : la barrière rayée à contrepoids, la guérite du garde et la chaîne tendue.
 */
import { type Point, pointBetween, pointsAround } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import { drawTuft } from '../../settlements/buildings/greenery.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { boxFaces, rectangle } from '../../settlements/tools/shapes.js';
import { drawMasonry, surfaceBetween } from '../../settlements/tools/textures.js';

/** Les deux couleurs des rayures : la foncée, puis la claire. */
export type StripeColors = [string, string];

/** Une barrière : son pied, la longueur de son bras, et de combien le bout du bras est levé. */
export interface BarrierPlace {
  x: number;
  y: number;
  reach: number;
  lift?: number;
}

/** Hauteur du pivot au-dessus du sol, et bout du bras qui dépasse derrière lui. */
const PIVOT_HEIGHT = 8.5;
const TAIL_LENGTH = 7;
/** Demi-épaisseur du bras, au pivot puis au bout : assez gros pour se lire à la taille de la carte. */
const ARM_HALF_START = 2.6;
const ARM_HALF_END = 1.9;
/** Longueur d'une rayure du bras. */
const ARM_STRIPE_LENGTH = 5.6;
/** Guérite. */
const BOX_WIDTH = 9;
const BOX_HEIGHT = 14;
const BOX_DEPTH = 5;
const BOX_STRIPE_HEIGHT = 3.6;
const BOX_STRIPE_SLOPE = 5;
/** Maillons d'une chaîne par unité de longueur. */
const LINKS_PER_UNIT = 0.42;

/** Barrière rayée : fourche d'appui, bras, contrepoids de pierre et pivot. */
export function drawBarrier(pen: SettlementPen, { x, y, reach, lift = 0 }: BarrierPlace, stripes: StripeColors) {
  const pivot: Point = [x, y - PIVOT_HEIGHT],
    length = Math.hypot(reach, lift),
    end: Point = [pivot[0] + reach, pivot[1] - lift],
    tail = pointBetween(pivot, end, (-TAIL_LENGTH * Math.sign(length)) / length);
  drawRestingFork(pen, x + reach - 1, y, PIVOT_HEIGHT);
  drawCounterweight(pen, tail);
  drawStripedArm(pen, tail, end, stripes);
  pen.post([x, y], [x, y - PIVOT_HEIGHT - 3], 4.6, 2.9, SETTLEMENT_COLORS.wood);
  pen.segment([x - 0.5, y - 1], [x - 0.4, y - PIVOT_HEIGHT + 2], 0.4, 0.6);
  drawPostFoot(pen, x, y);
  drawPostFoot(pen, x + reach - 1, y);
  pen.dot(pivot, 1.3, pen.style.ink);
  pen.dot([pivot[0] - 0.2, pivot[1] - 0.2], 0.6, pen.color(SETTLEMENT_COLORS.stone));
}

/** Terre tassée et herbe au pied d'un poteau : sans elles, il paraît coupé net. */
export function drawPostFoot(pen: SettlementPen, x: number, y: number) {
  const mound = pointsAround([x, y], '-4.2,1 -2.6,-1 0,-1.5 2.8,-0.9 4.6,1');
  pen.fill(mound, pen.color(SETTLEMENT_COLORS.earth));
  pen.line(mound, 0.8, 0.9);
  pen.segment([x + 0.8, y + 0.2], [x + 2.6, y + 0.5], 0.5, 0.6);
  drawTuft(pen, x - 3.4, y + 0.8);
}

/** Fourche de bois où le bras se pose. */
function drawRestingFork(pen: SettlementPen, x: number, y: number, height: number) {
  pen.post([x, y], [x, y - height + 2], 3.4, 2, SETTLEMENT_COLORS.wood);
  for (const side of [-1, 1])
    pen.post([x, y - height + 3], [x + side * 2.4, y - height - 2], 2.2, 1.1, SETTLEMENT_COLORS.wood);
}

/** Pierre cerclée de corde, pendue à l'arrière du bras. */
function drawCounterweight(pen: SettlementPen, [x, y]: Point) {
  const stone = pointsAround([x + 0.8, y], '-2.6,0.6 -3,4.6 -1.6,6.2 1.8,6.2 3,4.4 2.5,0.6 0,-0.4');
  pen.outlinedFace(stone, SETTLEMENT_COLORS.darkStone, 0.95, { shade: 0.6 });
  pen.line(pointsAround([x + 0.8, y], '-2.8,3.2 0,3.9 2.8,3'), 0.6);
  pen.line(pointsAround([x + 0.8, y], '0.2,-0.6 -0.2,2 0.1,6'), 0.5, 0.8);
}

/** Bras de la barrière, en rayures obliques. */
function drawStripedArm(pen: SettlementPen, from: Point, to: Point, stripes: StripeColors) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    count = Math.round(length / ARM_STRIPE_LENGTH),
    acrossX = (to[1] - from[1]) / length,
    acrossY = -(to[0] - from[0]) / length;
  const edge = (share: number, side: number): Point => {
    const [x, y] = pointBetween(from, to, share),
      half = ARM_HALF_START + (ARM_HALF_END - ARM_HALF_START) * share;
    return [x + acrossX * half * side, y + acrossY * half * side];
  };
  const outline = [edge(0, 1), edge(1, 1), edge(1, -1), edge(0, -1)],
    slant = 0.35 / count;
  pen.fill(outline, pen.color(stripes[1]));
  pen.clipTo(outline, () => {
    for (let i = 0; i < count; i += 2) {
      const start = i / count,
        next = (i + 1) / count;
      pen.fill(
        [edge(start + slant, 1), edge(next + slant, 1), edge(next - slant, -1), edge(start - slant, -1)],
        pen.color(stripes[0]),
      );
    }
    pen.taperedLine([edge(0, -0.7), edge(1, -0.7)], 1.1, pen.shadeColor(1), 0.8, 2);
    pen.taperedLine([edge(0.02, 0.6), edge(0.9, 0.6)], 0.5, pen.light(0.4), 0.3, 2);
  });
  pen.outline(outline, 1.05);
}

/** Guérite rayée : une niche sombre sous un petit toit pointu ; (x, y) est son coin avant gauche. */
export function drawSentryBox(pen: SettlementPen, x: number, y: number, stripes: StripeColors, roof: string) {
  const { front, side } = boxFaces(x, y, BOX_WIDTH, BOX_HEIGHT, BOX_DEPTH),
    middle = x + BOX_WIDTH / 2;
  drawStripedPanel(pen, side, stripes, 0.6);
  drawStripedPanel(pen, front, stripes, 0);
  const niche = pointsAround([middle, y], '-2.6,0 -2.6,-7.6 -1.6,-9.6 0,-10.3 1.6,-9.6 2.6,-7.6 2.6,0');
  pen.fill(niche, pen.color(SETTLEMENT_COLORS.opening));
  pen.outline(niche, 0.8);
  pen.segment([middle + 1.2, y - 0.4], [middle + 1.2, y - 8.6], 0.5, 0.7);
  drawSentryRoof(pen, x, y - BOX_HEIGHT, roof);
}

/** Panneau à rayures obliques, plus sombre sur le côté. */
function drawStripedPanel(pen: SettlementPen, face: Point[], stripes: StripeColors, dark: number) {
  const left = Math.min(...face.map(([x]) => x)),
    right = Math.max(...face.map(([x]) => x)),
    top = Math.min(...face.map(([, y]) => y)),
    bottom = Math.max(...face.map(([, y]) => y));
  pen.outlinedFace(face, stripes[1], 1, {
    dark,
    shade: 0.4,
    drawTexture: () => {
      for (let y = top - BOX_STRIPE_HEIGHT; y < bottom + BOX_STRIPE_SLOPE; y += BOX_STRIPE_HEIGHT * 2) {
        const band: Point[] = [
          [left, y],
          [right, y - BOX_STRIPE_SLOPE],
          [right, y - BOX_STRIPE_SLOPE + BOX_STRIPE_HEIGHT],
          [left, y + BOX_STRIPE_HEIGHT],
        ];
        pen.fill(band, pen.color(stripes[0]));
      }
      pen.fill(face, pen.shadeColor(dark));
    },
  });
}

/** Toit pointu de la guérite, à deux pans visibles, et sa boule. */
function drawSentryRoof(pen: SettlementPen, x: number, y: number, roof: string) {
  const peak: Point = [x + (BOX_WIDTH + BOX_DEPTH) / 2, y - 9],
    left: Point = [x - 1.4, y + 0.8],
    middle: Point = [x + BOX_WIDTH + 0.6, y + 1],
    right: Point = [x + BOX_WIDTH + BOX_DEPTH + 1.4, y - 1.6];
  pen.outlinedFace([middle, peak, right], roof, 0.9, { dark: 0.6, shade: 0.2 });
  pen.outlinedFace([left, peak, middle], roof, 1.05, { shade: 0.5 });
  for (const share of [0.38, 0.68]) {
    const from = pointBetween(peak, left, share),
      to = pointBetween(peak, middle, share);
    pen.line([from, [(from[0] + to[0]) / 2, from[1] + 0.8], to], 0.5, 0.7, 3);
  }
  pen.dot([peak[0], peak[1] - 0.8], 1.2, pen.style.ink);
  pen.dot([peak[0] - 0.1, peak[1] - 0.9], 0.7, pen.color(SETTLEMENT_COLORS.gold));
}

/** Chaîne qui pend entre deux poteaux. */
export function drawChain(pen: SettlementPen, from: Point, to: Point, sag: number) {
  const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) * LINKS_PER_UNIT);
  const linkAt = (share: number): Point => {
    const [x, y] = pointBetween(from, to, share);
    return [x, y + sag * 4 * share * (1 - share)];
  };
  for (let i = 0; i < count; i++) {
    const start = linkAt(i / count),
      end = linkAt((i + 1.15) / count);
    pen.taperedLine([start, end], i % 2 ? 1.5 : 2.5, pen.style.ink, 0.8, 1);
    if (i % 2 === 0) pen.taperedLine([start, end], 1.1, pen.color(SETTLEMENT_COLORS.stone), 0.8, 1);
  }
}

/** Borne de pierre gravée d'une couronne, au bord de la route ; (x, y) est le milieu de son pied. */
export function drawBorderStone(pen: SettlementPen, x: number, y: number) {
  const stone = pointsAround([x, y], '-3.2,0.4 -3,-6.6 -1.8,-9 0.4,-9.8 2.4,-8.6 3.2,-6.2 3.5,0.4'),
    face = rectangle(x - 3, y, 6, 9);
  pen.outlinedFace(stone, SETTLEMENT_COLORS.stone, 1.1, {
    shade: 0.9,
    drawTexture: () => drawMasonry(pen, surfaceBetween(face[1], face[2], face[3], face[0]), 3, 2, 0.25),
  });
  pen.line(
    pointsAround([x, y], '-1.6,-3.8 -1.8,-6.6 -0.8,-5.4 0.1,-7.2 1,-5.4 1.9,-6.6 1.7,-3.8 -1.6,-3.8'),
    0.6,
    1,
    1,
  );
}
