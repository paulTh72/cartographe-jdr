/**
 * quay-strip
 * La bande d'un quai ou d'une jetée, et les gestes de dessin communs à toutes les matières. `along` va d'un bout à
 * l'autre ; `across` part du bord côté terre (0) et finit au bord côté eau (`width`).
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { quayMaterial, quayTone } from './quay-tones.js';

/** Le tracé que suit une bande : un quai entier (QuayCourse), ou un tronçon de muraille. */
export interface StripCourse {
  readonly length: number;
  /** Point à `along` du départ et à `across` du milieu. */
  pointAt(along: number, across: number): Point;
}

/** Un rectangle de la bande : début et fin le long du quai, et d'un bord à l'autre. */
export type StripArea = [alongStart: number, acrossStart: number, alongEnd: number, acrossEnd: number];

/** Réglages d'une pièce (pierre, planche…) : épaisseur du contour, variation de teinte, ombre, part de rehauts. */
export interface PieceLook {
  outline?: number;
  variation?: number;
  shade?: number;
  highlight?: number;
}

/** Une pièce longue suit la courbe du quai avec un point tous les SEGMENT_LENGTH. */
const SEGMENT_LENGTH = 6;
const LONG_LINE_SEGMENT = 4;
/** Le rehaut est tiré vers le milieu de la pièce de cette part de la distance. */
const HIGHLIGHT_INSET = 0.22;
/** Tremblement d'un trait le long du quai. */
const LINE_WOBBLE = 0.12;

export class QuayStrip {
  constructor(
    readonly pen: PlazaPen,
    private readonly course: StripCourse,
    readonly width: number,
    /** Une jetée a de l'eau des deux côtés et au bout ; un quai, d'un seul côté. */
    readonly isPier: boolean,
    /** Couleur de l'eau, là où l'on voit à travers le quai (brèches, bas des marches). */
    readonly waterColor: string,
  ) {}

  get length() {
    return this.course.length;
  }

  pointAt(along: number, across: number): Point {
    return this.course.pointAt(along, across - this.width / 2);
  }

  tone(color: string): string {
    return quayTone(this.pen.tones, color);
  }

  /** Une des couleurs, au hasard, dans le style de la carte. */
  pickTone(colors: string[]): string {
    return this.tone(colors[Math.floor(this.pen.random() * colors.length)]);
  }

  /** Contour d'un rectangle de la bande, courbé avec elle ; ses coins bougent de `wobble` au plus. */
  outlineOf([alongStart, acrossStart, alongEnd, acrossEnd]: StripArea, wobble = 0): Point[] {
    const { pen } = this,
      segments = Math.max(1, Math.round((alongEnd - alongStart) / SEGMENT_LENGTH)),
      landSide: Point[] = [],
      waterSide: Point[] = [];
    for (let i = 0; i <= segments; i++) {
      const along = alongStart + ((alongEnd - alongStart) * i) / segments,
        endWobble = i % segments ? 0 : wobble;
      landSide.push(this.pointAt(along + pen.jitter(endWobble), acrossStart + pen.jitter(wobble)));
      waterSide.unshift(this.pointAt(along + pen.jitter(endWobble), acrossEnd + pen.jitter(wobble)));
    }
    return [...landSide, ...waterSide];
  }

  fillArea(area: StripArea, color: string) {
    this.pen.fillPolygon(this.outlineOf(area), color);
  }

  /** Fond de la bande, qu'on voit entre les pierres ou les planches. */
  fillGround(color: string) {
    this.fillArea([0, 0, this.length, this.width], this.tone(color));
  }

  /** Pierre ou pièce de bois : aplat nuancé, ombre douce, contour effilé, et souvent une arête claire. */
  piece(points: Point[], color: string, look: PieceLook = {}) {
    const { outline = 0.28, variation = 0.1, shade = 0.32, highlight = 0.5 } = look,
      { pen } = this,
      material = quayMaterial(shadeColor(color, pen.jitter(variation))),
      shape = polygonShape(points);
    pen.fillShape(shape, material[1]);
    pen.shade(shape, material[2], shade);
    pen.outline(points, outline);
    if (pen.random() < highlight) this.highlightEdge(points, [shape.x, shape.y], material[1]);
  }

  /** Arête claire sur le côté de la pièce le plus proche de la lumière, en haut à gauche. */
  private highlightEdge(points: Point[], [centerX, centerY]: Point, color: string) {
    const toLight = (i: number) => {
        const [startX, startY] = points[i],
          [endX, endY] = points[(i + 1) % points.length];
        return startX + startY + endX + endY;
      },
      inward = ([x, y]: Point): Point => [x + (centerX - x) * HIGHLIGHT_INSET, y + (centerY - y) * HIGHLIGHT_INSET];
    let brightest = 0;
    points.forEach((_, i) => {
      if (toLight(i) < toLight(brightest)) brightest = i;
    });
    const from = inward(points[brightest]),
      to = inward(points[(brightest + 1) % points.length]);
    this.pen.line(from, to, 0.32, fadeColor(shadeColor(color, 0.32), 0.7));
  }

  /** Trait de plume entre deux points de la bande. */
  line([alongStart, acrossStart, alongEnd, acrossEnd]: StripArea, width: number, color = this.pen.tones.ink) {
    const middle = this.pointAt(
      (alongStart + alongEnd) / 2,
      (acrossStart + acrossEnd) / 2 + this.pen.jitter(LINE_WOBBLE),
    );
    this.pen.curve([this.pointAt(alongStart, acrossStart), middle, this.pointAt(alongEnd, acrossEnd)], width, color);
  }

  /** Long trait qui suit le quai, à distance `across` du bord côté terre. */
  longLine(across: number, width: number, color = this.pen.tones.ink, start = 0, end = this.length) {
    const count = Math.max(2, Math.ceil((end - start) / LONG_LINE_SEGMENT)),
      points: Point[] = [];
    for (let i = 0; i <= count; i++)
      points.push(this.pointAt(start + ((end - start) * i) / count, across + this.pen.jitter(LINE_WOBBLE)));
    this.pen.curve(points, width, color, 0.6);
  }
}
