/**
 * tree-ferns
 * La fougère arborescente de la jungle dans chaque style : tronc court et écailleux, longues frondes qui retombent,
 * crosses encore enroulées. La troisième silhouette a deux troncs.
 */
import { type Point, smoothCurve } from '../../../sea-waves/wave-brush.js';
import { BRIGANDINE_INK, paintBrigandineShadow } from '../brigandine-trees.js';
import { DND_INK, drawInkGround } from '../ink-trees.js';
import { PAINTED_INK, paintPaintedShadow } from '../painted-trees.js';
import { drawPirateGround, PIRATE_INK } from '../pirate-trees.js';
import type { LeafTones, TreePen } from '../tree-pen.js';
import { drawLimb, drawTrunk } from '../tree-trunks.js';
import { paintWatercolorShadow } from '../watercolor-trees.js';
import { brushFrond, drawScallopedFrond, drawToothedFrond, inkFrond, paintFrond } from './frond-painters.js';
import { crownFronds, frondAxis } from './frond-shapes.js';

/** Troncs de chaque silhouette, du pied au cœur de la couronne. */
const FERN_TRUNKS: Point[][][] = [
  [
    [
      [0, 1],
      [3, -20],
      [1, -40],
    ],
  ],
  [
    [
      [0, 1],
      [-4, -20],
      [-2, -50],
    ],
  ],
  [
    [
      [4, 1],
      [11, -18],
      [19, -38],
    ],
    [
      [-3, 1],
      [-9, -28],
      [-15, -62],
    ],
  ],
];
const WATERCOLOR_TONES: LeafTones = { light: '#c4e07f', mid: '#86b850', dark: '#4d8640' };
const BRIGANDINE_TONES: LeafTones = { light: '#d0d0cc', mid: '#9b9b97', dark: '#61615e' };
const INK_TONES: LeafTones = { light: '#faf4e2', mid: '#ebdfbf', dark: '#c6b68f' };
const PAINTED_TONES: LeafTones = { light: '#c6dd52', mid: '#7fb23a', dark: '#3f7a30' };
const PIRATE_TONES: LeafTones = { light: '#ead9a4', mid: '#cbb175', dark: '#997b46' };
/** Longueur des frondes d'une fougère double : celle de devant, plus basse, puis la grande. */
const SMALL_TWIN_LENGTH = 31;
const TALL_TWIN_LENGTH = 37;
/** Ouverture de la couronne. */
const CROWN_SPREAD = 0.95;
/** Fibres peintes sur le tronc de l'aquarelle. */
const TRUNK_FIBERS = 26;

/** Couronne d'un tronc : nombre de frondes d'un pied seul ou double, longueur et retombée d'un pied seul. */
interface FernCrown {
  singleCount: number;
  twinCount: number;
  length: number;
  spread?: number;
  /** Retombée ajoutée aux frondes des côtés. */
  sideDroop?: number;
  wind?: number;
}

/** Nervures de la couronne d'un tronc, du fond vers l'avant ; `side` va de -1 à gauche à 1 à droite. */
function fernAxes(pen: TreePen, trunk: Point[], isTwin: boolean, crown: FernCrown) {
  const heart = trunk[2],
    { singleCount, twinCount, spread = CROWN_SPREAD, sideDroop = 34, wind = 0 } = crown,
    twinLength = heart[0] > 0 ? SMALL_TWIN_LENGTH : TALL_TWIN_LENGTH,
    reach = isTwin ? twinLength : crown.length;
  return crownFronds(pen.random, isTwin ? twinCount : singleCount, spread).map(({ side, angle, length }) => ({
    axis: frondAxis(heart, angle, reach * length, 8 + Math.abs(side) * sideDroop, wind),
    side,
  }));
}

/** Crosse de fougère encore enroulée, haute de `height`. */
function drawCrosier(pen: TreePen, [x, y]: Point, side: number, height: number, width: number, color: string) {
  const curl: Point[] = [
    [x, y],
    [x + side * 2, y - height * 0.6],
    [x + side * 5, y - height],
    [x + side * 9, y - height + 1.5],
    [x + side * 8.5, y - height + 5.5],
    [x + side * 5.5, y - height + 4.2],
  ];
  pen.stroke(curl, width, color, 0.55);
}

/** Écailles du tronc : un petit chevron de demi-largeur `halfWidth` à chaque abscisse de `offsets`. */
function drawTrunkScales(
  pen: TreePen,
  points: Point[],
  scale: { offsets: number[]; halfWidth: number; rise: number; sag: number; lineWidth: number; color: string },
) {
  const { offsets, halfWidth, rise, sag, lineWidth, color } = scale;
  for (const [x, y] of points)
    for (const offset of offsets) {
      const middleX = x + offset;
      pen.stroke(
        [
          [middleX - halfWidth, y - rise],
          [middleX, y + sag],
          [middleX + halfWidth, y - rise],
        ],
        lineWidth,
        color,
        0.3,
      );
    }
}

/** Fougère de l'aquarelle : frondes au pinceau, tronc fibreux. */
export function drawWatercolorFern(pen: TreePen, variant: number) {
  const trunks = FERN_TRUNKS[variant],
    crown = { singleCount: 9, twinCount: 8, length: 52, spread: 0.92 };
  paintWatercolorShadow(pen, 22);
  for (const trunk of trunks) {
    drawLimb(pen, trunk, 7, 6, '#6e5138');
    brushTrunkFibers(pen, trunk);
    for (const { axis, side } of fernAxes(pen, trunk, trunks.length > 1, crown))
      brushFrond(pen, axis, 6.6, WATERCOLOR_TONES, side < 0 ? 0.75 : 0.4);
    drawCrosier(pen, trunk[2], 1, 15, 2.2, WATERCOLOR_TONES.dark);
    drawCrosier(pen, trunk[2], -1, 12, 2, WATERCOLOR_TONES.mid);
  }
}

