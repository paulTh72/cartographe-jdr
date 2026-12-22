/**
 * bronze
 * Le bronze des statues : volumes au trait plus fin que celui des bâtiments (une statue est toute petite), membres,
 * lames dorées et boules.
 */
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { drawVolume, strokeCurve, type VolumeOptions } from '../shape-tools.js';

/** Au-delà de cette épaisseur, le contour du style boucherait les détails : on l'affine davantage. */
const THICK_OUTLINE = 0.7;
const THICK_SHARE = 0.56;
const THIN_SHARE = 0.72;
/** Part de l'épaisseur d'une patte ou d'un bras qui reste sans encre. */
const LIMB_CORE = 0.62;

/** Une pièce de la statue, au contour affiné. */
export function drawBronze(pen: SacredPen, points: Point[], color: string, options: VolumeOptions = {}) {
  const share = pen.look.outlineWidth > THICK_OUTLINE ? THICK_SHARE : THIN_SHARE;
  drawVolume(pen, points, color, { ...options, outline: (options.outline ?? 0.6) * share });
}

/** Une patte repliée, cernée d'encre, et son sabot. */
export function drawLeg(pen: SacredPen, joints: Point[], width: number, color: string) {
  strokeCurve(pen, joints, width);
  strokeCurve(pen, joints, width * LIMB_CORE, color);
  pen.disc(...joints[joints.length - 1], 0.44, pen.ink(), 12);
}

/** Une boule dorée et son reflet. */
export function drawGoldBall(pen: SacredPen, x: number, y: number, radius: number) {
  const { gold } = pen.accents,
    [lightX, lightY] = pen.light,
    ball = roundPoints(x, y, radius, 16);
  pen.castShadow(ball, 0.6);
  pen.fill(ball, gold);
  pen.disc(x + lightX * radius * 0.36, y + lightY * radius * 0.36, radius * 0.34, shiftTone(gold, 0.7), 8);
  pen.outline(ball, 0.36);
}

/** Des plis d'étoffe, chacun d'un point à l'autre. */
export function drawFolds(pen: SacredPen, folds: [from: Point, to: Point][], width = 0.2) {
  for (const [from, to] of folds) pen.stroke(from, to, width, pen.ink(0.75), 0.06);
}
