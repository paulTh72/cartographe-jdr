/**
 * furniture-scene
 * La scène où se construit un puits, une fontaine, une statue ou un étal : celle des tavernes (ombre au sol, puis chaque
 * pièce et son ombre sur les précédentes), avec les couleurs de ce dossier et des pièces posées dans leur propre repère.
 */
import { HOUSE_LOOKS } from '../city-houses/house-looks.js';
import type { Point } from '../city-houses/house-pen.js';
import { SACRED_ACCENTS, SacredPen } from '../sacred-buildings/sacred-pen.js';
import { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import { FURNITURE_LOOKS, type FurnitureLook } from './furniture-looks.js';

export type FurnitureScene = TradeHouseScene<FurnitureLook>;

/** Une scène vide dans ce style ; `scale` est l'agrandissement du repère, que les traits d'encre ne suivent pas. */
export function createFurnitureScene(
  context: CanvasRenderingContext2D,
  styleId: string,
  random: () => number,
  light: Point,
  scale = 1,
): FurnitureScene {
  const look = HOUSE_LOOKS[styleId],
    scaledLook = { ...look, outlineWidth: look.outlineWidth / scale, detailWidth: look.detailWidth / scale },
    pen = new SacredPen(context, scaledLook, SACRED_ACCENTS[styleId], random, light);
  return new TradeHouseScene(pen, FURNITURE_LOOKS[styleId]);
}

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
