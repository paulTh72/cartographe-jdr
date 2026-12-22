/**
 * palm-trees
 * Le palmier de la jungle dans chaque style : cocotier au pinceau, à la plume ou peint, palmier à éventails en
 * Brigandine, cocotier couché par le vent de mer en pirate. La troisième silhouette a deux troncs.
 */
import { blendColors } from '../../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../../sea-waves/wave-brush.js';
import { BRIGANDINE_INK, paintBrigandineShadow } from '../brigandine-trees.js';
import { DND_INK, drawInkGround } from '../ink-trees.js';
import { PAINTED_INK, paintPaintedShadow } from '../painted-trees.js';
import { drawPirateGround, PIRATE_INK } from '../pirate-trees.js';
import { leafTone, type LeafTones, type TreePen } from '../tree-pen.js';
import { drawLimb, drawTrunk } from '../tree-trunks.js';
import { paintWatercolorShadow } from '../watercolor-trees.js';
import { brushFrond, drawToothedFrond, inkFrond, paintFrond } from './frond-painters.js';
import { besideAxis, crownFronds, frondAxis } from './frond-shapes.js';

/** Troncs de chaque silhouette, du pied au cœur de la couronne. */
const PALM_TRUNKS: Point[][][] = [
  [
    [
      [0, 1],
      [3, -30],
      [9, -60],
      [18, -84],
    ],
  ],
  [
    [
      [0, 1],
      [-1, -34],
      [-5, -66],
      [-12, -92],
    ],
  ],
  [
    [
      [4, 1],
      [10, -28],
      [19, -54],
      [27, -70],
    ],
    [
      [-3, 1],
      [-6, -34],
      [-11, -68],
      [-17, -94],
    ],
  ],
];
/** Les mêmes, courbés par le vent de mer. */
const WINDSWEPT_TRUNKS: Point[][][] = [
  [
    [
      [-14, 1],
      [-10, -24],
      [2, -52],
      [20, -76],
    ],
  ],
  [
    [
      [-6, 1],
      [-9, -30],
      [-4, -62],
      [9, -90],
    ],
  ],
  [
    [
      [-6, 1],
      [4, -20],
      [18, -38],
      [34, -50],
    ],
    [
      [-12, 1],
      [-15, -32],
      [-10, -66],
      [2, -92],
    ],
  ],
];
const WATERCOLOR_TONES: LeafTones = { light: '#a8cf74', mid: '#62a050', dark: '#356f3c' };
const BRIGANDINE_TONES: LeafTones = { light: '#b4b4b0', mid: '#7c7c78', dark: '#464644' };
const INK_TONES: LeafTones = { light: '#f4ebd2', mid: '#e2d5b0', dark: '#bfae86' };
const PAINTED_TONES: LeafTones = { light: '#a5cc48', mid: '#5a9a36', dark: '#2d6530' };
const PIRATE_TONES: LeafTones = { light: '#e8d59c', mid: '#c9ae6e', dark: '#93753f' };
/** Places des trois noix de coco autour du cœur. */
const COCONUT_SPOTS: Point[] = [
  [-4, 4],
  [3, 5],
  [-0.5, 7],
];
/** Feuilles en éventail : direction en degrés, distance au cœur et lumière, du fond vers l'avant. */
const FAN_LEAVES: [number, number, number][] = [
  [-90, 23, 0.5],
  [-130, 24, 0.7],
  [-50, 24, 0.35],
  [-172, 25, 0.7],
  [-8, 25, 0.3],
  [150, 21, 0.6],
  [30, 21, 0.25],
  [-95, 9, 0.6],
];
/** Doigts d'une feuille en éventail. */
const FAN_FINGERS = 11;
/** Les couronnes du palmier double sont un peu plus petites, pour ne pas se gêner. */
const TWIN_FAN_SCALE = 0.82;
const TWIN_WINDSWEPT_SCALE = 0.86;

/** Largeur du tronc au pied et au cœur, puis nombre, couleur et épaisseur de ses anneaux. */
interface TrunkRings {
  startWidth: number;
  endWidth: number;
  count: number;
  color: string;
  lineWidth: number;
}

