/**
 * watercolor-trees
 * Arbres de l'aquarelle : lavis transparents sans contour d'encre. Chêne et peuplier en taches mouillées,
 * pin en petits coups de pinceau, bouleau en touches de feuilles jaunes ou vertes.
 */
import { TAU } from '../../../core/constants.js';
import { blendColors } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import { leafTone, type LeafTones, type TreePen } from './tree-pen.js';
import { drawBirchMarks, drawLimb, drawTrunk, drawTwig } from './tree-trunks.js';
import { createTuft, drawFallenLeaf, scatterDabs, traceRoundTuft, type Scallop, type TuftSpot } from './tree-tufts.js';
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';

const OAK_TONES: LeafTones = { light: '#b9d07f', mid: '#7fa65a', dark: '#4f7a41' };
const PINE_TONES: LeafTones = { light: '#86b096', mid: '#54857a', dark: '#315f5c' };
const POPLAR_TONES: LeafTones = { light: '#c3d489', mid: '#8fb062', dark: '#5f8748' };
/** Les deux bouleaux : doré d'automne, et vert tendre. */
const GOLDEN_BIRCH_TONES: LeafTones = { light: '#f3d768', mid: '#dcae3c', dark: '#ab7d2e' };
const GREEN_BIRCH_TONES: LeafTones = { light: '#d3de7c', mid: '#9dbb50', dark: '#6b8f42' };
const TRUNK_COLOR = '#7a5a3c';
const SHADOW_COLOR = '#3d5a34';
/** Force de l'ombre au sol. */
const SHADOW_STRENGTH = 0.13;
/** Opacité du lavis d'une couronne, et du bord où le pigment s'accumule. */
const WASH_OPACITY = 0.88;
const WET_EDGE_OPACITY = 0.8;
/** Étages de coups de pinceau du pin, et part des coups oubliés : plus grand, le pin est plus aéré. */
const PINE_TIERS = 15;
const PINE_GAP_CHANCE = 0.12;
/** Les trois passes du pin, de l'ombre à la lumière : ton et opacité. */
const PINE_PASSES = [
  { light: 0.05, opacity: 0.6 },
  { light: 0.45, opacity: 0.7 },
  { light: 0.95, opacity: 0.75 },
];
/** Touches de feuilles par touffe de bouleau. */
const BIRCH_DABS = 38;
/** Feuilles tombées au pied du bouleau doré. */
const FALLEN_LEAVES = 7;

/** Réglages d'une couronne au lavis : festons par touffe, touches de couleur par touffe, jours dans le feuillage. */
interface WashLook {
  scallops: number;
  dabs: number;
  gaps: number;
}

/** Ombre au sol des arbres de l'aquarelle. */
export function paintWatercolorShadow(pen: TreePen, width: number) {
  pen.groundShadow(width, SHADOW_COLOR, SHADOW_STRENGTH);
}

/** Couronne en taches mouillées : lavis, bord plus sombre, puis quelques feuilles échappées du pinceau. */
export function washCrown(pen: TreePen, spots: TuftSpot[], tones: LeafTones, look: WashLook) {
  const tufts = spots.map((spot) => createTuft(pen, spot, look.scallops, 0.3));
  pen.drawLayer(WASH_OPACITY, () => {
    fillTufts(pen.context, tufts, tones.mid);
    dabWash(pen, spots, tones, look.dabs);
    pierceWash(pen, spots, look.gaps);
  });
  pen.drawLayer(WET_EDGE_OPACITY, () => paintWetEdge(pen, tufts, blendColors(tones.dark, '#26402e', 0.35)));
  pen.context.globalAlpha = 0.6;
  for (const [centerX, centerY, radiusX, radiusY] of spots)
    for (let i = 0; i < 3; i++) {
      const angle = pen.random() * TAU,
        x = centerX + Math.cos(angle) * radiusX * 1.13,
        y = centerY + Math.sin(angle) * radiusY * 1.13;
      pen.dab(x, y, 1.7, 1.1, pen.random() * 3, tones.mid);
    }
  pen.context.globalAlpha = 1;
}

