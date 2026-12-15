/**
 * ink-line-brush
 * Outils du trait noir franc de l'« encre de Chine », comme une gravure ou un tatouage : corps noir plein au
 * ventre blanc à plaques, écailles laissées en réserve, épines, nageoires blanches striées, traits de la mer.
 * Le dragon et les cinq autres bêtes de ce style s'en servent.
 */
import { Point, fillClosedCurve, smoothCurve, taperedStroke, thinLine } from '../../../sea-waves/wave-brush.js';
import { flickLine } from '../../engraving-brush.js';
import {
  WATERLINE,
  WidthAt,
  bodyBand,
  bodyOutline,
  drawInside,
  fillPolygon,
  offsetPoint,
  tangentAt,
} from '../style-brush.js';
import type { InkTones } from './ink-brush.js';

/** Une nageoire : fond clair, rayons fins qui partent de la base, contour noir. */
export function drawStripedFin(c: CanvasRenderingContext2D, ink: InkTones, base: Point, tips: Point[], rays: number) {
  const shape = smoothCurve([base, ...tips, base], 6);
  fillClosedCurve(c, shape, ink.paper);
  for (let ray = 0; ray <= rays; ray++) {
    const along = (ray / rays) * (tips.length - 1),
      index = Math.min(tips.length - 2, Math.floor(along)),
      part = along - index,
      [startX, startY] = tips[index],
      [endX, endY] = tips[index + 1],
      end: Point = [startX + (endX - startX) * part, startY + (endY - startY) * part];
    flickLine(c, [base, [(base[0] * 2 + end[0]) / 3 + 0.3, (base[1] * 2 + end[1]) / 3], end], 0.28, ink.black);
  }
  thinLine(c, shape, 0.4, ink.black, 1);
}

/** La mer : quelques longs traits fins couchés sous la bête, de plus en plus courts. */
export function drawSeaLines(c: CanvasRenderingContext2D, ink: InkTones, halfWidth = 42) {
  const lines = 4;
  for (let line = 0; line < lines; line++) {
    const reach = halfWidth * (0.9 - line * 0.15),
      y = WATERLINE + 1 + line * 1.3;
    flickLine(
      c,
      [
        [-reach, y],
        [0, y - 0.4],
        [reach, y + 0.2],
      ],
      0.4 - line * 0.06,
      ink.black,
    );
  }
}

/** Réglages d'un corps noir : où passe le ventre blanc, et s'il porte des écailles et des épines. */
export interface BlackBodyOptions {
  /** Bande du ventre en réserve, du dos (-1) au ventre (1) ; absente pour un corps tout noir. */
  belly?: [number, number];
  scales?: boolean;
  spines?: boolean;
}

/** Une plaque du ventre, une rangée d'écailles et une épine tous les tant de points du corps. */
const BELLY_PLATE_EVERY = 2;
const SCALE_ROW_EVERY = 3;
const SPINE_EVERY = 4;

/** Corps noir plein : ventre blanc à plaques, écailles en petits croissants blancs, épines noires. */
export function drawBlackBody(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  points: Point[],
  widthAt: WidthAt,
  options: BlackBodyOptions = {},
) {
  const curve = smoothCurve(points, 10);
  taperedStroke(c, points, widthAt, ink.black, 10);
  drawInside(
    c,
    bodyOutline(curve, (t) => widthAt(t) * 0.98),
    () => {
      if (options.belly) {
        const [from, to] = options.belly;
        fillClosedCurve(c, bodyBand(curve, widthAt, from, to), ink.paper);
        for (let i = 2; i < curve.length - 1; i += BELLY_PLATE_EVERY) {
          const plate = [
            offsetPoint(curve, widthAt, i, from),
            offsetPoint(curve, widthAt, i + 1, (from + to) / 2),
            offsetPoint(curve, widthAt, i, to),
          ];
          thinLine(c, plate, 0.22, ink.black, 3);
        }
      }
      if (options.scales) drawReservedScales(c, ink, curve, widthAt);
    },
  );
  if (options.spines) drawSpines(c, ink, curve, widthAt);
}

/** Écailles du dos : petits croissants blancs laissés en réserve dans le noir, deux rangées décalées. */
function drawReservedScales(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[], widthAt: WidthAt) {
  c.strokeStyle = ink.paper;
  c.lineWidth = 0.22;
  for (let i = 3; i < curve.length - 2; i += SCALE_ROW_EVERY) {
    const [dx, dy] = tangentAt(curve, i),
      radius = Math.max(0.35, widthAt(i / (curve.length - 1)) * 0.12);
    for (const fraction of [-0.65, -0.25]) {
      const [x, y] = offsetPoint(curve, widthAt, i + (fraction < -0.4 ? 0 : 1), fraction);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx));
      c.beginPath();
      c.arc(0, 0, radius, Math.PI * 0.55, Math.PI * 1.45);
      c.stroke();
      c.restore();
    }
  }
}

/** Épines noires couchées vers l'arrière, sur le dos. */
function drawSpines(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[], widthAt: WidthAt) {
  for (let i = 4; i < curve.length - 4; i += SPINE_EVERY) {
    const [x, y] = offsetPoint(curve, widthAt, i, -0.95),
      [dx, dy] = tangentAt(curve, i),
      height = widthAt(i / (curve.length - 1)) * 0.45;
    const spine: Point[] = [
      [x - dx * 0.6, y - dy * 0.6],
      [x - dx * 1.8 + dy * height, y - dy * 1.8 - dx * height],
      [x + dx * 0.6, y + dy * 0.6],
    ];
    fillPolygon(c, spine, ink.black);
  }
}
