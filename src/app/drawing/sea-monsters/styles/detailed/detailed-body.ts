/**
 * detailed-body
 * Les corps allongés du style « détaillé » : le corps écailleux du serpent (crête épineuse, écailles qui suivent
 * le corps, plaques du ventre, ombres en long et contre-hachures) et les bras de la pieuvre (ombre, peau grenue,
 * deux rangées de ventouses).
 */
import { Point, fillClosedCurve, smoothCurve, thinLine } from '../../../sea-waves/wave-brush.js';
import { penLine } from '../../engraving-brush.js';
import {
  WidthAt,
  bodyOutline,
  drawInside,
  fillDisc,
  fixedSequence,
  offsetLine,
  offsetPoint,
  tangentAt,
} from '../style-brush.js';
import { DetailedTones, crossHatchBelly, drawBodyEdges, drawWetGlints, resampleCurve } from './detailed-brush.js';

/** Pas entre deux points du corps repris à intervalle régulier. */
const BODY_STEP = 0.6;
const ARM_STEP = 0.5;
/** Écart entre deux rangées d'écailles, en part de la demi-largeur. */
const SCALE_ROW_SPACING = 0.24;
/** Lignes d'ombre en long au ventre, du bord vers le milieu. */
const BELLY_SHADE_LINES = [0.98, 0.88, 0.78, 0.66, 0.56];
const ARM_SHADE_LINES = [0.95, 0.82, 0.68, 0.54];

/** Corps écailleux : crête, fond, écailles, plaques du ventre, ombres, contre-hachures, contour et reflets. */
export function drawScaledBody(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  points: Point[],
  widthAt: WidthAt,
  crestAt?: (t: number) => number,
) {
  const curve = resampleCurve(smoothCurve(points, 8), BODY_STEP),
    outline = bodyOutline(curve, widthAt);
  if (crestAt) drawSpinyCrest(c, tones, curve, widthAt, crestAt);
  fillClosedCurve(c, outline, tones.engravedPaper);
  drawInside(c, outline, () => {
    drawBodyScales(c, tones, curve, widthAt);
    drawBellyPlates(c, tones, curve, widthAt);
    drawBellyShade(c, tones, curve, widthAt);
  });
  crossHatchBelly(c, tones, curve, widthAt);
  drawBodyEdges(c, tones, curve, widthAt);
  drawWetGlints(c, tones, offsetLine(curve, widthAt, -0.55));
}

/** Écailles : petits arcs ouverts vers la queue, en rangées décalées, avec un creux d'ombre côté ventre. */
function drawBodyScales(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  const count = curve.length;
  c.strokeStyle = tones.hatch;
  for (let i = 2; i < count - 1; i += 2) {
    const size = Math.max(0.45, widthAt(i / (count - 1)) * 0.13),
      [directionX, directionY] = tangentAt(curve, i),
      rowShift = (Math.floor(i / 2) % 2) * 0.5;
    for (let fraction = -0.95 + rowShift * SCALE_ROW_SPACING; fraction < 0.4; fraction += SCALE_ROW_SPACING) {
      const [x, y] = offsetPoint(curve, widthAt, i, fraction);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(directionY, directionX));
      c.lineWidth = 0.2;
      c.beginPath();
      c.arc(0, 0, size, Math.PI * 0.5, Math.PI * 1.5);
      c.stroke();
      if (fraction > -0.3) {
        c.lineWidth = 0.16;
        c.beginPath();
        c.arc(size * 0.25, 0, size * 0.55, Math.PI * 0.6, Math.PI * 1.1);
        c.stroke();
      }
      c.restore();
    }
  }
}

/** Plaques du ventre : une ligne en long, puis un trait un peu bombé en travers toutes les trois positions. */
function drawBellyPlates(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  thinLine(c, offsetLine(curve, widthAt, 0.45), 0.3, tones.ink, 2);
  for (let i = 1; i < curve.length; i += 3) {
    const inner = offsetPoint(curve, widthAt, i, 0.45),
      outer = offsetPoint(curve, widthAt, i, 1.05);
    thinLine(c, [inner, [(inner[0] + outer[0]) / 2 + 0.25, (inner[1] + outer[1]) / 2], outer], 0.22, tones.hatch, 3);
  }
}

