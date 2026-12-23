/**
 * marsh-rivers
 * Raccorde l'eau des marais aux rivières qui les traversent : un chenal qui touche la rivière prend peu à peu sa
 * couleur, et la berge s'ouvre devant lui au lieu de le couper.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { UnitBox } from './marsh-ground.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Le cours d'une rivière et sa largeur en chaque point. */
export interface RiverCourse {
  points: number[][];
  widths: number[];
}

/** Débord de la couleur de la rivière de chaque côté, en pixels de carte, du plus large au plus étroit, et force de chaque couche. */
const TINT_REACHES = [11, 8, 5.5, 3];
const TINT_LAYER_OPACITY = 0.34;
/** Débord ajouté au trait de berge pour l'effacer en entier. */
const BANK_OVERLAP = 1.2;

/** Le bout de rivière qui passe dans le rectangle `box` (en unités de décor) ; rien si elle ne le touche pas. */
export function courseInside({ points, widths }: RiverCourse, box: UnitBox, unitScale: number): RiverCourse[] {
  const isInside = ([x, y]: number[]) =>
      x >= box.left * unitScale &&
      x <= box.right * unitScale &&
      y >= box.top * unitScale &&
      y <= box.bottom * unitScale,
    inside = points.flatMap((point, i) => (isInside(point) ? [i] : []));
  if (!inside.length) return [];
  // un point de plus de chaque côté : le trait va jusqu'au bord du marais
  const from = Math.max(0, inside[0] - 1),
    to = inside[inside.length - 1] + 2;
  return to - from < 2 ? [] : [{ points: points.slice(from, to), widths: widths.slice(from, to) }];
}

function strokeCourse(c: CanvasRenderingContext2D, { points, widths }: RiverCourse, reach: number) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineWidth = Math.max(...widths) + 2 * reach;
  c.stroke();
}

function clipToWater(c: CanvasRenderingContext2D, waters: Point[][], unitScale: number) {
  c.beginPath();
  for (const contour of waters) {
    contour.forEach(([x, y], i) =>
      i ? c.lineTo(x * unitScale, y * unitScale) : c.moveTo(x * unitScale, y * unitScale),
    );
    c.closePath();
  }
  c.clip('evenodd');
}

/**
 * Ouvre la berge des rivières devant les chenaux `waters` (en unités de décor, `unitScale` pixels chacune).
 * À appeler juste après le contour des rivières, et avant leur eau.
 */
export function openRiverBanks(
  c: CanvasRenderingContext2D,
  waters: Point[][],
  courses: RiverCourse[],
  unitScale: number,
) {
  if (!waters.length || !courses.length) return;
  c.save();
  clipToWater(c, waters, unitScale);
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.setLineDash([]);
  c.strokeStyle = activeMapStyle.current.riverWater;
  for (const course of courses) {
    c.globalAlpha = TINT_LAYER_OPACITY;
    for (const reach of TINT_REACHES) strokeCourse(c, course, reach);
    // sur l'épaisseur du trait de berge, la couleur est pleine
    c.globalAlpha = 1;
    strokeCourse(c, course, activeMapStyle.current.coast.line[1] + BANK_OVERLAP);
  }
  c.restore();
}
