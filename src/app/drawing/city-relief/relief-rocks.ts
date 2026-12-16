/**
 * relief-rocks
 * Rochers et cailloux du relief (planche de #125) : au pied des falaises et au fond des ravins.
 * Un rocher a 3 variantes fixes : face éclairée en haut à gauche, face à l'ombre, fissures, contour effilé.
 */
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { fixedSequence, type ReliefPalette } from './relief-palette.js';

/** Remplit un polygone. */
export function fillPolygon(c: CanvasRenderingContext2D, points: Point[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** Petit caillou à six côtés. */
export function drawPebble(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  random: () => number,
  palette: ReliefPalette,
) {
  const points: Point[] = [];
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2 + random() * 0.5;
    points.push([
      x + Math.cos(angle) * size * (0.8 + random() * 0.4),
      y + Math.sin(angle) * size * (0.7 + random() * 0.3),
    ]);
  }
  fillPolygon(c, points, palette.rockMid);
  c.strokeStyle = palette.line;
  c.lineWidth = 0.35;
  c.stroke();
}

/** Contour d'un rocher de la variante donnée (0 à 2). */
function rockOutline(x: number, y: number, size: number, variant: number): Point[] {
  const random = fixedSequence(100 + variant * 17),
    count = 7 + variant,
    points: Point[] = [];
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2,
      radius = size * (0.75 + random() * 0.35);
    points.push([x + Math.cos(angle) * radius * (variant === 1 ? 1.35 : 1), y + Math.sin(angle) * radius * 0.8]);
  }
  return points;
}

/** Rocher de la variante donnée (0 à 2), centré en (x, y). */
export function drawRock(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  variant: number,
  palette: ReliefPalette,
) {
  const outline = rockOutline(x, y, size, variant),
    count = outline.length,
    peak: Point = [x - size * 0.15, y - size * 0.2];
  fillPolygon(
    c,
    outline.map(([px, py]) => [px + 1.2, py + 1.4]),
    palette.shadow,
  );
  fillPolygon(c, outline, palette.rockMid);
  fillPolygon(c, [peak, ...outline.slice(Math.round(count * 0.45), Math.round(count * 0.85) + 1)], palette.rockLight);
  fillPolygon(c, [peak, ...outline.slice(0, Math.round(count * 0.3) + 1)], palette.rockDark);
  for (let k = 0; k < count; k += 2) {
    const [edgeX, edgeY] = outline[k];
    taperedStroke(
      c,
      [peak, [(peak[0] + edgeX) / 2 + 0.3, (peak[1] + edgeY) / 2], [edgeX, edgeY]],
      (t) => 0.35 * (1 - t) + 0.05,
      palette.hatch,
      3,
    );
  }
  const loop = [...outline, outline[0]];
  taperedStroke(c, loop.slice(0, Math.ceil(count / 2) + 1), (t) => 0.4 + 0.6 * Math.sin(Math.PI * t), palette.line, 3);
  taperedStroke(c, loop.slice(Math.ceil(count / 2)), (t) => 0.25 + 0.3 * Math.sin(Math.PI * t), palette.line, 3);
}
