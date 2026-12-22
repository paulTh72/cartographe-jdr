/**
 * wood-pieces
 * Les pièces des quais de bois : planches veinées et clouées, poutres de rive.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { drawMooringPost, mooringSpots } from './quay-fittings.js';
import { layCourses } from './quay-paving.js';
import type { QuayStrip, StripArea } from './quay-strip.js';

/** Part des planches qui ont un nœud. */
const KNOT_CHANCE = 0.13;
/** Distance d'un clou au bout de sa planche. */
const NAIL_INSET = 1.1;
/** Longueur moyenne d'une poutre de rive. */
const BEAM_LENGTH = 17;
/** Un poteau sur trois a un cordage. */
const ROPE_EVERY = 3;

/** Une planche en travers du quai, ou dans sa longueur (`isLengthwise`), avec ses veines et parfois un nœud. */
export function drawPlank(strip: QuayStrip, area: StripArea, color: string, isLengthwise = false) {
  const { pen } = strip,
    [alongStart, acrossStart, alongEnd, acrossEnd] = area;
  strip.piece(strip.outlineOf(area, 0.14), color, { outline: 0.26, variation: 0.16, shade: 0.22, highlight: 0.6 });
  const grainCount = 1 + Math.floor(pen.random() * 2.2);
  for (let i = 0; i < grainCount; i++) {
    const side = 0.25 + pen.random() * 0.5,
      start = pen.random() * 0.55;
    if (isLengthwise) {
      const across = acrossStart + (acrossEnd - acrossStart) * side,
        from = alongStart + (alongEnd - alongStart) * start;
      strip.line([from, across, Math.min(alongEnd - 0.3, from + 3 + pen.random() * 5), across], 0.2, pen.tones.hatch);
    } else {
      const along = alongStart + (alongEnd - alongStart) * side,
        from = acrossStart + (acrossEnd - acrossStart) * start;
      strip.line([along, from, along, Math.min(acrossEnd - 0.4, from + 2 + pen.random() * 3)], 0.2, pen.tones.hatch);
    }
  }
  if (pen.random() < KNOT_CHANCE) {
    const across = acrossStart + (acrossEnd - acrossStart) * (0.25 + pen.random() * 0.5);
    pen.fillDisc(...strip.pointAt((alongStart + alongEnd) / 2, across), 0.36, shadeColor(color, -0.35));
  }
}

/** Un clou à chaque bout d'une planche posée en travers. */
export function nailPlank(strip: QuayStrip, [alongStart, acrossStart, alongEnd, acrossEnd]: StripArea) {
  for (const across of [acrossStart + NAIL_INSET, acrossEnd - NAIL_INSET])
    strip.pen.fillDisc(...strip.pointAt((alongStart + alongEnd) / 2, across), 0.2, strip.pen.tones.ink);
}

/** Poutre de rive, le long du quai entre deux distances au bord côté terre. */
export function layBeam(strip: QuayStrip, start: number, end: number, color: string, pieceLength = BEAM_LENGTH) {
  layCourses(strip, start, end, [color], {
    rowHeight: end - start,
    pieceLength,
    gap: 0.05,
    wobble: 0.06,
    outline: 0.4,
  });
  strip.longLine((start + end) / 2 - 0.2, 0.24, fadeColor(shadeColor(strip.tone(color), 0.35), 0.6));
}

/** Poutre qui ferme le bout d'une jetée. */
export function layEndBeam(strip: QuayStrip, color: string) {
  if (!strip.isPier) return;
  const area: StripArea = [strip.length - 1.7, -0.2, strip.length + 0.2, strip.width + 0.2];
  strip.piece(strip.outlineOf(area, 0.05), strip.tone(color), { outline: 0.42, variation: 0.03 });
}

/** Poteaux d'amarrage à `inset` du bord côté eau (au milieu d'une jetée), certains avec un cordage. */
export function drawMooringPosts(strip: QuayStrip, color: string, inset: number, ropeEvery = ROPE_EVERY) {
  mooringSpots(strip).forEach((along, i) => {
    const across = strip.isPier ? strip.width / 2 : strip.width - inset,
      hasRope = i % ropeEvery === 0 && (!strip.isPier || ropeEvery === 1);
    drawMooringPost(strip, strip.pointAt(along, across), color, hasRope);
  });
}
