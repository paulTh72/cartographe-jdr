/**
 * sea-chart-details
 * Les détails qui rendent féroces les « bêtes de carte marine » : œil sous une arcade lourde, épines, nageoires en
 * éventail, crocs et ventouses.
 */
import { Point, smoothCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import { fillDisc, fillEllipse, strokeCircle } from '../style-brush.js';
import { fillOutline, pointPairs, swellingLine } from '../outline-brush.js';
import { BONE, INK } from './sea-chart-brush.js';

const EYE = smoothCurve(pointPairs([-2.3, -0.9, 0, -0.7, 2.5, 0.7, 0.4, 1.5, -1.8, 0.7, -2.3, -0.9]), 5);
const BROW = pointPairs([-3.6, -2.1, -0.6, -1.9, 3.4, 0.6]);
const LOWER_LID = pointPairs([-2.6, 1.6, -0.4, 2.6, 1.8, 2.1]);
const FOREHEAD_FOLD = pointPairs([-3, -3.6, -0.4, -3.6, 2.6, -1.8]);

/** Œil méchant : fente pâle sous une arcade lourde ; `direction` 1 regarde vers la droite, -1 vers la gauche. */
export function engraveEye(c: CanvasRenderingContext2D, [x, y]: Point, size: number, direction: 1 | -1 = 1) {
  c.save();
  c.translate(x, y);
  c.scale(size * direction, size);
  fillOutline(c, EYE, BONE);
  c.strokeStyle = INK;
  c.lineWidth = 0.45;
  c.stroke();
  fillEllipse(c, [0.5, 0.35], 0.42, 0.95, 0, INK);
  swellingLine(c, BROW, 1.35, INK, 0.25);
  swellingLine(c, LOWER_LID, 0.4, INK);
  swellingLine(c, FOREHEAD_FOLD, 0.4, INK);
  c.restore();
}

/** Épine effilée de `root` à `tip` ; `thickness` est sa demi-largeur, en part de sa longueur. */
export function engraveSpine(c: CanvasRenderingContext2D, root: Point, tip: Point, color: string, thickness = 0.16) {
  const middle: Point = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2],
    [acrossX, acrossY] = [tip[1] - root[1], root[0] - tip[0]],
    beside = ([x, y]: Point, share: number): Point => [
      x + acrossX * share * thickness,
      y + acrossY * share * thickness,
    ],
    shape = smoothCurve([beside(root, 1.6), beside(middle, 1), tip, beside(middle, -0.5), beside(root, -1.6)], 5);
  fillOutline(c, shape, color);
  taperedStroke(c, shape, () => 0.5, INK, 1);
  swellingLine(c, [[(root[0] + middle[0]) / 2, (root[1] + middle[1]) / 2], tip], 0.32, INK);
}

/** Point entre la racine d'une nageoire et son bord, à `along` entre deux pointes voisines. */
function pointOnFin(root: Point, tip: Point, next: Point, along: number, distance: number): Point {
  const edge = [0, 1].map((axis) => tip[axis] * along + next[axis] * (1 - along));
  return [root[0] + (edge[0] - root[0]) * distance, root[1] + (edge[1] - root[1]) * distance];
}

/** Nageoire en éventail : rayons épais jusqu'aux pointes, bord creusé, fines hachures entre les rayons. */
export function engraveFin(c: CanvasRenderingContext2D, root: Point, tips: Point[], color: string) {
  const outline: Point[] = [root];
  tips.forEach((tip, index) => {
    outline.push(tip);
    const next = tips[index + 1];
    if (next) outline.push(pointOnFin(root, tip, next, 0.5, 0.8));
  });
  outline.push(root);
  fillOutline(c, outline, color);
  for (let index = 0; index < outline.length - 1; index++)
    swellingLine(c, [outline[index], outline[index + 1]], 0.7, INK, 0.5);
  tips.forEach((tip, index) => {
    swellingLine(c, [root, pointOnFin(root, tip, tip, 0.5, 0.5), tip], 0.5, INK, 0.3);
    const next = tips[index + 1];
    if (!next) return;
    for (const along of [0.35, 0.6]) {
      const hatch = [pointOnFin(root, tip, next, along, 0.3), pointOnFin(root, tip, next, along, 0.74)];
      swellingLine(c, hatch, 0.28, INK);
    }
  });
}

/** Croc ou défense, de sa racine `[x, y]` jusqu'à sa pointe, décalée de `[reachX, reachY]`. */
export function engraveFang(c: CanvasRenderingContext2D, [x, y]: Point, [reachX, reachY]: Point, width = 1.1) {
  const shape = pointPairs([
    x - width / 2,
    y,
    x + reachX * 0.5 - width * 0.1,
    y + reachY * 0.6,
    x + reachX,
    y + reachY,
    x + reachX * 0.5 + width * 0.45,
    y + reachY * 0.5,
    x + width / 2,
    y,
  ]);
  fillOutline(c, shape, BONE);
  taperedStroke(c, shape, () => 0.3, INK, 1);
}

/** Ventouse : disque clair cerclé, point noir au centre. */
export function engraveSucker(c: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  fillDisc(c, x, y, radius, BONE);
  strokeCircle(c, x, y, radius, 0.3, INK);
  fillDisc(c, x, y, radius * 0.35, INK);
}
