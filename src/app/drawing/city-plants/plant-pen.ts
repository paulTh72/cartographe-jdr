/**
 * plant-pen
 * La plume des arbres et des buissons d'un plan de ville, vus du dessus : celle des arbres de forêt, avec les couleurs
 * du style, les feuilles et l'ombre portée. Une plante se dessine autour de (0, 0), lumière en haut à gauche ; un arbre
 * a environ 9,5 unités de rayon et un buisson 5,5.
 */
import { TreePen, bentLine } from '../forest/trees/tree-pen.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import type { PlantPalette } from './plant-palettes.js';

/** Points calculés entre deux points d'une courbe : plus grand, plus lisse et plus lent. */
const CURVE_STEPS = 6;
/** Part de sa largeur qu'un trait garde à ses bouts, si on ne la précise pas. */
const STROKE_ENDS = 0.12;
/** Flou du bord de l'ombre portée, en unités du plan. */
const SHADOW_BLUR = 0.28;
/** L'ombre tombe un peu plus vers le bas que vers la droite. */
const SHADOW_SLOPE = 1.05;

/** Une feuille : sa longueur, sa largeur en part de la longueur, sa couleur et son contour s'il y en a un. */
export interface LeafLook {
  length: number;
  widthShare: number;
  color: string;
  ink?: string | null;
  lineWidth?: number;
}

/** Point à `distance` de `center`, dans la direction `angle`. */
export const pointAt = (angle: number, distance: number, [x, y]: Point = [0, 0]): Point => [
  x + Math.cos(angle) * distance,
  y + Math.sin(angle) * distance,
];

/** Largeur d'un trait qui s'affine depuis sa base : il perd `loss` de sa largeur jusqu'au bout. */
export const taperedBy = (width: number, loss: number) => (t: number) => width * (1 - loss * t);

/** Dessine une plante dans un contexte, avec les couleurs de son style et la suite de nombres fixes de son modèle. */
export class PlantPen extends TreePen {
  constructor(
    context: CanvasRenderingContext2D,
    random: () => number,
    readonly palette: PlantPalette,
  ) {
    super(context, random);
  }

  override ribbon(points: Point[], widthAt: (t: number) => number, color: string) {
    taperedStroke(this.context, points, widthAt, color, points.length < 3 ? 2 : CURVE_STEPS);
  }

  override stroke(points: Point[], width: number, color: string, ends = STROKE_ENDS) {
    super.stroke(points, width, color, ends);
  }

  /** Trait courbe de `from` à `to` ; `bow` dit de combien il se courbe, et de quel côté. */
  arc(from: Point, to: Point, bow: number, width: number, color: string, ends = STROKE_ENDS) {
    this.stroke(bentLine(from, to, bow), width, color, ends);
  }

  /** Feuille en amande attachée en (x, y) et tournée vers `angle`. */
  leaf([x, y]: Point, angle: number, { length, widthShare, color, ink, lineWidth = 0.12 }: LeafLook) {
    const context = this.context,
      [tipX, tipY] = pointAt(angle, length, [x, y]),
      sideX = -Math.sin(angle) * length * widthShare,
      sideY = Math.cos(angle) * length * widthShare,
      middleX = (x + tipX) / 2,
      middleY = (y + tipY) / 2;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(middleX + sideX, middleY + sideY, tipX, tipY);
    context.quadraticCurveTo(middleX - sideX, middleY - sideY, x, y);
    context.fillStyle = color;
    context.fill();
    if (!ink) return;
    context.strokeStyle = ink;
    context.lineWidth = lineWidth;
    context.stroke();
  }

  /** Remplit la forme fermée qui passe par ces points. */
  fillShape(points: Point[], color: string) {
    this.traceOutline(points);
    this.context.fillStyle = color;
    this.context.fill();
  }

  /** Forme fermée cernée d'encre ; le trait est posé sous l'aplat. */
  fillInkedShape(points: Point[], color: string, inkWidth: number) {
    this.traceOutline(points);
    this.outlinePath(this.palette.ink, inkWidth);
    this.context.fillStyle = color;
    this.context.fill();
  }

  /** Ombre portée : `draw` dessine la silhouette, décalée de `distance` et un peu floue. */
  castShadow(distance: number, draw: (context: CanvasRenderingContext2D) => void) {
    const context = this.context;
    context.save();
    context.translate(distance, distance * SHADOW_SLOPE);
    // sans filtre dans ce navigateur, l'ombre garde un bord net
    if ('filter' in context) context.filter = `blur(${SHADOW_BLUR * context.getTransform().a}px)`;
    context.fillStyle = context.strokeStyle = this.palette.shadow;
    draw(context);
    context.restore();
  }
}
