/**
 * heraldry-brush
 * Le pinceau des blasons et des bannières : formes peintes (fond, ombre douce, hachures rares, contour plus appuyé
 * en bas à droite), traits effilés, rubans et bordures. Il peut dessiner sur une toile qui ondule.
 */
import type { MapStyle } from '../../../models/style.model.js';
import { boundsOf } from '../../ships/ship-pen.js';
import { shipStyleFor } from '../../ships/ship-tones.js';
import { DyePen } from './heraldry-colors.js';
import {
  circlePoints,
  densePoints,
  insetOutline,
  onBothSides,
  type Point,
  smoothPath,
  turnOf,
} from './heraldry-shapes.js';

/** Déplace un point du dessin : ondulation d'une toile, place d'un emblème. */
export type Warp = (point: Point) => Point;

/** Réglages d'une forme peinte. */
export interface ShapeLook {
  /** Épaisseur du contour (0 : aucun). */
  outline?: number;
  shade?: number;
  /** Nombre de hachures, posées du côté de l'ombre. */
  hatches?: number;
  /** Sans liseré clair : petites pièces, creux noirs. */
  isMatte?: boolean;
  drawInside?: () => void;
}

/** Ombre d'une forme, et ombre plus marquée d'une bordure de métal. */
const SHAPE_SHADE = 0.65;
const BORDER_SHADE = 0.8;
/** Les styles en couleurs ont moins de hachures que ceux à l'encre. */
const COLORED_HATCH_SHARE = 0.45;
/** Un emblème posé sur une toile ne suit qu'une part de ses ondulations, pour rester reconnaissable. */
const EMBLEM_WARP_SHARE = 0.45;
/** Un petit dessin garde des traits un peu plus forts que sa taille ne le voudrait. */
const LINE_SCALE_POWER = 0.75;

/** Dessine un blason ou une bannière dans un contexte, avec les réglages d'un style. */
export class HeraldryBrush {
  readonly pen: DyePen;
  private warpPoint: Warp = (point) => point;
  private lineScale = 1;

  constructor(
    private readonly context: CanvasRenderingContext2D,
    style: MapStyle,
    seed: number,
  ) {
    this.pen = new DyePen(context, shipStyleFor(style), seed);
  }

  /** Façon de peindre du style : lavis, gris, encre ou peinture. */
  get mode() {
    return this.pen.style.mode;
  }

  /** Nombre suivant de la suite fixe, entre `minimum` et `maximum`. */
  random(minimum = 0, maximum = 1): number {
    return this.pen.random(minimum, maximum);
  }

  /** Points posés sur la toile, avec ses ondulations. */
  warped(points: Point[], isClosed = true): Point[] {
    return densePoints(points, isClosed).map((point) => this.warpPoint(point));
  }

  /** Dessine sur une toile qui ondule. */
  onCloth(warp: Warp, draw: () => void) {
    const surface = this.warpPoint;
    this.warpPoint = (point) => surface(warp(point));
    draw();
    this.warpPoint = surface;
  }

  /** Dessine à une autre place et à une autre taille. */
  placeAt(x: number, y: number, scale: number, draw: () => void) {
    const surface = this.warpPoint,
      previousLineScale = this.lineScale,
      [originX, originY] = surface([x, y]),
      flat = 1 - EMBLEM_WARP_SHARE;
    this.lineScale = previousLineScale * Math.min(1, scale ** LINE_SCALE_POWER);
    this.warpPoint = ([dx, dy]) => {
      const [clothX, clothY] = surface([x + dx * scale, y + dy * scale]);
      return [
        originX + dx * scale * flat + (clothX - originX) * EMBLEM_WARP_SHARE,
        originY + dy * scale * flat + (clothY - originY) * EMBLEM_WARP_SHARE,
      ];
    };
    draw();
    this.warpPoint = surface;
    this.lineScale = previousLineScale;
  }

  /** Dessine en transparence. */
  faded(alpha: number, draw: () => void) {
    this.context.globalAlpha = alpha;
    draw();
    this.context.globalAlpha = 1;
  }

  /** Limite un dessin à l'intérieur d'un contour. */
  clipTo(points: Point[], draw: () => void) {
    this.pen.clipTo(this.warped(points), draw);
  }

  /** Aplat de couleur, sans ombre ni contour. */
  flatFill(points: Point[], color: string) {
    this.pen.fill(this.warped(points), this.pen.color(color));
  }

