/**
 * shape-tools
 * Les formes souples de ce dossier : courbes lisses, tubes, traits courbes d'une seule pièce, volumes modelés et barres.
 */
import { type HousePen, type Point, shiftTone } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';

/** Un point d'un tube : sa place, puis sa demi-largeur. */
export type TubePoint = [x: number, y: number, halfWidth: number];

/** Points ajoutés entre deux points d'un trait courbe. */
const CURVE_STEPS = 5;
/** Largeur du bout d'un trait courbe, en part de son milieu. */
const CURVE_END = 0.3;
/** Encre qui dépasse de chaque côté d'une barre. */
const BEAM_EDGE = 0.18;

/** Coordonnée d'une courbe de Catmull-Rom entre `from` et `to`. */
const curveValue = (before: number, from: number, to: number, after: number, share: number): number =>
  0.5 *
  (2 * from +
    (to - before) * share +
    (2 * before - 5 * from + 4 * to - after) * share ** 2 +
    (3 * from - before - 3 * to + after) * share ** 3);

/** Contour fermé et lisse qui passe par tous les points. */
export function smoothClosed(points: Point[], steps = 5): Point[] {
  const count = points.length;
  return points.flatMap((from, i) => {
    const before = points[(i + count - 1) % count],
      to = points[(i + 1) % count],
      after = points[(i + 2) % count];
    return Array.from({ length: steps }, (_, step): Point => {
      const share = step / steps;
      return [
        curveValue(before[0], from[0], to[0], after[0], share),
        curveValue(before[1], from[1], to[1], after[1], share),
      ];
    });
  });
}

/** Ligne ouverte et lisse ; la largeur du tube suit la même courbe que ses points. */
export function smoothSpine(points: TubePoint[], steps = 6): TubePoint[] {
  const last = points.length - 1,
    spine: TubePoint[] = [];
  for (let i = 0; i < last; i++) {
    const [before, from, to, after] = [
      points[Math.max(0, i - 1)],
      points[i],
      points[i + 1],
      points[Math.min(last, i + 2)],
    ];
    for (let step = 0; step < steps; step++) {
      const at = (axis: number) => curveValue(before[axis], from[axis], to[axis], after[axis], step / steps);
      spine.push([at(0), at(1), at(2)]);
    }
  }
  return [...spine, points[last]];
}

/** Contour d'un tube, d'après sa ligne du milieu. */
function outlineOfSpine(spine: TubePoint[]): Point[] {
  const there: Point[] = [],
    back: Point[] = [];
  spine.forEach(([x, y, halfWidth], i) => {
    const before = spine[Math.max(0, i - 1)],
      after = spine[Math.min(spine.length - 1, i + 1)],
      dx = after[0] - before[0],
      dy = after[1] - before[1],
      reach = halfWidth / (Math.hypot(dx, dy) || 1);
    there.push([x - dy * reach, y + dx * reach]);
    back.push([x + dy * reach, y - dx * reach]);
  });
  return [...there, ...back.reverse()];
}

/** Contour d'un tube souple qui passe par tous les points. */
export const tubeOutline = (points: TubePoint[]): Point[] => outlineOfSpine(smoothSpine(points));

/** Ferme une moitié de contour avec son reflet de l'autre côté de l'axe x = 0. */
export const mirrored = (half: Point[]): Point[] => [
  ...half,
  ...half
    .filter(([x]) => x !== 0)
    .reverse()
    .map(([x, y]): Point => [-x, y]),
];

/** Trait courbe d'une seule pièce, effilé aux deux bouts. */
export function strokeCurve(pen: HousePen, points: Point[], width: number, color = pen.ink()) {
  const spine = smoothSpine(
      points.map(([x, y]) => [x, y, 0]),
      CURVE_STEPS,
    ),
    last = spine.length - 1,
    tapered = spine.map(([x, y], i): TubePoint => {
      const bulge = Math.sqrt((4 * i * (last - i)) / last ** 2);
      return [x, y, (width / 2) * (CURVE_END + (1 - CURVE_END) * bulge)];
    });
  pen.fill(outlineOfSpine(tapered), color);
}

/** Arc de cercle à main levée, effilé aux deux bouts. */
export function strokeArc(
  pen: HousePen,
  x: number,
  y: number,
  radius: number,
  startAngle: number,
  sweep: number,
  width: number,
  color = pen.ink(),
) {
  const points = [0, 0.33, 0.66, 1].map((share): Point => {
    const angle = startAngle + sweep * share;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  strokeCurve(pen, points, width, color);
}

/** Barre cernée d'encre, bouts compris. */
export function drawBeam(pen: HousePen, from: Point, to: Point, width: number, color = shiftTone(pen.look.wood, 0.25)) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1,
    edgeX = ((to[0] - from[0]) / length) * BEAM_EDGE,
    edgeY = ((to[1] - from[1]) / length) * BEAM_EDGE;
  pen.stroke(
    [from[0] - edgeX, from[1] - edgeY],
    [to[0] + edgeX, to[1] + edgeY],
    width + 2 * BEAM_EDGE,
    pen.ink(),
    0,
    0.98,
  );
  pen.stroke(from, to, width, color, 0, 0.95);
}

/** Réglages d'un volume : contour (en part de celui du style), ombre portée, force du modelé, détails intérieurs. */
export interface VolumeOptions {
  outline?: number;
  rise?: number;
  shading?: number;
  details?: () => void;
}

/** Une forme pleine et modelée : ombre portée, fond, détails, ombre douce, contour. */
export function drawVolume(
  pen: SacredPen,
  points: Point[],
  color: string,
  { outline = 0.6, rise = 0.5, shading = 1, details }: VolumeOptions = {},
) {
  if (rise) pen.castShadow(points, rise);
  pen.fill(points, color);
  if (details) pen.inside(points, details);
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y),
    [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  pen.shadeAcross(points, (left + right) / 2, (top + bottom) / 2, right - left, bottom - top, shading);
  pen.outline(points, pen.look.outlineWidth * outline);
}

/** Disque cerné d'encre. */
export function drawRimmedDisc(pen: HousePen, x: number, y: number, radius: number, rim: number, color: string) {
  pen.disc(x, y, radius + rim, pen.ink(), 14);
  pen.disc(x, y, radius, color, 12);
}
