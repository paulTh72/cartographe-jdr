/**
 * temple-entrances
 * L'entrée des temples : porte sombre où brûle une lampe, et grand escalier vu de face.
 */
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { rectangle } from '../settlements/tools/shapes.js';
import { interpolate, type Point } from '../ships/ship-surfaces.js';
import { archOpening } from './masonry.js';

const LAMP_LIGHT = '#ffd773';

/** Porte sombre, éclairée au ras du sol par une lampe. */
export function drawDoorway(pen: SettlementPen, x: number, y: number, width: number, height: number) {
  const door = archOpening(x, y, width, height);
  pen.fill(door, pen.color(SETTLEMENT_COLORS.opening));
  pen.fill(door, pen.ink(0.35));
  pen.clipTo(door, () => {
    const glow = pen.context.createRadialGradient(x, y - 1, 0, x, y - 1, height * 0.6);
    glow.addColorStop(0, pen.color(LAMP_LIGHT));
    glow.addColorStop(1, 'rgba(255,215,115,0)');
    pen.context.globalAlpha = 0.6;
    pen.context.fillStyle = glow;
    pen.context.fillRect(x - width, y - height, width * 2, height * 1.2);
    pen.context.globalAlpha = 1;
  });
  pen.line([...door, door[0]], 0.95, 1, 1);
}

/** Escalier vu de face, qui s'élargit vers nous, entre deux rampes. */
export function drawFrontStairs(
  pen: SettlementPen,
  { foot, top, footHalf, topHalf }: { foot: Point; top: Point; footHalf: number; topHalf: number },
  color: string,
) {
  const [footX, footY] = foot,
    [topX, topY] = top,
    count = Math.max(3, Math.round((footY - topY) / 2.3)),
    levelAt = (share: number) => ({
      x: interpolate(footX, topX, share),
      y: interpolate(footY, topY, share),
      half: interpolate(footHalf, topHalf, share),
    });
  const ramp: Point[] = [
    [footX - footHalf, footY],
    [topX - topHalf, topY],
    [topX + topHalf, topY],
    [footX + footHalf, footY],
  ];
  pen.outlinedFace(ramp, color, 1, { shade: 0.4 });
  for (let i = 1; i < count; i++) {
    const { x, y, half } = levelAt(i / count);
    pen.fill(rectangle(x - half, y + 1.1, half * 2, 1.1), pen.shadeColor(0.75));
    pen.segment([x - half, y], [x + half, y + 0.1], 0.6, 0.85);
  }
  for (const side of [-1, 1]) {
    const rail: Point[] = [
      [footX + side * footHalf, footY + 0.6],
      [topX + side * topHalf, topY],
      [topX + side * (topHalf + 1.5), topY],
      [footX + side * (footHalf + 2.4), footY + 0.6],
    ];
    pen.outlinedFace(rail, color, 0.9, { dark: side > 0 ? 0.3 : 0, shade: 0.3 });
  }
}
