/**
 * field-hand
 * La main qui dessine les champs à l'encre : traits effilés, nombres fixes tirés de la position, rangs parallèles
 * coupés aux bords d'une parcelle. Les intérieurs sont peints d'abord, puis tous les côtés, pour qu'aucune
 * parcelle ne recouvre la clôture de sa voisine.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { createVariantRandom } from '../grass/grass-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type ParcelSide, listParcelSides, parcelCenter, traceParcel } from './field-parcel-outline.js';
import type { FieldParcel, ParcelCorner } from './field-parcel-shapes.js';

/** Décalage des tirages d'un morceau de parcelle, pour qu'il n'ait pas la culture du morceau voisin. */
export const PIECE_OFFSET = 37;
/** Points calculés entre deux points d'un trait : plus grand, plus lisse et plus lent. */
const CURVE_STEPS = 3;
/** Graines des tirages : l'intérieur d'une parcelle, et un côté. */
const INSIDE_SEED = 811;
const SIDE_SEED = 812;
const LARGEST_SEED = 2147483645;
/** Un rang plus court ne se dessine pas. */
const SHORTEST_ROW = 1.2;
/** Écart entre deux rangs : cette part de l'écart demandé, plus ou moins au hasard. */
const ROW_GAP_BASE = 0.85;
const ROW_GAP_SPREAD = 0.3;

/** Le contexte où dessiner, et la suite de nombres fixes de ce morceau de dessin. */
export interface FieldHand {
  context: CanvasRenderingContext2D;
  random: () => number;
}

/** Un rang de culture : `at(t, shift)` est le point à la distance `t`, écarté de `shift` sur le côté. */
export interface FieldRow {
  at: (t: number, shift?: number) => Point;
  start: number;
  end: number;
}

/** Valeur à une part donnée entre deux nombres. */
export const between = (from: number, to: number, share: number) => from + (to - from) * share;

/** Numéro de culture d'une parcelle ; si le tirage retombe sur celle de gauche, on en prend une autre. */
export function chooseCropIndex({ column, row, piece }: FieldParcel, count: number): number {
  const drawnAt = (x: number) => Math.floor(randomAt(x + piece * PIECE_OFFSET, row, 63) * count),
    drawn = drawnAt(column);
  return drawn === drawnAt(column - 1) ? (drawn + 2) % count : drawn;
}

/** Trait effilé ; `widthAt` donne sa largeur, de 0 au début à 1 à la fin. */
export function quillStroke(hand: FieldHand, points: Point[], widthAt: (t: number) => number, color: string) {
  taperedStroke(hand.context, points, widthAt, color, CURVE_STEPS);
}

/** Largeur d'un trait posé puis levé : ronde, plus épaisse avant le milieu. */
export const pressure = (t: number) => Math.max(0, Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.13))) ** 0.7;

/** `count` + 1 points le long d'une courbe, de `from` à `to`. */
export const curveAlong = (count: number, from: number, to: number, pointAt: (t: number) => Point): Point[] =>
  Array.from({ length: count + 1 }, (_, i) => pointAt(between(from, to, i / count)));

/** Point à une part donnée d'un côté. */
export function pointOnSide({ points }: ParcelSide, share: number): Point {
  const position = Math.max(0, Math.min(1, share)) * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(position)),
    [startX, startY] = points[i],
    [endX, endY] = points[i + 1];
  return [between(startX, endX, position - i), between(startY, endY, position - i)];
}

/** Le même côté, un peu tremblé ; ses bouts ne bougent pas. */
export function shakeSide({ points }: ParcelSide, random: () => number, amount: number): Point[] {
  return points.map(([x, y], i) =>
    i === 0 || i === points.length - 1 ? [x, y] : [x + (random() - 0.5) * amount, y + (random() - 0.5) * amount],
  );
}

/** Où la droite des rangs, à la distance `shift` du centre, croise les bords de la parcelle. */
function rowCrossings(corners: ParcelCorner[], toRow: (corner: ParcelCorner) => Point, shift: number): number[] {
  const crossings: number[] = [];
  corners.forEach((corner, i) => {
    const [startAlong, startAcross] = toRow(corner),
      [endAlong, endAcross] = toRow(corners[(i + 1) % corners.length]);
    if (startAcross < shift !== endAcross < shift)
      crossings.push(between(startAlong, endAlong, (shift - startAcross) / (endAcross - startAcross)));
  });
  return crossings;
}

/** Les rangs parallèles d'une parcelle, à `inset` de ses bords. */
export function listRows(
  corners: ParcelCorner[],
  angle: number,
  gap: number,
  inset: number,
  random: () => number,
): FieldRow[] {
  const center = parcelCenter(corners),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    toRow = ({ x, y }: ParcelCorner): Point => [
      (x - center.x) * alongX + (y - center.y) * alongY,
      (y - center.y) * alongX - (x - center.x) * alongY,
    ],
    across = corners.map((corner) => toRow(corner)[1]),
    last = Math.max(...across) - inset,
    rows: FieldRow[] = [];
  for (
    let rowShift = Math.min(...across) + inset + (random() * gap) / 2;
    rowShift < last;
    rowShift += gap * (ROW_GAP_BASE + random() * ROW_GAP_SPREAD)
  ) {
    const crossings = rowCrossings(corners, toRow, rowShift),
      start = Math.min(...crossings) + inset,
      end = Math.max(...crossings) - inset,
      shiftOfRow = rowShift;
    if (!(end - start >= SHORTEST_ROW)) continue;
    const at = (t: number, shift = 0): Point => [
      center.x + alongX * t - alongY * (shiftOfRow + shift),
      center.y + alongY * t + alongX * (shiftOfRow + shift),
    ];
    rows.push({ at, start, end });
  }
  return rows;
}

const seedAt = (x: number, y: number, seed: number) => 1 + Math.floor(randomAt(x, y, seed) * LARGEST_SEED);

/** Peint l'intérieur de chaque parcelle, sans déborder, puis tous les côtés par-dessus. */
export function drawByHand(
  c: CanvasRenderingContext2D,
  parcels: FieldParcel[],
  paintInside: (hand: FieldHand, parcel: FieldParcel) => void,
  paintSide: (hand: FieldHand, side: ParcelSide) => void,
) {
  for (const parcel of parcels) {
    c.save();
    traceParcel(c, parcel.corners);
    c.clip();
    const seed = seedAt(parcel.column + parcel.piece * PIECE_OFFSET, parcel.row, INSIDE_SEED);
    paintInside({ context: c, random: createVariantRandom(seed) }, parcel);
    c.restore();
  }
  for (const side of listParcelSides(parcels)) {
    const [x, y] = pointOnSide(side, 0.5);
    paintSide({ context: c, random: createVariantRandom(seedAt(x * 10, y * 10, SIDE_SEED)) }, side);
  }
}
