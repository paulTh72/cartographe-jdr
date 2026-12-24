/**
 * ink-wash-drawing
 * Dessine les montagnes du style Brigandine à l'encre de Chine. Pour chaque pic, du fond vers l'avant : le papier, les
 * lavis et les touches, l'arête, le pied fondu dans la brume, puis la crête au pinceau chargé. L'eau vient en dernier.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { buildInkPeakLines, type InkPeakLines } from './ink-wash-lines.js';
import { INK_PEAK_GROUPS, type InkPeak } from './ink-wash-models.js';
import { shadeInkPeak } from './ink-wash-shading.js';
import { inkRock } from './mountain-lines.js';
import type { MountainLook } from './mountain-looks.js';
import { drawSpring, type SpringWater } from './mountain-springs.js';

const PAPER = '#e9e9e6';
/** Hauteur, en part de celle du pic, où le pied commence à se perdre dans la brume. */
const MIST_TOP = 0.42;
/** Marge autour d'un pic pour fondre aussi les traits qui débordent. */
const MIST_MARGIN = 60;
/** Part de l'arête qui reste visible. */
const VISIBLE_RIDGE = 0.8;
/** Coups de pinceau de la crête, en parts du versant : celui de gauche, plus sec, laisse des blancs. */
const LEFT_CREST = { width: 2.3, strokes: [[0, 0.38], [0.42, 0.64], [0.68, 0.84]] }; // prettier-ignore
const RIGHT_CREST = { width: 4.4, strokes: [[0, 0.52], [0.47, 0.78], [0.8, 0.92]] }; // prettier-ignore
/** Traits couchés au sol, et leur encre. */
const GROUND_STROKES = 3;
const GROUND_INK = 'rgba(24,24,24,.4)';

/** Dessine le groupe de pics du modèle `modelIndex`, le pied en (0, 0), et ses cours d'eau. */
export function drawInkWashMountain(
  pen: TreePen,
  look: MountainLook,
  modelIndex: number,
  { snowy, ...water }: SpringWater & { snowy: boolean },
) {
  const { peaks, cave } = INK_PEAK_GROUPS[modelIndex],
    left = Math.min(...peaks.map(({ shape, x, scale }) => x + shape.outline[0][0] * scale)),
    right = Math.max(...peaks.map(({ shape, x, scale }) => x + shape.outline.at(-1)![0] * scale));
  for (const peak of peaks) drawInkPeak(pen, look, peak, snowy);
  drawGroundStrokes(pen, left, right);
  drawSpring(pen, look, cave, water);
}

function drawInkPeak(pen: TreePen, look: MountainLook, { shape, x, scale }: InkPeak, snowy: boolean) {
  const lines = buildInkPeakLines(shape, pen.random);
  pen.context.save();
  pen.context.translate(x, 0);
  pen.context.scale(scale, scale);
  // dans un calque : la brume n'efface que ce pic, pas ceux de derrière
  pen.drawLayer(1, () => {
    const { context } = pen;
    context.save();
    pen.traceOutline(lines.crest);
    context.fillStyle = PAPER;
    context.fill();
    context.clip();
    shadeInkPeak(pen, look, lines, snowy);
    const visibleRidge = lines.ridge.slice(0, Math.ceil(lines.ridge.length * VISIBLE_RIDGE));
    inkRock(pen, visibleRidge, (t) => 2.3 * (1 - t) + 0.3, look.ink);
    context.restore();
    fadeIntoMist(context, lines);
  });
  brushCrest(pen, lines.leftSide, LEFT_CREST);
  brushCrest(pen, lines.rightSide, RIGHT_CREST);
  pen.context.restore();
}

/** Efface peu à peu le pied du pic. */
function fadeIntoMist(context: CanvasRenderingContext2D, { crest, height }: InkPeakLines) {
  const left = crest[0][0] - MIST_MARGIN,
    right = crest[crest.length - 1][0] + MIST_MARGIN,
    mist = context.createLinearGradient(0, -height * MIST_TOP, 0, 0);
  mist.addColorStop(0, '#000');
  mist.addColorStop(1, 'rgba(0,0,0,0)');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = mist;
  context.fillRect(left, -height - MIST_MARGIN, right - left, height + MIST_MARGIN * 2);
}

/** Crête d'un versant, en quelques coups de pinceau de plus en plus fins et pâles vers le pied. */
function brushCrest(pen: TreePen, side: Point[], { width, strokes }: { width: number; strokes: number[][] }) {
  const last = side.length - 1;
  for (const [from, to] of strokes) {
    const end = Math.min(1, to + pen.random() * 0.04),
      line = side.slice(Math.floor(from * last), Math.ceil(end * last) + 1),
      strokeWidth = width * (1 - (from + to) * 0.3);
    if (line.length < 3) continue;
    const widthAt = (t: number) => strokeWidth * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.6;
    pen.ribbon(line, widthAt, `rgba(16,16,16,${0.96 - from * 0.35})`);
  }
}

/** Longs traits couchés devant le pied, comme sous les monstres à l'encre de Chine. */
function drawGroundStrokes(pen: TreePen, left: number, right: number) {
  const width = right - left;
  for (let i = 0; i < GROUND_STROKES; i++) {
    const x = left + width * (0.12 + i * 0.27 + pen.random() * 0.08),
      y = (i % 2) * 2,
      length = width * (0.16 + pen.random() * 0.1);
    const stroke: Point[] = [
      [x, y + 1],
      [x + length * 0.5, y + 0.6],
      [x + length, y + 1.6],
    ];
    pen.stroke(stroke, 1.1, GROUND_INK, 0.05);
  }
}
