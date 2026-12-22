/**
 * beast-pen
 * La plume des monstres terrestres : aplats, traits qui s'amincissent aux deux bouts, coups de plume et découpes.
 */
import { TAU } from '../../../core/constants.js';
import type { BeastTones } from '../land-monster-tones.js';
import type { BeastRendering } from '../renderings/beast-rendering.js';
import {
  BeastPoint,
  interpolate,
  isClockwise,
  LINE_STEPS,
  OUTLINE_STEPS,
  PointList,
  readPoints,
  smoothPoints,
} from './beast-points.js';
import type { Volume } from './volumes.js';

/** Épaisseur d'un trait : fixe, ou calculée de 0 (début) à 1 (fin) le long du trait. */
export type StrokeWidth = number | ((t: number) => number);

/** Un trait d'épaisseur fixe s'affine aux deux bouts, sans y disparaître tout à fait. */
const TAPERED_ENDS = { start: 0.08, span: 0.84 };
/** Un coup de plume garde sa largeur un moment puis s'éteint : plus haut, il s'amincit plus tôt. */
const FLICK_TAPER = 0.8;
/** Transparence du lavis posé sur une plume d'aile. */
const FEATHER_WASH = 0.4;
/** Écart entre deux barbes d'une plume. */
const BARB_SPACING = 1.5;

/** Dessine dans un contexte, avec les couleurs d'une bête. */
export class BeastPen {
  constructor(
    readonly context: CanvasRenderingContext2D,
    readonly tones: BeastTones,
    /** Façon de dessiner d'un autre style ; sans elle, la bête est détaillée. */
    readonly rendering?: BeastRendering,
  ) {}

  /** Ajoute un contour fermé au chemin en cours. */
  trace(outline: BeastPoint[]) {
    outline.forEach(([x, y], i) => (i ? this.context.lineTo(x, y) : this.context.moveTo(x, y)));
    this.context.closePath();
  }

  /** Remplit un contour déjà calculé. */
  fillOutline(outline: BeastPoint[], color: string) {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.trace(outline);
    this.context.fill();
  }

  /** Remplit une forme fermée lissée. */
  fillShape(points: PointList, color: string) {
    this.fillOutline(smoothPoints(readPoints(points), OUTLINE_STEPS, true), color);
  }

  /** Remplit un contour et le cerne d'un trait. */
  fillAndOutline(outline: BeastPoint[], color: string, lineWidth: number) {
    this.fillOutline(outline, color);
    this.context.strokeStyle = this.tones.ink;
    this.context.lineWidth = lineWidth;
    this.context.stroke();
  }

  /** Trait plein, d'épaisseur variable, le long d'une courbe déjà calculée. */
  strokeCurve(curve: BeastPoint[], width: StrokeWidth, color = this.tones.ink) {
    if (curve.length < 2) return;
    const left: BeastPoint[] = [],
      right: BeastPoint[] = [],
      last = curve.length - 1;
    curve.forEach(([x, y], i) => {
      const before = curve[Math.max(0, i - 1)],
        after = curve[Math.min(last, i + 1)],
        length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
        half = widthAlong(width, i / last) / 2,
        offsetX = (-(after[1] - before[1]) / length) * half,
        offsetY = ((after[0] - before[0]) / length) * half;
      left.push([x + offsetX, y + offsetY]);
      right.push([x - offsetX, y - offsetY]);
    });
    this.fillOutline([...left, ...right.reverse()], color);
  }

  /** Trait lissé qui passe par ces points. */
  line(points: PointList, width: StrokeWidth, color = this.tones.line) {
    const scale = this.rendering?.lineScale ?? 1,
      scaledWidth: StrokeWidth = typeof width === 'function' ? width : width * scale;
    this.strokeCurve(smoothPoints(readPoints(points), LINE_STEPS), scaledWidth, color);
  }

  /** Coup de plume : épais au départ, il s'éteint au bout. */
  flick(points: BeastPoint[], width: number, color?: string) {
    this.strokeCurve(smoothPoints(points, OUTLINE_STEPS), (t) => width * (1 - t) ** FLICK_TAPER, color);
  }

