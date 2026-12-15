/**
 * brush-strokes
 * Seconde couche du lavis peint : des touches de pinceau légères qui suivent les courbes du relief
 * (en plaine, un lent courant les oriente), grises à l'ombre, blanches sur les versants éclairés,
 * avec les stries des poils du pinceau dans les touches les plus chargées.
 */
import { fractalNoise, randomAt } from '../../core/utils/math.util.js';
import { type Relief, isLandAt, readRelief } from './relief.js';

type Point = [number, number];

/** Écart moyen entre deux touches, en unités de carte. */
const STROKE_SPACING = 13;
/** Longueur et largeur d'une touche : minimum, plus une part tirée au hasard. */
const STROKE_MIN_LENGTH = 26;
const STROKE_EXTRA_LENGTH = 30;
const STROKE_MIN_WIDTH = 9;
const STROKE_EXTRA_WIDTH = 8;
/** Une touche s'élargit un peu sur les versants marqués. */
const STROKE_SLOPE_WIDTH = 5;
/** Nombre de pas de chaque côté du milieu de la touche, quand on la fait suivre le relief. */
const STROKE_HALF_STEPS = 6;
/** Relief à partir duquel une touche est à pleine force. */
const FULL_STRENGTH_LIGHT = 2.2;
/** Opacité des touches : voile en plaine, puis supplément à l'ombre et à la lumière. */
const STROKE_BASE_OPACITY = 0.03;
const STROKE_SHADOW_OPACITY = 0.26;
const STROKE_LIGHT_OPACITY = 0.16;
/** Opacité de toute la couche de touches, posée sur les flaques. */
const STROKES_LAYER_OPACITY = 0.55;
/** Taille et force du bruit qui fait varier les touches d'un endroit à l'autre. */
const VARIATION_SIZE = 90;
const VARIATION_STRENGTH = 0.5;
/** Taille du lent courant qui oriente les touches en plaine, et pente à partir de laquelle le relief l'emporte. */
const PLAIN_CURRENT_SIZE = 420;
const SLOPE_FOR_RELIEF_DIRECTION = 0.35;
/** Les stries des poils n'apparaissent que dans les touches assez chargées. */
const BRISTLE_MIN_STRENGTH = 0.25;
const BRISTLE_COUNT = 3;
const BRISTLE_WIDTH = 0.7;
/** Les touches ne sont pas toutes symétriques : la fin s'effile plus ou moins tôt. */
const STROKE_MAX_SKEW = 0.3;

/** Direction de la touche en un point : le long des courbes du relief, ou du courant en plaine. */
function strokeDirection(relief: Relief, x: number, y: number): Point {
  const slopeX = readRelief(relief.slopeX, relief, x, y),
    slopeY = readRelief(relief.slopeY, relief, x, y),
    slope = Math.hypot(slopeX, slopeY) || 1,
    reliefWeight = Math.min(1, slope / SLOPE_FOR_RELIEF_DIRECTION),
    current = (fractalNoise(x / PLAIN_CURRENT_SIZE, y / PLAIN_CURRENT_SIZE, 706) - 0.5) * Math.PI * 1.2 - 0.25,
    downhillX = (slopeX / slope) * reliefWeight + Math.cos(current) * (1 - reliefWeight),
    downhillY = (slopeY / slope) * reliefWeight + Math.sin(current) * (1 - reliefWeight),
    length = Math.hypot(downhillX, downhillY) || 1;
  // la courbe de niveau est perpendiculaire à la pente
  return [-downhillY / length, downhillX / length];
}

/** Ligne médiane d'une touche, qui suit le relief des deux côtés de son milieu. */
function traceStrokeLine(relief: Relief, x: number, y: number, length: number): Point[] {
  const step = length / (STROKE_HALF_STEPS * 2),
    halves: Point[][] = [];
  for (const sign of [1, -1]) {
    const half: Point[] = [];
    let [px, py] = [x, y],
      [previousX, previousY] = strokeDirection(relief, x, y).map((v) => v * sign);
    for (let s = 0; s < STROKE_HALF_STEPS; s++) {
      let [dx, dy] = strokeDirection(relief, px, py);
      // une direction n'a pas de sens : on garde celui du pas précédent
      if (dx * previousX + dy * previousY < 0) [dx, dy] = [-dx, -dy];
      px += dx * step;
      py += dy * step;
      [previousX, previousY] = [dx, dy];
      half.push([px, py]);
    }
    halves.push(half);
  }
  return [...halves[1].reverse(), [x, y], ...halves[0]];
}

