/**
 * garden-plants
 * Les plantes des jardins, vues du dessus : fleurs à cinq pétales, touffes de lavande, choux, rosiers et haies.
 * Leurs couleurs suivent le style de la carte ; à l'encre, les pétales gardent leur contour et perdent leur couleur.
 */
import { TAU } from '../../core/constants.js';
import { blendColors, fadeColor, foliageTones, isUncolored, shadeColor, vividOrPlain } from '../plazas/plaza-colors.js';
import { handDrawnRound, polarPoint } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawBreachBush } from '../wall-breaches/breach-plants.js';
import { pointsAround } from './garden-shape.js';

const PETALS = 5;
/** Fleurs plus petites que cela : en couleur, leurs pétales n'ont pas de contour, qui les noircirait. */
const SMALLEST_OUTLINED_FLOWER = 1.25;
const YELLOW = '#e6c657';
/** Fleurs d'une carte en couleur : rose, jaune, blanc, mauve, rouge. */
const FLOWER_COLORS = ['#d9788a', YELLOW, '#f2efe6', '#a685b5', '#cf5a44'];
/** Une touffe de lavande : nombre d'épis, et rayon d'une fleur d'épi. */
const LAVENDER_SPIKES = 9;
const SPIKE_RADIUS = 0.46;
/** Un chou : son rayon, et ses feuilles de la plus large au cœur, avec leur ton de feuillage. */
const CABBAGE_RADIUS = 1.65;
const CABBAGE_LEAVES = [
  [1, 2],
  [0.7, 1],
  [0.38, 0],
];
const ROSEBUSH_RADIUS = 2.9;
const ROSES_PER_BUSH = 6;
const ROSE_RADIUS = 0.72;
/** Épaisseur du cerne d'une haie. */
const HEDGE_OUTLINE = 0.22;

/** Les cinq couleurs de fleurs du style courant. */
export const flowerColors = ({ tones }: PlazaPen): string[] =>
  vividOrPlain(tones, FLOWER_COLORS, [tones.stone[0], tones.wall[0], tones.tile[2], tones.wall[0], tones.stone[2]]);

/** Terre bêchée. */
export const soilColor = ({ tones }: PlazaPen) => vividOrPlain(tones, '#b3956a', tones.wood[1]);

