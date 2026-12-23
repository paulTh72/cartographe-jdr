/**
 * party-shapes
 * Formes arrondies du pion du groupe : pièce lissée au contour effilé, membre qui s'affine, socle de figurine.
 */
import { TAU } from '../../../core/constants.js';
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import type { FaceLook, SettlementPen } from '../../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../../settlements/tools/shapes.js';
import { interpolate, type Point, type PointList, readPoints } from '../../ships/ship-surfaces.js';

/** Aplatissement et épaisseur du socle. */
const BASE_TILT = 0.3;
const BASE_THICKNESS = 3.4;

/** Pièce fermée et lissée, peinte puis cernée. */
export function drawRounded(pen: SettlementPen, points: PointList, color: string, width = 0.95, look: FaceLook = {}) {
  const corners = readPoints(points),
    outline = smoothCurve([...corners, corners[0]], 5);
  pen.face(outline, color, { shade: 0.6, ...look });
  pen.line(outline, width, 1, 1);
}

/** Jambe ou bras : une bande qui s'affine le long d'une courbe. */
export function drawLimb(
  pen: SettlementPen,
  points: PointList,
  [startWidth, endWidth]: [number, number],
  color: string,
  look: FaceLook = {},
) {
  const curve = smoothCurve(readPoints(points), 4),
    left: Point[] = [],
    right: Point[] = [];
  curve.forEach(([x, y], i) => {
    const before = curve[Math.max(0, i - 1)],
      after = curve[Math.min(curve.length - 1, i + 1)],
      length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1,
      half = interpolate(startWidth, endWidth, i / (curve.length - 1)) / 2,
      acrossX = (-(after[1] - before[1]) / length) * half,
      acrossY = ((after[0] - before[0]) / length) * half;
    left.push([x + acrossX, y + acrossY]);
    right.unshift([x - acrossX, y - acrossY]);
  });
  const outline = [...left, ...right];
  pen.face(outline, color, { shade: 0.5, ...look });
  pen.line([...outline, outline[0]], 0.85, 1, 1);
}

/** Socle rond d'une figurine, au liseré de la couleur du groupe : il dit que c'est un pion, pas un décor. */
export function drawTokenBase(pen: SettlementPen, radius: number, baseColor: string, clothColor: string) {
  const tilt = radius * BASE_TILT,
    rim = ellipseArc([0, 0], [radius, tilt], 0, Math.PI, 33),
    under = ellipseArc([0, BASE_THICKNESS], [radius, tilt], Math.PI, 0, 33),
    top = ellipseArc([0, 0], [radius, tilt], 0, TAU, 65),
    border = ellipseArc([0, 0], [radius * 0.87, tilt * 0.84], 0, TAU, 65);
  const side = [...rim, ...under];
  pen.face(side, clothColor, { dark: 0.2, shade: 0.7 });
  // petites entailles irrégulières sur la tranche
  for (const share of [0.12, 0.2, 0.33, 0.5, 0.62, 0.78, 0.88]) {
    const [x, y] = rim[Math.round(share * 32)];
    pen.segment([x, y + 0.8], [x - 0.15, y + BASE_THICKNESS - 0.7], 0.4, 0.6);
  }
  pen.line([...side, side[0]], 1.1, 1, 1);
  pen.face(top, baseColor, { shade: 0.35 });
  pen.line(top, 0.8, 1, 1);
  pen.line(border, 0.45, 0.6, 1);
}