/** Fibres claires et sombres, en désordre sur le tronc. */
function brushTrunkFibers(pen: TreePen, trunk: Point[]) {
  const curve = smoothCurve(trunk, 8);
  for (let i = 0; i < TRUNK_FIBERS; i++) {
    const [x, y] = curve[2 + Math.floor(pen.random() * 14)],
      fiber = [6, 6, 7].map((spread, step): Point => [x + (pen.random() - 0.5) * spread, y - 6 + step * 3]);
    pen.stroke(fiber, 1.2, i % 2 ? '#4d3826' : '#93714c', 0.3);
  }
}

/** Fougère de Brigandine : frondes raides en dents de scie, nervures claires. */
export function drawBrigandineFern(pen: TreePen, variant: number) {
  const trunks = FERN_TRUNKS[variant],
    crown = { singleCount: 8, twinCount: 7, length: 52 },
    look = { teeth: { count: 9, depth: 0.5 }, outline: 2, ink: BRIGANDINE_INK, litVein: '#efefeb' };
  paintBrigandineShadow(pen, 22);
  for (const trunk of trunks) {
    drawTrunk(pen, trunk, { startWidth: 7, endWidth: 7, color: '#4a4a48', ink: BRIGANDINE_INK, barkLines: 0 });
    const scales = { offsets: [-2, 2], halfWidth: 1.6, rise: 1.5, sag: 1, lineWidth: 1.2, color: '#a5a5a1' };
    drawTrunkScales(pen, smoothCurve(trunk, 6).slice(1, -1), scales);
    for (const { axis, side } of fernAxes(pen, trunk, trunks.length > 1, crown))
      drawToothedFrond(pen, axis, 7, BRIGANDINE_TONES, { ...look, isShaded: side > 0 });
  }
}

/** Fougère à la plume, avec ses crosses et les fibres du tronc. */
export function drawInkFern(pen: TreePen, variant: number) {
  const trunks = FERN_TRUNKS[variant],
    crown = { singleCount: 8, twinCount: 6, length: 52 };
  drawInkGround(pen, 22);
  for (const trunk of trunks) {
    drawTrunk(pen, trunk, { startWidth: 7, endWidth: 6.5, color: '#b9a67c', ink: DND_INK, barkLines: 0 });
    for (const [x, y] of smoothCurve(trunk, 7).slice(1))
      for (const offset of [-2.4, 0, 2.4]) {
        const fiber: Point[] = [
          [x + offset, y - 2],
          [x + offset + 0.8, y],
          [x + offset, y + 2],
        ];
        pen.stroke(fiber, 1.1, DND_INK, 0.25);
      }
    drawCrosier(pen, trunk[2], 1, 22, 2.6, DND_INK);
    drawCrosier(pen, trunk[2], -1, 18, 2.4, DND_INK);
    for (const { axis, side } of fernAxes(pen, trunk, trunks.length > 1, crown))
      inkFrond(pen, axis, 6, INK_TONES, { ink: DND_INK, isShaded: side > 0 });
  }
}

/** Fougère peinte, d'un vert vif. */
export function drawPaintedFern(pen: TreePen, variant: number) {
  const trunks = FERN_TRUNKS[variant],
    crown = { singleCount: 8, twinCount: 6, length: 51 };
  paintPaintedShadow(pen, 24);
  for (const trunk of trunks) {
    drawTrunk(pen, trunk, { startWidth: 9, endWidth: 8, color: '#6d4427', ink: PAINTED_INK, barkLines: 0 });
    const scales = { offsets: [-2.5, 2.2], halfWidth: 2, rise: 2, sag: 1, lineWidth: 1.9, color: '#a87443' };
    drawTrunkScales(pen, smoothCurve(trunk, 5).slice(1), scales);
    drawCrosier(pen, trunk[2], 1, 22, 5, PAINTED_INK);
    drawCrosier(pen, trunk[2], 1, 22, 2.8, PAINTED_TONES.light);
    for (const { axis, side } of fernAxes(pen, trunk, trunks.length > 1, crown))
      paintFrond(pen, axis, 7, PAINTED_TONES, { ink: PAINTED_INK, isShaded: side > 0 });
  }
}

/** Fougère du pirate, aux frondes festonnées. */
export function drawPirateFern(pen: TreePen, variant: number) {
  const trunks = FERN_TRUNKS[variant],
    crown = { singleCount: 8, twinCount: 6, length: 50, sideDroop: 33, wind: 4 };
  drawPirateGround(pen, 22);
  for (const trunk of trunks) {
    drawTrunk(pen, trunk, { startWidth: 7.5, endWidth: 7, color: '#8d6d3e', ink: PIRATE_INK, barkLines: 0 });
    const scales = { offsets: [0], halfWidth: 3.4, rise: 1.5, sag: 1.8, lineWidth: 1.5, color: PIRATE_INK };
    drawTrunkScales(pen, smoothCurve(trunk, 6).slice(1), scales);
    drawCrosier(pen, trunk[2], 1, 21, 3, PIRATE_INK);
    drawCrosier(pen, trunk[2], -1, 16, 2.6, PIRATE_INK);
    for (const { axis, side } of fernAxes(pen, trunk, trunks.length > 1, crown))
      drawScallopedFrond(pen, axis, 6.2, PIRATE_TONES, { ink: PIRATE_INK, isShaded: side > 0 });
  }
}