function fillTufts(context: CanvasRenderingContext2D, tufts: Scallop[][], color: string) {
  context.fillStyle = color;
  for (const tuft of tufts) {
    traceRoundTuft(context, tuft);
    context.fill();
  }
}

/** Taches claires et sombres fondues dans le lavis, sans en sortir. */
function dabWash(pen: TreePen, spots: TuftSpot[], tones: LeafTones, count: number) {
  pen.context.globalCompositeOperation = 'source-atop';
  pen.context.globalAlpha = 0.4;
  for (const [centerX, centerY, radiusX, radiusY] of spots)
    for (let i = 0; i < count; i++) {
      const [across, down] = pen.randomInDisk(),
        light = 0.5 - (across * 0.35 + down * 0.55) + (pen.random() - 0.5) * 0.35,
        width = radiusX * (0.16 + pen.random() * 0.2),
        height = radiusX * (0.1 + pen.random() * 0.13);
      const x = centerX + across * radiusX,
        y = centerY + down * radiusY;
      pen.dab(x, y, width, height, pen.random() * 3, leafTone(tones, light));
    }
}

/** Petits jours où l'on voit le ciel à travers le feuillage. */
function pierceWash(pen: TreePen, spots: TuftSpot[], count: number) {
  pen.context.globalCompositeOperation = 'destination-out';
  pen.context.globalAlpha = 0.55;
  for (let i = 0; i < count; i++) {
    const [centerX, centerY, radiusX, radiusY] = spots[Math.floor(pen.random() * spots.length)],
      [across, down] = pen.randomInDisk(),
      width = 2.6 * (0.6 + pen.random() * 0.7);
    const x = centerX + across * radiusX * 0.8,
      y = centerY + down * radiusY * 0.7;
    pen.dab(x, y, width, 1.5, pen.random() * 3, '#000000');
  }
}

/** Bord mouillé : la silhouette pleine, dont on retire l'intérieur en fondu. */
function paintWetEdge(pen: TreePen, tufts: Scallop[][], color: string) {
  const context = pen.context;
  fillTufts(context, tufts, color);
  const silhouette = createMemoryCanvas();
  silhouette.width = context.canvas.width;
  silhouette.height = context.canvas.height;
  const silhouetteContext = silhouette.getContext('2d');
  silhouetteContext.setTransform(context.getTransform());
  fillTufts(silhouetteContext, tufts, '#000000');
  const blurRadius = 1.5 * context.getTransform().a;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'destination-out';
  context.filter = `blur(${blurRadius}px)`;
  // deux passages : un seul laisserait un voile sombre au milieu de la couronne
  context.drawImage(silhouette, 0, 0);
  context.drawImage(silhouette, 0, 0);
}

/** Chêne : couronne large au-dessus de trois branches. */
export function drawWatercolorOak(pen: TreePen, variant: number) {
  paintWatercolorShadow(pen, 34);
  const fork: Point = [variant ? -1 : 1, -34],
    trunk: Point[] = [[0, 1], [variant ? 2 : -2, -16], fork];
  drawTrunk(pen, trunk, { startWidth: 9, endWidth: 6, color: TRUNK_COLOR });
  const branchEnds: Point[] = variant
    ? [
        [-26, -48],
        [22, -56],
        [2, -70],
      ]
    : [
        [-24, -56],
        [26, -50],
        [4, -74],
      ];
  for (const end of branchEnds) drawLimb(pen, [[fork[0], -28], [end[0] * 0.45, -40], end], 5, 1.5, TRUNK_COLOR);
  const spots: TuftSpot[] = variant
    ? [
        [4, -78, 24, 17],
        [-26, -56, 22, 15],
        [27, -60, 22, 16],
        [-4, -52, 20, 12],
      ]
    : [
        [-6, -80, 22, 16],
        [18, -72, 20, 15],
        [-28, -60, 21, 14],
        [32, -53, 18, 12],
        [2, -56, 20, 12],
      ];
  washCrown(pen, spots, OAK_TONES, { scallops: 9, dabs: 16, gaps: 8 });
}

