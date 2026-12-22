/**
 * painted-trees
 * Arbres du style DnD peint : touches de peinture pleines, de l'ombre à la lumière, cernées d'un vert sombre.
 * Chêne rond, sapin bleu-vert en jupes, bouleau doré, peuplier aux touches qui montent.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import { leafTone, type LeafTones, type TreePen } from './tree-pen.js';
import { drawBirchMarks, drawLimb, drawTrunk } from './tree-trunks.js';
import { createTuft, drawFallenLeaf, scatterDabs, traceRoundTuft, type TuftSpot } from './tree-tufts.js';

export const PAINTED_INK = '#26351a';
const TRUNK_COLOR = '#6d4427';
/** Veines claires de l'écorce brune. */
const TRUNK_GRAIN = '#a0703f';
const BIRCH_BARK = '#f0e8d4';
const OAK_TONES: LeafTones = { light: '#a9c24a', mid: '#6f9632', dark: '#45682a' };
const PINE_TONES: LeafTones = { light: '#4f9a80', mid: '#2b6f62', dark: '#1b4a48' };
const BIRCH_TONES: LeafTones = { light: '#f6d65c', mid: '#dfa838', dark: '#ae7426' };
const POPLAR_TONES: LeafTones = { light: '#c3cf52', mid: '#8da637', dark: '#5b7a2a' };
const SHADOW_COLOR = '#1f2e12';
/** Force de l'ombre au sol. */
const SHADOW_STRENGTH = 0.17;
/** Jupes de branches du sapin, et touches de peinture sur chacune. */
const PINE_TIERS = 5;
const PINE_TIER_DABS = 44;
/** Feuilles tombées au pied du bouleau. */
const FALLEN_LEAVES = 6;

/** Réglages d'une couronne peinte : touches par touffe, leur taille, et si elles montent au lieu de tourner. */
interface PaintLook {
  dabs: number;
  size: number;
  isUpward?: boolean;
}

/** Ombre au sol des arbres peints. */
export function paintPaintedShadow(pen: TreePen, width: number) {
  pen.groundShadow(width, SHADOW_COLOR, SHADOW_STRENGTH);
}

/** Couronne peinte : contour de toutes les touffes, puis touches pleines touffe par touffe. */
export function paintCrown(pen: TreePen, spots: TuftSpot[], tones: LeafTones, look: PaintLook) {
  const context = pen.context,
    tufts = spots.map((spot) => createTuft(pen, spot, 10, 0.32));
  context.globalAlpha = 0.85;
  for (const tuft of tufts) {
    traceRoundTuft(context, tuft);
    pen.outlinePath(PAINTED_INK, 3);
  }
  context.globalAlpha = 1;
  spots.forEach(([centerX, centerY, radiusX, radiusY], i) => {
    traceRoundTuft(context, tufts[i]);
    context.fillStyle = leafTone(tones, 0.12);
    context.fill();
    context.save();
    context.clip();
    for (const { across, down, light, size } of scatterDabs(pen, look.dabs, {
      across: 0.38,
      down: 0.62,
      spread: 0.22,
    })) {
      const x = centerX + across * radiusX * 0.95 - 1,
        y = centerY + down * radiusY * 0.92 - 1,
        rotation = look.isUpward ? -1.35 + across * 0.5 : Math.atan2(down, across) + 1.4;
      pen.dab(x, y, look.size * (0.75 + size * 0.5), look.size * 0.55, rotation, leafTone(tones, light * 0.95));
    }
    context.restore();
  });
}

/** Branche cernée qui part du tronc. */
function drawInkedLimb(
  pen: TreePen,
  points: Point[],
  inkWidths: [number, number],
  widths: [number, number],
  color: string,
) {
  drawLimb(pen, points, ...inkWidths, PAINTED_INK);
  drawLimb(pen, points, ...widths, color);
}

/** Chêne rond et plein, au gros tronc. */
export function drawPaintedOak(pen: TreePen, variant: number) {
  paintPaintedShadow(pen, 36);
  const grain = { barkLines: 7, barkColor: TRUNK_GRAIN, barkWidth: 1.6 };
  drawTrunk(
    pen,
    [
      [0, 1],
      [variant ? -2 : 2, -16],
      [0, -36],
    ],
    {
      startWidth: 13,
      endWidth: 10,
      color: TRUNK_COLOR,
      ink: PAINTED_INK,
      ...grain,
    },
  );
  const branchEnds: Point[] = [
    [-20, -46],
    [20, -44],
  ];
  for (const end of branchEnds) drawInkedLimb(pen, [[0, -24], [end[0] * 0.5, -32], end], [8, 4], [5.4, 2], TRUNK_COLOR);
  const spots: TuftSpot[] = variant
    ? [
        [0, -84, 26, 19],
        [-24, -64, 22, 18],
        [25, -66, 22, 18],
        [2, -54, 26, 16],
      ]
    : [
        [-10, -82, 23, 18],
        [16, -80, 22, 17],
        [-29, -60, 20, 17],
        [31, -60, 19, 16],
        [0, -55, 26, 16],
      ];
  paintCrown(pen, spots, OAK_TONES, { size: 6, dabs: 46 });
}

