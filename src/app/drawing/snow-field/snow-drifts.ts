/**
 * snow-drifts
 * Congères du style aquarelle, posées sur la neige au sol (validées par Paul sur la planche) :
 * l'ombre bleutée sous la crête, la crête effilée, un rehaut blanc, les rides du vent et une queue de neige soufflée.
 * Trois formes dessinées une fois pour toutes ; un exemplaire n'en change que la taille et le sens.
 */
import { taperedStroke } from '../sea-waves/wave-brush.js';
import { iconRandom } from '../watercolor.js';
import type { Point } from '../mountains/mountain-silhouettes.js';

/** Une forme de congère, en unités : x de -1 (gauche) à 1, y vers le bas. */
interface DriftShape {
  /** Crête, de gauche à droite. */
  ridge: Point[];
  /** Profondeur de l'ombre sous chaque point de la crête. */
  shadow: number[];
  /** Rides du vent : décalage sous la crête, début et fin (en part de la crête). */
  ripples: [number, number, number][];
}

// prettier-ignore
const DRIFT_SHAPES: DriftShape[] = [
  { ridge: [[-1, 0.2], [-0.55, -0.18], [-0.05, -0.34], [0.45, -0.22], [1, 0.12]], shadow: [0, 0.32, 0.5, 0.42, 0],
    ripples: [[0.55, 0.2, 0.75], [0.85, 0.35, 0.9], [1.1, 0.1, 0.45], [-0.45, 0.1, 0.4]] },
  { ridge: [[-1, 0.12], [-0.6, -0.2], [-0.25, -0.1], [0.2, -0.36], [0.62, -0.18], [1, 0.16]], shadow: [0, 0.3, 0.2, 0.46, 0.36, 0],
    ripples: [[0.5, 0.15, 0.5], [0.6, 0.55, 0.9], [0.9, 0.3, 0.8], [-0.5, 0.45, 0.8]] },
  { ridge: [[-1, 0.18], [-0.4, -0.08], [0.15, -0.42], [0.42, -0.38], [0.8, 0.02], [1, 0.2]], shadow: [0, 0.2, 0.55, 0.6, 0.3, 0],
    ripples: [[0.7, 0.3, 0.85], [1, 0.15, 0.6], [1.25, 0.4, 0.75], [-0.6, 0.2, 0.55]] },
];

const DRIFT_SHADOW = 'rgba(132,156,182,.42)';
const DRIFT_RIDGE = 'rgba(96,120,148,.62)';
const DRIFT_RIPPLE = 'rgba(120,142,168,.45)';
const DRIFT_HIGHLIGHT = 'rgba(255,255,255,.9)';
/** Demi-largeur d'une congère, en unités de décor, et sa hauteur en part de cette demi-largeur. */
const DRIFT_HALF_WIDTH = 5.2;
const DRIFT_HEIGHT = 0.55;
/** Écart de taille d'une congère à l'autre, autour de la taille de base. */
const DRIFT_SIZE_SPREAD = 0.3;
/** Le rehaut court sur la première moitié de la crête, côté lumière, un peu au-dessus d'elle. */
const HIGHLIGHT_SPAN: [number, number] = [0.05, 0.6];
const HIGHLIGHT_LIFT = 0.12;

/** Morceau de la crête entre deux parts de sa longueur, en cinq points. */
function ridgePart(ridge: Point[], from: number, to: number): Point[] {
  const last = ridge.length - 1,
    part: Point[] = [];
  for (let k = 0; k <= 4; k++) {
    const position = (from + ((to - from) * k) / 4) * last,
      i = Math.min(last - 1, Math.floor(position)),
      t = position - i;
    part.push([ridge[i][0] + (ridge[i + 1][0] - ridge[i][0]) * t, ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * t]);
  }
  return part;
}

/** Dessine une congère centrée en (x, y) ; forme, sens et taille sont tirés par le hasard de l'icône. */
export function drawSnowDrift(c: CanvasRenderingContext2D, x: number, y: number) {
  const shape = DRIFT_SHAPES[Math.floor(iconRandom() * DRIFT_SHAPES.length)],
    direction = iconRandom() < 0.5 ? -1 : 1,
    size = DRIFT_HALF_WIDTH * (1 - DRIFT_SIZE_SPREAD / 2 + iconRandom() * DRIFT_SIZE_SPREAD),
    place = ([u, v]: Point): Point => [x + u * size * direction, y + v * size * DRIFT_HEIGHT];
  const ridge = shape.ridge.map(place),
    underside = shape.ridge.map(([u, v], i) => place([u, v + shape.shadow[i]]));
  c.fillStyle = DRIFT_SHADOW;
  c.beginPath();
  for (const [px, py] of [...ridge, ...underside.reverse()]) c.lineTo(px, py);
  c.fill();
  taperedStroke(c, ridge, (t) => 0.7 * Math.sin(Math.PI * t) ** 0.6, DRIFT_RIDGE, 6);
  const highlight = ridgePart(shape.ridge, ...HIGHLIGHT_SPAN).map(([u, v]) => place([u, v - HIGHLIGHT_LIFT]));
  taperedStroke(c, highlight, (t) => 0.75 * Math.sin(Math.PI * t), DRIFT_HIGHLIGHT, 5);
  for (const [offset, from, to] of shape.ripples) {
    const ripple = ridgePart(shape.ridge, from, to).map(([u, v]) => place([u, v + offset]));
    taperedStroke(c, ripple, (t) => 0.45 * Math.sin(Math.PI * t), DRIFT_RIPPLE, 4);
  }
  // queue de neige soufflée, sous le vent
  const tail = ridgePart(shape.ridge, 0.75, 1).map(([u, v]) => place([u + 0.25, v + 0.12]));
  taperedStroke(c, tail, (t) => 0.4 * Math.sin(Math.PI * t), DRIFT_RIPPLE, 4);
}