/** Pin tout en petits coups de pinceau, aéré, tronc visible au travers. */
export function drawWatercolorPine(pen: TreePen) {
  paintWatercolorShadow(pen, 22);
  drawLimb(
    pen,
    [
      [0, 1],
      [0, -50],
      [0, -104],
    ],
    5,
    1,
    TRUNK_COLOR,
  );
  PINE_PASSES.forEach((_, pass) => {
    for (let tier = 0; tier < PINE_TIERS; tier++) brushPineTier(pen, tier, pass);
  });
  pen.context.globalAlpha = 0.9;
  pen.stroke(
    [
      [0, -99],
      [0.4, -106],
      [0, -112],
    ],
    2.6,
    PINE_TONES.mid,
    0.4,
  );
  pen.context.globalAlpha = 1;
}

/** Un étage du pin, pour une passe : une rangée de coups de pinceau de chaque côté du tronc. */
function brushPineTier(pen: TreePen, tier: number, pass: number) {
  const height = tier / (PINE_TIERS - 1),
    halfWidth = (26 * (1 - height) + 3) * (tier % 2 ? 0.82 : 1.06),
    count = Math.max(3, Math.round(halfWidth / 2.6));
  for (const side of [-1, 1])
    for (let i = 0; i < count; i++) {
      if (pen.random() < PINE_GAP_CHANCE) continue;
      const reach = (i + 0.5 + (pen.random() - 0.5) * 0.6) / count;
      brushNeedles(pen, { side, reach, height, halfWidth, pass });
    }
}

/** Un coup de pinceau du pin : `reach` va de 0 au tronc à 1 au bout de l'étage. */
function brushNeedles(
  pen: TreePen,
  stroke: { side: number; reach: number; height: number; halfWidth: number; pass: number },
) {
  const { side, reach, height, halfWidth, pass } = stroke,
    { light, opacity } = PINE_PASSES[pass],
    isHighlight = pass === PINE_PASSES.length - 1,
    x = side * halfWidth * reach * (isHighlight ? 0.85 : 1),
    y = -14 - height * 86 + reach * reach * 8 + (pen.random() - 0.5) * 3 - pass * 1.4,
    length = 7.5 - height * 2.5,
    angle = 0.5 + reach * 0.25 + pen.random() * 0.3,
    strokeLight = light - (side > 0 ? 0.18 : 0) + (pen.random() - 0.5) * 0.2;
  // les rehauts sont plus rares à droite, du côté de l'ombre
  if (isHighlight && pen.random() < (side > 0 ? 0.7 : 0.35)) return;
  const points: Point[] = [
    [x - side * length * 0.45, y - length * 0.3],
    [x + side * length * 0.1, y],
    [x + side * length * 0.55 * Math.cos(angle), y + length * Math.sin(angle)],
  ];
  const widthAt = (t: number) => (3.6 - height * 1.2) * Math.pow(Math.sin(Math.PI * (0.1 + t * 0.88)), 0.8);
  pen.context.globalAlpha = opacity;
  pen.ribbon(points, widthAt, leafTone(PINE_TONES, strokeLight));
}

/** Bouleau doré d'automne, avec ses feuilles tombées. */
export function drawGoldenBirch(pen: TreePen, variant: number) {
  drawWatercolorBirch(pen, variant, GOLDEN_BIRCH_TONES);
  pen.context.globalAlpha = 0.8;
  for (let i = 0; i < FALLEN_LEAVES; i++) {
    const x = (pen.random() - 0.4) * 44,
      y = pen.random() * 4 - 1;
    drawFallenLeaf(pen, x, y, 1.9, 1, GOLDEN_BIRCH_TONES);
  }
  pen.context.globalAlpha = 1;
}

/** Bouleau vert tendre, la même silhouette que le doré. */
export function drawGreenBirch(pen: TreePen, variant: number) {
  drawWatercolorBirch(pen, variant, GREEN_BIRCH_TONES);
}

