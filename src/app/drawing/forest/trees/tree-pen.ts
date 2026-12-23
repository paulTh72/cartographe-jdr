/**
 * tree-pen
 * La plume des arbres de forêt : traits effilés, touches de pinceau, calques et suite de nombres fixes.
 * Un arbre se dessine le pied en (0, 0), sur une centaine d'unités de haut ; `tree-image` le met à l'échelle.
 */
import { TAU } from '../../../core/constants.js';
import { blendColors, fadeColor } from '../../plazas/plaza-colors.js';
import { type Point, taperedStroke } from '../../sea-waves/wave-brush.js';
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';

/** Points calculés entre deux points d'une courbe : plus grand, plus lisse et plus lent. */
const CURVE_STEPS = 8;
/** Part de sa largeur qu'un trait garde à ses bouts, si on ne la précise pas. */
const STROKE_ENDS = 0.15;

/** Trois tons d'un feuillage : à la lumière, moyen, à l'ombre. */
export interface LeafTones {
  light: string;
  mid: string;
  dark: string;
}

/** Couleur d'un feuillage selon la lumière reçue : 0 à l'ombre, 1 en pleine lumière. */
export function leafTone(tones: LeafTones, light: number): string {
  const share = Math.max(0, Math.min(1, light));
  return share < 0.5
    ? blendColors(tones.dark, tones.mid, share * 2)
    : blendColors(tones.mid, tones.light, share * 2 - 1);
}

/** Trois points d'un arc de `from` à `to` ; `bow` dit de combien il se courbe, et de quel côté. */
export function bentLine(from: Point, to: Point, bow: number): Point[] {
  const [fromX, fromY] = from,
    [toX, toY] = to;
  return [from, [(fromX + toX) / 2 - (toY - fromY) * bow, (fromY + toY) / 2 + (toX - fromX) * bow], to];
}

/** Dessine un arbre dans un contexte, avec les nombres fixes de son dessin. */
export class TreePen {
  constructor(
    /** Remplacé le temps d'un calque. */
    public context: CanvasRenderingContext2D,
    /** Nombre suivant de la suite fixe du dessin, entre 0 et 1. */
    readonly random: () => number,
  ) {}

  /** Point au hasard dans un disque de rayon 1. */
  randomInDisk(): Point {
    const angle = this.random() * TAU,
      distance = Math.sqrt(this.random());
    return [Math.cos(angle) * distance, Math.sin(angle) * distance];
  }

  /** Trait plein dont la largeur suit `widthAt` (0 au début, 1 à la fin). */
  ribbon(points: Point[], widthAt: (t: number) => number, color: string) {
    taperedStroke(this.context, points, widthAt, color, points.length < 3 ? 1 : CURVE_STEPS);
  }

  /** Trait effilé, épais au milieu ; `ends` est la part de sa largeur gardée aux bouts. */
  stroke(points: Point[], width: number, color: string, ends = STROKE_ENDS) {
    this.ribbon(points, (t) => width * (ends + (1 - ends) * Math.sin(Math.PI * t)), color);
  }

  /** Touche de pinceau ovale. */
  dab(x: number, y: number, radiusX: number, radiusY: number, rotation: number, color: string) {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
    this.context.fill();
  }

  /** Commence un chemin fermé qui passe par tous les points. */
  traceOutline(points: Point[]) {
    this.context.beginPath();
    for (const [x, y] of points) this.context.lineTo(x, y);
    this.context.closePath();
  }

  /** Cerne le chemin courant d'un trait posé sous l'aplat : seule sa moitié extérieure restera visible. */
  outlinePath(color: string, width: number, join: CanvasLineJoin = 'round') {
    this.context.strokeStyle = color;
    this.context.lineJoin = join;
    this.context.lineWidth = width;
    this.context.stroke();
  }

  /** Remplit le chemin courant d'un dégradé de `from` à `to` ; `stops` donne la place et la couleur de chaque ton. */
  fillGradient([fromX, fromY]: Point, [toX, toY]: Point, stops: [number, string][]) {
    const gradient = this.context.createLinearGradient(fromX, fromY, toX, toY);
    for (const [place, color] of stops) gradient.addColorStop(place, color);
    this.context.fillStyle = gradient;
    this.context.fill();
  }

  /** Dessine dans un calque à part, posé ensuite d'un seul coup avec son opacité. */
  drawLayer(opacity: number, draw: () => void) {
    const below = this.context,
      layer = createMemoryCanvas();
    layer.width = below.canvas.width;
    layer.height = below.canvas.height;
    this.context = layer.getContext('2d');
    this.context.setTransform(below.getTransform());
    draw();
    this.context = below;
    below.save();
    below.setTransform(1, 0, 0, 1, 0, 0);
    below.globalAlpha = opacity;
    below.drawImage(layer, 0, 0);
    below.restore();
  }

  /** Ombre douce au pied de l'arbre, décalée vers la droite. */
  groundShadow(width: number, color: string, strength: number) {
    const context = this.context,
      radius = width * 1.05,
      gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, fadeColor(color, strength * 2.6));
    gradient.addColorStop(0.55, fadeColor(color, strength * 1.8));
    gradient.addColorStop(1, fadeColor(color, 0));
    context.save();
    context.translate(width * 0.28, 0);
    context.scale(1, 0.2);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, radius, 0, TAU);
    context.fill();
    context.restore();
  }
}
