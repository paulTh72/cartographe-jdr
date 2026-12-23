/**
 * ice-brush
 * Outils de dessin partagés par la banquise : tracer les contours visibles, parcourir les blocs, trait cassé qui finit
 * en pointe, et contour à la plume plus appuyé du côté de l'ombre.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { BLOCK_UNITS } from '../marshes/marsh-planting.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise } from '../marshes/marsh-water.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { IceContour } from './ice-shape.js';

/** Le contour s'interrompt du côté éclairé sous ce bruit. */
const GAP_THRESHOLD = 0.36;
const LIT_SIDE = -0.2;
const MIN_WIDTH = 0.09;
/** Écart entre deux largeurs de trait. */
const WIDTH_STEP = 0.03;
const PRESSURE_NOISE_SIZE = 3.4;
const PRESSURE_SEED = 1277;

/** Le chemin de tous les contours : tracé une fois, il se remplit ensuite autant de fois qu'il y a de couches. */
export function icePath(contours: IceContour[]): Path2D {
  const path = new Path2D();
  for (const { points } of contours) {
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
  }
  return path;
}

/** Des segments de toutes largeurs, rangés par largeur : on trace d'un coup tous ceux qui ont la même. */
export class SegmentInk {
  private readonly pathsByWidth = new Map<number, Path2D>();

  /** Ajoute un segment ; sa largeur est arrondie, d'un écart qui ne se voit pas. */
  add(start: Point, end: Point, width: number) {
    const rounded = Math.max(1, Math.round(width / WIDTH_STEP));
    if (!this.pathsByWidth.has(rounded)) this.pathsByWidth.set(rounded, new Path2D());
    const path = this.pathsByWidth.get(rounded);
    path.moveTo(...start);
    path.lineTo(...end);
  }

  /** Trace tous les segments. */
  stroke(c: CanvasRenderingContext2D, color: string) {
    c.strokeStyle = color;
    c.lineCap = 'round';
    for (const [rounded, path] of this.pathsByWidth) {
      c.lineWidth = rounded * WIDTH_STEP;
      c.stroke(path);
    }
  }
}

/** Les contours qui touchent le rectangle. */
export const contoursIn = (contours: IceContour[], area: UnitBox) =>
  contours.filter(
    ({ box }) => box.right > area.left && box.left < area.right && box.bottom > area.top && box.top < area.bottom,
  );

/** Le rectangle agrandi de `margin` de chaque côté. */
export const growBox = ({ left, top, right, bottom }: UnitBox, margin: number): UnitBox => ({
  left: left - margin,
  top: top - margin,
  right: right + margin,
  bottom: bottom + margin,
});

/** Appelle `draw` à `count` places tirées dans chaque bloc du rectangle ; chaque place a son tirage `randomFor`. */
export function forEachSpot(
  box: UnitBox,
  count: number,
  seed: number,
  draw: (x: number, y: number, randomFor: (purpose: number) => number) => void,
) {
  for (let blockY = Math.floor(box.top / BLOCK_UNITS); blockY <= Math.floor(box.bottom / BLOCK_UNITS); blockY++)
    for (let blockX = Math.floor(box.left / BLOCK_UNITS); blockX <= Math.floor(box.right / BLOCK_UNITS); blockX++)
      for (let spot = 0; spot < count; spot++) {
        const randomFor = (purpose: number) => randomAt(blockX, blockY, seed + spot * 11 + purpose);
        draw((blockX + randomFor(0)) * BLOCK_UNITS, (blockY + randomFor(1)) * BLOCK_UNITS, randomFor);
      }
}

/** Ce bord regarde-t-il vers le bas ? C'est là qu'on voit l'épaisseur de la glace. */
export const isSouthward = (start: Point, end: Point) => end[0] < start[0];

/** Contour à la plume : plus appuyé en bas et à droite, interrompu en haut à gauche. */
export function inkContours(
  c: CanvasRenderingContext2D,
  contours: IceContour[],
  color: string,
  width: number,
  area: UnitBox,
  foot?: { drop: number },
) {
  const ink = new SegmentInk();
  for (const { points } of contours)
    points.forEach((start, i) => {
      const [x, y] = start,
        end = points[(i + 1) % points.length];
      if (x < area.left || x > area.right || y < area.top || y > area.bottom) return;
      if (foot && !isSouthward(start, end)) return;
      const length = Math.hypot(end[0] - x, end[1] - y) || 1,
        // de -1 (côté éclairé) à 1 (côté de l'ombre)
        facing = ((end[1] - y) * 0.45 - (end[0] - x) * 0.9) / length,
        pressure = smoothNoise(x / PRESSURE_NOISE_SIZE, y / PRESSURE_NOISE_SIZE, PRESSURE_SEED);
      if (pressure < GAP_THRESHOLD && facing < LIT_SIDE) return;
      const drop = foot ? foot.drop : 0;
      ink.add(
        [x, y + drop],
        [end[0], end[1] + drop],
        Math.max(MIN_WIDTH, width * (0.62 + 0.42 * facing) * (0.45 + pressure * 1.1)),
      );
    });
  ink.stroke(c, color);
}

/** Trait brisé, épais au départ et fini en pointe. */
export function brokenLine(c: CanvasRenderingContext2D, points: Point[], width: number, color: string) {
  const left: Point[] = [],
    right: Point[] = [];
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 1)],
      after = points[Math.min(points.length - 1, i + 1)],
      length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
      half = (width * (1 - i / (points.length - 1)) ** 0.8) / 2 + 0.02,
      normalX = (-(after[1] - before[1]) / length) * half,
      normalY = ((after[0] - before[0]) / length) * half;
    left.push([x + normalX, y + normalY]);
    right.unshift([x - normalX, y - normalY]);
  });
  fillPolygon(c, [...left, ...right], color);
}

/** Commence le chemin d'un polygone. */
export function tracePolygon(c: CanvasRenderingContext2D, points: Point[]) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
}

/** Remplit un polygone. */
export function fillPolygon(c: CanvasRenderingContext2D, points: Point[], color: string | CanvasGradient) {
  tracePolygon(c, points);
  c.fillStyle = color;
  c.fill();
}