/** Bouleau au tronc blanc et à la couronne ovale et légère. */
function drawWatercolorBirch(pen: TreePen, variant: number, tones: LeafTones) {
  const side = variant ? -1 : 1;
  paintWatercolorShadow(pen, 20);
  paintBirchTrunk(
    pen,
    [
      [0, 1],
      [2 * side, -32],
      [-side, -66],
      [side, -106],
    ],
    5.5,
  );
  const spots: TuftSpot[] = [
    [side, -104, 8, 11],
    [-8 * side, -89, 11, 11],
    [11 * side, -85, 11, 11],
    [-14 * side, -68, 11, 11],
    [16 * side, -64, 10, 10],
    [side, -72, 12, 10],
    [-7 * side, -53, 9, 7],
  ];
  for (const [x, y] of spots) drawTwig(pen, [0, y + 17], [x, y], 2.2, '#77705f');
  pen.drawLayer(0.3, () => {
    for (const [x, y, radiusX, radiusY] of spots)
      fillTufts(pen.context, [createTuft(pen, [x, y, radiusX * 0.9, radiusY * 0.9], 10, 0.25)], tones.mid);
  });
  dabBirchLeaves(pen, spots, tones);
}

/** Tronc blanc du bouleau, ombré à droite, avec ses marques. */
function paintBirchTrunk(pen: TreePen, points: Point[], width: number) {
  drawLimb(pen, points, width + 1.5, 2, '#8b8b7c');
  drawLimb(
    pen,
    points.map(([x, y]): Point => [x - 0.4, y]),
    width,
    1,
    '#f6f3e8',
  );
  const curve = smoothCurve(points, 8),
    shaded = curve.slice(0, Math.round(curve.length * 0.7)).map(([x, y]): Point => [x + width * 0.25, y]);
  pen.context.globalAlpha = 0.35;
  pen.stroke(shaded, width * 0.35, '#a9a795', 0.6);
  pen.context.globalAlpha = 1;
  drawBirchMarks(pen, points, width, '#4d4a40', 9);
}

/** Feuilles du bouleau, en petites touches transparentes, des sombres aux claires sur toute la couronne. */
function dabBirchLeaves(pen: TreePen, spots: TuftSpot[], tones: LeafTones) {
  const leaves = spots.flatMap(([centerX, centerY, radiusX, radiusY]) =>
    scatterDabs(pen, BIRCH_DABS, { across: 0.35, down: 0.5, spread: 0.45 }).map(({ across, down, light, size }) => ({
      x: centerX + across * radiusX * 1.08,
      y: centerY + down * radiusY * 1.08,
      light,
      size,
    })),
  );
  leaves.sort((a, b) => a.light - b.light);
  pen.context.globalAlpha = 0.78;
  for (const { x, y, light, size } of leaves)
    pen.dab(x, y, 2 + size * 1.1, 1.25 + size * 0.5, 0.5 + size * 2.2, leafTone(tones, light));
  pen.context.globalAlpha = 1;
}

/** Peuplier : haute colonne de taches mouillées, avec des coups de pinceau qui montent. */
export function drawWatercolorPoplar(pen: TreePen, variant: number) {
  paintWatercolorShadow(pen, 16);
  drawTrunk(
    pen,
    [
      [0, 1],
      [1, -30],
      [0, -80],
    ],
    { startWidth: 5, endWidth: 1.5, color: TRUNK_COLOR, barkLines: 3 },
  );
  const spots: TuftSpot[] = variant
    ? [
        [1, -98, 6, 13],
        [-3, -78, 9, 16],
        [4, -62, 11, 17],
        [-3, -40, 12, 17],
        [4, -26, 9, 10],
      ]
    : [
        [0, -104, 5, 13],
        [2, -84, 9, 16],
        [-3, -64, 11, 17],
        [3, -44, 12, 17],
        [-2, -27, 10, 11],
      ];
  washCrown(pen, spots, POPLAR_TONES, { scallops: 9, dabs: 16, gaps: 6 });
  brushPoplarStrokes(pen);
}

/** Coups de pinceau qui montent le long du peuplier. */
function brushPoplarStrokes(pen: TreePen) {
  pen.context.globalAlpha = 0.45;
  for (let i = 0; i < 16; i++) {
    const y = -24 - pen.random() * 72,
      x = (pen.random() - 0.5) * 16 * (1 - (-y - 24) / 110);
    pen.stroke(
      [
        [x, y],
        [x * 1.25, y - 6],
        [x * 1.1, y - 13],
      ],
      2,
      leafTone(POPLAR_TONES, x > 0 ? 0.1 : 0.9),
    );
  }
  pen.context.globalAlpha = 1;
}
