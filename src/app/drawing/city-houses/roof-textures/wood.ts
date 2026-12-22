/**
 * wood
 * Toits de bois : bardeaux fendus à la hache (DnD encre) et longues planches clouées (pirate).
 */
import { type HousePen, shiftTone } from '../house-pen.js';
import type { DrawRoofTexture, RoofArea } from './roof-area.js';

/** Hauteur visible d'un bardeau, et ses largeurs. */
const SHINGLE_HEIGHT = 1.9;
const SHINGLE_WIDTH = [0.9, 1.9];
/** Largeur d'une planche. */
const PLANK_WIDTH = [1.2, 2.1];
const NAIL_RADIUS = 0.11;

export const drawShingles: DrawRoofTexture = (pen, { startU, endU, depth, tone }) => {
  for (let v = 0; v < depth; v += SHINGLE_HEIGHT)
    for (let u = startU - pen.random(0, 1); u < endU; ) {
      const width = pen.random(SHINGLE_WIDTH[0], SHINGLE_WIDTH[1]),
        bottom = v + SHINGLE_HEIGHT + pen.random(-0.35, 0.3),
        draw = pen.random();
      pen.fill(
        [
          [u, v],
          [u + width, v],
          [u + width, bottom],
          [u, bottom],
        ],
        shiftTone(tone, draw < 0.3 ? -0.15 : draw < 0.55 ? 0.2 : 0),
      );
      pen.detail([u, bottom], [u + width, bottom + pen.random(-0.12, 0.12)], 1.2, 0.85, 0.05);
      if (pen.chance(0.7)) pen.detail([u, v], [u, bottom], 1, 0.7, 0.04);
      if (pen.chance(0.25))
        pen.detail([u + width * 0.5, v + 0.4], [u + width * 0.55, v + SHINGLE_HEIGHT * 0.8], 0.6, 0.55);
      u += width;
    }
};

export const drawPlanks: DrawRoofTexture = (pen, area) => {
  for (let u = area.startU; u < area.endU; ) {
    const width = pen.random(PLANK_WIDTH[0], PLANK_WIDTH[1]);
    drawPlank(pen, area, u, width);
    u += width;
  }
};

/** Une planche du faîte à la gouttière : souvent en deux morceaux cloués, avec ses veines. */
function drawPlank(pen: HousePen, { depth, tone }: RoofArea, u: number, width: number) {
  const draw = pen.random(),
    joint = depth * pen.random(0.3, 0.75);
  pen.fill(
    [
      [u, 0],
      [u + width, 0],
      [u + width, depth + 1],
      [u, depth + 1],
    ],
    shiftTone(tone, draw < 0.35 ? -0.15 : draw < 0.65 ? 0.18 : 0),
  );
  pen.detail([u, 0], [u + pen.random(-0.1, 0.1), depth], 1.35, 0.85, 0.01);
  if (pen.chance(0.6)) {
    pen.detail([u, joint], [u + width, joint], 1.1, 0.8, 0.03);
    for (const side of [0.3, 0.7]) pen.disc(u + width * side, joint - 0.35, NAIL_RADIUS, pen.ink(0.8), 6);
  }
  for (let vein = 0; vein < 2; vein++) {
    if (!pen.chance(0.55)) continue;
    const v = pen.random(0.4, depth * 0.7);
    pen.detail([u + width * pen.random(0.25, 0.75), v], [u + width * 0.5, v + pen.random(0.8, 2.2)], 0.6, 0.55, 0.12);
  }
}
