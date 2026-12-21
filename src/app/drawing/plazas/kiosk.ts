/**
 * kiosk
 * Le kiosque à musique : deux marches et un toit à huit pans porté par des colonnes, coiffé d'une boule.
 */
import { TAU } from '../../core/constants.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { blendColors, fadeColor, goldTones, vividOrPlain } from './plaza-colors.js';
import { pointBetween, polygonShape, regularPolygon } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

const SIDES = 8;
/** Le premier coin est tourné d'un demi-côté : un côté du kiosque est face au bas de la carte. */
const FIRST_CORNER_ANGLE = TAU / SIDES / 2;
/** Sommet du toit, décalé vers la lumière. */
const ROOF_TOP: Point = [-0.5, -0.5];
/** Rangs d'ardoises par pan, et part de ceux qui sont dessinés (les autres sont laissés à l'œil). */
const SLATE_ROWS = 6;
const DRAWN_ROW_SHARE = 0.85;

const octagon = (radius: number, x = 0, y = 0) => regularPolygon(x, y, radius, SIDES, FIRST_CORNER_ANGLE);

/** Kiosque à huit pans, colonnes et marches. */
export function drawKiosk(pen: PlazaPen) {
  const { stone, tile, ink } = pen.tones,
    roof: MaterialTones = vividOrPlain(pen.tones, ['#9db4bb', '#6f8d98', '#48616b'], tile),
    corners = octagon(14),
    [topX, topY] = ROOF_TOP;
  pen.block(octagon(19), stone, 0.5, 1.8);
  pen.block(octagon(16.6), [stone[0], stone[0], stone[2]], 0.4, 0, 0.25);
  for (const [x, y] of octagon(14.6)) pen.drum(x, y, 1.2, stone, 0.4, 0.8);
  pen.castShadow(polygonShape(corners), 3.6);
  corners.forEach((corner, i) => drawRoofSide(pen, corner, corners[(i + 1) % SIDES], i, roof));
  for (const corner of corners) pen.line(ROOF_TOP, corner, 0.5, ink, 0.02);
  pen.outline(corners, 0.7);
  pen.block(octagon(3.4, topX, topY), [roof[0], roof[0], roof[2]], 0.4);
  pen.drum(topX, topY, 1.1, goldTones(pen.tones), 0.4, 0.8);
}

/** Un pan du toit, plus foncé quand il tourne le dos à la lumière, et ses rangs d'ardoises. */
function drawRoofSide(pen: PlazaPen, from: Point, to: Point, side: number, roof: MaterialTones) {
  const shadow = Math.cos(((side + 1) * TAU) / SIDES - Math.PI / 4),
    color = shadow > 0 ? blendColors(roof[1], roof[2], shadow * 0.38) : blendColors(roof[1], roof[0], -shadow * 0.45);
  pen.fillPolygon([from, to, ROOF_TOP], color);
  for (let row = 1; row < SLATE_ROWS; row++) {
    if (pen.random() >= DRAWN_ROW_SHARE) continue;
    const start = pointBetween(ROOF_TOP, from, row / SLATE_ROWS),
      end = pointBetween(ROOF_TOP, to, row / SLATE_ROWS),
      [middleX, middleY] = pointBetween(start, end, 0.5);
    pen.curve([start, [middleX * 1.02, middleY * 1.02], end], 0.32, fadeColor(roof[2], 0.95), 0.15);
  }
}
