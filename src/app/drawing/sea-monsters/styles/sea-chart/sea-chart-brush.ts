/**
 * sea-chart-brush
 * Outils du style « bêtes de carte marine », comme les bois gravés des vieilles cartes : corps parchemin, contour
 * épais au pinceau, ombre lavée puis hachurée en bas à droite, écailles, corps allongés et petites vagues. L'encre reste
 * brune quelle que soit la mer ; seule la couleur choisie pour un monstre change son corps et ses nageoires.
 */
import { Point, taperedStroke } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import {
  WidthAt,
  bodyBand,
  bodyOutline,
  fixedSequence,
  mixColors,
  offsetLine,
  offsetPoint,
  rgbaColor,
  smoothCenterline,
} from '../style-brush.js';
import { fillOutline, insideOutline, outlineBounds, pointPairs, swellingLine, traceOutline } from '../outline-brush.js';

/** Encre brune du contour, hachures un peu plus claires, lavis d'ombre, gueule, os et crocs. */
export const INK = '#3a2414';
export const HATCH_INK = 'rgba(58,36,20,.8)';
const SHADE_WASH = 'rgba(120,72,32,.17)';
export const SIDE_SHADE = 'rgba(120,72,32,.28)';
export const MOUTH_COLOR = '#4a2414';
export const BONE = '#f8eac4';

/** Couleurs du corps d'une bête, selon la couleur choisie. */
export interface ChartTones {
  body: string;
  fin: string;
  spine: string;
}

const PARCHMENT = [234, 213, 162];
const INK_CHANNELS = [58, 36, 20];
const NATURAL_TONES: ChartTones = { body: rgbaColor(PARCHMENT, 1), fin: '#cfa969', spine: '#c39a5e' };
/** Part de parchemin gardée dans la couleur choisie, et part d'encre ajoutée aux nageoires et aux épines. */
const CHOSEN_PARCHMENT_SHARE = 0.3;
const CHOSEN_FIN_INK_SHARE = 0.18;
const CHOSEN_SPINE_INK_SHARE = 0.28;

/** Les couleurs de la bête : parchemin, ou la couleur choisie, passée comme une encre sur le parchemin. */
export function chartTones(tones: WaveTones): ChartTones {
  const chosen = tones.chosen?.body;
  if (!chosen) return NATURAL_TONES;
  const body = mixColors(chosen, PARCHMENT, CHOSEN_PARCHMENT_SHARE);
  return {
    body: rgbaColor(body, 1),
    fin: rgbaColor(mixColors(body, INK_CHANNELS, CHOSEN_FIN_INK_SHARE), 1),
    spine: rgbaColor(mixColors(body, INK_CHANNELS, CHOSEN_SPINE_INK_SHARE), 1),
  };
}

/** Contour au pinceau, plus épais d'un côté : il part du haut de la forme. */
export function brushOutline(c: CanvasRenderingContext2D, outline: Point[], width = 0.8) {
  const top = outline.reduce((best, [, y], index) => (y < outline[best][1] ? index : best), 0),
    turned = [...outline.slice(top), ...outline.slice(0, top + 1)],
    widthAt = (t: number) =>
      width * (0.45 + 0.5 * Math.sin(Math.PI * 2 * (t - 0.12)) ** 2 + (t > 0.1 && t < 0.62 ? 0.5 : 0));
  taperedStroke(c, turned, widthAt, INK, 1);
}

/** Réglages d'une forme gravée : contour, largeur du croissant d'ombre, écart des hachures (0 : aucune). */
export interface EngravingSettings {
  lineWidth?: number;
  shade?: number;
  hatchGap?: number;
}

/** Au-delà de cette taille, l'ombre d'une grande forme ne s'élargit plus. */
const MAX_SHADED_SIZE = 34;

/** Une forme gravée : aplat, ombre et hachures en bas à droite, contour au pinceau. */
export function engraveShape(
  c: CanvasRenderingContext2D,
  outline: Point[],
  color: string,
  { lineWidth = 0.8, shade = 0.16, hatchGap = 1.15 }: EngravingSettings = {},
) {
  fillOutline(c, outline, color);
  if (shade) insideOutline(c, outline, () => shadeLowerRight(c, outline, shade, hatchGap));
  brushOutline(c, outline, lineWidth);
}

/** Croissant d'ombre : la forme moins elle-même, décalée vers le haut à gauche. */
function traceCrescent(c: CanvasRenderingContext2D, outline: Point[], offset: number) {
  traceOutline(
    c,
    outline.map(([x, y]): Point => [x - offset, y - offset * 0.9]),
  );
  c.rect(-150, -150, 300, 300);
}

