/**
 * style-brush
 * Outils communs aux styles de dessin des monstres marins (détaillé, encre de Chine, horrifique, enluminé,
 * ombre sous l'eau, aquarelle, carte marine) : courbes décalées le long d'un corps, formes pleines, découpes, mélange de couleurs et
 * suite de nombres fixes pour les détails dessinés une fois pour toutes.
 */
import { TAU } from '../../../core/constants.js';
import { Point, smoothCurve, traceClosedCurve } from '../../sea-waves/wave-brush.js';

/** Ligne d'eau commune à tous les dessins de monstres. */
export const WATERLINE = 8;

/** Fonction de largeur d'un corps allongé : reçoit 0 au début, 1 à la fin. */
export type WidthAt = (t: number) => number;

/**
 * Suite de nombres entre 0 et 1, toujours la même pour un même `seed` : elle place les taches, les verrues
 * ou les éclaboussures d'un dessin, qui ne change donc jamais d'une fois à l'autre.
 */
export function fixedSequence(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rouge, vert, bleu (et opacité) d'une couleur écrite `rgba(…)` ou `rgb(…)`. */
export function colorChannels(color: string): number[] {
  const numbers = color.match(/[\d.]+/g).map(Number);
  return [numbers[0], numbers[1], numbers[2], numbers[3] ?? 1];
}

/** Couleur `rgba(…)` à partir de ses trois canaux. */
export function rgbaColor(channels: number[], alpha: number): string {
  return 'rgba(' + channels.slice(0, 3).map(Math.round).join(',') + ',' + alpha + ')';
}

/** Mélange de deux couleurs (`rgba(…)` ou canaux) : 0 donne la première, 1 la seconde. */
export function mixColors(first: string | number[], second: string | number[], amount: number): number[] {
  const a = typeof first === 'string' ? colorChannels(first) : first,
    b = typeof second === 'string' ? colorChannels(second) : second;
  return [0, 1, 2].map((channel) => a[channel] + (b[channel] - a[channel]) * amount);
}

/** Ligne centrale lissée d'un corps allongé. */
export function smoothCenterline(points: Point[], stepsPerSegment = 8): Point[] {
  return smoothCurve(points, stepsPerSegment);
}

/** Direction (vecteur de longueur 1) de la courbe au point `index`. */
export function tangentAt(curve: Point[], index: number): Point {
  const previous = curve[Math.max(0, index - 1)],
    next = curve[Math.min(curve.length - 1, index + 1)],
    length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1;
  return [(next[0] - previous[0]) / length, (next[1] - previous[1]) / length];
}

/**
 * Point `index` de la courbe décalé sur le côté de `fraction` fois la demi-largeur du corps :
 * 1 va vers le ventre (le dessous pour un corps tourné vers la droite), -1 vers le dos.
 */
export function offsetPoint(curve: Point[], widthAt: WidthAt, index: number, fraction: number): Point {
  const [directionX, directionY] = tangentAt(curve, index),
    [x, y] = curve[index],
    offset = (widthAt(index / (curve.length - 1)) / 2) * fraction;
  return [x - directionY * offset, y + directionX * offset];
}

/** Toute la courbe décalée de `fraction` fois la demi-largeur. */
export function offsetLine(curve: Point[], widthAt: WidthAt, fraction: number): Point[] {
  return curve.map((_, index) => offsetPoint(curve, widthAt, index, fraction));
}

/** Contour fermé d'un corps allongé autour de sa ligne centrale déjà lissée. */
export function bodyOutline(curve: Point[], widthAt: WidthAt): Point[] {
  return [...offsetLine(curve, widthAt, -1), ...offsetLine(curve, widthAt, 1).reverse()];
}

/** Bande du corps entre deux décalages (par exemple le ventre, de 0,3 à 1). */
export function bodyBand(curve: Point[], widthAt: WidthAt, from: number, to: number): Point[] {
  return [...offsetLine(curve, widthAt, from), ...offsetLine(curve, widthAt, to).reverse()];
}

/** Dessine `draw` sans sortir de la forme fermée `shape`. */
export function drawInside(c: CanvasRenderingContext2D, shape: Point[], draw: () => void) {
  c.save();
  traceClosedCurve(c, shape);
  c.clip();
  draw();
  c.restore();
}

/** Ne garde que ce qui est au-dessus de la ligne d'eau : le reste du corps semble plonger. */
export function drawAboveWater(c: CanvasRenderingContext2D, draw: () => void) {
  const halfWidth = 80,
    height = 100;
  c.save();
  c.beginPath();
  c.rect(-halfWidth, WATERLINE - height, halfWidth * 2, height);
  c.clip();
  draw();
  c.restore();
}

/** Remplit un polygone aux angles vifs (crocs, flammes, sceau). */
export function fillPolygon(c: CanvasRenderingContext2D, points: Point[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}

/** Disque plein. */
export function fillDisc(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}

/** Cercle au trait. */
export function strokeCircle(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  lineWidth: number,
  color: string,
) {
  c.strokeStyle = color;
  c.lineWidth = lineWidth;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.stroke();
}

/** Ellipse pleine (pupille en barre, ventouse). */
export function fillEllipse(
  c: CanvasRenderingContext2D,
  [x, y]: Point,
  radiusX: number,
  radiusY: number,
  angle: number,
  color: string,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, radiusX, radiusY, angle, 0, TAU);
  c.fill();
}

/** Les points d'une liste décalés de (dx, dy). */
export function shiftPoints(points: Point[], dx: number, dy: number): Point[] {
  return points.map(([x, y]): Point => [x + dx, y + dy]);
}

/** Le bras ou la patte de gauche recopié à droite, un peu déformé pour que les deux côtés ne paraissent pas copiés. */
export function mirroredLimb(limb: Point[], index: number): Point[] {
  return limb.map(([x, y], point): Point => [-x + (point % 2) * (index + 1) * 0.5, y + (point > 1 ? index * 0.8 : 0)]);
}

/** Ligne centrale d'une arche qui sort de l'eau et y replonge, centrée en `centerX`. */
export function archCenterline(centerX: number, radius: number, height: number): Point[] {
  const steps = 8,
    points: Point[] = [[centerX - radius, WATERLINE + 3]];
  for (let step = 0; step <= steps; step++) {
    const angle = Math.PI * (1 - step / steps);
    points.push([centerX + Math.cos(angle) * radius, WATERLINE - Math.sin(angle) * height]);
  }
  points.push([centerX + radius, WATERLINE + 3]);
  return points;
}
