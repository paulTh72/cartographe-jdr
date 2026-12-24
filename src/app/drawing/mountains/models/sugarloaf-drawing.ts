/**
 * sugarloaf-drawing
 * Dessine les pains de sucre du style Pirate, à l'encre brune. Pour chacun, du fond vers l'avant : la roche, le lavis
 * de l'ombre à droite, la neige, les reflets et les plis, puis la crête au pinceau. L'eau d'une source vient en dernier.
 */
import { valueNoise } from '../../../core/utils/math.util.js';
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve, taperedStroke } from '../../sea-waves/wave-brush.js';
import type { MountainLook } from './mountain-looks.js';
import type { WaterCourse } from './mountain-model.js';
import { drawCave, drawRivers } from './mountain-springs.js';
import { type RockFold, SUGARLOAF_GROUPS, type Sugarloaf } from './sugarloaf-models.js';

const ROCK = '#ecd9a8';
/** Une couche du lavis d'ombre ; leur nombre fait le fondu. */
const SHADE_LAYER = 'rgba(134,88,44,.085)';
const SHADE_LAYERS = 7;
/** De combien chaque couche d'ombre se décale vers la droite, en part de la largeur du versant. */
const SHADE_STEP = 0.085;
const HIGHLIGHT = 'rgba(255,244,212,.55)';
const HIGHLIGHT_COUNT = 4;
/** Points calculés entre deux points de la silhouette. */
const OUTLINE_STEPS = 10;
/** Bosses de la crête : leur hauteur et leur finesse. */
const BUMP_SIZE = 4.5;
const BUMP_FREQUENCY = 0.33;
/** Force de l'encre des plis, puis de leurs hachures. */
const FOLD_INK = 0.85;
const HATCH_INK = 0.62;
const HATCHES_PER_FOLD = 4;
/** Hachures le long du bord droit, à l'ombre. */
const EDGE_HATCHES = 10;
/** Sur un pic enneigé, la neige descend jusqu'à cette part de la hauteur. */
const SNOW_LINE = 0.52;
const SNOW_FINGER_GAP = 5;
const SNOW_FINGER_LENGTH = 11;
/** Hauteur, au-dessus du sol de la grotte, où l'eau commence. */
const WATER_ABOVE_CAVE_FLOOR = 5;
/** Traits courts au sol, devant le pied. */
const GROUND_STROKES = 6;

/** La silhouette d'un pain de sucre sur le papier, et ses repères. */
interface LoafOutline {
  crest: Point[];
  left: number;
  right: number;
  peak: Point;
}

/** Dessine le groupe de pains de sucre du modèle `modelIndex`, le pied en (0, 0), et ses cours d'eau. */
export function drawSugarloaves(
  pen: TreePen,
  look: MountainLook,
  modelIndex: number,
  { snowy, rivers, riverShare }: { snowy: boolean; rivers?: WaterCourse[]; riverShare: number },
) {
  const { loaves, cave } = SUGARLOAF_GROUPS[modelIndex],
    reach = Math.max(...loaves.map(({ shape, x, scale }) => Math.abs(x) + shape.outline.at(-1)![0] * scale));
  pen.groundShadow(reach * 0.94, look.ground, look.groundStrength);
  for (const loaf of loaves) drawLoaf(pen, look, loaf, snowy);
  drawGroundStrokes(pen, look, reach);
  if (cave) drawCave(pen, look, cave);
  if (!rivers) return;
  const waterTop = cave ? cave.foot + WATER_ABOVE_CAVE_FLOOR : Infinity,
    visibleRivers = rivers.map((course) => course.filter(([, height]) => height <= waterTop));
  drawRivers(pen, look, visibleRivers, riverShare);
}

function drawLoaf(pen: TreePen, look: MountainLook, { shape, x, scale }: Sugarloaf, snowy: boolean) {
  const { context } = pen,
    outline = buildOutline(pen, shape.outline);
  context.save();
  context.translate(x, 0);
  context.scale(scale, scale);
  context.save();
  context.beginPath();
  for (const [pointX, pointY] of outline.crest) context.lineTo(pointX, pointY);
  context.closePath();
  context.fillStyle = ROCK;
  context.fill();
  context.clip();
  if (snowy) paintSnow(pen, look, outline);
  paintShade(pen, outline);
  paintHighlights(pen, outline);
  for (const fold of shape.folds) inkFold(pen, look, fold);
  hatchRightEdge(pen, look, outline);
  context.restore();
  // le pinceau appuie au sommet et du côté de l'ombre
  const widthAt = (t: number) =>
    0.7 + 2.5 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.02)) ** 1.3 * (t > 0.5 ? 1.12 : 0.8);
  taperedStroke(context, outline.crest, widthAt, look.ink, 2);
  context.restore();
}