  /** Disque plein. */
  dot(x: number, y: number, radius: number, color: string | CanvasGradient = this.tones.ink) {
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, TAU);
    this.context.fill();
  }

  /** Anneau de métal (oreille, naseau) : un arc cerné d'encre. */
  ring(x: number, y: number, radius: number, from: number, to: number, width: number, color: string) {
    const { context } = this;
    for (const [lineWidth, strokeColor, trim] of [
      [width * 2, this.tones.ink, 0],
      [width, color, 0.1],
    ] as const) {
      context.lineWidth = lineWidth;
      context.strokeStyle = strokeColor;
      context.beginPath();
      context.arc(x, y, radius, from + trim, to - trim);
      context.stroke();
    }
  }

  /** Dessine dans un repère déplacé, tourné et agrandi. */
  placed(x: number, y: number, angle: number, scale: number, draw: () => void) {
    this.context.save();
    this.context.translate(x, y);
    this.context.rotate(angle);
    this.context.scale(scale, scale);
    draw();
    this.context.restore();
  }

  /** Dessine sans sortir de la réunion de ces volumes. */
  inside(volumes: Volume[], draw: () => void) {
    this.context.save();
    this.context.beginPath();
    // Tous les contours tournent dans le même sens : là où deux volumes se croisent, la découpe reste pleine.
    for (const { outline } of volumes) this.trace(isClockwise(outline) ? outline : outline.slice().reverse());
    this.context.clip('nonzero');
    draw();
    this.context.restore();
  }

  /** Plume d'aile : lame, ombre du côté du sol, barbes et tuyau. `shading` assombrit la moitié basse. */
  feather([x, y]: BeastPoint, angle: number, length: number, width: number, color: string, shading = 0) {
    const blade = smoothPoints(
        [
          [0, -width * 0.2],
          [length * 0.3, -width * 0.5],
          [length * 0.8, -width * 0.46],
          [length, -width * 0.05, true],
          [length * 0.9, width * 0.34],
          [length * 0.4, width * 0.5],
          [0, width * 0.25],
        ],
        OUTLINE_STEPS,
        true,
      ),
      lowSide = Math.cos(angle) < 0 ? -1 : 1;
    this.placed(x, y, angle, 1, () => {
      this.fillOutline(blade, color);
      this.context.save();
      this.context.clip();
      this.shadeFeather(length, width, lowSide, shading);
      this.drawBarbs(length, width, lowSide);
      this.context.restore();
      this.context.beginPath();
      this.trace(blade);
      this.context.strokeStyle = this.tones.line;
      this.context.lineWidth = 0.4;
      this.context.stroke();
      this.line(
        [
          [0, 0],
          [length * 0.5, -0.1],
          [length * 0.96, 0],
        ],
        0.42,
      );
    });
  }

  /** Lavis d'une plume : la moitié basse, puis la base cachée sous le rang voisin. */
  private shadeFeather(length: number, width: number, lowSide: number, shading: number) {
    const shade = this.tones.shade.join(','),
      fade = this.context.createLinearGradient(0, 0, length * 0.55, 0);
    this.context.fillStyle = `rgba(${shade},${(0.3 + shading) * FEATHER_WASH})`;
    this.context.fillRect(0, lowSide > 0 ? 0 : -width, length, width);
    fade.addColorStop(0, `rgba(${shade},${0.65 * FEATHER_WASH})`);
    fade.addColorStop(1, `rgba(${shade},0)`);
    this.context.fillStyle = fade;
    this.context.fillRect(0, -width, length, 2 * width);
  }

  /** Barbes couchées de part et d'autre du tuyau, plus marquées du côté de l'ombre. */
  private drawBarbs(length: number, width: number, lowSide: number) {
    for (let along = length * 0.08; along < length; along += BARB_SPACING)
      for (const side of [-1, 1])
        this.line(
          [
            [along, 0],
            [along + width * 0.35, side * width * 0.3],
            [along + width * 0.5, side * width * 0.55],
          ],
          side === lowSide ? 0.26 : 0.14,
          this.tones.hatch,
        );
  }
}

function widthAlong(width: StrokeWidth, t: number): number {
  if (typeof width === 'function') return width(t);
  return width * Math.sin(Math.PI * interpolate(TAPERED_ENDS.start, TAPERED_ENDS.start + TAPERED_ENDS.span, t));
}