/** Cercle d'un trait régulier : assez pour un pétale, et bien plus rapide que la plume. */
function drawThinRing({ context }: PlazaPen, [x, y]: Point, radius: number, width: number, color: string) {
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/** Trois brins d'herbe, ou deux feuilles, qui partent du même point. */
function drawBlades({ context }: PlazaPen, from: Point, tips: Point[], width: number, color: string) {
  context.beginPath();
  for (const tip of tips) {
    context.moveTo(...from);
    context.quadraticCurveTo((from[0] * 2 + tip[0]) / 3, (from[1] + tip[1]) / 2, ...tip);
  }
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.stroke();
}

/** Petite touffe d'herbe entre les fleurs. */
export function drawGrassBlades(pen: PlazaPen, [x, y]: Point) {
  const tips = [-1.4, 0, 1.4].map((lean): Point => [x + lean, y - 1.8]);
  drawBlades(pen, [x, y + 1], tips, 0.35, foliageTones(pen.tones)[2]);
}

/** Fleur : deux feuilles, cinq pétales cernés et un cœur. */
export function drawFlower(pen: PlazaPen, [x, y]: Point, radius: number, color: string) {
  const { tones } = pen,
    turn = pen.random() * TAU,
    isPlain = isUncolored(tones),
    outlineColor = fadeColor(tones.ink, isPlain ? 0.8 : 0.5),
    leafTips = [-1, 1].map((side): Point => [x + side * radius * 1.5, y + radius * 0.6]);
  drawBlades(pen, [x, y + radius * 0.3], leafTips, radius * 0.45, foliageTones(tones)[2]);
  pen.fillDisc(x + radius * 0.25, y + radius * 0.3, radius * 1.02, fadeColor(tones.ink, 0.28));
  for (let i = 0; i < PETALS; i++) {
    const petal = polarPoint(turn + (i * TAU) / PETALS, radius * 0.56, x, y);
    pen.fillDisc(...petal, radius * 0.5, color);
    if (isPlain || radius > SMALLEST_OUTLINED_FLOWER) drawThinRing(pen, petal, radius * 0.48, 0.17, outlineColor);
  }
  pen.fillDisc(...polarPoint(-2.4, radius * 0.55, x, y), radius * 0.24, shadeColor(color, 0.35));
  const heart = vividOrPlain(tones, color === YELLOW ? '#9a5b2c' : '#f0cf52', tones.ink);
  pen.fillDisc(x, y, radius * 0.27, heart);
}

/** Touffe de lavande : des épis fleuris en étoile. */
export function drawLavender(pen: PlazaPen, [x, y]: Point) {
  const { tones } = pen,
    blooms = vividOrPlain(tones, ['#8f78b8', '#a893cc', '#6d5a96'], tones.stone),
    spikes = Array.from({ length: LAVENDER_SPIKES }, (_, i) =>
      polarPoint((i / LAVENDER_SPIKES) * TAU + pen.jitter(0.4), 1.3 + pen.random() * 0.7, x, y),
    );
  pen.fillDisc(x + 0.3, y + 0.4, 1.5, fadeColor(tones.ink, 0.22));
  drawBlades(pen, [x, y], spikes, 0.28, foliageTones(tones)[2]);
  spikes.forEach((spike, i) => {
    pen.fillDisc(...spike, SPIKE_RADIUS, blooms[i % blooms.length]);
    if (isUncolored(tones)) drawThinRing(pen, spike, SPIKE_RADIUS, 0.15, tones.ink);
  });
}

/** Chou : des feuilles rondes l'une dans l'autre. */
export function drawCabbage(pen: PlazaPen, [x, y]: Point) {
  const leaves = foliageTones(pen.tones);
  pen.fillDisc(x + 0.4, y + 0.5, CABBAGE_RADIUS, fadeColor(pen.tones.ink, 0.25));
  for (const [share, tone] of CABBAGE_LEAVES) {
    pen.fillSmooth(handDrawnRound(x, y, CABBAGE_RADIUS * share, pen.random, 0.16, 9), leaves[tone]);
    drawThinRing(pen, [x, y], CABBAGE_RADIUS * share, 0.22, fadeColor(pen.tones.ink, 0.6));
  }
}

/** Rosier : un buisson couvert de roses. */
export function drawRosebush(pen: PlazaPen, [x, y]: Point, color: string) {
  drawBreachBush(pen, [x, y], ROSEBUSH_RADIUS);
  for (let i = 0; i < ROSES_PER_BUSH; i++) {
    const rose = polarPoint(i * 2.4, 0.6 + i * 0.3, x, y);
    pen.fillDisc(...rose, ROSE_RADIUS, color);
    for (const share of [0.5, 1]) drawThinRing(pen, rose, ROSE_RADIUS * share, 0.2, fadeColor(pen.tones.ink, 0.6));
  }
}

/** Remplit d'un seul coup tous ces disques : une haie en compte des centaines. */
function fillDiscs({ context }: PlazaPen, discs: { x: number; y: number; radius: number }[], color: string) {
  context.beginPath();
  for (const { x, y, radius } of discs) {
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, TAU);
  }
  context.fillStyle = color;
  context.fill();
}

/** Haie taillée le long d'un contour fermé : des boules de feuillage qui se touchent, cernées ensemble. */
export function drawHedge(pen: PlazaPen, outline: Point[], width: number) {
  const [light, middle, dark] = foliageTones(pen.tones),
    { ink } = pen.tones,
    balls = pointsAround(outline, width).map(([x, y]) => ({
      x: x + pen.jitter(0.5),
      y: y + pen.jitter(0.5),
      radius: width * (0.62 + pen.random() * 0.3),
    })),
    moved = (shift: number, scale: number, growth = 0) =>
      balls.map(({ x, y, radius }) => ({
        x: x + shift * radius,
        y: y + shift * radius,
        radius: radius * scale + growth,
      }));
  fillDiscs(pen, moved(0.35, 1, HEDGE_OUTLINE), fadeColor(ink, 0.22));
  fillDiscs(pen, moved(0, 1, HEDGE_OUTLINE), blendColors(dark, ink, 0.6));
  fillDiscs(pen, balls, dark);
  fillDiscs(pen, moved(-0.12, 0.72), middle);
  fillDiscs(pen, moved(-0.3, 0.4), light);
}
