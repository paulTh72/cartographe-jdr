/**
 * settlement-pen
 * La plume des lieux habités : celle des navires, avec en plus des faces peintes (couleur, matière du style, ombre
 * douce), des contours côté par côté, des bords fondus et des éléments rangés du fond vers l'avant.
 */
import { boundsOf, ShipPen } from '../../ships/ship-pen.js';
import { interpolate, type Point, pointBetween, type PointList, readPoints } from '../../ships/ship-surfaces.js';
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';

/** Un dessin fait avec la plume, dans le repère du lieu. */
export type SettlementDrawing = (pen: SettlementPen) => void;

/** Réglages d'une face peinte : part d'ombre uniforme, départ et force de l'ombre douce, matière posée dessus. */
export interface FaceLook {
  dark?: number;
  shadeStart?: number;
  shade?: number;
  drawTexture?: () => void;
}

/** Fondu : l'opacité change de `from` à `to`, avec des étapes [position, opacité]. */
export interface FadeMask {
  from: Point;
  to: Point;
  stops: [number, number][];
}

/** Bords d'une face, en unités de dessin. */
type Bounds = ReturnType<typeof boundsOf>;

/** Un trait de contour garde cette part de sa largeur à ses bouts ; un trait de détail s'effile davantage. */
const OUTLINE_ENDS = 0.72;
const DETAIL_ENDS = 0.4;
/** Léger bombé d'un côté tracé à la main, en part de sa longueur. */
const OUTLINE_BOW = 0.012;
/** Contour plus appuyé à droite et en bas, du côté de l'ombre. */
const SHADED_EDGE_WIDTH = 1.12;
const LIT_EDGE_WIDTH = 0.9;
/** Auréoles de lavis et touches de peinture sur une face. */
const WASH_BLOOMS = 3;
const PAINT_TOUCHES = 9;
/** À partir de cette ombre, une face est aussi hachurée (dans les styles qui hachurent). */
const HATCH_ABOVE_DARK = 0.3;
/** Demi-côté du carré effacé en fondu : plus grand que le plus grand dessin. */
const FADE_EXTENT = 200;

/** Dessine un lieu habité dans un contexte, avec les réglages d'un style. */
export class SettlementPen extends ShipPen {
  /** Finesse des traits : 1 d'ordinaire, moins pour ce qui se voit à travers l'eau. */
  inkScale = 1;
  private parts: { depth: number; draw: () => void }[] = [];

  /** Épaisseur des traits du style, un peu ramenée vers la moyenne. */
  get inkWidth(): number {
    return (0.6 + 0.4 * this.style.outlineWidth) * this.inkScale;
  }

  /** Nombre suivant de la suite fixe, entre `minimum` et `maximum`. */
  random(minimum = 0, maximum = 1): number {
    return interpolate(minimum, maximum, this.nextFixed());
  }

  /** Voile clair, blanc en gris et crème ailleurs. */
  light(alpha: number): string {
    return this.style.mode === 'mono' ? `rgba(255,255,255,${alpha})` : `rgba(255,246,220,${alpha})`;
  }

  /** Met un élément en attente ; `depth` est la hauteur de son pied : le plus bas passe devant. */
  addPart(depth: number, draw: () => void) {
    this.parts.push({ depth, draw });
  }

  /** Dessine les éléments en attente, du fond vers l'avant. */
  drawParts() {
    const ordered = this.parts.sort((first, second) => first.depth - second.depth);
    this.parts = [];
    for (const part of ordered) part.draw();
  }

  /** Dessine à une autre place et à une autre échelle. */
  drawAt(x: number, y: number, scale: number, draw: SettlementDrawing) {
    this.context.save();
    this.context.translate(x, y);
    this.context.scale(scale, scale);
    draw(this);
    this.context.restore();
  }

  /** Dessine à part, puis efface en douceur ce que couvre le fondu (bas d'une butte, bouts d'une rivière). */
  drawFaded(draw: () => void, { from, to, stops }: FadeMask) {
    const target = this.context,
      layer = createMemoryCanvas();
    layer.width = target.canvas.width;
    layer.height = target.canvas.height;
    this.context = layer.getContext('2d');
    this.context.setTransform(target.getTransform());
    draw();
    const gradient = this.context.createLinearGradient(...from, ...to);
    for (const [position, alpha] of stops) gradient.addColorStop(position, `rgba(0,0,0,${alpha})`);
    this.context.globalCompositeOperation = 'destination-in';
    this.context.fillStyle = gradient;
    this.context.fillRect(-FADE_EXTENT, -FADE_EXTENT, FADE_EXTENT * 2, FADE_EXTENT * 2);
    this.context = target;
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.drawImage(layer, 0, 0);
    target.restore();
  }

  /** Dessine à part, puis perce des ouvertures à travers lesquelles on voit la carte. */
  drawPierced(draw: () => void, eraseOpenings: () => void) {
    const target = this.context,
      layer = createMemoryCanvas();
    layer.width = target.canvas.width;
    layer.height = target.canvas.height;
    this.context = layer.getContext('2d');
    this.context.setTransform(target.getTransform());
    draw();
    this.context.save();
    this.context.globalCompositeOperation = 'destination-out';
    eraseOpenings();
    this.context.restore();
    this.context = target;
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.drawImage(layer, 0, 0);
    target.restore();
  }

  /** Limite un dessin à l'intérieur d'un contour. */
  clipTo(outline: Point[], draw: () => void) {
    this.context.save();
    this.trace([outline]);
    this.context.clip();
    draw();
    this.context.restore();
  }

