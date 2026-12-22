/**
 * ink-brush
 * Outils du style « encre de Chine ». Deux manières : le lavis au pinceau (baleine, pieuvre), fait de grands coups
 * gris où l'encre s'accumule sur les bords et où le pinceau sec laisse des traînées claires, et le trait noir franc
 * (dragon).
 */
import { Point, smoothCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import { lightnessOf } from '../../../../core/utils/color.util.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine } from '../../engraving-brush.js';
import {
  WATERLINE,
  colorChannels,
  fillDisc,
  fixedSequence,
  mixColors,
  offsetPoint,
  rgbaColor,
} from '../style-brush.js';

/** Les encres : du noir plein au voile presque invisible, la réserve claire et le blanc volant. */
export interface InkTones {
  black: string;
  dark: string;
  middle: string;
  pale: string;
  faint: string;
  flyingWhite: string;
  paper: string;
}

/** Part de la couleur choisie dans les lavis teintés, le reste est de l'encre. */
const INK_TINT = 0.72;
/** Clarté maximale (0 à 255) de la couleur mêlée à l'encre : plus claire, le lavis disparaît sur la carte. */
const PALEST_TINT = 150;

/** Les mêmes encres, lavis teintés de `body` (rouge, vert, bleu) ; l'encre noire et le papier ne changent pas. */
export function tintInk(ink: InkTones, body: number[]): InkTones {
  const darkening = Math.min(1, PALEST_TINT / Math.max(1, lightnessOf(body))),
    pigment = body.map((channel) => channel * darkening),
    tinted = (wash: string) => rgbaColor(mixColors(wash, pigment, INK_TINT), colorChannels(wash)[3]);
  return {
    ...ink,
    dark: tinted(ink.dark),
    middle: tinted(ink.middle),
    pale: tinted(ink.pale),
    faint: tinted(ink.faint),
  };
}

/**
 * Les encres d'une bête posée sur cette mer : le noir garde un peu de la couleur de l'encre du style, et les lavis
 * prennent la couleur du monstre si elle est choisie.
 */
export function inkTones(tones: WaveTones): InkTones {
  const shades = blackInkTones(tones);
  return tones.chosen ? tintInk(shades, tones.chosen.body) : shades;
}

/** Les encres sans couleur choisie. */
function blackInkTones(tones: WaveTones): InkTones {
  const black = mixColors(tones.ink, [12, 11, 12], 0.75);
  return {
    black: rgbaColor(black, 0.92),
    dark: rgbaColor(black, 0.62),
    middle: rgbaColor(black, 0.36),
    pale: rgbaColor(black, 0.18),
    faint: rgbaColor(black, 0.09),
    flyingWhite: rgbaColor(colorChannels(tones.light), 0.55),
    paper: tones.engravedPaper,
  };
}

/** Largeur d'un coup de pinceau : attaque rapide, plein, puis il s'effile. */
export function brushWidth(width: number, t: number) {
  return width * Math.min(1, t * 5 + 0.25) * (1 - t) ** 0.55;
}

/** Variante au bout arrondi (la tête de la baleine) : pleine jusqu'au bout, qui se ferme en demi-cercle. */
function bluntBrushWidth(width: number, t: number) {
  const roundFrom = 0.82,
    end = t > roundFrom ? Math.sqrt(Math.max(0, 1 - ((t - roundFrom) / (1 - roundFrom)) ** 2)) : 1;
  return width * Math.min(1, t * 4 + 0.2) * end;
}

/** Réglages d'un coup de lavis. */
export interface WashOptions {
  tone: string;
  seed: number;
  flyingWhite?: boolean;
  blunt?: boolean;
}

/** Traînées de blanc volant dans un coup de pinceau. */
const FLYING_WHITE_STREAKS = 7;

/** Grand coup de lavis : un voile, l'aplat gris, l'encre accumulée sur les deux bords, et du blanc volant. */
export function drawWashStroke(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  points: Point[],
  width: number,
  options: WashOptions,
) {
  paintWash(c, ink, smoothCurve(points, 12), (t) => (options.blunt ? bluntBrushWidth : brushWidth)(width, t), options);
}

/** Le même coup de lavis le long d'une courbe déjà lissée, avec une largeur donnée à chaque endroit du trait. */
export function paintWash(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  curve: Point[],
  widthAt: (t: number) => number,
  options: WashOptions,
) {
  taperedStroke(c, curve, widthAt, ink.faint, 1);
  taperedStroke(c, curve, (t) => widthAt(t) * 0.85, options.tone, 1);
  for (const side of [-1, 1]) {
    const edge = curve.map((_, i) => offsetPoint(curve, widthAt, i, side * 0.8));
    taperedStroke(c, edge, (t) => 0.5 * Math.min(1, t * 4) * (1 - t), ink.dark, 2);
  }
  if (options.flyingWhite !== false) drawFlyingWhite(c, ink, curve, widthAt, options.seed);
}

/** Traînées claires du pinceau sec, dans la seconde moitié du coup. */
function drawFlyingWhite(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  curve: Point[],
  widthAt: (t: number) => number,
  seed: number,
) {
  const next = fixedSequence(seed),
    count = curve.length;
  for (let streak = 0; streak < FLYING_WHITE_STREAKS; streak++) {
    const fraction = -0.6 + next() * 1.2,
      start = Math.floor(count * (0.35 + next() * 0.35)),
      end = Math.min(count - 1, start + Math.floor(count * (0.15 + next() * 0.3))),
      line: Point[] = [];
    for (let i = start; i <= end; i++) line.push(offsetPoint(curve, widthAt, i, fraction * 0.85));
    if (line.length > 2) flickLine(c, line, 0.22 + next() * 0.25, ink.flyingWhite);
  }
}

/** Touche courte du pinceau, comme une griffe ou un croc. */
export function drawBrushDab(
  c: CanvasRenderingContext2D,
  [x, y]: Point,
  angle: number,
  length: number,
  width: number,
  color: string,
) {
  const dx = Math.cos(angle) * length,
    dy = Math.sin(angle) * length;
  taperedStroke(
    c,
    [
      [x, y],
      [x + dx * 0.5 - dy * 0.15, y + dy * 0.5 + dx * 0.15],
      [x + dx, y + dy],
    ],
    (t) => width * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08)),
    color,
    6,
  );
}

