/**
 * house-pen
 * La plume des maisons vues du dessus. La lumière vient d'en haut à gauche de la carte, quel que soit le sens de la
 * maison : la plume garde sa direction dans le repère où elle dessine.
 */
import { TAU } from '../../core/constants.js';
import { cssColor, mixColors, type Rgb, rgbOf } from '../ships/ship-tones.js';
import type { HouseLook, RoofLook } from './house-looks.js';

export type Point = [number, number];

/** Teinte vers laquelle un ton fonce ou s'éclaircit. */
const DARK_TONE: Rgb = [40, 25, 25];
const LIGHT_TONE: Rgb = [255, 248, 225];
/** Points d'un trait à la plume, d'un bout à l'autre. */
const STROKE_STEPS = 6;
/** Épaisseur du bout d'un trait, en part de son milieu : détail, puis contour. */
const DETAIL_END = 0.3;
const OUTLINE_END = 0.75;
/** Contour plus appuyé du côté de l'ombre, plus fin du côté de la lumière. */
const OUTLINE_PRESSURE = 0.28;
/** Au-delà de ce nombre de côtés, un contour se trace d'un seul geste : rien ne doit marquer ses angles. */
const MOST_STRAIGHT_SIDES = 12;
const DISC_POINTS = 18;

/** Les quatre coins d'un rectangle, d'après son centre. */
export const boxPoints = (x: number, y: number, width: number, height: number): Point[] => [
  [x - width / 2, y - height / 2],
  [x + width / 2, y - height / 2],
  [x + width / 2, y + height / 2],
  [x - width / 2, y + height / 2],
];

/** Points d'un cercle ou d'un polygone régulier. */
export const roundPoints = (x: number, y: number, radius: number, count: number, startAngle = 0): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = startAngle + (i / count) * TAU;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });

/** Un ton plus foncé (`amount` négatif) ou plus clair (positif). */
export const shiftTone = (hexColor: string, amount: number): string =>
  cssColor(mixColors(rgbOf(hexColor), amount < 0 ? DARK_TONE : LIGHT_TONE, Math.abs(amount)));

export class HousePen {
  constructor(
    readonly context: CanvasRenderingContext2D,
    readonly look: HouseLook,
    readonly roofLook: RoofLook,
    /** Suite de nombres fixe : un modèle se redessine toujours pareil. */
    protected readonly nextRandom: () => number,
    /** Direction vers la lumière (vecteur unité), dans le repère courant. */
    public light: Point,
  ) {}

  random(minimum = 0, maximum = 1): number {
    return minimum + (maximum - minimum) * this.nextRandom();
  }

  /** Vrai avec cette probabilité. */
  chance(probability: number): boolean {
    return this.nextRandom() < probability;
  }

  ink(alpha = 1): string {
    return cssColor(this.look.ink, alpha);
  }

  shade(alpha: number): string {
    return cssColor(this.look.shade, alpha);
  }

  roofTone(rank: number): string {
    return this.roofLook.tones[rank % this.roofLook.tones.length];
  }

  /** Part d'ombre (0 : en pleine lumière, 1 : à l'opposé) d'une face qui regarde vers (x, y). */
  shadowOf(x: number, y: number): number {
    const length = Math.hypot(x, y) || 1;
    return 0.5 - (0.5 * (x * this.light[0] + y * this.light[1])) / length;
  }

  fill(points: Point[], color: string) {
    this.trace(points);
    this.context.fillStyle = color;
    this.context.fill();
  }

  disc(x: number, y: number, radius: number, color: string, count = DISC_POINTS) {
    this.fill(roundPoints(x, y, radius, count), color);
  }

  /** Dessine `work` en ne gardant que ce qui tombe dans la forme. */
  inside(points: Point[], work: () => void) {
    this.context.save();
    this.trace(points);
    this.context.clip();
    work();
    this.context.restore();
  }

  /** Dessine `work` dans un repère déplacé puis tourné ; la lumière y est tournée dans l'autre sens. */
  placed(x: number, y: number, angle: number, work: () => void) {
    const outerLight = this.light,
      [lightX, lightY] = outerLight,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    this.context.save();
    this.context.translate(x, y);
    this.context.rotate(angle);
    this.light = [lightX * cos + lightY * sin, lightY * cos - lightX * sin];
    work();
    this.light = outerLight;
    this.context.restore();
  }

  /** Trait effilé, un peu courbé au hasard (`bow`, en part de sa longueur). */
  stroke(from: Point, to: Point, width: number, color: string, bow = 0.02, endWidth = DETAIL_END) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      bend = bow * this.random(-1, 1),
      length = Math.hypot(dx, dy) || 1,
      there: Point[] = [],
      back: Point[] = [];
    for (let i = 0; i <= STROKE_STEPS; i++) {
      const along = i / STROKE_STEPS,
        bulge = 4 * along * (1 - along),
        half = (width / 2) * (endWidth + (1 - endWidth) * Math.sqrt(bulge)),
        x = from[0] + dx * along - dy * bend * bulge,
        y = from[1] + dy * along + dx * bend * bulge;
      there.push([x - (dy / length) * half, y + (dx / length) * half]);
      back.push([x + (dy / length) * half, y - (dx / length) * half]);
    }
    this.fill([...there, ...back.reverse()], color);
  }

  /** Trait d'encre ; `width` est en part de l'épaisseur des détails du style. */
  detail(from: Point, to: Point, width = 1, alpha = 1, bow = 0.02) {
    this.stroke(from, to, width * this.look.detailWidth, this.ink(alpha), bow);
  }

  /** Bord d'une forme : un trait d'encre presque droit, plus appuyé s'il regarde vers l'ombre. */
  edge(from: Point, to: Point, facing: Point, width = this.look.outlineWidth) {
    this.stroke(from, to, this.edgeWidth(facing, width), this.ink(), 0.012, OUTLINE_END);
  }

  /** Contour fermé ; `width` est en unités du plan. */
  outline(points: Point[], width = this.look.outlineWidth) {
    const centerX = points.reduce((sum, [x]) => sum + x, 0) / points.length,
      centerY = points.reduce((sum, [, y]) => sum + y, 0) / points.length,
      isSmooth = points.length > MOST_STRAIGHT_SIDES;
    this.context.lineCap = 'round';
    this.context.strokeStyle = this.ink();
    points.forEach((from, i) => {
      const to = points[(i + 1) % points.length],
        facing: Point = [(from[0] + to[0]) / 2 - centerX, (from[1] + to[1]) / 2 - centerY];
      if (!isSmooth) return this.edge(from, to, facing, width);
      this.context.lineWidth = this.edgeWidth(facing, width);
      this.context.beginPath();
      this.context.moveTo(...from);
      this.context.lineTo(...to);
      this.context.stroke();
    });
  }

  /** Petite ombre portée d'un objet posé sur un toit ou au sol. */
  castShadow(points: Point[], length: number, strength = 1) {
    const [lightX, lightY] = this.light,
      color = cssColor(this.look.groundShadow, this.look.groundShadowAlpha * strength * 0.6);
    for (const reach of [length, length * 0.55])
      this.fill(
        points.map(([x, y]): Point => [x - lightX * reach, y - lightY * reach]),
        color,
      );
  }

  protected edgeWidth(facing: Point, width: number): number {
    return width * (1 + OUTLINE_PRESSURE * (2 * this.shadowOf(...facing) - 1));
  }

  private trace(points: Point[]) {
    this.context.beginPath();
    for (const [x, y] of points) this.context.lineTo(x, y);
    this.context.closePath();
  }
}
