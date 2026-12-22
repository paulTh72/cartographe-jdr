/**
 * crossing-landings
 * Les deux bouts d'une traversée, là où le bateau accoste : anneau, ancre ou petit ponton de planches.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawInkDot, penStroke } from './crossing-marks.js';
import type { CrossingTones } from './crossing-tones.js';

/** Rayon de l'anneau d'arrivée. */
const RING_RADIUS = 2.7;
/** Planches d'un ponton, et écart entre deux planches. */
const JETTY_PLANKS = 6;
const JETTY_PLANK_STEP = 1.36;
/** Décalage de chaque planche, pour que les bouts ne soient pas alignés. */
const PLANK_SHIFTS = [0.15, -0.12, 0.07, -0.17, 0.11];
/** Pieux aux coins du ponton. */
const JETTY_POSTS: Point[] = [
  [1.2, -2],
  [5.6, -2],
  [1.2, 2],
  [5.6, 2],
];

/** Un trait de l'ancre : ses points « x,y », sa largeur et son encre. */
interface AnchorStroke {
  points: string;
  width: number;
  tone: 'ink' | 'shade' | 'light';
}

/** L'ancre, trait par trait, centrée sur (0, 0) ; l'anneau du haut est dessiné à part. */
const ANCHOR_STROKES: AnchorStroke[] = [
  // la verge et son ombre, puis le jas
  { points: '0,-2.6 0.12,0 0,4', width: 1.15, tone: 'ink' },
  { points: '0.3,-1.6 0.42,1 0.3,3.4', width: 0.35, tone: 'shade' },
  { points: '-2.1,-1.5 0,-1.75 2.1,-1.4', width: 0.85, tone: 'ink' },
  // les bras et leur ombre
  { points: '-3.5,1.1 -2.5,3.2 0,4.2 2.5,3.2 3.5,1.1', width: 1.2, tone: 'ink' },
  { points: '0.4,3.9 2.2,3 3,1.7', width: 0.4, tone: 'shade' },
  // le rehaut de la verge
  { points: '-0.35,-2 -0.3,0 -0.35,2', width: 0.22, tone: 'light' },
];

/** Lit une suite de points écrite « x,y x,y ». */
const readPoints = (text: string) => text.split(' ').map((point) => point.split(',').map(Number) as Point);

/** Points d'un arc de cercle. */
function arcPoints([x, y]: Point, radius: number, from: number, to: number): Point[] {
  const steps = 10;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
}

/** Disque ou ovale plein. */
function fillOval(c: CanvasRenderingContext2D, [x, y]: Point, width: number, height: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, width, height, 0, 0, TAU);
  c.fill();
}

/** Anneau tracé en deux coups de plume, avec un point au centre. */
export function drawRingLanding(c: CanvasRenderingContext2D, center: Point, tones: CrossingTones) {
  fillOval(c, center, RING_RADIUS * 1.45, RING_RADIUS * 1.45, tones.veil);
  penStroke(c, arcPoints(center, RING_RADIUS, -0.9, 3.3), 1.05, tones.ink, 0.35);
  penStroke(c, arcPoints(center, RING_RADIUS, 2.7, 5.7), 0.7, tones.ink, 0.35);
  penStroke(c, arcPoints(center, RING_RADIUS * 0.72, 0.2, 1.9), 0.3, tones.shade, 0.35);
  drawInkDot(c, center, tones, 0, false);
}

/** Ancre droite, quel que soit le sens de la traversée. */
export function drawAnchorLanding(c: CanvasRenderingContext2D, [x, y]: Point, tones: CrossingTones) {
  c.save();
  c.translate(x, y);
  fillOval(c, [0, 0], 5.2, 5.6, tones.veil);
  for (const { points, width, tone } of ANCHOR_STROKES) penStroke(c, readPoints(points), width, tones[tone], 0.4);
  // les pattes au bout des bras, puis l'anneau du haut
  for (const side of [-1, 1]) {
    c.fillStyle = tones.ink;
    c.beginPath();
    c.moveTo(side * 3.9, -0.1);
    c.lineTo(side * 4.4, 2);
    c.lineTo(side * 2.4, 1.5);
    c.fill();
  }
  penStroke(c, arcPoints([0, -3.5], 0.95, 0, TAU), 0.55, tones.ink, 0.9);
  c.restore();
}

/** Petit ponton de planches ; `seaward` : direction du large, en radians. */
export function drawJettyLanding(c: CanvasRenderingContext2D, [x, y]: Point, tones: CrossingTones, seaward: number) {
  c.save();
  c.translate(x, y);
  c.rotate(seaward);
  c.fillStyle = 'rgba(30,25,20,.16)';
  c.fillRect(-2.2, -1, 8.4, 3.5);
  for (let i = 0; i < JETTY_PLANKS; i++) drawPlank(c, tones, i);
  penStroke(c, readPoints('-2.5,-1.8 1.8,-1.95 5.9,-1.8'), 0.42, tones.darkWood, 0.4);
  penStroke(c, readPoints('-2.5,1.8 1.8,1.95 5.9,1.8'), 0.6, tones.darkWood, 0.4);
  for (const [postX, postY] of JETTY_POSTS) {
    fillOval(c, [postX, postY], 0.72, 0.72, tones.darkWood);
    fillOval(c, [postX - 0.12, postY - 0.14], 0.38, 0.38, tones.wood);
  }
  c.restore();
}

/** Une planche du ponton : son bois, son bord à l'ombre, son joint et une veine. */
function drawPlank(c: CanvasRenderingContext2D, tones: CrossingTones, rank: number) {
  const left = -2.4 + rank * JETTY_PLANK_STEP,
    shift = PLANK_SHIFTS[rank % PLANK_SHIFTS.length];
  c.fillStyle = tones.wood;
  c.fillRect(left, -1.75 + shift, 1.24, 3.5);
  c.save();
  c.globalAlpha *= 0.22;
  c.fillStyle = tones.darkWood;
  c.fillRect(left + 0.8, -1.75 + shift, 0.44, 3.5);
  c.restore();
  penStroke(
    c,
    [
      [left + 1.3, -1.8 + shift],
      [left + 1.24, 0],
      [left + 1.3, 1.75 + shift],
    ],
    0.26,
    tones.darkWood,
    0.4,
  );
  penStroke(
    c,
    [
      [left + 0.5, -1.1],
      [left + 0.45, -0.1],
      [left + 0.52, 0.8 + shift],
    ],
    0.13,
    tones.darkWood,
  );
}