  /** Forme peinte : fond, ombre douce, matière du style, hachures, contour. */
  shape(points: Point[], color: string, look: ShapeLook = {}) {
    const edge = this.warped(points),
      { shade = SHAPE_SHADE, outline = 1.5 } = look;
    this.pen.face(edge, color, {
      shade,
      shadeStart: 0.3,
      drawTexture: () => {
        if (!look.isMatte) this.lightEdge(edge);
        look.drawInside?.();
      },
    });
    if (look.hatches) this.hatch(edge, look.hatches);
    if (outline) this.traceEdge(edge, outline);
  }

  /** Contour seul, plus appuyé en bas à droite. */
  outline(points: Point[], width: number) {
    this.traceEdge(this.warped(points), width);
  }

  /** Contour d'une forme déjà posée sur la toile. */
  traceEdge(edge: Point[], width: number) {
    const { context } = this,
      turn = turnOf(edge),
      fullWidth = width * this.lineScale * this.pen.inkWidth,
      wavePhase = this.random(0, 6);
    let distance = 0;
    context.lineCap = context.lineJoin = 'round';
    context.strokeStyle = this.pen.ink();
    edge.forEach((from, i) => {
      const to = edge[(i + 1) % edge.length],
        length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (!length) return;
      distance += length;
      const facingShade = ((to[1] - from[1] - (to[0] - from[0])) / length) * turn * 0.7;
      context.lineWidth =
        fullWidth * (0.8 + 0.4 * Math.max(0, facingShade) + 0.14 * Math.sin(distance * 0.13 + wavePhase));
      context.beginPath();
      context.moveTo(...from);
      context.lineTo(...to);
      context.stroke();
    });
  }

  /** Liseré clair au bord éclairé ; en aquarelle, le pigment s'accumule aussi au bord. */
  lightEdge(edge: Point[]) {
    const { context, pen } = this;
    context.save();
    context.lineWidth = 3;
    context.lineJoin = 'round';
    pen.trace([edge]);
    if (this.mode === 'wash') {
      context.strokeStyle = pen.shadeColor(0.55);
      context.stroke();
    }
    context.translate(1.3, 1.5);
    context.strokeStyle = pen.light(this.mode === 'paint' ? 0.26 : 0.2);
    context.lineWidth = 1.6;
    pen.trace([edge]);
    context.stroke();
    context.restore();
  }

  /** Quelques hachures irrégulières, du côté de l'ombre. */
  hatch(edge: Point[], count: number) {
    const isColored = this.mode === 'paint' || this.mode === 'wash',
      { left, right, top, bottom } = boundsOf(edge),
      width = right - left;
    this.pen.clipTo(edge, () => {
      for (let i = 0; i < (isColored ? Math.round(count * COLORED_HATCH_SHARE) : count); i++) {
        const level = this.random(0.3, 0.98),
          x = right - width * this.random(0, 0.2),
          y = top + (bottom - top) * level,
          length = width * this.random(0.07, 0.2),
          stroke: Point[] = [
            [x, y - length * 0.5],
            [x - length * 0.45, y - length * 0.05],
            [x - length, y + length * 0.5],
          ];
        this.pen.taperedLine(stroke, 0.7 * this.pen.inkWidth, this.pen.ink(0.6), 0.15, 4);
      }
    });
  }

  /** Trait droit d'un point à un autre. */
  segment(from: Point, to: Point, width?: number, alpha?: number, color?: string) {
    this.line([from, to], width, alpha, color);
  }

  /** Trait effilé, à l'encre ou dans une couleur. */
  line(points: Point[], width = 0.9, alpha = 0.85, color?: string) {
    const stroke = this.warped(points, false);
    if (stroke.length < 2) return;
    const paint = color ? this.pen.color(color) : this.pen.ink(alpha);
    this.pen.taperedLine(stroke, width * this.lineScale * this.pen.inkWidth, paint, 0.25, 1);
  }

  /** Trait effilé et courbe, écrit en texte. */
  curve(written: string, width?: number, alpha?: number, color?: string) {
    this.line(smoothPath(written), width, alpha, color);
  }

  /** Même trait à droite et à gauche. */
  mirroredCurves(writtenCurves: string[], width = 0.8, alpha = 0.7) {
    for (const written of writtenCurves)
      onBothSides((side) =>
        this.line(
          smoothPath(written).map(([x, y]) => [x * side, y]),
          width,
          alpha,
        ),
      );
  }

