/**
 * cartouche-ornaments
 * Petits ornements communs au cartouche et à l'échelle : fleurons à la plume, volutes,
 * bord de papier déchiré, hachures d'ombre et bords roussis.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { spiralPoints, taperedStroke, type Point } from '../sea-waves/wave-brush.js';

/** Écart entre deux hachures d'ombre. */
const HATCH_STEP = 2.2;
/** Épaisseur d'une hachure d'ombre. */
const HATCH_WIDTH = 0.55;

/** Couches du roussi des bords : plus il y en a, plus le dégradé est doux. */
const SCORCH_LAYERS = 6;

/** Largeur d'un trait de plume : fin aux bouts, `width` au milieu. */
export const penWidth = (width: number) => (t: number) => width * (0.25 + 0.75 * Math.sin(Math.PI * t));

/** Traits du fleuron, vers l'extérieur du titre : grande crosse, petite crosse dessous, et amorce côté titre. */
const FLEURON_STROKES: { points: Point[]; width: number }[] = [
  {
    points: [
      [3, 0],
      [8, -2.6],
      [14, -1.2],
      [17, 1.6],
      [15, 3],
    ],
    width: 1.5,
  },
  {
    points: [
      [3, 0.6],
      [9, 3],
      [12, 2],
    ],
    width: 0.9,
  },
  {
    points: [
      [-3, 0],
      [-6, -1.4],
    ],
    width: 0.8,
  },
];

/**
 * Fleuron posé à côté d'un titre : un losange et deux crosses à la plume qui partent vers l'extérieur.
 * `direction` vaut -1 pour le fleuron de gauche, 1 pour celui de droite.
 */
export function drawFleuron(c: CanvasRenderingContext2D, x: number, y: number, direction: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - 3);
  c.lineTo(x + direction * 2.4, y);
  c.lineTo(x, y + 3);
  c.lineTo(x - direction * 2.4, y);
  c.closePath();
  c.fill();
  for (const stroke of FLEURON_STROKES)
    taperedStroke(
      c,
      stroke.points.map(([dx, dy]) => [x + direction * dx, y + dy] as Point),
      penWidth(stroke.width),
      color,
    );
}

/**
 * Volute en C accrochée au bord d'un cadre : une crosse qui sort du cadre et s'enroule
 * vers le haut puis une autre vers le bas. `direction` -1 : bord gauche, 1 : bord droit.
 */
export function drawSideVolute(c: CanvasRenderingContext2D, x: number, y: number, direction: 1 | -1, color: string) {
  for (const vertical of [-1, 1]) {
    const centerX = x + direction * 7,
      centerY = y + vertical * 5.5,
      startAngle = direction > 0 ? Math.PI : 0,
      turn = (direction * -vertical) as 1 | -1;
    const curl = spiralPoints(centerX, centerY, 5.5, startAngle, 0.85, turn, 0.55, 14);
    taperedStroke(c, [[x, y], ...curl], (t) => 1.7 * (1 - t) + 0.3, color);
    c.beginPath();
    c.arc(curl[curl.length - 1][0], curl[curl.length - 1][1], 0.9, 0, Math.PI * 2);
    c.fill();
  }
}

/** Points d'un bord déchiré de `from` à `to`, une dent tous les `step`, toujours la même découpe pour `seed`. */
export function tornEdge(from: Point, to: Point, step: number, depth: number, seed: number): Point[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]),
    count = Math.max(2, Math.round(length / step)),
    normalX = -(to[1] - from[1]) / length,
    normalY = (to[0] - from[0]) / length,
    points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      tooth = i === 0 || i === count ? 0 : (randomAt(i, seed, 41) - 0.5) * 2 * depth;
    points.push([from[0] + (to[0] - from[0]) * t + normalX * tooth, from[1] + (to[1] - from[1]) * t + normalY * tooth]);
  }
  return points;
}

/** Trace un rectangle aux quatre bords déchirés. */
export function traceTornRectangle(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  step: number,
  depth: number,
  seed: number,
) {
  const corners: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  c.beginPath();
  corners.forEach((corner, side) => {
    for (const [x, y] of tornEdge(corner, corners[(side + 1) % 4], step, depth, seed + side).slice(0, -1))
      c.lineTo(x, y);
  });
  c.closePath();
}

/** Hachures en biais dans le chemin courant (déjà tracé), comme une ombre gravée. */
export function hatchCurrentPath(
  c: CanvasRenderingContext2D,
  left: number,
  top: number,
  right: number,
  bottom: number,
  color: string,
) {
  c.save();
  c.clip();
  c.strokeStyle = color;
  c.lineWidth = HATCH_WIDTH;
  c.beginPath();
  for (let x = left - (bottom - top); x < right; x += HATCH_STEP) {
    c.moveTo(x, bottom);
    c.lineTo(x + (bottom - top), top);
  }
  c.stroke();
  c.restore();
}

/** Bords roussis d'un papier : le chemin courant, assombri vers ses bords (style pirate). */
export function scorchCurrentPathEdges(c: CanvasRenderingContext2D, width: number) {
  c.save();
  c.clip();
  for (let i = SCORCH_LAYERS; i > 0; i--) {
    const lineWidth = (width * 2 * i) / SCORCH_LAYERS,
      alpha = 0.09;
    c.lineWidth = lineWidth;
    c.strokeStyle = `rgba(92,52,18,${alpha})`;
    c.stroke();
  }
  c.restore();
}