/** Ombre au ventre : des lignes en long de plus en plus fines, puis de courts traits en travers. */
function drawBellyShade(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  BELLY_SHADE_LINES.forEach((fraction, line) =>
    thinLine(c, offsetLine(curve, widthAt, fraction), 0.34 - line * 0.05, tones.shade, 2),
  );
  for (let i = 0; i < curve.length; i++)
    thinLine(c, [offsetPoint(curve, widthAt, i, 0.7), offsetPoint(curve, widthAt, i, 1.05)], 0.12, tones.shade, 2);
}

/** Toutes les combien de positions une épine de la crête est plus longue. */
const CREST_SPIKE_EVERY = 6;

/** Crête du dos : membrane tendue sur des rayons épineux, bord en dents de scie. */
function drawSpinyCrest(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  curve: Point[],
  widthAt: WidthAt,
  crestAt: (t: number) => number,
) {
  const count = curve.length,
    base: Point[] = [],
    tips: Point[] = [];
  for (let i = 0; i < count; i++) {
    const height = crestAt(i / (count - 1)),
      spike = (i % CREST_SPIKE_EVERY) / CREST_SPIKE_EVERY;
    base.push(offsetPoint(curve, widthAt, i, -0.8));
    tips.push(offsetPoint(curve, (t) => widthAt(t) + 2 * height * (0.55 + 0.45 * spike), i, -1));
  }
  const membrane = [...base, ...tips.slice().reverse()];
  fillClosedCurve(c, membrane, tones.engravedPaper);
  drawInside(c, membrane, () => {
    for (let i = 0; i < count; i += 2) thinLine(c, [base[i], tips[i]], 0.14, tones.hatch, 2);
  });
  for (let i = CREST_SPIKE_EVERY - 1; i < count; i += CREST_SPIKE_EVERY)
    if (crestAt(i / (count - 1)) > 0) penLine(c, [base[i], tips[i]], 0.42, tones.ink);
  thinLine(
    c,
    tips.filter((_, i) => crestAt(i / (count - 1)) > 0),
    0.3,
    tones.ink,
    1,
  );
}

/** Bras de pieuvre gravé : ombre en long, peau grenue, contour, et deux rangées de ventouses dessous. */
export function drawDetailedArm(
  c: CanvasRenderingContext2D,
  tones: DetailedTones,
  points: Point[],
  widthAt: WidthAt,
  seed: number,
) {
  const curve = resampleCurve(smoothCurve(points, 8), ARM_STEP),
    outline = bodyOutline(curve, widthAt);
  fillClosedCurve(c, outline, tones.engravedPaper);
  drawInside(c, outline, () => {
    ARM_SHADE_LINES.forEach((fraction, line) =>
      thinLine(c, offsetLine(curve, widthAt, fraction), 0.32 - line * 0.06, tones.shade, 2),
    );
    for (let i = 0; i < curve.length; i += 2)
      thinLine(c, [offsetPoint(curve, widthAt, i, 0.6), offsetPoint(curve, widthAt, i, 1.05)], 0.12, tones.shade, 2);
    const next = fixedSequence(seed);
    for (let i = 0; i < curve.length; i += 2)
      if (next() < 0.6) {
        const [x, y] = offsetPoint(curve, widthAt, i, (next() - 0.7) * 1.2);
        fillDisc(c, x, y, 0.13, tones.hatch);
      }
  });
  drawBodyEdges(c, tones, curve, widthAt);
  drawSuckerRows(c, tones, curve, widthAt);
}

/** Ventouses du bras : deux rangées d'ellipses bordées, avec leur creux au milieu. */
function drawSuckerRows(c: CanvasRenderingContext2D, tones: DetailedTones, curve: Point[], widthAt: WidthAt) {
  const suckerEvery = 4;
  for (let i = 5; i < curve.length - 4; i += suckerEvery) {
    const width = widthAt(i / (curve.length - 1)),
      [directionX, directionY] = tangentAt(curve, i);
    for (const fraction of [1.12, 0.78]) {
      const [x, y] = offsetPoint(curve, widthAt, i + (fraction > 1 ? 0 : 2), fraction);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(directionY, directionX));
      c.fillStyle = tones.engravedPaper;
      c.strokeStyle = tones.ink;
      c.lineWidth = 0.22;
      c.beginPath();
      c.ellipse(0, 0, width * 0.17, width * 0.12, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.lineWidth = 0.12;
      c.beginPath();
      c.ellipse(0, 0, width * 0.07, width * 0.05, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }
}
