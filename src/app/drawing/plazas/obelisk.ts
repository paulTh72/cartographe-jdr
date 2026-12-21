/**
 * obelisk
 * L'obélisque : trois marches carrées, un socle, une aiguille de pierre à pointe dorée et sa longue ombre.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, shadeColor, vividOrPlain } from './plaza-colors.js';
import { pointBetween, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Côté des trois marches, de la plus grande à la plus haute. */
const STEP_SIZES = [25, 19.5, 14];
/** Largeur visible d'une marche, et longueur moyenne d'une de ses dalles. */
const STEP_DEPTH = 2.5;
const SLAB_LENGTH = 4.2;
/** Côté de l'aiguille au pied, et position de sa pointe (décalée vers la lumière). */
const SHAFT_SIZE = 8.4;
const TIP: Point = [-0.7, -0.7];
/** Lignes de signes gravés sur les deux faces à l'ombre. */
const ENGRAVED_ROWS = 5;

/** Obélisque sur trois marches, avec sa longue ombre. */
export function drawObelisk(pen: PlazaPen) {
  const { stone, groundShadow, ink } = pen.tones,
    shaft = rectangleAt(0, 0, SHAFT_SIZE, SHAFT_SIZE);
  STEP_SIZES.forEach((size, i) => drawStep(pen, size, i === 1 ? stone[0] : stone[1]));
  pen.fillPolygon(
    [
      [-3.6, 3.6],
      [3.6, -3.6],
      [22, 17],
      [23.5, 20],
      [20, 19.5],
    ],
    groundShadow,
  );
  pen.block(rectangleAt(0, 0, 10.6, 10.6), stone, 0.45);
  const faceColors = [
    shadeColor(stone[0], 0.12),
    blendColors(stone[1], stone[2], 0.35),
    blendColors(stone[1], stone[2], 0.6),
    stone[0],
  ];
  faceColors.forEach((color, i) => pen.fillPolygon([shaft[i], shaft[(i + 1) % 4], TIP], color));
  pen.outline(shaft, 0.55);
  for (const corner of shaft) pen.line(corner, TIP, 0.42, ink);
  drawEngravings(pen);
  pen.fillDisc(TIP[0], TIP[1], 0.75, vividOrPlain(pen.tones, '#e2b84e', stone[0]));
  pen.ring(TIP[0], TIP[1], 0.75, 0.25);
}

/** Une marche carrée et les joints de ses dalles. */
function drawStep(pen: PlazaPen, size: number, color: string) {
  const { stone, hatch } = pen.tones,
    count = Math.round(size / SLAB_LENGTH),
    edge = size / 2;
  pen.block(rectangleAt(0, 0, size, size), [stone[0], color, stone[2]], 0.5, 1.5, 0.3);
  for (let i = 1; i < count; i++)
    for (let side = 0; side < 4; side++) {
      const along = -edge + (i * size) / count + pen.jitter();
      pen.context.save();
      pen.context.rotate((side * Math.PI) / 2);
      pen.line([along, -edge], [along, -edge + STEP_DEPTH], 0.26, hatch);
      pen.context.restore();
    }
}

/** Signes gravés sur les faces de droite et du bas, plus courts vers la pointe. */
function drawEngravings(pen: PlazaPen) {
  for (let i = 0; i < ENGRAVED_ROWS; i++) {
    const share = 0.15 + i * 0.13,
      shrunk = (x: number, y: number) => pointBetween([x, y], [0, 0], share),
      [rightX, rightTop] = shrunk(4, -2.6),
      rightBottom = shrunk(0, 2.4)[1],
      [bottomLeft, bottomY] = shrunk(-2.6, 4),
      bottomRight = shrunk(2.3, 0)[0];
    pen.line([rightX - 0.5, rightTop], [rightX - 0.6, rightBottom + 0.3], 0.24, pen.tones.hatch);
    pen.line([bottomLeft, bottomY - 0.6], [bottomRight, bottomY - 0.5], 0.24, pen.tones.hatch);
  }
}
