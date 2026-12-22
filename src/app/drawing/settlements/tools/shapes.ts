/**
 * shapes
 * Volumes simples des bâtiments : la boîte vue de trois quarts (façade, côté droit fuyant, dessus) et le cylindre.
 */
import type { Point, Surface } from '../../ships/ship-surfaces.js';

/** Montée des lignes qui s'éloignent vers la droite, par unité de profondeur. */
export const DEPTH_SLOPE = 0.42;

/** Aplatissement du cercle au pied d'une tour ronde. */
export const TOWER_TILT = 0.26;

/** Points du bord d'une tour ronde. */
const RIM_STEPS = 12;

/** Les trois faces visibles d'une boîte. */
export interface BoxFaces {
  front: Point[];
  side: Point[];
  top: Point[];
}

/** Boîte posée en (x, y), son coin avant gauche ; chaque face part d'un coin du bas (le dessus, de l'avant). */
export function boxFaces(x: number, y: number, width: number, height: number, depth: number): BoxFaces {
  const right = x + width,
    rise = depth * DEPTH_SLOPE,
    ridge = y - height;
  return {
    front: rectangle(x, y, width, height),
    side: [
      [right, y],
      [right, ridge],
      [right + depth, ridge - rise],
      [right + depth, y - rise],
    ],
    top: [
      [x, ridge],
      [x + depth, ridge - rise],
      [right + depth, ridge - rise],
      [right, ridge],
    ],
  };
}

/** Rectangle dressé, depuis son coin bas gauche. */
export function rectangle(x: number, y: number, width: number, height: number): Point[] {
  return [
    [x, y],
    [x, y - height],
    [x + width, y - height],
    [x + width, y],
  ];
}

/** Face avant d'un cylindre : u de gauche à droite, v du haut vers le bas. */
export function cylinder(x: number, y: number, radius: number, height: number, tilt = TOWER_TILT): Surface {
  return (u, v) => {
    const angle = (u - 0.5) * Math.PI;
    return [x + radius * Math.sin(angle), y - height * (1 - v) + radius * tilt * Math.cos(angle)];
  };
}

/** Ligne d'une surface à hauteur constante `v`, de gauche à droite. */
export function rimAt(at: Surface, v: number, steps = RIM_STEPS): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => at(i / steps, v));
}

/** Bande d'une surface courbe, entre le haut et le bas. */
export function bandOf(at: Surface): Point[] {
  return [...rimAt(at, 0), ...rimAt(at, 1).reverse()];
}

/** Points d'une ellipse centrée en (centerX, centerY), de l'angle `from` à l'angle `to`. */
export function ellipseArc(
  [centerX, centerY]: Point,
  [radiusX, radiusY]: Point,
  from: number,
  to: number,
  count = 7,
): Point[] {
  return Array.from({ length: count }, (_, i): Point => {
    const angle = from + ((to - from) * i) / (count - 1);
    return [centerX + Math.cos(angle) * radiusX, centerY + Math.sin(angle) * radiusY];
  });
}