function shadeLowerRight(c: CanvasRenderingContext2D, outline: Point[], shade: number, hatchGap: number) {
  const { left, top, right, bottom } = outlineBounds(outline),
    width = right - left,
    height = bottom - top,
    size = Math.min(width, height, MAX_SHADED_SIZE);
  c.fillStyle = SHADE_WASH;
  for (const share of [0.5, 1, 1.5]) {
    traceCrescent(c, outline, shade * share * size);
    c.fill('evenodd');
  }
  if (!hatchGap) return;
  traceCrescent(c, outline, shade * 0.95 * size);
  c.clip('evenodd');
  for (let x = left - 6; x < left + (width + height) * 1.4; x += hatchGap) {
    const hatch = pointPairs([x, top - 2, x - height * 0.18, (top + bottom) / 2, x - height * 0.57, bottom + 2]);
    swellingLine(c, hatch, 0.34, HATCH_INK, 0.6);
  }
}

/** Écailles en pointe le long d'un corps, entre deux points de sa ligne centrale. */
export function engraveScales(c: CanvasRenderingContext2D, curve: Point[], widthAt: WidthAt, from: number, to: number) {
  for (let position = from, row = 0; position < to; position += 1.5, row++) {
    const index = Math.floor(position),
      next = Math.min(curve.length - 1, index + 2);
    for (const side of row % 2 ? [-0.62, -0.12] : [-0.86, -0.38, 0.12]) {
      const scale = [
        offsetPoint(curve, widthAt, index, side),
        offsetPoint(curve, widthAt, next, side + 0.2),
        offsetPoint(curve, widthAt, index, side + 0.42),
      ];
      swellingLine(c, scale, 0.32, HATCH_INK, 0.3);
    }
  }
}

/** Écailles en V, en rangées décalées, dans une forme large. */
export function engraveScaleRows(
  c: CanvasRenderingContext2D,
  outline: Point[],
  isScaly: (x: number, y: number) => boolean,
) {
  const { left, top, right, bottom } = outlineBounds(outline);
  insideOutline(c, outline, () => {
    for (let y = top, row = 0; y < bottom; y += 3.2, row++)
      for (let x = left + (row % 2) * 1.5; x < right; x += 3)
        if (isScaly(x, y)) swellingLine(c, pointPairs([x, y, x + 1.4, y + 1.9, x + 2.8, y]), 0.36, HATCH_INK, 0.35);
  });
}

/** Corps allongé gravé : aplat, ventre ombré et rayé, écailles, contour. */
export function engraveBody(c: CanvasRenderingContext2D, points: Point[], widthAt: WidthAt, color: string) {
  const curve = smoothCenterline(points),
    outline = bodyOutline(curve, widthAt);
  fillOutline(c, outline, color);
  fillOutline(c, bodyBand(curve, widthAt, 0.42, 1), 'rgba(120,72,32,.26)');
  engraveScales(c, curve, widthAt, 1, curve.length - 3);
  swellingLine(
    c,
    offsetLine(curve, widthAt, 0.42).filter((_, index) => index % 6 === 0),
    0.45,
    INK,
    0.5,
  );
  for (let index = 1; index < curve.length - 1; index++) {
    const ring = [offsetPoint(curve, widthAt, index, 0.45), offsetPoint(curve, widthAt, index, 0.98)];
    swellingLine(c, ring, 0.34, INK, 0.3);
  }
  brushOutline(c, outline, 0.85);
}

/** Rangées de petites vagues au pied de la bête, autour de `middle`. */
const WAVE_ROWS = 5;

/** Petites vagues gravées ; celles du premier rang, plus épaisses, cachent la coupe du corps. */
export function engraveWaves(c: CanvasRenderingContext2D, middle: number, halfWidth: number, seed: number) {
  const random = fixedSequence(seed);
  for (let row = 0; row < WAVE_ROWS; row++) {
    const y = 8.6 + row * 1.35,
      inset = row * halfWidth * 0.13;
    for (let x = middle - halfWidth + inset + random() * 3; x < middle + halfWidth - inset - 4; x += 5 + random() * 4) {
      const length = 3.5 + random() * 5,
        wave = pointPairs([x, y, x + length * 0.45, y - 0.75 - random() * 0.5, x + length, y + 0.15]);
      swellingLine(c, wave, row ? 0.45 : 0.75, INK, 0.08);
      if (row || random() >= 0.4) continue;
      const curl = pointPairs([x + length * 0.4, y - 0.6, x + length * 0.7, y - 2.2, x + length * 0.95, y - 1.6]);
      swellingLine(c, curl, 0.5, INK, 0.1);
    }
  }
}