/** Anneaux du tronc, un peu bombés vers le haut. */
function drawTrunkRings(pen: TreePen, trunk: Point[], rings: TrunkRings) {
  const curve = smoothCurve(trunk, 12);
  for (let i = 1; i < rings.count; i++) {
    const share = i / rings.count,
      index = Math.round(share * (curve.length - 1)),
      halfWidth = (rings.startWidth + (rings.endWidth - rings.startWidth) * Math.pow(share, 0.7)) / 2,
      shift = (pen.random() - 0.5) * 0.8;
    const ring = [
      besideAxis(curve, index, -halfWidth),
      besideAxis(curve, index, 0, -1.1),
      besideAxis(curve, index, halfWidth),
    ].map(([x, y]): Point => [x, y + shift]);
    pen.stroke(ring, rings.lineWidth, rings.color, 0.4);
  }
}

/** Noix de coco au cœur de la couronne, cernées si le style a une encre. */
function drawCoconuts(pen: TreePen, [heartX, heartY]: Point, color: string, ink?: string) {
  for (const [dx, dy] of COCONUT_SPOTS) {
    const x = heartX + dx,
      y = heartY + dy;
    if (ink) pen.dab(x, y, 4, 4.2, 0, ink);
    pen.dab(x, y, 2.9, 3.1, 0, color);
    pen.dab(x - 0.9, y - 1, 1, 0.8, 0, blendColors(color, '#ffffff', 0.35));
  }
}

/** Cocotier de l'aquarelle, aux palmes en coups de pinceau. */
export function drawWatercolorPalm(pen: TreePen, variant: number) {
  paintWatercolorShadow(pen, 18);
  for (const trunk of PALM_TRUNKS[variant]) {
    const heart = trunk[3];
    drawLimb(pen, trunk, 5.6, 2.8, '#a5835a');
    drawTrunkRings(pen, trunk, { startWidth: 5.6, endWidth: 2.8, count: 15, color: '#7b5c3b', lineWidth: 1 });
    for (const { side, angle, length } of crownFronds(pen.random, 7, 1.34)) {
      const axis = frondAxis(heart, angle, 38 * length, 13 + Math.abs(side) * 17);
      brushFrond(pen, axis, 7, WATERCOLOR_TONES, side < 0 ? 0.72 : 0.38);
    }
    drawCoconuts(pen, [heart[0], heart[1] - 1], '#8a5f34');
  }
}

/** Palmier de Brigandine, aux feuilles raides en éventail. */
export function drawBrigandinePalm(pen: TreePen, variant: number) {
  const trunks = PALM_TRUNKS[variant],
    scale = trunks.length > 1 ? TWIN_FAN_SCALE : 1;
  paintBrigandineShadow(pen, 18);
  for (const trunk of trunks) {
    const [heartX, heartY] = trunk[3];
    drawTrunk(pen, trunk, { startWidth: 5.5, endWidth: 4, color: '#8a8a86', ink: BRIGANDINE_INK, barkLines: 0 });
    const rings = { startWidth: 6, endWidth: 4.4, count: 13, color: BRIGANDINE_INK, lineWidth: 1.3 };
    drawTrunkRings(pen, trunk, rings);
    for (const [degrees, distance, light] of FAN_LEAVES) {
      const angle = (degrees * Math.PI) / 180,
        x = heartX + Math.cos(angle) * distance * scale * 0.78,
        y = heartY + Math.sin(angle) * distance * scale * 0.72;
      pen.stroke(
        [
          [heartX, heartY],
          [(heartX + x) / 2, (heartY + y) / 2 - 2],
          [x, y],
        ],
        2.4,
        BRIGANDINE_INK,
        0.6,
      );
      drawFanLeaf(pen, [x, y], 14 * scale, angle, light);
    }
  }
}

