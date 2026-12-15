/**
 * detailed-brush
 * Outils du style « détaillé » : la gravure fine des bestiaires de la Renaissance. Hachures qui suivent la
 * forme, contre-hachures au plus sombre, écailles orientées le long du corps, plaques du ventre, reflets mouillés,
 * gouttes et bernacles. Tout se dessine avec les tons de la mer sous la bête.
 */
import { Point, thinLine, traceClosedCurve } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine, penLine } from '../../engraving-brush.js';
import { drawSwirlingWater } from '../../engraved-water.js';
import {
  WATERLINE,
  WidthAt,
  bodyBand,
  colorChannels,
  drawInside,
  fillDisc,
  fixedSequence,
  mixColors,
  offsetPoint,
  rgbaColor,
  strokeCircle,
} from '../style-brush.js';

/** Les tons d'une vague, plus trois tons de gravure : l'ombre, l'ombre la plus noire et le reflet. */
export interface DetailedTones extends WaveTones {
  shade: string;
  deepShade: string;
  glint: string;
}

/** Les tons gravés d'une bête posée sur cette mer. */
export function detailedTones(tones: WaveTones): DetailedTones {
  return {
    ...tones,
    shade: rgbaColor(mixColors(tones.hatch, tones.ink, 0.55), 0.85),
    deepShade: rgbaColor(mixColors(tones.hatch, tones.ink, 0.8), 0.6),
    glint: rgbaColor(colorChannels(tones.foam), 0.85),
  };
}

/** Courbe reprise à pas régulier, pour que les écailles et les plaques soient également espacées. */
export function resampleCurve(curve: Point[], step: number): Point[] {
  const resampled: Point[] = [curve[0]];
  let carried = 0;
  for (let i = 1; i < curve.length; i++) {
    const [startX, startY] = curve[i - 1],
      [endX, endY] = curve[i],
      length = Math.hypot(endX - startX, endY - startY);
    let along = step - carried;
    for (; along <= length; along += step)
      resampled.push([startX + ((endX - startX) * along) / length, startY + ((endY - startY) * along) / length]);
    carried = length - (along - step);
  }
  return resampled;
}

/** Hachures : la courbe `guide` recopiée `count` fois, décalée de `step`, de plus en plus fine, dans `shape`. */
export function hatchInside(
  c: CanvasRenderingContext2D,
  shape: Point[],
  guide: Point[],
  step: Point,
  count: number,
  color: string,
  darkWidth = 0.4,
  lightWidth = 0.1,
) {
  drawInside(c, shape, () => {
    for (let line = 0; line < count; line++) {
      const width = darkWidth + ((lightWidth - darkWidth) * line) / Math.max(1, count - 1);
      thinLine(
        c,
        guide.map(([x, y]): Point => [x + step[0] * line, y + step[1] * line]),
        width,
        color,
      );
    }
  });
}

/** Demi-longueur des contre-hachures, qui traversent tout le dessin. */
const CROSS_HATCH_REACH = 80;

/** Contre-hachures droites, en biais (`angle`), là où `shape` et la zone d'ombre `shadow` se recouvrent. */
export function crossHatch(
  c: CanvasRenderingContext2D,
  shape: Point[],
  shadow: Point[],
  angle: number,
  spacing: number,
  color: string,
  lineWidth = 0.15,
) {
  c.save();
  traceClosedCurve(c, shape);
  c.clip();
  traceClosedCurve(c, shadow);
  c.clip();
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  c.strokeStyle = color;
  c.lineWidth = lineWidth;
  c.beginPath();
  for (let offset = -CROSS_HATCH_REACH; offset < CROSS_HATCH_REACH; offset += spacing) {
    c.moveTo(-dy * offset - dx * CROSS_HATCH_REACH, dx * offset - dy * CROSS_HATCH_REACH);
    c.lineTo(-dy * offset + dx * CROSS_HATCH_REACH, dx * offset + dy * CROSS_HATCH_REACH);
  }
  c.stroke();
  c.restore();
}

/** Contre-hachures sur le ventre d'un corps allongé. */
export function crossHatchBelly(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  const outline = bodyBand(curve, widthAt, -1, 1);
  crossHatch(c, outline, bodyBand(curve, widthAt, 0.5, 1.2), 0.7, 0.55, tones.deepShade, 0.14);
}

/** Œil gravé : orbite ombrée, globe, iris, pupille ronde ou en barre, et un point de lumière. */
export function drawDetailedEye(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  [x, y]: Point,
  radius: number,
  slitPupil: boolean,
) {
  fillDisc(c, x, y, radius * 1.55, tones.shade);
  fillDisc(c, x, y, radius, tones.engravedPaper);
  strokeCircle(c, x, y, radius, 0.28, tones.ink);
  strokeCircle(c, x, y, radius * 0.7, 0.12, tones.hatch);
  if (slitPupil) {
    c.fillStyle = tones.ink;
    c.beginPath();
    c.ellipse(x + radius * 0.1, y, radius * 0.65, radius * 0.3, 0, 0, Math.PI * 2);
    c.fill();
  } else fillDisc(c, x + radius * 0.2, y, radius * 0.5, tones.ink);
  fillDisc(c, x - radius * 0.15, y - radius * 0.3, radius * 0.2, tones.glint);
}

/** Rangées de petits traits couchés ajoutées sous les remous : la gravure détaillée a une seconde nappe. */
const EXTRA_WAKE_ROWS = 3;

/** Remous gravés sous la bête, avec une seconde nappe de traits fins. */
export function drawDetailedWater(c: CanvasRenderingContext2D, tones: DetailedTones, halfWidth: number) {
  drawSwirlingWater(c, tones, halfWidth, WATERLINE);
  for (let row = 0; row < EXTRA_WAKE_ROWS; row++)
    for (let x = -halfWidth * 0.9; x < halfWidth * 0.9; x += 5.5) {
      const left = x + row * 1.7,
        y = WATERLINE + 5.5 + row * 0.9;
      penLine(
        c,
        [
          [left, y],
          [left + 2, y - 0.3],
          [left + 4, y + 0.1],
        ],
        0.28,
        tones.hatch,
      );
    }
}

/** Gouttes d'eau qui retombent autour de (x, y), cerclées d'encre. */
export function drawDrops(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  [x, y]: Point,
  count: number,
  spread: number,
  seed: number,
) {
  const next = fixedSequence(seed);
  for (let drop = 0; drop < count; drop++) {
    const dropX = x + (next() - 0.5) * spread,
      dropY = y - next() * spread * 0.8,
      radius = 0.25 + next() * 0.3;
    fillDisc(c, dropX, dropY, radius, tones.engravedPaper);
    strokeCircle(c, dropX, dropY, radius, 0.15, tones.ink);
  }
}

/** Reflets mouillés en tirets, le long d'une courbe. */
export function drawWetGlints(c: CanvasRenderingContext2D, tones: DetailedTones, line: Point[]) {
  const glintEvery = 14,
    glintLength = 7;
  for (let i = 4; i < line.length - 8; i += glintEvery) flickLine(c, line.slice(i, i + glintLength), 0.45, tones.glint);
}

/** Contour d'un corps : fin sur le dos éclairé, épais au ventre dans l'ombre. */
export function drawBodyEdges(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  penLine(
    c,
    curve.map((_, i) => offsetPoint(curve, widthAt, i, -1)),
    0.5,
    tones.ink,
  );
  penLine(
    c,
    curve.map((_, i) => offsetPoint(curve, widthAt, i, 1)),
    0.95,
    tones.ink,
  );
}
