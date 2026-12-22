/**
 * trimmings
 * Les garnitures : toile plissée, franges, glands, coutures, pièces cousues et liens de corde.
 */
import { TAU } from '../../../core/constants.js';
import { boundsOf } from '../../ships/ship-pen.js';
import type { HeraldryBrush } from './heraldry-brush.js';
import { CORD, toned } from './heraldry-colors.js';
import { densePoints, insetOutline, type Point, smoothPath } from './heraldry-shapes.js';

/** Réglages d'une toile : nombre de plis, hachures, et motifs peints sous les plis. */
export interface ClothLook {
  folds?: number;
  hatches?: number;
  drawUnder?: () => void;
}

/** Départ des plis : ils ne commencent pas au bord de la toile. */
const FOLD_PHASE = 0.6;
/** Finesse du dégradé des plis, et force de leur creux et de leur bosse. */
const FOLD_STOPS = 8;
const FOLD_SHADE = 0.62;
const FOLD_LIGHT = 0.13;
const PAINTED_FOLD_LIGHT = 0.17;

/** Toile : couleur, motifs, plis verticaux doux, traits de plis et contour. */
export function drawCloth(brush: HeraldryBrush, outline: Point[], color: string, look: ClothLook = {}) {
  const edge = brush.warped(outline),
    folds = look.folds ?? 4;
  brush.pen.face(edge, color, {
    shade: 0.4,
    shadeStart: 0.2,
    drawTexture: () => {
      brush.lightEdge(edge);
      look.drawUnder?.();
      shadeFolds(brush, outline, folds);
    },
  });
  drawFoldLines(brush, outline, folds);
  if (look.hatches) brush.hatch(edge, look.hatches);
  brush.traceEdge(edge, 1.8);
}

/** Plis en creux et en bosse, en dégradé d'un bord à l'autre de la toile. */
function shadeFolds(brush: HeraldryBrush, outline: Point[], folds: number) {
  const { left, right, top, bottom } = boundsOf(outline),
    [[startX, startY]] = brush.warped([[left, (top + bottom) / 2]], false),
    [[endX, endY]] = brush.warped([[right, (top + bottom) / 2]], false),
    { pen } = brush,
    foldLight = brush.mode === 'paint' ? PAINTED_FOLD_LIGHT : FOLD_LIGHT,
    gradient = pen.context.createLinearGradient(startX, startY, endX, endY);
  for (let i = 0; i <= folds * FOLD_STOPS; i++) {
    const share = i / (folds * FOLD_STOPS),
      hollow = Math.sin(share * folds * TAU + FOLD_PHASE);
    gradient.addColorStop(share, hollow > 0 ? pen.shadeColor(hollow * FOLD_SHADE) : pen.light(-hollow * foldLight));
  }
  pen.fill(brush.warped(outline), gradient);
}

/** Un trait par pli, tantôt depuis le haut, tantôt depuis le bas de la toile. */
function drawFoldLines(brush: HeraldryBrush, outline: Point[], folds: number) {
  const { left, right, top, bottom } = boundsOf(outline),
    height = bottom - top;
  brush.clipTo(outline, () => {
    for (let i = 0; i < folds; i++) {
      const share = (i + 0.28 - FOLD_PHASE / TAU) / folds;
      if (share < 0.04 || share > 0.97) continue;
      const x = left + (right - left) * share,
        startY = i % 2 ? top : top + height * brush.random(0.5, 0.7),
        endY = i % 2 ? top + height * brush.random(0.18, 0.4) : bottom + 3,
        middle: Point = [x + brush.random(-0.8, 0.8), (startY + endY) / 2];
      brush.line([[x, startY], middle, [x + brush.random(-1, 1), endY]], 0.95, 0.6);
    }
  });
}

