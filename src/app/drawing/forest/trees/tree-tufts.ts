/**
 * tree-tufts
 * Les touffes de feuillage : un contour irrégulier fait de festons ronds ou de feuilles pointues, son aplat dégradé
 * et les petites feuilles détachées. Chaque style les peint ensuite à sa manière.
 */
import { TAU } from '../../../core/constants.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { leafTone, type LeafTones, type TreePen } from './tree-pen.js';

/** Place d'une touffe : son centre (x, y), puis ses rayons en largeur et en hauteur. */
export type TuftSpot = [number, number, number, number];

/** Un feston du contour, de `from` à `to`, qui ressort jusqu'à `peak`. */
export interface Scallop {
  from: Point;
  to: Point;
  peak: Point;
}

/** Contour d'une touffe : `count` festons, qui ressortent de `depth` fois leur largeur. */
export function createTuft(pen: TreePen, spot: TuftSpot, count: number, depth: number): Scallop[] {
  const [centerX, centerY, radiusX, radiusY] = spot,
    startAngle = pen.random() * TAU,
    corners: Point[] = [];
  for (let i = 0; i < count; i++) {
    const angle = startAngle + ((i + (pen.random() - 0.5) * 0.45) / count) * TAU,
      reach = 0.95 + (pen.random() - 0.5) * 0.16;
    corners.push([centerX + Math.cos(angle) * radiusX * reach, centerY + Math.sin(angle) * radiusY * reach]);
  }
  return corners.map((from, i) => {
    const to = corners[(i + 1) % count],
      middleX = (from[0] + to[0]) / 2,
      middleY = (from[1] + to[1]) / 2,
      distance = Math.hypot(middleX - centerX, middleY - centerY) || 1,
      bulge = Math.hypot(to[0] - from[0], to[1] - from[1]) * depth * (0.8 + pen.random() * 0.5);
    const peak: Point = [
      middleX + ((middleX - centerX) / distance) * bulge,
      middleY + ((middleY - centerY) / distance) * bulge,
    ];
    return { from, to, peak };
  });
}

/** Trace une touffe aux festons ronds. */
export function traceRoundTuft(context: CanvasRenderingContext2D, tuft: Scallop[]) {
  context.beginPath();
  context.moveTo(...tuft[0].from);
  for (const { peak, to } of tuft) context.quadraticCurveTo(...peak, ...to);
  context.closePath();
}

/** Trace une touffe au bord en feuilles pointues. */
export function tracePointedTuft(context: CanvasRenderingContext2D, tuft: Scallop[]) {
  context.beginPath();
  context.moveTo(...tuft[0].from);
  for (const { from, to, peak } of tuft) {
    const bendX = from[0] * 0.55 + peak[0] * 0.45 + (peak[0] - (from[0] + to[0]) / 2) * 0.1;
    context.quadraticCurveTo(bendX, from[1] * 0.55 + peak[1] * 0.45, ...peak);
    context.quadraticCurveTo(to[0] * 0.7 + peak[0] * 0.3, to[1] * 0.7 + peak[1] * 0.3, ...to);
  }
  context.closePath();
}

/** Points le long d'un feston, pour le repasser à la plume. */
export function scallopLine({ from, peak, to }: Scallop): Point[] {
  return [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const along = (axis: 0 | 1) => (1 - t) * (1 - t) * from[axis] + 2 * t * (1 - t) * peak[axis] + t * t * to[axis];
    return [along(0), along(1)];
  });
}

/** Aplat dégradé du chemin courant, de la lumière à l'ombre ; `middle` est la place du ton moyen. */
export function fillTuft(pen: TreePen, from: Point, to: Point, tones: LeafTones, middle: number) {
  pen.fillGradient(from, to, [
    [0, tones.light],
    [middle, tones.mid],
    [1, tones.dark],
  ]);
}

/** Une touche de feuillage : sa place dans la touffe (entre -1 et 1), sa lumière et un nombre pour sa taille. */
export interface LeafDab {
  across: number;
  down: number;
  light: number;
  size: number;
}

/** Touches au hasard dans une touffe, rangées de l'ombre à la lumière pour que les claires passent dessus. */
export function scatterDabs(
  pen: TreePen,
  count: number,
  shading: { across: number; down: number; spread: number },
): LeafDab[] {
  const dabs: LeafDab[] = [];
  for (let i = 0; i < count; i++) {
    const [across, down] = pen.randomInDisk(),
      light = 0.5 - (across * shading.across + down * shading.down) + (pen.random() - 0.5) * shading.spread;
    dabs.push({ across, down, light, size: pen.random() });
  }
  return dabs.sort((a, b) => a.light - b.light);
}

/** Forme d'une petite feuille : sa longueur, sa largeur en part de la longueur et l'épaisseur de son contour. */
export interface LeafShape {
  length: number;
  widthShare: number;
  lineWidth: number;
}

/** Petite feuille en amande, attachée en (x, y) et tournée vers `angle`. */
export function drawLeaf(
  pen: TreePen,
  [x, y]: Point,
  angle: number,
  { length, widthShare, lineWidth }: LeafShape,
  color: string,
  ink: string,
) {
  const tip: Point = [x + Math.cos(angle) * length, y + Math.sin(angle) * length],
    sideX = -Math.sin(angle) * length * widthShare * 1.3,
    sideY = Math.cos(angle) * length * widthShare * 1.3,
    middleX = (x + tip[0]) / 2,
    middleY = (y + tip[1]) / 2;
  pen.context.beginPath();
  pen.context.moveTo(x, y);
  pen.context.quadraticCurveTo(middleX + sideX, middleY + sideY, ...tip);
  pen.context.quadraticCurveTo(middleX - sideX, middleY - sideY, x, y);
  pen.context.fillStyle = color;
  pen.context.fill();
  pen.context.strokeStyle = ink;
  pen.context.lineWidth = lineWidth;
  pen.context.stroke();
}

/** Feuille tombée au pied de l'arbre, de la couleur du feuillage. */
export function drawFallenLeaf(pen: TreePen, x: number, y: number, radiusX: number, radiusY: number, tones: LeafTones) {
  pen.dab(x, y, radiusX, radiusY, pen.random() * 3, leafTone(tones, 0.3 + pen.random() * 0.6));
}
