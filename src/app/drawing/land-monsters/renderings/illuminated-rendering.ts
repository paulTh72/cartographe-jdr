/**
 * illuminated-rendering
 * Style bestiaire enluminé : couleurs vives en aplats, contour épais, motifs réguliers d'or et de blanc comme dans la
 * marge d'un manuscrit, et rinceaux fleuris sous la bête.
 */
import type { BeastPen } from '../engraving/beast-pen.js';
import { paintWash } from '../engraving/engrave-body.js';
import { drawScales } from '../engraving/skin-textures.js';
import { tubePoint, Volume } from '../engraving/volumes.js';
import type { Relief } from '../engraving/relief.js';
import type { BeastRendering } from './beast-rendering.js';
import { scatterMotif, strokeEvenOutline, tubesOf, visiblePointsAlong } from './rendering-brush.js';

/** Force de l'ombre et de la lumière sur les aplats. */
const ILLUMINATED_WASH = { shade: 0.24, glow: 0.12 };
/** Écailles plus grandes que sur le dessin détaillé. */
const SCALE_LOOK = { sizeScale: 1.7, lineWidth: 0.4 };
/** Rehauts blancs le long du dos d'un membre. */
const HIGHLIGHTS = { spacing: 2.6, side: -0.62, reach: 1.5, width: 0.42, thinnestLimb: 4 };
/** Semis de points d'or sur une peau nue, et de petites virgules sur un pelage. */
const DOT_PATTERN = { spacing: 3.1, radius: 0.34 };
const FUR_PATTERN = { spacing: 2.3, length: 1.5, width: 0.42 };
/** Contour : part de la largeur détaillée, et largeur ajoutée. */
const OUTLINE = { scale: 1.5, extra: 0.9 };
/** Rinceau : longueur d'une volute. */
const SCROLL_LENGTH = 11;

/** Touches blanches en biais sur le côté éclairé des membres. */
function drawHighlights(pen: BeastPen, relief: Relief, volumes: Volume[]) {
  for (const { body, rank } of tubesOf(volumes))
    for (const i of visiblePointsAlong(relief, body, rank, HIGHLIGHTS.side, HIGHLIGHTS.spacing)) {
      if (body.widths[i] < HIGHLIGHTS.thinnestLimb) continue;
      const [x, y] = tubePoint(body, i, HIGHLIGHTS.side),
        [normalX, normalY] = body.normals[i];
      pen.line(
        [
          [x, y],
          [x + normalX * HIGHLIGHTS.reach * 0.5 + 0.2, y + normalY * HIGHLIGHTS.reach * 0.5],
          [x + normalX * HIGHLIGHTS.reach, y + normalY * HIGHLIGHTS.reach],
        ],
        HIGHLIGHTS.width,
        pen.tones.tooth,
      );
    }
}

/** Virgules bien rangées, une rangée claire puis une foncée. */
function drawFurPattern(pen: BeastPen, relief: Relief) {
  const { spacing, length, width } = FUR_PATTERN;
  scatterMotif(relief, spacing, ([x, y], row) =>
    pen.flick(
      [
        [x, y],
        [x - length * 0.4, y + length * 0.25],
        [x - length, y + length * 0.9],
      ],
      width,
      row % 2 ? pen.tones.tooth : pen.tones.ink,
    ),
  );
}

/** Rinceau : tiges en volutes, feuilles et fleurs, d'un bout à l'autre du sol. */
function drawScrollGround(pen: BeastPen, fromX: number, toX: number, y: number) {
  const count = Math.max(3, Math.round((toX - fromX) / SCROLL_LENGTH)),
    step = (toX - fromX) / count,
    { tones } = pen,
    hill = `${fromX - 5},${y + 2}! ${fromX + 8},${y - 0.6} ${(fromX + toX) / 2},${y - 1.6} ${toX - 8},${y - 0.6} ${toX + 5},${y + 2}! ${(fromX + toX) / 2},${y + 4.4}`;
  pen.fillShape(hill, tones.grass);
  pen.line(
    [
      [fromX - 5, y + 2],
      [(fromX + toX) / 2, y + 4.4],
      [toX + 5, y + 2],
    ],
    0.9,
    tones.ink,
  );
  for (let i = 0; i < count; i++) {
    const x = fromX + (i + 0.5) * step,
      side = i % 2 ? 1 : -1;
    pen.placed(x, y + 5, 0, 1, () => drawScroll(pen, side, i % 3));
  }
}

