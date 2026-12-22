/**
 * leaf-edge
 * Le bord d'une touffe de feuilles : des festons ronds ou des feuilles pointues, son aplat dégradé et son contour à la
 * plume, plus épais à l'ombre et interrompu à la lumière.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone, type LeafTones } from '../../forest/trees/tree-pen.js';
import { type Scallop, scallopLine } from '../../forest/trees/tree-tufts.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import type { PlantPen } from '../plant-pen.js';
import type { Clump } from './clump-layouts.js';

/** Un bord : `round` pour des festons, sinon des feuilles pointues. */
export interface LeafEdge {
  scallops: Scallop[];
  isRound: boolean;
}

/** Forme du bord : nombre de festons par unité de rayon, et de combien ils ressortent. */
export interface EdgeShape {
  scallopsPerUnit: number;
  depth: number;
  isRound: boolean;
  /** Nombre de festons des plus petites touffes, s'il en faut un minimum. */
  minScallops?: number;
}

/** Côté de la touffe tourné vers la lumière : en dessous, le contour peut s'interrompre. */
const LIT_SIDE = -0.2;

/** Crée le bord d'une touffe. */
export function createLeafEdge(pen: PlantPen, [x, y, radius]: Clump, shape: EdgeShape): LeafEdge {
  const { scallopsPerUnit, depth, isRound, minScallops = 0 } = shape,
    count = Math.max(minScallops, Math.round(radius * scallopsPerUnit)),
    startAngle = pen.random() * TAU,
    corners: Point[] = [];
  for (let i = 0; i < count; i++) {
    const angle = startAngle + ((i + (pen.random() - 0.5) * 0.5) / count) * TAU,
      reach = radius * (0.9 + pen.random() * 0.14);
    corners.push([x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]);
  }
  const scallops = corners.map((from, i) => {
    const to = corners[(i + 1) % count],
      middleX = (from[0] + to[0]) / 2,
      middleY = (from[1] + to[1]) / 2,
      distance = Math.hypot(middleX - x, middleY - y) || 1,
      outX = (middleX - x) / distance,
      outY = (middleY - y) / distance,
      bulge = Math.hypot(to[0] - from[0], to[1] - from[1]) * depth * (0.75 + pen.random() * 0.6),
      // une feuille pointue penche un peu de côté
      lean = isRound ? 0 : (pen.random() * 0.5 + 0.1) * bulge * 0.6,
      peak: Point = [middleX + outX * bulge - outY * lean, middleY + outY * bulge + outX * lean];
    return { from, to, peak };
  });
  return { scallops, isRound };
}

/** Commence le chemin fermé d'un bord. */
export function traceLeafEdge(context: CanvasRenderingContext2D, { scallops, isRound }: LeafEdge) {
  context.beginPath();
  context.moveTo(...scallops[0].from);
  for (const { from, to, peak } of scallops) {
    if (isRound) {
      context.quadraticCurveTo(...peak, ...to);
      continue;
    }
    const bendAlong = (axis: 0 | 1) =>
      from[axis] * 0.45 + peak[axis] * 0.55 + (peak[axis] - (from[axis] + to[axis]) / 2) * 0.12;
    context.quadraticCurveTo(bendAlong(0), bendAlong(1), ...peak);
    context.quadraticCurveTo(to[0] * 0.7 + peak[0] * 0.3, to[1] * 0.7 + peak[1] * 0.3, ...to);
  }
  context.closePath();
}

/** Remplit le chemin courant d'un dégradé, du clair en haut à gauche au foncé en bas à droite. */
export function fillClump(pen: PlantPen, [x, y, radius]: Clump, leafTones: LeafTones, light: number) {
  pen.fillGradient(
    [x - radius * 0.75, y - radius * 0.8],
    [x + radius * 0.8, y + radius * 0.85],
    [
      [0, leafTone(leafTones, light + 0.34)],
      [0.52, leafTone(leafTones, light)],
      [1, leafTone(leafTones, light - 0.36)],
    ],
  );
}

/** Repasse un bord à la plume ; `gapShare` est la part des festons laissés sans trait du côté de la lumière. */
export function inkLeafEdge(pen: PlantPen, edge: LeafEdge, [x, y]: Clump, width: number, gapShare: number) {
  const ink = pen.palette.ink;
  for (const scallop of edge.scallops) {
    const { from, to, peak } = scallop,
      acrossX = peak[0] - x,
      acrossY = peak[1] - y,
      shadeSide = (acrossX + acrossY) / (Math.hypot(acrossX, acrossY) || 1) / Math.SQRT2;
    if (shadeSide < LIT_SIDE && pen.random() < gapShare) continue;
    const lineWidth = width * (0.72 + 0.42 * shadeSide + pen.random() * 0.2);
    if (edge.isRound) {
      pen.stroke(scallopLine(scallop), lineWidth, ink, 0.3);
      continue;
    }
    pen.stroke([from, [from[0] * 0.42 + peak[0] * 0.58, from[1] * 0.42 + peak[1] * 0.58], peak], lineWidth, ink, 0.35);
    pen.stroke([peak, to], lineWidth * 0.85, ink, 0.35);
  }
}
