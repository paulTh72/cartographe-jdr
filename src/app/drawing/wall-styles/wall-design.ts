/**
 * wall-design
 * Ce qu'un style de muraille sait dessiner, et les gestes communs aux murs, aux tours et aux portes.
 */
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import { QuayCourse } from '../quays/quay-course.js';
import { QuayStrip } from '../quays/quay-strip.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Largeur d'un mur d'épaisseur 1, pour laquelle créneaux et pieux sont dessinés à leur taille normale. */
export const WALL_WIDTH = 12;
/** Longueur de l'ombre portée d'un mur, d'une tour ou d'une porte. */
export const SHADOW_LENGTH = 3.6;
/** Écart entre les points du contour du mur. */
const GROUND_STEP = 0.5;
/** Porte : longueur le long du mur, profondeur, et largeur du passage. */
export const GATE_LENGTH = 20;
export const GATE_DEPTH = 17;
export const PASSAGE_WIDTH = 7.2;
/** Le passage dépasse un peu du corps de garde, de part et d'autre. */
export const PASSAGE_DEPTH = GATE_DEPTH + 1.4;
/** Tours de la porte : écart au centre, le long du mur, et rayon. */
const GATE_TOWER_DISTANCE = 14;
const GATE_TOWER_RADIUS = 7.8;
/** Ombre du mur sur le bord gauche du passage : largeur et couleur. */
const PASSAGE_SHADOW_WIDTH = 1.6;
const PASSAGE_SHADOW_COLOR = 'rgba(25,18,10,.28)';

/** Un mur à dessiner : sa bande (de la ville vers la campagne), la grosseur de ses pièces, et où passent les portes. */
export interface WallStretch {
  strip: QuayStrip;
  /** Taille des créneaux et des pieux : 1 pour un mur d'épaisseur normale. */
  pieceScale: number;
  isGateway: (x: number, y: number) => boolean;
}

/** Un style de muraille. Tour et porte sont dessinées autour de l'origine, le mur suivant l'axe x. */
export interface WallDesign {
  drawWall(stretch: WallStretch): void;
  drawTower(pen: PlazaPen, radius: number): void;
  drawGatehouse(pen: PlazaPen): void;
}

/** Bande droite centrée sur l'origine, pour couvrir une tour ou une porte de la même matière que le mur. */
export function straightStrip(pen: PlazaPen, length: number, width: number): QuayStrip {
  const course = new QuayCourse([
    [-length / 2, 0],
    [length / 2, 0],
  ]);
  return new QuayStrip(pen, course, width, false, '');
}

/** Fond du mur, assez finement découpé pour remplir aussi l'extérieur des angles, où les pierres s'écartent. */
export function fillWallGround(strip: QuayStrip, color: string) {
  const steps = Math.ceil(strip.length / GROUND_STEP),
    edge = (across: number) =>
      Array.from({ length: steps + 1 }, (_, i) => strip.pointAt((i / steps) * strip.length, across));
  strip.pen.fillPolygon([...edge(0), ...edge(strip.width).reverse()], strip.tone(color));
}

/** Direction du mur à cette distance de son départ, en radians. */
export function wallAngleAt(strip: QuayStrip, along: number): number {
  const [startX, startY] = strip.pointAt(along - 0.5, 0),
    [endX, endY] = strip.pointAt(along + 0.5, 0);
  return Math.atan2(endY - startY, endX - startX);
}

/** Point d'un repère posé en (x, y) et tourné de `angle`. */
export function placedPoint([along, across]: Point, x: number, y: number, angle: number): Point {
  const cosine = Math.cos(angle),
    sine = Math.sin(angle);
  return [x + along * cosine - across * sine, y + along * sine + across * cosine];
}

/** Porte complète : le corps de garde, puis ses deux tours. */
export function drawWallGate(pen: PlazaPen, design: WallDesign) {
  design.drawGatehouse(pen);
  for (const side of [-1, 1])
    pen.placed(side * GATE_TOWER_DISTANCE, 0, 0, () => design.drawTower(pen, GATE_TOWER_RADIUS));
}

/** Bords du passage : ombre du mur à gauche, et un trait de chaque côté. */
export function edgePassage(pen: PlazaPen) {
  const half = PASSAGE_WIDTH / 2,
    end = PASSAGE_DEPTH / 2,
    shadowEnd = -half + PASSAGE_SHADOW_WIDTH,
    shadow: Point[] = [
      [-half, -end],
      [shadowEnd, -end],
      [shadowEnd, end],
      [-half, end],
    ];
  pen.fillShape(polygonShape(shadow), PASSAGE_SHADOW_COLOR);
  for (const x of [-half, half]) pen.line([x, -end], [x, end], 0.6);
}
