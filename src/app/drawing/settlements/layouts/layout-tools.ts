/**
 * layout-tools
 * Outils communs des mises en page : pose d'un monument, butte et montée des maisons, rangées de maisons.
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { drawMound } from '../buildings/ground.js';
import type { Landmark, SettlementFamily } from '../families/settlement-family.js';
import type { SettlementPen } from '../tools/settlement-pen.js';

/** Profondeurs du décor, derrière toutes les maisons. */
export const HILL_DEPTH = -99;
export const FAR_WALL_DEPTH = -98;
export const RIVER_DEPTH = -90;
export const PATH_DEPTH = -60;

/** Distance entre deux maisons d'une rangée, et la place d'une maison. */
const HOUSE_SPACING = 16.5;
const HOUSE_HALF_WIDTH = 9;
/** Hauteur sur laquelle une butte s'élève, depuis son pied. */
const HILL_RISE_LENGTH = 40;
const HILL_FOOT = 4;

/** Hauteur à l'écran d'un point du sol, relevée par la butte. */
export type GroundHeight = (x: number, y: number) => number;

/** Zone laissée au monument : milieu, demi-largeur, et bas de la zone. */
export interface ClearZone {
  x: number;
  halfWidth: number;
  bottom: number;
}

/** L'ellipse que remplissent des rangées de maisons. */
interface HouseEllipse {
  radiusX: number;
  radiusY: number;
  centerY: number;
}

/** Le sol d'une butte de hauteur `height` et de demi-largeur `radius` ; plat si la hauteur est nulle. */
export function groundOf(height: number, radius: number): GroundHeight {
  const share = (amount: number) => Math.max(0, Math.min(1, amount));
  return (x, y) => y - height * share(1 - (x / radius) ** 2) * share((HILL_FOOT - y) / HILL_RISE_LENGTH);
}

/** Pose un monument dont le pied est en (x, y). */
export function addLandmark(pen: SettlementPen, depth: number, x: number, y: number, { draw, scale }: Landmark) {
  pen.addPart(depth, () => pen.drawAt(x, y, scale, draw));
}

/** Butte sous le lieu : demi-largeur, hauteur gagnée, et sommet du terrain plat. */
export function addHill(pen: SettlementPen, family: SettlementFamily, radius: number, height: number, top: number) {
  const shoulderY = -20 - height * 0.4,
    crownY = top - height * 0.95,
    left: Point[] = [
      [-radius, 7],
      [-radius * 0.86, -8],
      [-radius * 0.62, shoulderY],
      [-radius * 0.3, crownY],
    ],
    right = left.map(([x, y]): Point => [-x, y]).reverse(),
    foot: Point[] = [
      [radius * 0.5, 12],
      [0, 13],
      [-radius * 0.5, 12],
      [-radius, 7],
    ];
  pen.addPart(HILL_DEPTH, () =>
    drawMound(pen, [...left, [0, top - height], ...right, ...foot], family.hillColor, {
      tufts: radius * 0.4,
      isRocky: family.isRocky,
    }),
  );
}

/** Rangées de maisons dans une ellipse, en laissant libres les abords du monument. */
export function addHouseRows(
  pen: SettlementPen,
  family: SettlementFamily,
  rowYs: number[],
  { radiusX, radiusY, centerY }: HouseEllipse,
  ground: GroundHeight,
  clearZones: ClearZone[],
) {
  let index = 0;
  rowYs.forEach((rowY, row) => {
    const half = radiusX * Math.sqrt(Math.max(0, 1 - ((rowY - centerY) / radiusY) ** 2)) - HOUSE_HALF_WIDTH;
    for (let x = -half - (row % 2) * 3; x < half - 7; x += HOUSE_SPACING + pen.random(-1, 2)) {
      const houseX = x,
        houseIndex = index++,
        middle = x + HOUSE_HALF_WIDTH;
      if (clearZones.some((zone) => Math.abs(middle - zone.x) < zone.halfWidth && rowY < zone.bottom)) continue;
      const y = rowY + pen.random(-2.2, 2.2);
      // décalage d'une maison sur quatre : deux rangées voisines n'ont pas le même ordre de modèles
      const variant = houseIndex + (houseIndex >> 2);
      pen.addPart(y, () => family.drawHouse(pen, houseX, ground(middle, y), variant));
    }
  });
}