/** Sapin bleu-vert : jupes de branches qui se recouvrent, de bas en haut. */
export function drawPaintedPine(pen: TreePen, variant: number) {
  paintPaintedShadow(pen, 28);
  const look = {
    startWidth: 9,
    endWidth: 8,
    color: TRUNK_COLOR,
    ink: PAINTED_INK,
    barkLines: 3,
    barkColor: TRUNK_GRAIN,
  };
  drawTrunk(
    pen,
    [
      [0, 1],
      [0, -14],
    ],
    look,
  );
  for (let tier = 0; tier < PINE_TIERS; tier++) {
    const share = tier / PINE_TIERS;
    paintPineSkirt(pen, -12 - share * 74, (variant ? 31 : 34) * (1 - share * 0.76), 32 - share * 6);
  }
}

/** Une jupe du sapin : contour, fond sombre, puis touches qui descendent vers les bords. */
function paintPineSkirt(pen: TreePen, y: number, halfWidth: number, height: number) {
  const context = pen.context;
  tracePineSkirt(context, y, halfWidth, height);
  pen.outlinePath(PAINTED_INK, 3);
  context.fillStyle = leafTone(PINE_TONES, 0.15);
  context.fill();
  context.save();
  context.clip();
  const dabs = Array.from({ length: PINE_TIER_DABS }, () => {
    const across = pen.random() * 2 - 1,
      down = Math.sqrt(pen.random()),
      light = 0.62 - across * 0.35 - (down - 0.5) * 0.45 + (pen.random() - 0.5) * 0.2;
    return { across, down, light, size: pen.random() };
  });
  dabs.sort((a, b) => a.light - b.light);
  for (const { across, down, light, size } of dabs) {
    const x = across * halfWidth * down,
      dabY = y - height + down * (height + 3);
    const points: Point[] = [
      [x, dabY - 5],
      [x + across * 2.5, dabY],
      [x + across * 6, dabY + 5],
    ];
    pen.stroke(points, 4 + size * 2, leafTone(PINE_TONES, light), 0.35);
  }
  context.restore();
}

/** Contour d'une jupe : une pointe en haut, cinq festons en bas. */
function tracePineSkirt(context: CanvasRenderingContext2D, y: number, halfWidth: number, height: number) {
  const top = y - height;
  context.beginPath();
  context.moveTo(0, top);
  context.bezierCurveTo(halfWidth * 0.2, y - height * 0.5, halfWidth * 0.5, y - height * 0.2, halfWidth, y);
  for (let i = 1; i <= 5; i++) {
    const startX = halfWidth - (2 * halfWidth * (i - 1)) / 5,
      endX = halfWidth - (2 * halfWidth * i) / 5,
      lowest = y + 9 + Math.cos((i - 3) * 0.7) * 3;
    context.quadraticCurveTo((startX + endX) / 2, lowest, endX, y + (i === 5 ? 0 : 3));
  }
  context.bezierCurveTo(-halfWidth * 0.5, y - height * 0.2, -halfWidth * 0.2, y - height * 0.5, 0, top);
  context.closePath();
}

/** Bouleau doré, au tronc blanc cerné, avec ses feuilles tombées. */
export function drawPaintedBirch(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    trunk: Point[] = [
      [0, 1],
      [2 * side, -30],
      [0, -62],
    ],
    branchEnds: Point[] = [
      [-13, -58],
      [14, -62],
    ];
  paintPaintedShadow(pen, 24);
  drawTrunk(pen, trunk, { startWidth: 8, endWidth: 4.5, color: BIRCH_BARK, ink: PAINTED_INK, barkLines: 0 });
  drawBirchMarks(pen, trunk, 8, '#33291e', 8);
  for (const end of branchEnds) drawInkedLimb(pen, [[1, -38], [end[0] * 0.5, -48], end], [5, 3], [3, 1.4], BIRCH_BARK);
  const spots: TuftSpot[] = [
    [2 * side, -94, 15, 14],
    [-14 * side, -76, 16, 14],
    [14 * side, -72, 16, 14],
    [-2 * side, -60, 14, 10],
  ];
  paintCrown(pen, spots, BIRCH_TONES, { size: 4.6, dabs: 40 });
  for (let i = 0; i < FALLEN_LEAVES; i++) {
    const x = (pen.random() - 0.35) * 46,
      y = 1 + pen.random() * 4;
    drawFallenLeaf(pen, x, y, 2.3, 1.2, BIRCH_TONES);
  }
}

/** Peuplier : colonne de touffes aux touches qui montent. */
export function drawPaintedPoplar(pen: TreePen, variant: number) {
  paintPaintedShadow(pen, 18);
  const look = {
    startWidth: 7,
    endWidth: 6,
    color: TRUNK_COLOR,
    ink: PAINTED_INK,
    barkLines: 2,
    barkColor: TRUNK_GRAIN,
  };
  drawTrunk(
    pen,
    [
      [0, 1],
      [0, -18],
    ],
    look,
  );
  const spots: TuftSpot[] = variant
    ? [
        [0, -98, 7, 15],
        [-5, -78, 11, 19],
        [6, -66, 12, 20],
        [-4, -42, 14, 20],
        [5, -32, 13, 15],
      ]
    : [
        [1, -104, 6, 14],
        [4, -84, 10, 19],
        [-5, -68, 12, 20],
        [5, -46, 14, 20],
        [-4, -32, 13, 15],
      ];
  paintCrown(pen, spots, POPLAR_TONES, { size: 5.4, dabs: 34, isUpward: true });
}
