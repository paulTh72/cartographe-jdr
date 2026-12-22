/**
 * naive-rendering
 * Style naïf, comme les premiers monstres marins : aplats clairs, contour épais et régulier, grandes écailles, quelques
 * hachures à l'ombre et de gros yeux ronds.
 */
import { drawFur, drawHatches, drawScales } from '../engraving/skin-textures.js';
import type { BeastRendering } from './beast-rendering.js';
import { strokeEvenOutline, tubesOf } from './rendering-brush.js';

/** Contour : part de la largeur détaillée, et largeur ajoutée. */
const OUTLINE = { scale: 1.6, extra: 0.75 };
/** Hachures droites et régulières, seulement du côté de l'ombre. */
const SHADE_HATCH = { angle: 0.1, spacing: 1.35, width: 0.34, startDarkness: 0.42, isRegular: true };
/** Écailles plus grandes que sur le dessin détaillé. */
const SCALE_LOOK = { sizeScale: 1.75, lineWidth: 0.34 };
/** Poils rares et longs. */
const SPARSE_FUR = { lengthScale: 1.35, spacing: 1.75 };
/** Gros yeux : taille par rapport à l'œil détaillé. */
const EYE_SCALE = 1.75;
/** Vagues de terre sous la bête : écart et nombre de rangs. */
const GROUND = { rowGap: 1.5, rows: 3, strokeLength: 6 };

/** Le style naïf. */
export const NAIVE_RENDERING: BeastRendering = {
  hasSmoothEdges: true,
  lineScale: 1.25,
  toothScale: 1.1,
  strokeOutline(pen, volume, width) {
    strokeEvenOutline(pen, volume, width * OUTLINE.scale + OUTLINE.extra, pen.tones.ink);
  },
  dressSkin(pen, relief, volumes, { furLength }) {
    drawHatches(pen, relief, SHADE_HATCH);
    if (furLength)
      drawFur(pen, relief, volumes, { length: furLength * SPARSE_FUR.lengthScale, spacing: SPARSE_FUR.spacing });
    for (const { body, rank } of tubesOf(volumes))
      if (body.scales) drawScales(pen, relief, body, rank, { ...SCALE_LOOK, color: pen.tones.ink });
  },
  drawEye(pen, x, y, radius) {
    const size = radius * EYE_SCALE;
    pen.dot(x, y, size + 0.5);
    pen.dot(x, y, size, pen.tones.tooth);
    pen.dot(x + size * 0.25, y + size * 0.1, size * 0.48);
    pen.dot(x + size * 0.08, y - size * 0.1, size * 0.16, pen.tones.tooth);
  },
  drawGround(pen, fromX, toX, y) {
    for (let row = 0; row < GROUND.rows; row++) {
      const inset = row * GROUND.strokeLength * 0.9,
        shift = row % 2 ? GROUND.strokeLength / 2 : 0,
        strokeY = y + 0.6 + row * GROUND.rowGap;
      for (let x = fromX + inset + shift; x < toX - inset; x += GROUND.strokeLength)
        pen.line(
          [
            [x, strokeY],
            [x + GROUND.strokeLength * 0.42, strokeY + 0.7],
            [x + GROUND.strokeLength * 0.85, strokeY],
          ],
          0.42,
          pen.tones.ink,
        );
    }
  },
};
