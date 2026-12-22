/**
 * beast-parts
 * Pièces communes aux têtes d'animaux : yeux, truffe et crinière.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush } from '../tools/heraldry-brush.js';
import { GOLD, INK, toned } from '../tools/heraldry-colors.js';
import { moved, onBothSides, onSide, type Point, smoothPath, symmetricPath } from '../tools/heraldry-shapes.js';

/** Deux yeux en amande sous un sourcil appuyé. */
export function drawEyes(brush: HeraldryBrush, x: number, y: number, size = 1, color = GOLD, tilt = 0.22) {
  return onBothSides((side) => {
    const outline = (points: Point[]) => onSide(moved(points, x, y, size, -tilt), side);
    brush.shape(outline(smoothPath('-4,.6 -.4,-2.8 4,0 | 4,0 0,2.4 -4,.6')), color, { outline: 1.05, isMatte: true });
    brush.bead(x * side, y - 0.1, 1.25 * size, INK, 0.2);
    brush.line(outline(smoothPath('-5,-1.4 -.6,-4.8 5.4,-2.6')), 1.3);
  });
}

/** Truffe noire. */
export function drawNose(brush: HeraldryBrush, y: number, width: number, height: number) {
  return brush.shape(
    symmetricPath(
      `0,${y} ${width * 0.8},${y} ${width},${y + height * 0.35} ${width * 0.4},${y + height} 0,${y + height}`,
    ),
    INK,
    { outline: 0.7, isMatte: true },
  );
}

/** Rang de mèches autour d'une tête. */
export function drawMane(
  brush: HeraldryBrush,
  centerX: number,
  centerY: number,
  innerRadius: number,
  length: number,
  count: number,
  width: number,
  color: string,
  heightRatio = 1,
) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU + TAU / 4 + 0.05,
      lock = smoothPath(
        `${innerRadius * 0.4},${-width} ${innerRadius},${-width * 0.9} ${innerRadius + length * 0.55},${-width * 0.2} ${innerRadius + length * (i % 2 ? 0.86 : 1)},${width * 0.7} | ${innerRadius + length * (i % 2 ? 0.86 : 1)},${width * 0.7} ${innerRadius + length * 0.3},${width} ${innerRadius * 0.4},${width}`,
      ).map(([x, y]) => [
        x * Math.cos(angle) - y * Math.sin(angle),
        (x * Math.sin(angle) + y * Math.cos(angle)) * heightRatio,
      ]) as Point[];
    brush.shape(moved(lock, centerX, centerY), toned(color, i % 2 ? 0.1 : -0.08), {
      outline: 1,
      shade: 0.4,
      isMatte: true,
    });
    const vein = [
      [innerRadius * 0.9, 0],
      [innerRadius + length * 0.6, width * 0.25],
    ].map(([x, y]) => [
      centerX + x * Math.cos(angle) - y * Math.sin(angle),
      centerY + (x * Math.sin(angle) + y * Math.cos(angle)) * heightRatio,
    ]) as Point[];
    brush.line(vein, 0.65, 0.6);
  }
}
