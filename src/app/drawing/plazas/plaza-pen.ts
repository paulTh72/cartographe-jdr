/**
 * plaza-pen
 * La plume des éléments de place, vus du dessus, lumière en haut à gauche : ombres douces, aplats, contours effilés
 * plus appuyés en bas à droite, et les pièces communes à plusieurs éléments (pierre taillée, tambour, rides de l'eau).
 */
import { TAU } from '../../core/constants.js';
import { penStroke } from '../countryside/countryside-brush.js';
import type { CountrysideTones, MaterialTones } from '../countryside/countryside-tones.js';
import { fillClosedCurve, Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { fadeColor } from './plaza-colors.js';
import { discShape, PlazaShape, polarPoint, polygonShape } from './plaza-geometry.js';

/** Courbure d'un côté de contour, en part de sa longueur, et écart maximal : un long côté reste collé à la forme. */
const OUTLINE_BOW = 0.05;
const OUTLINE_MAX_BOW_DISTANCE = 0.22;
/** Épaisseur d'un côté à l'ombre et d'un côté éclairé, par rapport à l'épaisseur demandée. */
const SHADED_SIDE = 1.3;
const LIT_SIDE = 0.95;
/** Épaisseur des bouts d'un trait, en part de son milieu : contour, cercle, courbe libre. */
const OUTLINE_END = 0.5;
const RING_END = 0.45;
const CURVE_END = 0.25;
/** Un cercle est fait de plusieurs arcs qui se recouvrent un peu (en radians). */
const ARCS_PER_RING = 3;
const POINTS_PER_ARC = 6;
const ARC_OVERLAP = 0.05;
/** Irrégularité d'un cercle, et part d'épaisseur gagnée du côté de l'ombre. */
const RING_WOBBLE = 0.02;
const RING_HEAVINESS = 0.35;
/** Une ombre portée est la même forme décalée plusieurs fois : copies par unité de longueur, au moins, au plus. */
const SHADOW_COPIES_PER_UNIT = 5;
const FEWEST_SHADOW_COPIES = 4;
const MOST_SHADOW_COPIES = 10;
/** Opacité de l'ombre portée entière, par rapport à celle des tons du style. */
const SHADOW_DENSITY = 1.5;
/** Force de l'ombre progressive d'un tambour et d'une pierre. */
const DRUM_SHADE = 0.45;
const BLOCK_SHADE = 0.35;
/** Irrégularité de l'écart entre deux joints rayonnants. */
const JOINT_WOBBLE = 0.35;
/** Longueur d'une ride de l'eau, en radians, et nombre de points de son arc. */
const RIPPLE_LENGTH = 0.7;
const RIPPLE_POINTS = 5;

/** Une couronne de pierres : du rayon `inner` au rayon `outer`, avec `count` joints. */
export interface JointRing {
  inner: number;
  outer: number;
  count: number;
  width?: number;
}

export class PlazaPen {
  constructor(
    readonly context: CanvasRenderingContext2D,
    readonly tones: CountrysideTones,
    /** Suite de nombres fixe : un élément se redessine toujours pareil. */
    readonly random: () => number,
  ) {}

  /** Nombre tiré entre -spread / 2 et spread / 2. */
  jitter(spread = 1) {
    return (this.random() - 0.5) * spread;
  }

  fillShape(shape: PlazaShape, color: string) {
    this.context.fillStyle = color;
    this.context.fill(shape.path);
  }

  fillPolygon(points: Point[], color: string) {
    this.fillShape(polygonShape(points), color);
  }

  fillDisc(x: number, y: number, radius: number, color: string, radiusY = radius) {
    this.context.beginPath();
    this.context.ellipse(x, y, radius, radiusY, 0, 0, TAU);
    this.context.fillStyle = color;
    this.context.fill();
  }

  /** Forme fermée aux bords arrondis, qui passe par les points. */
  fillSmooth(points: Point[], color: string) {
    fillClosedCurve(this.context, points, color);
  }

  /** Dessine `work` en ne gardant que ce qui tombe dans la forme. */
  inside(shape: PlazaShape, work: () => void) {
    this.context.save();
    this.context.clip(shape.path);
    work();
    this.context.restore();
  }

  /** Dessine `work` dans un repère déplacé en (x, y) puis tourné. */
  placed(x: number, y: number, angle: number, work: () => void) {
    this.context.save();
    this.context.translate(x, y);
    this.context.rotate(angle);
    work();
    this.context.restore();
  }

  /** Trait de plume presque droit. */
  line(from: Point, to: Point, width: number, color = this.tones.ink, bow?: number) {
    penStroke(this.context, from, to, width, color, bow);
  }

  /** Trait de plume courbe, effilé aux deux bouts. */
  curve(points: Point[], width: number, color = this.tones.ink, end = CURVE_END) {
    taperedStroke(this.context, points, (t) => width * (end + (1 - end) * Math.sin(Math.PI * t)), color, 6);
  }

  /** Contour effilé d'un polygone, plus appuyé à droite et en bas. */
  outline(points: Point[], width: number) {
    const centerX = points.reduce((sum, point) => sum + point[0], 0) / points.length,
      centerY = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    points.forEach((from, i) => {
      const to = points[(i + 1) % points.length],
        length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1,
        bow = Math.min(OUTLINE_BOW, OUTLINE_MAX_BOW_DISTANCE / length) * (i % 2 ? 1 : -1),
        middle: Point = [
          (from[0] + to[0]) / 2 - (to[1] - from[1]) * bow,
          (from[1] + to[1]) / 2 + (to[0] - from[0]) * bow,
        ],
        isShaded = middle[0] - centerX + middle[1] - centerY > 0;
      this.curve([from, middle, to], width * (isShaded ? SHADED_SIDE : LIT_SIDE), this.tones.ink, OUTLINE_END);
    });
  }

  /** Cercle à la plume, ou un seul arc de `span` radians à partir de `start`. */
  ring(x: number, y: number, radius: number, width: number, color = this.tones.ink, start = 0, span = TAU) {
    for (let arc = 0; arc < ARCS_PER_RING; arc++) {
      const from = start + (arc * span) / ARCS_PER_RING - ARC_OVERLAP,
        to = start + ((arc + 1) * span) / ARCS_PER_RING + ARC_OVERLAP,
        heaviness = 1 + RING_HEAVINESS * Math.cos((from + to) / 2 - Math.PI / 4),
        points: Point[] = [];
      for (let i = 0; i <= POINTS_PER_ARC; i++) {
        // les bouts restent sur le cercle, pour que les arcs se rejoignent
        const wobble = i % POINTS_PER_ARC ? this.jitter(RING_WOBBLE) : 0;
        points.push(polarPoint(from + ((to - from) * i) / POINTS_PER_ARC, radius * (1 + wobble), x, y));
      }
      this.curve(points, width * heaviness, color, RING_END);
    }
  }

  /** Ombre portée douce, étirée de `length` vers le bas à droite. */
  castShadow(shape: PlazaShape, length: number) {
    const [red, green, blue, opacity] = this.tones.groundShadow.match(/[\d.]+/g).map(Number),
      wanted = Math.round(length * SHADOW_COPIES_PER_UNIT),
      copies = Math.max(FEWEST_SHADOW_COPIES, Math.min(MOST_SHADOW_COPIES, wanted));
    this.context.fillStyle = `rgba(${red},${green},${blue},${(opacity * SHADOW_DENSITY) / copies})`;
    for (let i = 1; i <= copies; i++) {
      this.context.save();
      this.context.translate((length * i) / copies, (length * i) / copies);
      this.context.fill(shape.path);
      this.context.restore();
    }
  }

  /** Ombre progressive dans une forme, de plus en plus forte vers le bas à droite. */
  shade(shape: PlazaShape, color: string, strength: number) {
    const { x, y, radius } = shape,
      gradient = this.context.createLinearGradient(
        x - radius * 0.35,
        y - radius * 0.35,
        x + radius * 0.8,
        y + radius * 0.8,
      );
    gradient.addColorStop(0, fadeColor(color, 0));
    gradient.addColorStop(1, fadeColor(color, strength));
    this.context.fillStyle = gradient;
    this.context.fill(shape.path);
  }

  /** Pierre taillée ou pièce de bois : ombre portée, aplat, ombre progressive, contour. */
  block(points: Point[], material: MaterialTones, width = 0.45, shadow = 0, strength = BLOCK_SHADE) {
    const shape = polygonShape(points);
    if (shadow) this.castShadow(shape, shadow);
    this.fillShape(shape, material[1]);
    this.shade(shape, material[2], strength);
    this.outline(points, width);
  }

  /** Disque de pierre, de bois ou d'eau : ombre portée, aplat, ombre progressive, contour. */
  drum(x: number, y: number, radius: number, material: MaterialTones, width = 0.5, shadow = 0) {
    const shape = discShape(x, y, radius);
    if (shadow) this.castShadow(shape, shadow);
    this.fillShape(shape, material[1]);
    this.shade(shape, material[2], DRUM_SHADE);
    this.ring(x, y, radius, width);
  }

  /** Joints rayonnants d'une couronne de pierres centrée sur l'élément. */
  radialJoints({ inner, outer, count, width = 0.28 }: JointRing) {
    for (let i = 0; i < count; i++) {
      const angle = ((i + this.jitter(JOINT_WOBBLE)) / count) * TAU;
      this.line(polarPoint(angle, inner), polarPoint(angle, outer), width, this.tones.hatch);
    }
  }

  /** Rides rondes et coupées de l'eau, du rayon `inner` au rayon `outer`. */
  ripples(x: number, y: number, inner: number, outer: number, count: number) {
    const { water } = this.tones;
    for (let i = 0; i < count; i++) {
      const radius = inner + ((outer - inner) * (i + 0.5)) / count,
        start = this.random() * TAU,
        points: Point[] = [];
      for (let k = 0; k <= RIPPLE_POINTS; k++) {
        const angle = start + (k / RIPPLE_POINTS) * (RIPPLE_LENGTH + this.random() * 0.1);
        points.push(polarPoint(angle, radius, x, y));
      }
      this.curve(points, 0.42, i % 3 ? water[0] : fadeColor(water[2], 0.9), 0.1);
    }
  }

  /** Quelques brins d'herbe en touffe. */
  grassTuft(x: number, y: number, height: number, spread: number) {
    for (let blade = -1; blade < 2; blade++)
      this.line([x + blade * spread, y], [x + blade * spread * 2, y - height], 0.28, this.tones.meadow[2]);
  }

  /** Clous, graines ou grains semés au hasard autour d'un point. */
  specks(x: number, y: number, count: number, spread: number, radius: number, color = this.tones.ink) {
    for (let i = 0; i < count; i++) this.fillDisc(x + this.jitter(spread), y + this.jitter(spread), radius, color);
  }
}