  /** Petite boule : rivet, clou, perle, œil. */
  bead(x: number, y: number, radius: number, color: string, outline = 0.7) {
    this.shape(circlePoints(x, y, radius, 20), color, { outline, shade: 0.9, isMatte: true });
    if (radius > 1.2)
      this.pen.dot(this.warpPoint([x - radius * 0.3, y - radius * 0.35]), radius * 0.25, this.pen.light(0.65));
  }

  /** Reflet clair dans un œil. */
  glint(x: number, y: number, radius: number) {
    this.pen.dot(this.warpPoint([x, y]), radius, this.pen.light(0.95));
  }

  /** Ruban le long d'une ligne, dont la largeur va de l'une à l'autre des deux données, ou suit une fonction. */
  ribbon(points: Point[], width: number[] | ((share: number) => number), color: string, look?: ShapeLook) {
    const line = densePoints(points, false, 1.6),
      last = line.length - 1,
      widthAt = typeof width === 'function' ? width : (share: number) => width[0] + (width[1] - width[0]) * share,
      left: Point[] = [],
      right: Point[] = [];
    line.forEach(([x, y], i) => {
      const before = line[Math.max(0, i - 1)],
        after = line[Math.min(last, i + 1)],
        length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
        half = widthAt(i / last) / 2,
        offsetX = ((after[1] - before[1]) / length) * half,
        offsetY = ((after[0] - before[0]) / length) * half;
      left.push([x - offsetX, y + offsetY]);
      right.push([x + offsetX, y - offsetY]);
    });
    this.shape([...left, ...right.reverse()], color, look);
  }

  /** Bordure de métal ou galon, entre deux distances du bord ; `outerWidth` : contour du côté du bord. */
  border(points: Point[], from: number, to: number, color: string, outline = 0.95, outerWidth = 0) {
    const { context, pen } = this,
      outer = this.warped(from ? insetOutline(points, from) : points),
      inner = this.warped(insetOutline(points, to));
    context.save();
    pen.trace([outer, inner]);
    context.clip('evenodd');
    pen.face(outer, color, { shade: BORDER_SHADE, shadeStart: 0.35 });
    context.lineWidth = 1.3;
    context.strokeStyle = pen.light(0.42);
    context.translate(0.9, 1);
    pen.trace([outer]);
    context.stroke();
    context.restore();
    this.traceEdge(inner, outline);
    if (outerWidth) this.traceEdge(outer, outerWidth);
  }

  /** Anneau entre deux contours, chacun avec l'épaisseur de son trait. */
  ring(outerPoints: Point[], innerPoints: Point[], color: string, outerWidth: number, innerWidth: number) {
    const outer = this.warped(outerPoints),
      inner = this.warped(innerPoints);
    this.context.save();
    this.pen.trace([outer, inner]);
    this.context.clip('evenodd');
    this.pen.face(outer, color);
    this.context.restore();
    this.traceEdge(outer, outerWidth);
    this.traceEdge(inner, innerWidth);
  }

  /** Trou dans une toile usée : on voit la carte au travers. */
  cutOut(points: Point[]) {
    const edge = this.warped(points);
    this.context.save();
    this.pen.trace([edge]);
    this.context.globalCompositeOperation = 'destination-out';
    this.context.fill();
    this.context.restore();
    this.traceEdge(edge, 1);
  }

  /** Bois rond, avec un trait à chaque bout. */
  pole(from: Point, to: Point, startWidth: number, endWidth: number, color?: string) {
    const { context } = this,
      start = this.warpPoint(from),
      end = this.warpPoint(to),
      length = Math.hypot(end[0] - start[0], end[1] - start[1]),
      acrossX = -(end[1] - start[1]) / length / 2,
      acrossY = (end[0] - start[0]) / length / 2;
    this.pen.pole(start, end, startWidth, endWidth, color);
    context.lineCap = 'round';
    context.strokeStyle = this.pen.ink();
    context.lineWidth = 0.8 * this.pen.inkWidth;
    for (const [[x, y], width] of [
      [start, startWidth],
      [end, endWidth],
    ] as [Point, number][]) {
      context.beginPath();
      context.moveTo(x - acrossX * width, y - acrossY * width);
      context.lineTo(x + acrossX * width, y + acrossY * width);
      context.stroke();
    }
  }
}