  /** Trait d'encre qui suit des points. */
  line(points: PointList, width = 0.7, alpha = 1, steps = 6) {
    this.taperedLine(points, width * this.inkWidth, this.ink(alpha), DETAIL_ENDS, steps);
  }

  /** Trait d'encre droit et fin, d'un point à un autre. */
  segment(from: Point, to: Point, width: number, alpha = 1) {
    this.line([from, to], width, alpha, 1);
  }

  /** Bois rond : une âme de couleur entre deux bords d'encre. */
  post(from: Point, to: Point, inkWidth: number, width: number, hexColor: string, ends = 0.9) {
    this.taperedLine([from, to], inkWidth * this.inkWidth, this.style.ink, ends, 1);
    this.taperedLine([from, to], width, this.color(hexColor), ends, 1);
  }

  /** Contour fermé, tracé côté par côté, plus appuyé à droite et en bas. */
  outline(points: PointList, width = 1.25) {
    const corners = readPoints(points),
      { right } = boundsOf(corners),
      centerX = corners.reduce((sum, [x]) => sum + x, 0) / corners.length,
      centerY = corners.reduce((sum, [, y]) => sum + y, 0) / corners.length,
      shadedX = centerX + (right - centerX) * 0.6;
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % corners.length],
        [middleX, middleY] = pointBetween(corner, next, 0.5),
        bow = OUTLINE_BOW * (i % 2 ? 1 : -1),
        middle: Point = [middleX - (next[1] - corner[1]) * bow, middleY + (next[0] - corner[0]) * bow],
        pressure = middleX > shadedX || middleY > centerY + 0.2 ? SHADED_EDGE_WIDTH : LIT_EDGE_WIDTH;
      this.taperedLine([corner, middle, next], width * pressure * this.inkWidth, this.style.ink, OUTLINE_ENDS, 4);
    });
  }

  /** Face peinte : couleur, matière du style, ombre douce vers la droite, puis texture et hachures. */
  face(points: PointList, hexColor: string, look: FaceLook = {}) {
    const { dark = 0, shadeStart = 0.35, shade = 0.75, drawTexture } = look,
      outline = readPoints(points),
      bounds = boundsOf(outline),
      { left, right, top, bottom } = bounds;
    this.fill(outline, this.color(hexColor));
    this.clipTo(outline, () => {
      if (this.style.mode === 'wash') this.addWashBlooms(bounds);
      if (this.style.mode === 'paint') this.addPaintTouches(bounds);
      const shadow = this.context.createLinearGradient(left, top, right, interpolate(top, bottom, 0.6));
      shadow.addColorStop(shadeStart, this.shadeColor(dark));
      shadow.addColorStop(1, this.shadeColor(dark + shade));
      this.context.fillStyle = shadow;
      this.context.fillRect(left - 2, top - 2, right - left + 4, bottom - top + 4);
      drawTexture?.();
      if (dark > HATCH_ABOVE_DARK && this.style.hatchDensity) this.hatch(bounds);
    });
  }

  /** Face peinte et son contour. */
  outlinedFace(points: PointList, hexColor: string, width = 1.25, look: FaceLook = {}) {
    this.face(points, hexColor, look);
    this.outline(points, width);
  }

  /** Auréoles claires et sombres d'un lavis. */
  private addWashBlooms({ left, right, top, bottom }: Bounds) {
    for (let i = 0; i < WASH_BLOOMS; i++) {
      const x = this.random(left, right),
        y = this.random(top, bottom),
        radius = Math.max(right - left, bottom - top) * this.random(0.3, 0.6),
        bloom = this.context.createRadialGradient(x, y, 0, x, y, radius),
        isLight = i % 2 === 1;
      bloom.addColorStop(0, isLight ? this.light(0.28) : this.shadeColor(0.4));
      bloom.addColorStop(0.75, isLight ? this.light(0.12) : this.shadeColor(0.3));
      bloom.addColorStop(1, 'rgba(255,255,255,0)');
      this.context.fillStyle = bloom;
      this.context.fillRect(left, top, right - left, bottom - top);
    }
  }

  /** Touches de peinture, claires à gauche et sombres à droite. */
  private addPaintTouches({ left, right, top, bottom }: Bounds) {
    for (let i = 0; i < PAINT_TOUCHES; i++) {
      const x = this.random(left, right),
        y = this.random(top, bottom),
        half = ((right - left) * this.random(0.2, 0.5)) / 2,
        start: Point = [x - half, y + this.random(-1, 1)],
        end: Point = [x + half, y + this.random(-1, 1)],
        color = x < (left + right) / 2 ? this.light(0.17) : this.shadeColor(0.35);
      this.taperedLine([start, [x, y], end], this.random(1.2, 2.8), color, 0.2, 4);
    }
  }

  /** Hachures d'une face à l'ombre, plus serrées à droite. */
  private hatch({ left, right, top, bottom }: Bounds) {
    const count = Math.round((right - left) * 0.75 * this.style.hatchDensity + 1);
    for (let i = 0; i < count; i++) {
      const x = interpolate(left, right, 0.35 + (0.65 * (i + this.random(0.1, 0.9))) / count),
        y = interpolate(top, bottom, this.random(0.05, 0.4)),
        length = (bottom - top) * this.random(0.2, 0.5),
        stroke: Point[] = [
          [x + 0.8, y],
          [x + 0.2, y + length / 2],
          [x - 0.8, y + length],
        ];
      this.line(stroke, 0.42, this.style.hatchAlpha, 3);
    }
  }
}
