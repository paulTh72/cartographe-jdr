/**
 * crossing-marks
 * Les marques répétées le long d'une traversée : tiret à la plume, point d'encre, vaguelette.
 * Chaque marque a cinq variantes fixes (longueur et courbure), prises à tour de rôle : rien n'est tiré au hasard.
 */
import { TAU } from '../../core/constants.js';
import type { QuayCourse } from '../quays/quay-course.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import type { CrossingTones } from './crossing-tones.js';

/** Longueur de chaque variante, par rapport à la longueur moyenne. */
const VARIANT_LENGTHS = [1, 0.84, 1.12, 0.93, 1.06];
/** Courbure de chaque variante : positive, le trait se creuse à droite. */
const VARIANT_BENDS = [0.25, -0.2, 0.12, -0.28, 0.18];
/** Rayon de chaque variante de point. */
const VARIANT_DOT_RADII = [1.02, 0.88, 1.08, 0.94, 1];
/** Finesse des courbes : assez pour un trait de quelques unités, sans ralentir le dessin de la carte. */
const STEPS_PER_SEGMENT = 5;

/** Une vaguelette de longueur 1 : deux bosses, l'une au-dessus de la ligne, l'autre au-dessous. */
const RIPPLE_SHAPE: Point[] = [
  [-0.5, 0.12],
  [-0.36, -0.13],
  [-0.17, -0.2],
  [0, 0],
  [0.17, 0.18],
  [0.36, 0.12],
  [0.5, -0.13],
];
/** Hauteur des bosses d'une vaguelette, par rapport à sa longueur. */
const RIPPLE_HEIGHT = 0.55;

/** Variante d'une marque selon son rang. */
const variantOf = (variants: number[], rank: number) => variants[rank % variants.length];

/** Largeur d'un trait effilé : `width` au milieu, `width × endShare` aux bouts. */
export const penWidth =
  (width: number, endShare = 0.18) =>
  (t: number) =>
    width * (endShare + (1 - endShare) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.75);

/** Trait effilé, à la finesse des traversées. */
export function penStroke(
  c: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  color: string,
  endShare?: number,
) {
  taperedStroke(c, points, penWidth(width, endShare), color, STEPS_PER_SEGMENT);
}

/** Un tiret de plume qui commence à `along` : voile, trait, creux, rehaut, et parfois une barbe d'encre. */
export function drawPenDash(
  c: CanvasRenderingContext2D,
  course: QuayCourse,
  tones: CrossingTones,
  { along, length, width, rank }: { along: number; length: number; width: number; rank: number },
) {
  const dashLength = length * variantOf(VARIANT_LENGTHS, rank),
    start = along + (length - dashLength) / 2,
    bend = variantOf(VARIANT_BENDS, rank) * 4,
    pointAt = (share: number, across: number) =>
      course.pointAt(start + dashLength * share, across + bend * share * (1 - share)),
    stretch = (from: number, to: number, across: number) =>
      [from, (from + to) / 2, to].map((share) => pointAt(share, across));
  penStroke(c, stretch(-0.2, 1.2, 0), width * 2.3, tones.veil, 0.1);
  penStroke(c, stretch(0, 1, 0), width, tones.ink);
  penStroke(c, stretch(0.3, 0.95, width * 0.24), width * 0.42, tones.shade);
  penStroke(c, stretch(0.14, 0.6, -width * 0.2), width * 0.24, tones.light);
  if (rank % 3 === 1) penStroke(c, stretch(0.72, 1.14, -width * 0.62), width * 0.2, tones.ink);
  if (rank % 4 === 2) penStroke(c, stretch(-0.1, 0.3, width * 0.66), width * 0.2, tones.ink);
}

/** Un point d'encre un peu écrasé, son croissant d'ombre et son rehaut. */
export function drawInkDot(
  c: CanvasRenderingContext2D,
  [x, y]: Point,
  tones: CrossingTones,
  rank: number,
  hasVeil = true,
) {
  const radius = variantOf(VARIANT_DOT_RADII, rank),
    tilt = variantOf(VARIANT_BENDS, rank),
    fillOval = (width: number, height: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, radius * width, radius * height, tilt, 0, TAU);
      c.fill();
    };
  if (hasVeil) fillOval(1.75, 1.6, tones.veil);
  fillOval(1.06, 0.93, tones.ink);
  c.fillStyle = tones.shade;
  c.beginPath();
  c.arc(x, y, radius * 0.86, -0.3, 1.9);
  c.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.75, 1.7, -0.1, true);
  c.fill();
  const highlight: Point[] = [
    [x - radius * 0.55, y - radius * 0.05],
    [x - radius * 0.35, y - radius * 0.45],
    [x + radius * 0.05, y - radius * 0.58],
  ];
  penStroke(c, highlight, radius * 0.24, tones.light);
}

/** Une vaguelette centrée sur `along`, avec une ride fine d'un côté puis de l'autre. */
export function drawRipple(
  c: CanvasRenderingContext2D,
  course: QuayCourse,
  tones: CrossingTones,
  { along, length, width, rank }: { along: number; length: number; width: number; rank: number },
) {
  const rippleLength = length * variantOf(VARIANT_LENGTHS, rank),
    side = rank % 2 ? 1 : -1,
    wave = (lengthShare: number, heightShare: number, across: number, shift = 0) =>
      RIPPLE_SHAPE.map(([x, y]) =>
        course.pointAt(
          along + shift + x * rippleLength * lengthShare,
          across + y * rippleLength * RIPPLE_HEIGHT * heightShare,
        ),
      );
  penStroke(c, wave(1.25, 1, 0), width * 2.4, tones.veil, 0.1);
  penStroke(c, wave(1, 1, 0), width, tones.ink, 0.1);
  penStroke(c, wave(0.6, 0.85, width * 0.24, 0.5), width * 0.36, tones.shade);
  penStroke(c, wave(0.42, 0.7, -width * 0.18, -0.9), width * 0.22, tones.light);
  penStroke(c, wave(0.45, 0.6, side * width * 1.3, -side * 1.25), width * 0.3, tones.ink);
}