/** Éclaboussures d'encre autour d'un point. */
export function drawSplatter(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  [x, y]: Point,
  count: number,
  spread: number,
  seed: number,
) {
  const next = fixedSequence(seed);
  for (let drop = 0; drop < count; drop++) {
    const angle = next() * Math.PI * 2,
      distance = spread * Math.sqrt(next());
    fillDisc(
      c,
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance * 0.5,
      0.1 + next() * next() * 0.5,
      next() < 0.5 ? ink.black : ink.dark,
    );
  }
}

/** La mer au lavis : un voile, trois longs traits couchés, quelques rides de chaque côté et des éclaboussures. */
export function drawBrushSea(c: CanvasRenderingContext2D, ink: InkTones, halfWidth: number, seed: number) {
  const next = fixedSequence(seed),
    wash: Point[] = [
      [-halfWidth, WATERLINE + 2],
      [0, WATERLINE + 1.4],
      [halfWidth, WATERLINE + 2.2],
    ];
  taperedStroke(c, wash, (t) => 4 * Math.sin(Math.PI * t), ink.faint);
  const strokes: [number, number, number, string][] = [
    [-halfWidth * 0.95, halfWidth * 0.15, WATERLINE + 0.6, ink.dark],
    [-halfWidth * 0.25, halfWidth * 0.95, WATERLINE + 1.5, ink.dark],
    [-halfWidth * 0.7, halfWidth * 0.55, WATERLINE + 3.4, ink.middle],
  ];
  for (const [left, right, y, tone] of strokes) {
    const middle = (left + right) / 2 + (next() - 0.5) * 6,
      stroke: Point[] = [
        [left, y],
        [middle, y - 0.8],
        [right, y + 0.2],
      ];
    taperedStroke(c, stroke, (t) => Math.sin(Math.PI * t) ** 0.6, tone, 10);
  }
  drawSeaRipples(c, ink, halfWidth);
  drawSplatter(c, ink, [0, WATERLINE - 2], 16, halfWidth * 0.5, seed + 1);
}

/** Petites vaguelettes d'un coup de pinceau, aux deux bouts de la mer. */
function drawSeaRipples(c: CanvasRenderingContext2D, ink: InkTones, halfWidth: number) {
  for (const side of [-1, 1])
    for (let ripple = 0; ripple < 3; ripple++) {
      const x = side * halfWidth * (0.75 + ripple * 0.1),
        y = WATERLINE - 1.5 + ripple * 2.2,
        wavelet: Point[] = [
          [x, y],
          [x + side * 3, y - 0.6],
          [x + side * 6, y],
        ];
      taperedStroke(c, wavelet, (t) => 0.7 * Math.sin(Math.PI * t), ink.dark, 6);
    }
}
