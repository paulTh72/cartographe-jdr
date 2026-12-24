/**
 * field-parcel-outline
 * Le contour d'une parcelle de champs : son tracé, le sens de ses sillons, et ses côtés pris un par un pour les
 * styles qui les dessinent à la main (clôture, haie…). Un côté partagé par deux parcelles n'est rendu qu'une fois.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { FieldParcel, ParcelCorner } from './field-parcel-shapes.js';
import type { FieldPoint } from './field-roads.js';

/** Préférence donnée à un bord de route pour orienter les sillons. */
const ROAD_PREFERENCE = 3;
/** Points calculés le long d'un côté : assez pour suivre un coin arrondi. */
const SIDE_POINTS = 9;
/** Précision avec laquelle deux côtés sont reconnus comme le même (en parts d'unité). */
const SIDE_KEY_PRECISION = 10;

/** Poids de l'écart vers la droite dans l'ombre d'un côté : la lumière vient d'en haut, un peu de la gauche. */
const RIGHT_SHADE = 0.45;

/** Un côté de parcelle, coins arrondis compris. */
export interface ParcelSide {
  points: Point[];
  length: number;
  /** En bas ou à droite d'une parcelle : du côté de l'ombre. */
  isShaded: boolean;
}

const middleOf = (from: FieldPoint, to: FieldPoint): FieldPoint => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });

/** Trace le contour d'une parcelle : anguleux, sauf aux coins isolés du bord de la zone cultivée. */
export function traceParcel(c: CanvasRenderingContext2D, corners: ParcelCorner[]) {
  const start = middleOf(corners[corners.length - 1], corners[0]);
  c.beginPath();
  c.moveTo(start.x, start.y);
  corners.forEach((corner, i) => {
    const middle = middleOf(corner, corners[(i + 1) % corners.length]);
    if (corner.isRounded) c.quadraticCurveTo(corner.x, corner.y, middle.x, middle.y);
    else {
      c.lineTo(corner.x, corner.y);
      c.lineTo(middle.x, middle.y);
    }
  });
  c.closePath();
}

/** Centre d'une parcelle. */
export function parcelCenter(corners: ParcelCorner[]): FieldPoint {
  return {
    x: corners.reduce((sum, corner) => sum + corner.x, 0) / corners.length,
    y: corners.reduce((sum, corner) => sum + corner.y, 0) / corners.length,
  };
}

/** Longueur du plus grand côté d'une parcelle. */
export function longestSide(corners: ParcelCorner[]): number {
  return Math.max(
    ...corners.map((corner, i) => {
      const next = corners[(i + 1) % corners.length];
      return Math.hypot(next.x - corner.x, next.y - corner.y);
    }),
  );
}

/** Direction des sillons : le long de la route si la parcelle en borde une, sinon du plus grand côté. */
export function furrowAngle(corners: ParcelCorner[]): number {
  let longest = 0,
    angle = 0;
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      roadPreference = corner.isOnRoad && next.isOnRoad ? ROAD_PREFERENCE : 1,
      length = Math.hypot(next.x - corner.x, next.y - corner.y) * roadPreference;
    if (length <= longest) return;
    longest = length;
    angle = Math.atan2(next.y - corner.y, next.x - corner.x);
  });
  return angle;
}

/** Point d'une courbe de Bézier à deux bouts et une poignée. */
function curvePoint(from: FieldPoint, handle: FieldPoint, to: FieldPoint, t: number): Point {
  const before = (1 - t) ** 2,
    around = 2 * t * (1 - t),
    after = t * t;
  return [before * from.x + around * handle.x + after * to.x, before * from.y + around * handle.y + after * to.y];
}

/** Le côté qui part du coin `i` est-il en bas ou à droite de la parcelle ? */
function isShadedSide(corners: ParcelCorner[], i: number): boolean {
  const center = parcelCenter(corners),
    middle = middleOf(corners[i], corners[(i + 1) % corners.length]);
  return (middle.x - center.x) * RIGHT_SHADE + (middle.y - center.y) > 0;
}

/** Le côté qui part du coin `i`, avec la moitié de ses coins arrondis. */
function followSide(corners: ParcelCorner[], i: number): ParcelSide {
  const count = corners.length,
    previous = corners[(i + count - 1) % count],
    start = corners[i],
    end = corners[(i + 1) % count],
    following = corners[(i + 2) % count],
    middle = middleOf(start, end),
    pointAt = (t: number): Point => {
      if (t < 0.5 && start.isRounded) return curvePoint(middleOf(previous, start), start, middle, 0.5 + t);
      if (t >= 0.5 && end.isRounded) return curvePoint(middle, end, middleOf(end, following), t - 0.5);
      return [start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t];
    };
  return {
    points: Array.from({ length: SIDE_POINTS }, (_, point) => pointAt(point / (SIDE_POINTS - 1))),
    length: Math.hypot(end.x - start.x, end.y - start.y),
    isShaded: isShadedSide(corners, i),
  };
}

/** Tous les côtés des parcelles ; un côté commun à deux voisines n'y est qu'une fois. */
export function listParcelSides(parcels: FieldParcel[]): ParcelSide[] {
  const sides = new Map<string, ParcelSide>(),
    keyOf = ({ x, y }: FieldPoint) => `${Math.round(x * SIDE_KEY_PRECISION)},${Math.round(y * SIDE_KEY_PRECISION)}`;
  for (const { corners } of parcels)
    corners.forEach((corner, i) => {
      const key = [keyOf(corner), keyOf(corners[(i + 1) % corners.length])].sort().join(' ');
      const known = sides.get(key);
      if (known) known.isShaded ||= isShadedSide(corners, i);
      else sides.set(key, followSide(corners, i));
    });
  return [...sides.values()];
}
