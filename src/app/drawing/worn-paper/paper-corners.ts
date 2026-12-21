/**
 * paper-corners
 * Coin corné d'un papier qui a vécu : un coin de la feuille s'est replié sur la carte. Le coin disparaît
 * (transparent à l'export), et le rabat montre le dos du papier, avec son ombre portée sur la carte.
 * Étapes : effacer le coin, poser le rabat et son ombre, l'ombrer selon le pli, tracer son bord.
 */
import { paperRgba, type WornPaperTones } from './worn-paper-tones.js';

type Point = [number, number];

/** Le pli ne coupe pas le coin à 45 degrés : il descend un peu plus d'un côté que de l'autre. */
const DOG_EAR_SKEW = 1.08;
/** Ombre portée du rabat sur la carte : flou et décalage, relatifs à la taille du coin. */
const FLAP_SHADOW_BLUR = 0.12;
const FLAP_SHADOW_OFFSET = 0.05;
const FLAP_SHADOW_ALPHA = 0.45;
/** Le bout du rabat est un peu arrondi par l'usure : on le rentre de cette part vers le pli. */
const FLAP_TIP_ROUNDING = 0.03;
/** Opacité du bord du rabat. */
const FLAP_EDGE_ALPHA = 0.35;

/** Un coin corné, une fois placé : le coin de la feuille, les deux bouts du pli, et le bout du rabat. */
interface DogEarShape {
  corner: Point;
  foldStart: Point;
  foldEnd: Point;
  flapTip: Point;
}

/** Point `from` avancé de `length` vers `target`. */
function stepTowards(from: Point, target: Point, length: number): Point {
  const distance = Math.hypot(target[0] - from[0], target[1] - from[1]);
  return [from[0] + ((target[0] - from[0]) / distance) * length, from[1] + ((target[1] - from[1]) / distance) * length];
}

/** Reflet du point `point` de l'autre côté de la droite qui passe par `start` et `end`. */
function mirrorAcross(point: Point, start: Point, end: Point): Point {
  const dx = end[0] - start[0],
    dy = end[1] - start[1],
    along = ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / (dx * dx + dy * dy),
    footX = start[0] + dx * along,
    footY = start[1] + dy * along;
  return [footX * 2 - point[0], footY * 2 - point[1]];
}

/** Forme du coin corné de taille `size` au coin numéro `cornerIndex` (0 en haut à gauche, sens des aiguilles). */
function dogEarShape(width: number, height: number, cornerIndex: number, size: number): DogEarShape {
  const corners: Point[] = [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ],
    corner = corners[cornerIndex],
    foldStart = stepTowards(corner, corners[(cornerIndex + 3) % 4], size * DOG_EAR_SKEW),
    foldEnd = stepTowards(corner, corners[(cornerIndex + 1) % 4], size);
  const tip = mirrorAcross(corner, foldStart, foldEnd),
    middle: Point = [(foldStart[0] + foldEnd[0]) / 2, (foldStart[1] + foldEnd[1]) / 2];
  const flapTip: Point = [
    tip[0] + (middle[0] - tip[0]) * FLAP_TIP_ROUNDING,
    tip[1] + (middle[1] - tip[1]) * FLAP_TIP_ROUNDING,
  ];
  return { corner, foldStart, foldEnd, flapTip };
}

/** Trace un triangle fermé. */
function traceTriangle(context: CanvasRenderingContext2D, a: Point, b: Point, c: Point) {
  context.beginPath();
  context.moveTo(a[0], a[1]);
  context.lineTo(b[0], b[1]);
  context.lineTo(c[0], c[1]);
  context.closePath();
}

/** Le rabat : le dos du papier, plus sombre contre le pli, avec un reflet au milieu. */
function drawFlap(context: CanvasRenderingContext2D, shape: DogEarShape, size: number, tones: WornPaperTones) {
  const { foldStart, foldEnd, flapTip } = shape;
  context.save();
  context.shadowColor = paperRgba(tones.shadow, FLAP_SHADOW_ALPHA);
  context.shadowBlur = size * FLAP_SHADOW_BLUR;
  // l'ombre tombe vers l'intérieur de la carte, du côté du bout du rabat
  context.shadowOffsetX = Math.sign(flapTip[0] - shape.corner[0]) * size * FLAP_SHADOW_OFFSET;
  context.shadowOffsetY = Math.sign(flapTip[1] - shape.corner[1]) * size * FLAP_SHADOW_OFFSET;
  context.fillStyle = paperRgba(tones.back, 1);
  traceTriangle(context, foldStart, flapTip, foldEnd);
  context.fill();
  context.restore();
  const middle: Point = [(foldStart[0] + foldEnd[0]) / 2, (foldStart[1] + foldEnd[1]) / 2],
    gradient = context.createLinearGradient(middle[0], middle[1], flapTip[0], flapTip[1]);
  gradient.addColorStop(0, paperRgba(tones.shadow, 0.28));
  gradient.addColorStop(0.35, paperRgba(tones.light, 0.15));
  gradient.addColorStop(1, paperRgba(tones.shadow, 0.12));
  context.fillStyle = gradient;
  traceTriangle(context, foldStart, flapTip, foldEnd);
  context.fill();
  context.strokeStyle = paperRgba(tones.edge, FLAP_EDGE_ALPHA);
  context.lineWidth = 1;
  context.stroke();
}

/**
 * Corne le coin numéro `cornerIndex` (0 en haut à gauche, dans le sens des aiguilles d'une montre) de la
 * feuille `width` × `height`, sur `size` unités de carte.
 */
export function drawDogEar(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  cornerIndex: number,
  size: number,
  tones: WornPaperTones,
) {
  const shape = dogEarShape(width, height, cornerIndex, size);
  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = '#000000';
  traceTriangle(context, shape.corner, shape.foldStart, shape.foldEnd);
  context.fill();
  context.restore();
  drawFlap(context, shape, size, tones);
}
