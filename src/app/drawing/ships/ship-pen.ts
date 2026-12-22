/**
 * ship-pen
 * La plume des navires : traits effilés, formes ombrées, bois ronds (mâts, vergues, avirons) et cordages, dans les
 * couleurs du style de la carte.
 */
import { TAU } from '../../core/constants.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { type Point, pointBetween, type PointList, readPoints } from './ship-surfaces.js';
import { cssColor, rgbOf, shipColor, type ShipStyle } from './ship-tones.js';

/** Suite de nombres fixe : le même navire se dessine toujours avec les mêmes planches et les mêmes hachures. */
const FIXED_SEQUENCE = { multiplier: 1103515245, increment: 12345, modulus: 2147483648, spread: 7919, start: 13 };
/** Un trait d'encre garde cette part de sa largeur à ses bouts. */
const INK_LINE_ENDS = 0.45;
/** Bois des mâts et des vergues. */
const SPAR_COLOR = '#8a6240';
/** Reflet clair d'un bois rond. */
const SPAR_GLINT = 'rgba(255,246,220,.35)';

/** Réglages d'une forme : épaisseur du contour (0 : aucun), lissage, ombre, et surface sur laquelle la poser. */
export interface ShapeLook {
  outline?: number;
  steps?: number;
  shade?: number;
  place?: (x: number, y: number) => Point;
}

/** Cadre qui entoure des points. */
export function boundsOf(points: Point[]) {
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/** Dessine un navire dans un contexte, avec les réglages d'un style. */
export class ShipPen {
  /** Bois des mâts, s'il n'est pas brun (vaisseau fantôme). */
  sparColor?: string;
  private sequence: number;

  constructor(
    /** Remplaçable : un dessin fondu sur les bords se fait d'abord dans une image à part. */
    public context: CanvasRenderingContext2D,
    readonly style: ShipStyle,
    seed: number,
  ) {
    this.sequence = seed * FIXED_SEQUENCE.spread + FIXED_SEQUENCE.start;
  }

  /** Nombre suivant de la suite fixe, entre 0 et 1. */
  nextFixed(): number {
    const { multiplier, increment, modulus } = FIXED_SEQUENCE;
    this.sequence = (this.sequence * multiplier + increment) % modulus;
    return this.sequence / modulus;
  }

  /** Couleur naturelle traduite dans la palette du style. */
  color(hexColor: string): string {
    return cssColor(shipColor(this.style, hexColor));
  }

  /** Encre du style, avec son opacité. */
  ink(alpha = 1): string {
    return cssColor(rgbOf(this.style.ink), alpha);
  }

  /** Lavis d'ombre du style, plus ou moins fort. */
  shadeColor(strength: number): string {
    return cssColor(this.style.shade, this.style.shadeAlpha * strength);
  }

  /** Commence un chemin fait de contours fermés. */
  trace(outlines: Point[][]) {
    this.context.beginPath();
    for (const outline of outlines) {
      outline.forEach(([x, y], i) => (i ? this.context.lineTo(x, y) : this.context.moveTo(x, y)));
      this.context.closePath();
    }
  }

  /** Remplit un contour fermé. */
  fill(outline: Point[], color: string | CanvasGradient) {
    this.trace([outline]);
    this.context.fillStyle = color;
    this.context.fill();
  }

  /** Trait plein, épais au milieu ; `ends` est la part de sa largeur gardée aux bouts. */
  taperedLine(points: PointList, width: number, color = this.style.ink, ends = 0.3, steps = 8) {
    const curve = smoothCurve(readPoints(points), steps),
      last = curve.length - 1,
      left: Point[] = [],
      right: Point[] = [];
    curve.forEach(([x, y], i) => {
      const before = curve[Math.max(0, i - 1)],
        after = curve[Math.min(last, i + 1)],
        length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
        half = (width * (ends + (1 - ends) * Math.sin((Math.PI * i) / last))) / 2,
        offsetX = (-(after[1] - before[1]) / length) * half,
        offsetY = ((after[0] - before[0]) / length) * half;
      left.push([x + offsetX, y + offsetY]);
      right.push([x - offsetX, y - offsetY]);
    });
    this.fill([...left, ...right.reverse()], color);
  }

  /** Trait d'encre de détail : couture, veine, pli. */
  inkLine(points: PointList, width: number, alpha = 1, steps = 1) {
    this.taperedLine(points, width * (0.6 + this.style.outlineWidth * 0.4), this.ink(alpha), INK_LINE_ENDS, steps);
  }

  /** Point plein. */
  dot([x, y]: Point, radius: number, color = this.ink()) {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, TAU);
    this.context.fill();
  }

  /** Forme fermée, ombrée en bas à droite puis cernée : sculpture, personnage, motif. */
  shape(points: PointList, hexColor: string, { outline = 1, steps = 6, shade = 0.8, place }: ShapeLook = {}) {
    const corners = readPoints(points),
      curve = smoothCurve([...corners, corners[0]], steps),
      drawn = place ? curve.map(([x, y]) => place(x, y)) : curve,
      { left, right, top, bottom } = boundsOf(drawn),
      shadow = this.context.createLinearGradient(left, top, right, bottom);
    shadow.addColorStop(0.3, this.shadeColor(0));
    shadow.addColorStop(1, this.shadeColor(shade));
    this.fill(drawn, this.color(hexColor));
    this.fill(drawn, shadow);
    if (outline) this.taperedLine(drawn, 0.75 * this.style.outlineWidth * outline, this.style.ink, 0.7, 1);
  }

  /** Bois rond de `from` à `to` : aminci, clair du côté de la lumière, sombre de l'autre. */
  pole(from: Point, to: Point, startWidth: number, endWidth: number, hexColor = this.sparColor || SPAR_COLOR) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
      normalX = -(to[1] - from[1]) / length,
      normalY = (to[0] - from[0]) / length,
      shadedSide = normalX + normalY > 0 ? 1 : -1;
    const edge = (t: number, side: number, margin: number): Point => {
      const [x, y] = pointBetween(from, to, t),
        half = ((startWidth + (endWidth - startWidth) * t) / 2) * side + Math.sign(side) * margin;
      return [x + normalX * shadedSide * half, y + normalY * shadedSide * half];
    };
    const strip = (side: number, otherSide: number, color: string, margin = 0) =>
      this.fill(
        [edge(0, side, margin), edge(1, side, margin), edge(1, otherSide, margin), edge(0, otherSide, margin)],
        color,
      );
    strip(-1, 1, this.style.ink, this.style.outlineWidth * 0.42);
    strip(-1, 1, this.color(hexColor));
    strip(0.15, 1, this.shadeColor(1.1));
    strip(-0.75, -0.35, SPAR_GLINT);
  }

  /** Cordage, qui pend de `sag` en son milieu. */
  rope(from: Point, to: Point, sag = 0, width = 0.3, alpha = 0.8) {
    const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag];
    this.inkLine([from, middle, to], width, alpha, 6);
  }
}
