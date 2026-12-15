/**
 * paper-folds
 * Plis d'une carte qu'on a pliée pour la ranger : chaque pli a un côté à l'ombre, un côté éclairé,
 * une fine cassure au milieu, et le papier est frotté là où deux plis se croisent.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { paperRgba, type PaperColor } from './worn-paper-tones.js';

type Point = [number, number];

/** Écart entre deux points d'un pli, en unités de carte. */
const CREASE_STEP = 22;
/** Le pli n'est pas parfaitement droit : écart le plus grand de part et d'autre. */
const CREASE_WOBBLE = 1.6;
/** Largeur du côté à l'ombre et du côté éclairé d'un pli. */
const CREASE_SHADOW_WIDTH = 13;
const CREASE_LIGHT_WIDTH = 6;
/** Traits superposés pour fondre chaque côté du pli. */
const CREASE_BAND_STROKES = 9;
/** Opacité la plus forte de l'ombre, de la lumière et de la cassure d'un pli. */
const CREASE_SHADOW_ALPHA = 0.16;
const CREASE_LIGHT_ALPHA = 0.3;
const CREASE_CRACK_ALPHA = 0.32;
/** Rayon de la zone frottée à la croisée de deux plis. */
const CROSSING_WEAR_RADIUS = 26;
/** Fibres arrachées dans la zone frottée. */
const CROSSING_TORN_FIBERS = 10;

/** Points d'un pli de `start` à `end`, un peu ondulés. */
function creasePoints(start: Point, end: Point, scale: number, seed: number): Point[] {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]),
    count = Math.max(2, Math.ceil(length / (CREASE_STEP * scale))),
    normalX = -(end[1] - start[1]) / length,
    normalY = (end[0] - start[0]) / length,
    points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      wobble = (randomAt(i, 1, seed) - 0.5) * 2 * CREASE_WOBBLE * scale;
    points.push([
      start[0] + (end[0] - start[0]) * t + normalX * wobble,
      start[1] + (end[1] - start[1]) * t + normalY * wobble,
    ]);
  }
  return points;
}

/** Trace le pli décalé de `offset` sur sa normale (`normalX`, `normalY`). */
function traceCrease(
  context: CanvasRenderingContext2D,
  points: Point[],
  normalX: number,
  normalY: number,
  offset: number,
) {
  context.beginPath();
  points.forEach(([x, y], i) =>
    i
      ? context.lineTo(x + normalX * offset, y + normalY * offset)
      : context.moveTo(x + normalX * offset, y + normalY * offset),
  );
  context.stroke();
}

/** Un côté du pli, fondu par des traits de plus en plus pâles en s'éloignant du milieu. */
function drawCreaseSide(
  context: CanvasRenderingContext2D,
  points: Point[],
  normal: Point,
  side: number,
  width: number,
  color: PaperColor,
  alpha: number,
) {
  const stripe = width / CREASE_BAND_STROKES;
  context.lineWidth = stripe * 1.2;
  for (let i = 0; i < CREASE_BAND_STROKES; i++) {
    const fade = 1 - i / CREASE_BAND_STROKES;
    context.strokeStyle = paperRgba(color, alpha * fade * fade);
    traceCrease(context, points, normal[0], normal[1], side * (i + 0.5) * stripe);
  }
}

/** Cassure du milieu : un trait fin, foncé par endroits seulement, comme une fibre usée. */
function drawCreaseCrack(
  context: CanvasRenderingContext2D,
  points: Point[],
  scale: number,
  color: PaperColor,
  seed: number,
) {
  context.lineWidth = 0.7 * scale;
  for (let i = 1; i < points.length; i++) {
    const strength = randomAt(i, 2, seed);
    if (strength < 0.25) continue;
    context.strokeStyle = paperRgba(color, CREASE_CRACK_ALPHA * strength);
    context.beginPath();
    context.moveTo(points[i - 1][0], points[i - 1][1]);
    context.lineTo(points[i][0], points[i][1]);
    context.stroke();
  }
}

/** Dessine un pli de `start` à `end` : ombre à droite (ou en bas), lumière à gauche (ou en haut), cassure. */
export function drawCrease(
  context: CanvasRenderingContext2D,
  start: Point,
  end: Point,
  scale: number,
  shadow: PaperColor,
  light: PaperColor,
  seed: number,
) {
  const points = creasePoints(start, end, scale, seed),
    length = Math.hypot(end[0] - start[0], end[1] - start[1]),
    normal: Point = [Math.abs(end[1] - start[1]) / length, Math.abs(end[0] - start[0]) / length];
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.globalCompositeOperation = 'multiply';
  drawCreaseSide(context, points, normal, 1, CREASE_SHADOW_WIDTH * scale, shadow, CREASE_SHADOW_ALPHA);
  context.globalCompositeOperation = 'screen';
  drawCreaseSide(context, points, normal, -1, CREASE_LIGHT_WIDTH * scale, light, CREASE_LIGHT_ALPHA);
  context.globalCompositeOperation = 'multiply';
  drawCreaseCrack(context, points, scale, shadow, seed);
  context.restore();
}

/** Papier frotté à la croisée de deux plis : une tache claire avec quelques fibres arrachées. */
export function drawCrossingWear(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  shadow: PaperColor,
  light: PaperColor,
  seed: number,
) {
  const radius = CROSSING_WEAR_RADIUS * scale;
  context.save();
  context.globalCompositeOperation = 'screen';
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, paperRgba(light, 0.4));
  gradient.addColorStop(1, paperRgba(light, 0));
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.globalCompositeOperation = 'multiply';
  context.lineCap = 'round';
  for (let i = 0; i < CROSSING_TORN_FIBERS; i++) {
    const angle = randomAt(i, 3, seed) * Math.PI * 2,
      distance = randomAt(i, 4, seed) * radius * 0.5,
      length = (2 + randomAt(i, 5, seed) * 5) * scale;
    const startX = x + Math.cos(angle) * distance,
      startY = y + Math.sin(angle) * distance;
    context.strokeStyle = paperRgba(shadow, 0.18 + randomAt(i, 6, seed) * 0.2);
    context.lineWidth = (0.4 + randomAt(i, 7, seed) * 0.5) * scale;
    context.beginPath();
    context.moveTo(startX, startY);
    context.quadraticCurveTo(
      startX + length * 0.6,
      startY - length * 0.3,
      startX + length * Math.cos(angle + 1),
      startY + length * Math.sin(angle + 1),
    );
    context.stroke();
  }
  context.restore();
}