/** Silhouette arrondie puis bosselée ; les pieds ne bougent pas. */
function buildOutline(pen: TreePen, points: Point[]): LoafOutline {
  const seed = Math.floor(pen.random() * 1000),
    smooth = smoothCurve(
      points.map(([x, height]): Point => [x, -height]),
      OUTLINE_STEPS,
    ),
    bump = (i: number, row: number) => (valueNoise(i * BUMP_FREQUENCY, row, seed) - 0.5) * BUMP_SIZE,
    crest = smooth.map(([x, y], i): Point => {
      const strength = Math.min(1, i / 6, (smooth.length - 1 - i) / 6);
      return [x + bump(i, 1) * strength, y + bump(i, 9) * strength];
    });
  return {
    crest,
    left: points[0][0],
    right: points[points.length - 1][0],
    peak: crest.reduce((highest, point) => (point[1] < highest[1] ? point : highest)),
  };
}

/** Lavis brun du versant droit : des couches de plus en plus étroites. */
function paintShade({ context, random }: TreePen, { right, peak: [peakX, top] }: LoafOutline) {
  context.fillStyle = SHADE_LAYER;
  for (let layer = 0; layer < SHADE_LAYERS; layer++) {
    const edge = peakX + layer * (right - peakX) * SHADE_STEP;
    context.beginPath();
    context.moveTo(peakX + 1, top);
    context.bezierCurveTo(edge - 2, top * 0.7, edge + (random() - 0.5) * 5, top * 0.3, edge + (random() - 0.5) * 7, 3);
    context.lineTo(right + 8, 3);
    context.lineTo(right + 8, top);
    context.closePath();
    context.fill();
  }
}

/** Neige du sommet, au bord en doigts inégaux. */
function paintSnow(pen: TreePen, look: MountainLook, { left, right, peak: [, top] }: LoafOutline) {
  const edge: Point[] = [];
  for (let x = left; x < right + SNOW_FINGER_GAP; x += SNOW_FINGER_GAP) {
    const finger = edge.length % 2 ? pen.random() * SNOW_FINGER_LENGTH : 0;
    edge.push([x, top * SNOW_LINE + finger]);
  }
  const { context } = pen;
  context.beginPath();
  context.moveTo(left, top * 1.1);
  for (const [x, y] of edge) context.lineTo(x, y);
  context.lineTo(edge[edge.length - 1][0], top * 1.1);
  context.closePath();
  context.fillStyle = look.snow.litTop;
  context.fill();
  pen.ribbon(edge, () => 0.8, look.snowEdge);
}

/** Touches claires sur le versant gauche. */
function paintHighlights(pen: TreePen, { left, peak: [peakX, top] }: LoafOutline) {
  for (let i = 0; i < HIGHLIGHT_COUNT; i++) {
    const x = left + (peakX - left) * (0.45 + pen.random() * 0.35),
      y = top * (0.61 - i * 0.12);
    const touch: Point[] = [
      [x, y],
      [x - 3, y + 8],
      [x - 7, y + 15],
    ];
    pen.stroke(touch, 3, HIGHLIGHT, 0.1);
  }
}

/** Un pli de la roche et les hachures qui en descendent, sur sa droite. */
function inkFold(pen: TreePen, look: MountainLook, [x, height, dx, dy]: RockFold) {
  const fold: Point[] = [
    [x, -height],
    [x + dx * 0.2, -height + dy * 0.5],
    [x + dx, -height + dy],
  ];
  pen.stroke(fold, look.ridgeWidth * 1.13, fadeColor(look.ink, FOLD_INK), 0.08);
  for (let i = 0; i < HATCHES_PER_FOLD; i++) {
    const t = 0.15 + i * 0.2 + pen.random() * 0.08;
    if (pen.random() < 0.2) continue;
    const startX = x + dx * t * t,
      startY = -height + dy * t,
      hatch: Point[] = [
        [startX + 1, startY],
        [startX + 3.5, startY + 3.5],
        [startX + 5 + pen.random() * 3, startY + 9 + pen.random() * 3],
      ];
    pen.stroke(hatch, look.hatchWidth, fadeColor(look.ink, HATCH_INK), 0.1);
  }
}

/** Hachures courtes qui tombent du bord droit. */
function hatchRightEdge(pen: TreePen, look: MountainLook, { crest }: LoafOutline) {
  for (let i = 0; i < EDGE_HATCHES; i++) {
    const t = 0.06 + i * 0.09 + pen.random() * 0.05,
      [x, y] = crest[Math.min(crest.length - 1, Math.floor(crest.length * (0.55 + t * 0.42)))];
    const hatch: Point[] = [
      [x - 1, y],
      [x - 4, y + 5],
      [x - 5 - pen.random() * 3, y + 10 + pen.random() * 5],
    ];
    pen.stroke(hatch, look.hatchWidth * 1.12, fadeColor(look.ink, HATCH_INK), 0.1);
  }
}

/** Petits traits devant le pied : la montagne est posée sur le sol. */
function drawGroundStrokes(pen: TreePen, look: MountainLook, reach: number) {
  for (let i = 0; i < GROUND_STROKES; i++) {
    const x = (pen.random() * 2 - 1) * reach;
    const stroke: Point[] = [
      [x, 3 + pen.random() * 3],
      [x + 3, 2 + pen.random() * 3],
      [x + 7 + pen.random() * 5, 4 + pen.random() * 2],
    ];
    pen.stroke(stroke, look.hatchWidth, fadeColor(look.ink, 0.5), 0.1);
  }
}
