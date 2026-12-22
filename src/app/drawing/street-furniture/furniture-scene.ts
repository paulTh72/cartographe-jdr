/**
 * furniture-scene
 * La scène où se construit un puits, une fontaine, une statue ou un étal : celle des tavernes (ombre au sol, puis chaque
 * pièce et son ombre sur les précédentes), avec les couleurs de ce dossier et des pièces posées dans leur propre repère.
 */
import type { Point } from '../city-houses/house-pen.js';
import type { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import type { FurnitureLook } from './furniture-looks.js';

export type FurnitureScene = TradeHouseScene<FurnitureLook>;

/** Où poser une pièce : au centre et droite, sauf indication. */
export interface Placement {
  x?: number;
  y?: number;
  angle?: number;
}

/** Une pièce dans son repère : contours au sol, longueur de son ombre, et dessin. */
interface LocalPiece {
  outlines?: Point[][];
  rise?: number;
  draw: () => void;
}

/** Un contour tourné de `angle`, puis déplacé en (x, y). */
export const movedOutline = (points: Point[], { x = 0, y = 0, angle = 0 }: Placement): Point[] =>
  points.map(([dx, dy]) => [
    x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ]);

/** Ajoute une pièce dessinée autour de (0, 0), à l'endroit voulu. */
export function addPlacedPiece(
  scene: FurnitureScene,
  placement: Placement,
  { outlines = [], rise = 0, draw }: LocalPiece,
) {
  const { x = 0, y = 0, angle = 0 } = placement;
  scene.add({
    outlines: outlines.map((outline) => movedOutline(outline, placement)),
    rise,
    draw: () => scene.pen.placed(x, y, angle, draw),
  });
}
