/**
 * border-marks
 * Frontières des styles à une seule encre, qui ne peuvent pas séparer les royaumes par la couleur : petits points bruns
 * pour le pirate, tirets bordés de hachures d'un seul côté pour DnD encre.
 */
import { randomAt } from '../core/utils/math.util.js';
import type { BorderMark } from '../models/style.model.js';
import { taperedStroke } from './sea-waves/wave-brush.js';

/** Épaisseur du trait d'une frontière d'épaisseur normale, et longueur des tirets et des vides. */
const DOT_WIDTH = 2;
const DOT_GAPS = [0.1, 4];
const DASH_WIDTH = 1.1;
const DASH_GAPS = [5, 3.2];
/** Écart entre deux hachures, et leur distance à la frontière. */
const HATCH_GAP = 1.6;
const HATCH_OFFSET = 1.4;
/** Longueur d'une hachure : la plus courte, et ce qu'on y ajoute au hasard. */
const SHORTEST_HATCH = 2.4;
const HATCH_VARIATION = 2.8;
const HATCH_WIDTH = 0.55;
const HATCH_SEED = 641;

/** Dessine une frontière le long de `points` ; `scale` est son épaisseur (1 = normale). */
export function drawBorderMark(
  context: CanvasRenderingContext2D,
  points: number[][],
  { kind, color }: BorderMark,
  scale: number,
) {
  const isDotted = kind === 'dots';
  context.save();
  context.strokeStyle = color;
  context.lineCap = isDotted ? 'round' : 'butt';
  context.lineJoin = 'round';
  context.lineWidth = (isDotted ? DOT_WIDTH : DASH_WIDTH) * scale;
  context.setLineDash((isDotted ? DOT_GAPS : DASH_GAPS).map((length) => length * scale));
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.stroke();
  context.restore();
  if (!isDotted) hatchOneSide(context, points, color, scale);
}

/** Hachures posées à intervalles réguliers sur la droite du tracé, de longueurs inégales. */
function hatchOneSide(context: CanvasRenderingContext2D, points: number[][], color: string, scale: number) {
  let untilNext = 0,
    rank = 0;
  for (let i = 1; i < points.length; i++) {
    const [fromX, fromY] = points[i - 1],
      dx = points[i][0] - fromX,
      dy = points[i][1] - fromY,
      length = Math.hypot(dx, dy);
    if (!length) continue;
    const normalX = -dy / length,
      normalY = dx / length;
    for (; untilNext < length; untilNext += HATCH_GAP * scale) {
      const x = fromX + (dx * untilNext) / length,
        y = fromY + (dy * untilNext) / length,
        near = HATCH_OFFSET * scale,
        far = near + (SHORTEST_HATCH + HATCH_VARIATION * randomAt(rank++, 0, HATCH_SEED)) * scale;
      taperedStroke(
        context,
        [
          [x + normalX * near, y + normalY * near],
          [x + normalX * far, y + normalY * far],
        ],
        (t) => HATCH_WIDTH * scale * (1.1 - t),
        color,
        1,
      );
    }
    untilNext -= length;
  }
}
