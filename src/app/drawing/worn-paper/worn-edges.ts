/**
 * worn-edges
 * Bords d'un papier qui a vécu : la feuille est rongée de façon irrégulière, avec quelques petites
 * déchirures et parfois un coin arraché (au coin choisi) ; tout ce qui dépasse est effacé (transparent à l'export),
 * et une bande roussie suit le bord rongé.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { paperRgba, type PaperColor } from './worn-paper-tones.js';

type Point = [number, number];

/** Réglages du bord, selon l'usure choisie. */
export interface WornEdgeSettings {
  /** Profondeur la plus grande du bord rongé, en unités de carte (avant l'agrandissement). */
  depth: number;
  /** Petites déchirures en V le long des bords. */
  tearCount: number;
  /** Taille du coin arraché (0 : aucun). */
  tornCornerSize: number;
}

/** Écart entre deux points du bord, en unités de carte. */
const EDGE_STEP = 5;
/** Taille des ondulations du bord rongé : plus le nombre est grand, plus elles sont serrées. */
const EDGE_NOISE_FREQUENCY = 0.035;
/** Part de la profondeur faite de petites morsures franches plutôt que d'ondulations. */
const EDGE_NIBBLE_SHARE = 0.35;
/** Profondeur et demi-largeur d'une déchirure, en unités de carte. */
const TEAR_DEPTH = 26;
const TEAR_HALF_WIDTH = 9;
/** Pente du coin arraché : à 1, il est coupé à 45 degrés. */
const TORN_CORNER_SLOPE = 0.7;
/** Bande roussie le long du bord : largeurs des traits superposés et leur opacité. */
const SCORCH_WIDTH = 46;
const SCORCH_STROKES = 14;
const SCORCH_ALPHA = 0.045;
/** Le liseré tout au bord, plus foncé. */
const SCORCH_RIM_WIDTH = 2.2;
const SCORCH_RIM_ALPHA = 0.35;

/**
 * Coins de la feuille dans le sens des aiguilles d'une montre, en partant du coin en haut à gauche.
 * Le coin numéro `tornCornerIndex` (-1 : aucun) est coupé : on le remplace par un point sur le côté
 * qui y arrive et un point sur le côté qui en repart, à `tornCorner` et à `tornCorner × TORN_CORNER_SLOPE`.
 */
function sheetCorners(width: number, height: number, tornCorner: number, tornCornerIndex: number): Point[] {
  const corners: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  if (!tornCorner || tornCornerIndex < 0) return corners;
  const [x, y] = corners[tornCornerIndex],
    previous = corners[(tornCornerIndex + 3) % 4],
    next = corners[(tornCornerIndex + 1) % 4];
  const towards = (target: Point, length: number): Point => {
    const distance = Math.hypot(target[0] - x, target[1] - y);
    return [x + ((target[0] - x) / distance) * length, y + ((target[1] - y) / distance) * length];
  };
  corners.splice(tornCornerIndex, 1, towards(previous, tornCorner), towards(next, tornCorner * TORN_CORNER_SLOPE));
  return corners;
}

/** Profondeur des déchirures à la distance `distance` du tour. */
function tearDepthAt(
  distance: number,
  perimeter: number,
  settings: WornEdgeSettings,
  scale: number,
  seed: number,
): number {
  let depth = 0;
  for (let i = 0; i < settings.tearCount; i++) {
    const center = randomAt(i, 1, seed) * perimeter,
      halfWidth = TEAR_HALF_WIDTH * scale * (0.6 + randomAt(i, 2, seed)),
      gap = Math.abs(distance - center);
    if (gap < halfWidth)
      depth = Math.max(depth, TEAR_DEPTH * scale * (0.5 + randomAt(i, 3, seed)) * (1 - gap / halfWidth));
  }
  return depth;
}

/** Avance le long d'un côté de la feuille en reculant le bord vers l'intérieur. */
function walkSide(from: Point, to: Point, travelled: number, perimeter: number, context: EdgeWalk): number {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    directionX = (to[0] - from[0]) / length,
    directionY = (to[1] - from[1]) / length;
  for (let along = 0; along < length; along += context.step) {
    const distance = travelled + along,
      waves = fractalNoise((distance * EDGE_NOISE_FREQUENCY) / context.scale, 0.5, context.seed),
      nibble = randomAt(Math.floor(distance / context.step), 4, context.seed) ** 3,
      inset =
        context.depth * ((1 - EDGE_NIBBLE_SHARE) * waves + EDGE_NIBBLE_SHARE * nibble) +
        tearDepthAt(distance, perimeter, context.settings, context.scale, context.seed);
    // vers l'intérieur : le côté tourné d'un quart de tour, puisqu'on tourne dans le sens des aiguilles
    context.outline.push([
      from[0] + directionX * along - directionY * inset,
      from[1] + directionY * along + directionX * inset,
    ]);
  }
  return travelled + length;
}

/** Ce que partagent les côtés pendant qu'on fait le tour de la feuille. */
interface EdgeWalk {
  settings: WornEdgeSettings;
  scale: number;
  seed: number;
  step: number;
  depth: number;
  outline: Point[];
}

/**
 * Contour rongé de la feuille de `width` × `height`, dans le sens des aiguilles d'une montre. Le coin
 * `tornCornerIndex` est arraché : de 0 (en haut à gauche) à 3 (en bas à gauche), -1 pour aucun.
 */
export function wornEdgeOutline(
  width: number,
  height: number,
  settings: WornEdgeSettings,
  tornCornerIndex: number,
  scale: number,
  seed: number,
): Point[] {
  const corners = sheetCorners(width, height, settings.tornCornerSize * scale, tornCornerIndex),
    perimeter = (width + height) * 2,
    walk: EdgeWalk = { settings, scale, seed, step: EDGE_STEP * scale, depth: settings.depth * scale, outline: [] };
  let travelled = 0;
  corners.forEach(
    (corner, i) => (travelled = walkSide(corner, corners[(i + 1) % corners.length], travelled, perimeter, walk)),
  );
  return walk.outline;
}

/** Trace le contour fermé `outline`. */
function traceOutline(context: CanvasRenderingContext2D, outline: Point[]) {
  outline.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
}

/** Roussit le papier le long du bord rongé : plusieurs traits de plus en plus foncés vers le bord. */
export function scorchWornEdge(context: CanvasRenderingContext2D, outline: Point[], scale: number, color: PaperColor) {
  context.save();
  context.beginPath();
  traceOutline(context, outline);
  context.clip();
  context.globalCompositeOperation = 'multiply';
  context.lineJoin = 'round';
  // des traits de plus en plus fins qui se superposent : le bord fonce en douceur, sans marches
  for (let i = 0; i <= SCORCH_STROKES; i++) {
    const isRim = i === SCORCH_STROKES;
    context.lineWidth = (isRim ? SCORCH_RIM_WIDTH : SCORCH_WIDTH * (1 - i / SCORCH_STROKES) ** 1.5) * scale;
    context.strokeStyle = paperRgba(color, isRim ? SCORCH_RIM_ALPHA : SCORCH_ALPHA);
    context.beginPath();
    traceOutline(context, outline);
    context.stroke();
  }
  context.restore();
}

/** Efface tout ce qui dépasse du bord rongé : la carte y devient transparente. */
export function cutAlongWornEdge(context: CanvasRenderingContext2D, outline: Point[], width: number, height: number) {
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.beginPath();
  context.rect(-1, -1, width + 2, height + 2);
  traceOutline(context, outline);
  context.fillStyle = '#000000';
  context.fill('evenodd');
  context.restore();
}