/** Une volute, ses deux feuilles et sa fleur. */
function drawScroll(pen: BeastPen, side: number, flower: number) {
  const { tones } = pen,
    petals = [tones.cloth, tones.wing, tones.horn][flower];
  pen.context.save();
  pen.context.scale(side, 1);
  pen.line('-6,-0.6 -2,1.8 2,1 3,-1 1.4,-2 0.2,-1', 0.75, tones.ink);
  pen.fillShape('-3.4,1.2! -4.6,3 -2.4,3.4 -1.6,1.7!', tones.ink);
  pen.fillShape('-3.1,1.6! -4,2.8 -2.6,3 -2,1.9!', tones.grass);
  pen.fillShape('2.4,0.8! 4.4,2.6 5.6,1 3.2,0!', tones.ink);
  pen.fillShape('2.9,0.8! 4.3,2 4.9,1.1 3.4,0.4!', tones.grass);
  for (let petal = 0; petal < 5; petal++) {
    const angle = petal * 1.257;
    pen.dot(0.3 + Math.cos(angle) * 0.85, -0.9 + Math.sin(angle) * 0.85, 0.72);
    pen.dot(0.3 + Math.cos(angle) * 0.85, -0.9 + Math.sin(angle) * 0.85, 0.5, petals);
  }
  pen.dot(0.3, -0.9, 0.45, tones.tooth);
  pen.context.restore();
}

/** Le style bestiaire enluminé. */
export const ILLUMINATED_RENDERING: BeastRendering = {
  hasSmoothEdges: true,
  lineScale: 1.3,
  toothScale: 1,
  strokeOutline(pen, volume, width) {
    strokeEvenOutline(pen, volume, width * OUTLINE.scale + OUTLINE.extra, pen.tones.ink);
  },
  dressSkin(pen, relief, volumes, { furLength, tone = 'base' }) {
    paintWash(pen, relief, ILLUMINATED_WASH);
    const tubes = tubesOf(volumes),
      hasScales = tubes.some(({ body }) => body.scales);
    if (furLength) drawFurPattern(pen, relief);
    else if (!hasScales && (tone === 'base' || tone === 'wing' || tone === 'cloth'))
      scatterMotif(relief, DOT_PATTERN.spacing, ([x, y]) => pen.dot(x, y, DOT_PATTERN.radius, pen.tones.horn));
    for (const { body, rank } of tubes)
      if (body.scales) drawScales(pen, relief, body, rank, { ...SCALE_LOOK, color: pen.tones.ink });
    drawHighlights(pen, relief, volumes);
  },
  drawEye(pen, x, y, radius, { angle, hasNoBrow }) {
    const { tones } = pen;
    pen.placed(x, y, angle * 0.5, radius * (hasNoBrow ? 1.05 : 1.35), () => {
      pen.fillShape('-2,0.1! -0.2,-1.35 2,0.1! 0,1.3', tones.ink);
      pen.fillShape('-1.5,0.1! -0.2,-0.9 1.5,0.1! 0,0.9', tones.tooth);
      pen.dot(0.1, 0, 0.72, tones.horn);
      pen.dot(0.1, 0, 0.4);
      if (!hasNoBrow) pen.line('-2.2,-1.5 -0.2,-2.5 2.2,-1.3', 0.5, tones.ink);
    });
  },
  drawGround: drawScrollGround,
};