/** Frange qui pend le long d'une ligne. */
export function drawFringe(brush: HeraldryBrush, hem: Point[], length: number, color: string, gap = 1.9) {
  const threads = densePoints(hem, false, gap).slice(1, -1);
  for (const [x, y] of threads) {
    const threadLength = length * brush.random(0.82, 1.12),
      middle: Point = [x + brush.random(-0.4, 0.4), y + threadLength * 0.5];
    brush.line([[x, y], middle, [x + brush.random(-0.5, 0.5), y + threadLength]], 2.3, 1);
  }
  threads.forEach(([x, y], i) => {
    const end: Point = [x, y + length * 0.85];
    brush.line([[x, y], end], 1.25, 1, (i + 1) % 3 ? color : toned(color, 0.3));
  });
}

/** Gland : cordon, tête ronde et jupe de fils. */
export function drawTassel(brush: HeraldryBrush, x: number, y: number, length: number, color: string) {
  const at = (dx: number, dy: number) => `${x + dx * length},${y + dy * length}`;
  brush.segment([x, y - length * 0.5], [x + 0.4, y], 1.3, 1);
  brush.bead(x, y, length * 0.17, color, 0.8);
  const skirt = [
    [at(-0.12, 0.1), at(-0.24, 0.6), at(-0.26, 1)],
    [at(-0.26, 1), at(0, 1.06), at(0.26, 1)],
    [at(0.26, 1), at(0.22, 0.6), at(0.12, 0.1)],
  ];
  brush.shape(smoothPath(skirt.map((side) => side.join(' ')).join(' | ')), color, { outline: 1 });
  for (const offset of [-0.12, 0, 0.12]) {
    const top: Point = [x + offset * length * 0.6, y + length * 0.3];
    brush.line([top, [x + offset * length * 1.3, y + length * 0.98]], 0.6, 0.7);
  }
}

/** Répète un dessin à écart régulier le long d'un bord, à une distance donnée vers l'intérieur. */
export function repeatAlong(
  outline: Point[],
  depth: number,
  gap: number,
  draw: (x: number, y: number, angle: number) => void,
) {
  const edge = densePoints(depth ? insetOutline(outline, depth) : outline, true, 0.5);
  let distance = gap / 2;
  edge.forEach(([x, y], i) => {
    const [nextX, nextY] = edge[(i + 1) % edge.length];
    distance += Math.hypot(nextX - x, nextY - y);
    if (distance < gap) return;
    distance -= gap;
    draw(x, y, Math.atan2(nextY - y, nextX - x));
  });
}

/** Points de couture le long d'un bord. */
export function drawStitches(brush: HeraldryBrush, outline: Point[], depth: number, gap: number, color?: string) {
  repeatAlong(outline, depth, gap, (x, y, angle) => {
    const dx = Math.cos(angle) * gap * 0.3,
      dy = Math.sin(angle) * gap * 0.3,
      stitch: Point[] = [
        [x - dx, y - dy],
        [x + dx, y + dy],
      ];
    brush.line(stitch, 0.85, 0.75, color);
  });
}

/** Pièce de toile cousue à gros points, qui passent par-dessus son bord. */
export function drawPatch(brush: HeraldryBrush, outline: Point[], color: string) {
  brush.shape(outline, color, { outline: 1 });
  repeatAlong(outline, 0, 3.4, (x, y, angle) => {
    const dx = Math.sin(angle) * 1.5,
      dy = Math.cos(angle) * 1.5,
      stitch: Point[] = [
        [x - dx, y + dy],
        [x + dx + 0.2, y - dy],
      ];
    brush.line(stitch, 1, 0.95);
  });
}

/** Lien de corde autour d'une hampe. */
export function drawLashing(brush: HeraldryBrush, x: number, y: number, width: number, turns = 3, color = CORD) {
  for (let i = 0; i < turns; i++) {
    const level = y + i * 1.7,
      strand: Point[] = [
        [x - width / 2, level - 0.5],
        [x, level + 0.3],
        [x + width / 2, level - 0.6],
      ];
    brush.ribbon(strand, [1.9, 1.9], color, { outline: 0.6, isMatte: true, shade: 0.5 });
  }
}