/** Feuille en éventail : des doigts pointus autour du bout de la tige, chacun avec son pli. */
function drawFanLeaf(pen: TreePen, [x, y]: Point, radius: number, angle: number, light: number) {
  const outline: Point[] = [];
  for (let i = 0; i <= FAN_FINGERS * 2; i++) {
    const direction = angle - 1.75 + (3.5 * i) / (FAN_FINGERS * 2),
      reach = i % 2 ? radius * (0.95 + pen.random() * 0.14) : radius * 0.55;
    outline.push([x + Math.cos(direction) * reach, y + Math.sin(direction) * reach * 0.92]);
  }
  pen.traceOutline([[x - Math.cos(angle) * 2, y - Math.sin(angle) * 2], ...outline]);
  pen.outlinePath(BRIGANDINE_INK, 2.2);
  const lightCorner: Point = [x - radius * 0.6, y - radius * 0.7],
    darkCorner: Point = [x + radius * 0.8, y + radius * 0.8];
  pen.fillGradient(lightCorner, darkCorner, [
    [0, leafTone(BRIGANDINE_TONES, light + 0.45)],
    [0.55, leafTone(BRIGANDINE_TONES, light)],
    [1, leafTone(BRIGANDINE_TONES, light - 0.45)],
  ]);
  const litFold = blendColors(BRIGANDINE_TONES.light, '#ffffff', 0.25);
  for (let i = 1; i < FAN_FINGERS * 2; i += 2) {
    const [tipX, tipY] = outline[i],
      middle: Point = [(x + tipX) / 2, (y + tipY) / 2 + 0.4],
      end: Point = [x + (tipX - x) * 0.86, y + (tipY - y) * 0.86];
    pen.stroke([[x, y], middle, end], 1.05, i < FAN_FINGERS ? litFold : BRIGANDINE_INK, 0.25);
  }
}

/** Cocotier à la plume, folioles tracées une par une. */
export function drawInkPalm(pen: TreePen, variant: number) {
  drawInkGround(pen, 18);
  for (const trunk of PALM_TRUNKS[variant]) {
    const heart = trunk[3];
    drawTrunk(pen, trunk, { startWidth: 5.5, endWidth: 3, color: '#e3d5b0', ink: DND_INK, barkLines: 0 });
    drawTrunkRings(pen, trunk, { startWidth: 5.5, endWidth: 3, count: 17, color: DND_INK, lineWidth: 1.1 });
    for (const { side, angle, length } of crownFronds(pen.random, 7, 1.34)) {
      const axis = frondAxis(heart, angle, 38 * length, 12 + Math.abs(side) * 18);
      inkFrond(pen, axis, 7.6, INK_TONES, { ink: DND_INK, isShaded: side > 0 });
    }
    drawCoconuts(pen, heart, '#cdbf9b', DND_INK);
  }
}

/** Cocotier peint, aux palmes larges et vives. */
export function drawPaintedPalm(pen: TreePen, variant: number) {
  paintPaintedShadow(pen, 20);
  for (const trunk of PALM_TRUNKS[variant]) {
    const heart = trunk[3];
    drawTrunk(pen, trunk, { startWidth: 7, endWidth: 4.5, color: '#b07c46', ink: PAINTED_INK, barkLines: 0 });
    drawTrunkRings(pen, trunk, { startWidth: 7, endWidth: 4.5, count: 11, color: '#6f4524', lineWidth: 1.8 });
    for (const { side, angle, length } of crownFronds(pen.random, 7, 1.3)) {
      const axis = frondAxis(heart, angle, 35 * length, 12 + Math.abs(side) * 20);
      paintFrond(pen, axis, 9, PAINTED_TONES, { ink: PAINTED_INK, isShaded: side > 0 });
    }
    drawCoconuts(pen, heart, '#8a5428', PAINTED_INK);
  }
}

/** Cocotier du pirate, tronc et palmes couchés par le vent de mer. */
export function drawPiratePalm(pen: TreePen, variant: number) {
  const trunks = WINDSWEPT_TRUNKS[variant],
    scale = trunks.length > 1 ? TWIN_WINDSWEPT_SCALE : 1;
  drawPirateGround(pen, 20);
  for (const trunk of trunks) {
    const heart = trunk[3];
    drawTrunk(pen, trunk, { startWidth: 6, endWidth: 3.4, color: '#bd9c64', ink: PIRATE_INK, barkLines: 0 });
    drawTrunkRings(pen, trunk, { startWidth: 6, endWidth: 3.4, count: 14, color: PIRATE_INK, lineWidth: 1.3 });
    for (const { side, angle, length } of crownFronds(pen.random, 6, 1.36)) {
      // face au vent, à gauche, les palmes sont plus courtes et plus repoussées
      const [reach, wind] = side < 0 ? [29, 8] : [40, 5],
        axis = frondAxis(heart, angle, reach * length * scale, 11 + Math.abs(side) * 13, wind),
        look = { teeth: { count: 9, depth: 0.42 }, outline: 2, ink: PIRATE_INK, isShaded: side > 0 };
      drawToothedFrond(pen, axis, 7 * scale, PIRATE_TONES, look);
    }
    drawCoconuts(pen, heart, '#8c6a3a', PIRATE_INK);
  }
}