/** Normale (perpendiculaire) à la ligne au point d'indice i. */
function normalAt(line: Point[], i: number): Point {
  const before = line[Math.max(0, i - 1)],
    after = line[Math.min(line.length - 1, i + 1)],
    length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
  return [-(after[1] - before[1]) / length, (after[0] - before[0]) / length];
}

/** Remplit la touche : attaque franche, corps plein, fin qui s'effile. */
function fillStroke(c: CanvasRenderingContext2D, line: Point[], width: number, color: string, skew: number) {
  const left: Point[] = [],
    right: Point[] = [];
  for (let i = 0; i < line.length; i++) {
    const [normalX, normalY] = normalAt(line, i),
      t = i / (line.length - 1),
      half = (width / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, t * (1 + skew))), 0.55);
    left.push([line[i][0] + normalX * half, line[i][1] + normalY * half]);
    right.push([line[i][0] - normalX * half, line[i][1] - normalY * half]);
  }
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of [...left, ...right.reverse()]) c.lineTo(x, y);
  c.closePath();
  c.fill();
}

/** Stries des poils du pinceau, parallèles à la touche. */
function strokeBristles(
  c: CanvasRenderingContext2D,
  line: Point[],
  width: number,
  color: string,
  gridX: number,
  gridY: number,
) {
  c.strokeStyle = color;
  c.lineWidth = BRISTLE_WIDTH;
  for (let b = 0; b < BRISTLE_COUNT; b++) {
    const offset = (randomAt(gridX * BRISTLE_COUNT + b, gridY, 708) - 0.5) * width * 0.7;
    c.beginPath();
    for (let i = 1; i < line.length - 1; i++) {
      const [normalX, normalY] = normalAt(line, i);
      c.lineTo(line[i][0] + normalX * offset, line[i][1] + normalY * offset);
    }
    c.stroke();
  }
}

/** Peint la touche posée près du nœud (gridX, gridY) de la grille des touches, si elle tombe sur terre. */
function paintStrokeAt(c: CanvasRenderingContext2D, relief: Relief, gridX: number, gridY: number) {
  const x = (gridX + randomAt(gridX, gridY, 701)) * STROKE_SPACING,
    y = (gridY + randomAt(gridX, gridY, 702)) * STROKE_SPACING;
  if (!isLandAt(x, y)) return;
  const variation = (fractalNoise(x / VARIATION_SIZE, y / VARIATION_SIZE, 703) - 0.5) * VARIATION_STRENGTH,
    light = readRelief(relief.light, relief, x, y) + variation,
    shadow = light < 0,
    strength = Math.min(1, Math.abs(light) / FULL_STRENGTH_LIGHT),
    opacity = STROKE_BASE_OPACITY + strength * (shadow ? STROKE_SHADOW_OPACITY : STROKE_LIGHT_OPACITY),
    length = STROKE_MIN_LENGTH + randomAt(gridX, gridY, 704) * STROKE_EXTRA_LENGTH,
    width = STROKE_MIN_WIDTH + randomAt(gridX, gridY, 705) * STROKE_EXTRA_WIDTH + strength * STROKE_SLOPE_WIDTH,
    line = traceStrokeLine(relief, x, y, length),
    color = shadow ? `rgba(38,38,36,${opacity.toFixed(3)})` : `rgba(255,255,252,${opacity.toFixed(3)})`;
  fillStroke(c, line, width, color, randomAt(gridX, gridY, 707) * STROKE_MAX_SKEW);
  if (strength <= BRISTLE_MIN_STRENGTH) return;
  const bristleColor = shadow
    ? `rgba(30,30,28,${(opacity * 0.7).toFixed(3)})`
    : `rgba(255,255,255,${(opacity * 0.8).toFixed(3)})`;
  strokeBristles(c, line, width, bristleColor, gridX, gridY);
}

/** Peint les touches de pinceau dans le rectangle [gauche, haut, droite, bas] de la carte. */
export function paintBrushStrokes(c: CanvasRenderingContext2D, relief: Relief, box: number[]) {
  c.save();
  c.globalAlpha = STROKES_LAYER_OPACITY;
  for (let gridY = Math.floor(box[1] / STROKE_SPACING); gridY <= Math.ceil(box[3] / STROKE_SPACING); gridY++)
    for (let gridX = Math.floor(box[0] / STROKE_SPACING); gridX <= Math.ceil(box[2] / STROKE_SPACING); gridX++)
      paintStrokeAt(c, relief, gridX, gridY);
  c.restore();
}
