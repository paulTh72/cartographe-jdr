/**
 * slates
 * Toit d'ardoises : plaques fines en rangs serrés, soulignés d'un trait coupé. Pour les églises et les temples.
 */
import type { DrawRoofTexture } from './roof-area.js';
import { boxPoints, shiftTone } from '../house-pen.js';

/** Hauteur visible d'un rang d'ardoises. */
const ROW_HEIGHT = 1.5;

export const drawSlates: DrawRoofTexture = (pen, { startU, endU, depth, tone }) => {
  for (let v = 0; v < depth; v += ROW_HEIGHT) {
    for (let u = startU - pen.random(0, 1.5); u < endU; ) {
      const width = pen.random(1.3, 2.2),
        draw = pen.random();
      if (draw < 0.45)
        pen.fill(
          boxPoints(u + width / 2, v + ROW_HEIGHT / 2, width, ROW_HEIGHT),
          shiftTone(tone, draw < 0.24 ? -0.13 : 0.17),
        );
      if (pen.chance(0.6)) pen.detail([u, v + 0.1], [u, v + ROW_HEIGHT * pen.random(0.7, 1)], 1, 0.6, 0.05);
      u += width;
    }
    // le trait du rang s'interrompt par endroits
    for (let u = startU; u < endU; ) {
      const length = pen.random(2.5, 6),
        bottom = v + ROW_HEIGHT;
      if (pen.chance(0.86))
        pen.detail([u, bottom], [Math.min(endU, u + length), bottom + pen.random(-0.1, 0.1)], 1.15, 0.75);
      u += length;
    }
  }
};
