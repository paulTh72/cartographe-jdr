/**
 * hull-parts
 * Les pièces de coque communes à tous les navires : bordage, préceintes, gouvernail, fenêtres carrées, balustrades
 * droites, lanternes, avirons et sabords.
 */
import { paintSurface } from './paint-surface.js';
import type { ShipPen } from './ship-pen.js';
import {
  hullSurface,
  type HullShape,
  panel,
  partOf,
  type Point,
  pointBetween,
  pointsAround,
  type Surface,
} from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';

/** Une préceinte : hauteur sur la coque (0 à 1), épaisseur et couleur. */
export type Wale = [v: number, height: number, hexColor: string];

/** Coque simple, bordée de planches. */
interface PlainHull extends HullShape {
  color: string;
  planks: number;
  joints: number;
  wales: Wale[];
}

const LANTERN_LIGHT = '#f6d36a';
const OAR_BLADE_COLOR = '#d9bd8c';
const PORT_DARKNESS = '#1f1715';
/** Écart entre deux balustres droits. */
const BALUSTER_SPACING = 2.1;
/** Largeur d'un sabord, en part de la longueur de la coque, et sa hauteur. */
const GUN_PORT = { width: 0.026, height: 2.3 };

/** Préceinte : bourrelet le long de la surface, sur toute sa longueur. */
export function drawWale(pen: ShipPen, surface: Surface, [v, height, hexColor]: Wale) {
  paintSurface(pen, partOf(surface, 0, v, 1, height), hexColor, { outline: 0.5, shade: 0.6 });
}

/** Coque de planches et ses préceintes. Rend sa surface, pour y placer les détails. */
export function drawPlainHull(pen: ShipPen, hull: PlainHull): Surface {
  const surface = hullSurface(hull);
  paintSurface(pen, surface, hull.color, {
    seams: { axis: 'v', count: hull.planks, alpha: 0.6, width: 0.38, joints: hull.joints },
    hatchAxis: 'v',
    hatchCount: 60,
    undersideShade: 0.9,
  });
  for (const wale of hull.wales) drawWale(pen, surface, wale);
  return surface;
}

/** Gouvernail, du haut (x, y) jusque dans l'eau, avec ses deux ferrures. */
export function drawRudder(pen: ShipPen, [x, y]: Point, hexColor: string) {
  paintSurface(pen, panel(`${x - 4},${y} ${x},${y} ${x + 4.6},1.5 ${x - 1.4},1.5`), hexColor, {
    seams: { axis: 'u', count: 3, alpha: 0.5 },
    outline: 0.8,
  });
  for (const t of [0.3, 0.65]) {
    const strapY = y * (1 - t);
    pen.inkLine(`${x - 3.6 + 3 * t},${strapY} ${x + 2 + 4 * t},${strapY}`, 0.8);
  }
}

/** Fenêtres carrées à quatre carreaux, aux places `positions` d'un château. */
export function drawSquareWindows(pen: ShipPen, wall: Surface, positions: number[]) {
  for (const u of positions) {
    const pane = partOf(wall, u, 0.22, 0.1, 0.28);
    pen.shape([pane(0, 0), pane(1, 0), pane(1, 1), pane(0, 1)], '#f3cf6a', { steps: 1 });
    pen.inkLine([pane(0.5, 0), pane(0.5, 1)], 0.3);
    pen.inkLine([pane(0, 0.5), pane(1, 0.5)], 0.3);
  }
}

/** Balustrade droite de `from` à `to`. */
export function drawStraightRailing(pen: ShipPen, from: Point, to: Point, height: number) {
  const { lightWood } = SHIP_MATERIALS,
    count = Math.max(2, Math.round((to[0] - from[0]) / BALUSTER_SPACING));
  for (let i = 0; i <= count; i++) {
    const [x, y] = pointBetween(from, to, i / count);
    pen.pole([x, y], [x, y - height], 0.55, 0.45, lightWood);
  }
  pen.pole([from[0] - 0.6, from[1] - height], [to[0] + 0.6, to[1] - height], 0.95, 0.95, lightWood);
}

/** Lanterne de poupe sur son pied. */
export function drawLantern(pen: ShipPen, [x, y]: Point, scale = 1, light = LANTERN_LIGHT) {
  const { iron, gold } = SHIP_MATERIALS,
    glass = pointsAround([x, y], '-1.1,-2.6 1.1,-2.6 1.5,-5.2 -1.5,-5.2', scale),
    roof = pointsAround([x, y], '-1.8,-5.2 1.8,-5.2 0,-7', scale);
  pen.pole([x, y], [x, y - 2.6 * scale], 0.6 * scale, 0.6 * scale, iron);
  pen.shape(glass, light, { steps: 1, outline: 0.9 });
  pen.shape(roof, gold, { steps: 1, outline: 0.9 });
}

/** Avirons du bord visible, du plat-bord (`gunwaleY`) à l'eau, avec la gerbe de chaque pelle. */
export function drawOars(pen: ShipPen, oarsX: number[], gunwaleY: number, bladeY: number, slant: number) {
  for (const x of oarsX) {
    const tip: Point = [x + slant, bladeY];
    pen.pole([x, gunwaleY], tip, 0.75, 0.6, SHIP_MATERIALS.lightWood);
    pen.shape(pointsAround(tip, '0.3,-3.6 0.75,-0.4 -0.9,0.5 -0.75,-3'), OAR_BLADE_COLOR, { outline: 0.7 });
    pen.taperedLine(pointsAround(tip, '-2.4,0.3 0,-0.3 2.2,0.4'), 0.8, pen.style.foam, 0.1);
  }
}

/** Sabords à la hauteur `v` de la coque, mantelet relevé ; avec ou sans canon. */
export function drawGunPorts(
  pen: ShipPen,
  hull: Surface,
  positions: number[],
  v: number,
  lidColor: string,
  hasGuns = true,
) {
  const { height } = GUN_PORT;
  for (const u of positions) {
    const [leftX, leftY] = hull(u, v),
      [rightX, rightY] = hull(u + GUN_PORT.width, v);
    const opening: Point[] = [
      [leftX, leftY],
      [rightX, rightY],
      [rightX, rightY + height],
      [leftX, leftY + height],
    ];
    const lid: Point[] = [
      [leftX - 0.2, leftY + 0.1],
      [rightX + 0.2, rightY + 0.1],
      [rightX + 0.4, rightY - 1.1],
      [leftX, leftY - 1.1],
    ];
    pen.shape(opening, PORT_DARKNESS, { steps: 1, outline: 0.7 });
    pen.shape(lid, lidColor, { steps: 1, outline: 0.6 });
    if (hasGuns) pen.pole([leftX + 0.7, leftY + 1.4], [rightX + 0.9, rightY + 1.6], 1, 0.9, SHIP_MATERIALS.iron);
  }
}
