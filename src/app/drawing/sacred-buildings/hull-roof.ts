/**
 * hull-roof
 * Une coque de navire retournée en guise de toit : des bordages qui suivent la coque, et la quille au faîte.
 */
import { type Point, shiftTone } from '../city-houses/house-pen.js';
import { hullLine, hullOutline } from './sacred-outlines.js';
import type { HullRoofPart } from './sacred-parts.js';
import type { SacredPen } from './sacred-pen.js';

/** Bordages de chaque côté de la quille. */
const STRAKES = 5;
/** La quille dépasse de la coque à chaque bout. */
const KEEL_OVERHANG = 0.8;

/** Dessine la coque, bordage par bordage, du plat-bord vers la quille. */
export function drawHullRoof(pen: SacredPen, part: HullRoofPart) {
  const outline = hullOutline(part);
  pen.inside(outline, () => {
    pen.fill(outline, part.color);
    for (let strake = STRAKES; strake > 0; strake--) for (const side of [-1, 1]) drawStrake(pen, part, strake, side);
  });
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length];
    pen.stroke(
      from,
      to,
      pen.look.outlineWidth * (0.7 + 0.6 * pen.shadowOf(0, from[1] - part.y)),
      pen.ink(),
      0.01,
      0.95,
    );
  });
  drawKeel(pen, part);
}

/** Un bordage : son ton, l'ombre de sa pente, ses joints et son veinage. */
function drawStrake(pen: SacredPen, part: HullRoofPart, strake: number, side: number) {
  const lower = hullLine(part, strake / STRAKES, side),
    upper = hullLine(part, (strake - 1) / STRAKES, side),
    surface = [...lower, ...[...upper].reverse()],
    steepness = 0.5 + (0.7 * strake) / STRAKES;
  pen.fill(surface, shiftTone(part.color, pen.random(-0.1, 0.14)));
  pen.fill(surface, pen.shade(pen.look.shadeAlpha * pen.shadowOf(0, side) * steepness));
  for (let i = 0; i < lower.length - 1; i++) {
    const middleY = (lower[i][1] + upper[i][1]) / 2,
      grain: Point = [lower[i][0], middleY];
    pen.stroke(upper[i], upper[i + 1], pen.look.detailWidth * 1.5, pen.ink(0.85), 0.01, 0.9);
    if (pen.chance(0.1)) pen.detail(lower[i], upper[i], 1.2, 0.8);
    if (pen.chance(0.25)) pen.detail(grain, [grain[0] + pen.random(1, 2.4), middleY], 0.6, 0.55, 0.08);
  }
}

/** La quille, d'un bout à l'autre du faîte. */
function drawKeel(pen: SacredPen, { x, y, width, color }: HullRoofPart) {
  const left = x - width / 2,
    right = x + width / 2;
  pen.stroke([left - KEEL_OVERHANG, y], [right + KEEL_OVERHANG, y], 1.7, pen.ink(), 0.002, 0.9);
  pen.stroke([left - 0.5, y], [right + 0.5, y], 1, shiftTone(color, 0.3), 0.002, 0.9);
  for (let jointX = left + 3; jointX < right - 1; jointX += pen.random(3, 5))
    pen.stroke([jointX, y - 0.5], [jointX, y + 0.5], 0.2, pen.ink(0.8));
}
