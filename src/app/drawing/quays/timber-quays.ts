/**
 * timber-quays
 * Les quais de charpente : rondins liés par des cordes, bois rouge en chevrons, caissons remplis de pierres.
 */
import { fadeColor, goldTones, shadeColor } from '../plazas/plaza-colors.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { QuayDesign } from './quay-design.js';
import { layRoundStones } from './quay-paving.js';
import type { QuayStrip } from './quay-strip.js';
import { drawMooringPosts, layBeam, layEndBeam } from './wood-pieces.js';

/** Rondins : diamètre au moins, et en plus au hasard ; part de rondins où l'on voit une branche coupée. */
const LOG_WIDTH = [2.3, 0.8];
const THINNEST_LOG = 1;
const LOG_KNOT_CHANCE = 0.4;
const LOG_CRACKS = 4;
/** Un brin de la corde qui lie les rondins, tous les ROPE_STRAND_SPACING. */
const ROPE_STRAND_SPACING = 1.05;
/** Bois rouge : largeur d'une lame, inclinaison des chevrons (en part de la hauteur d'un rang), écart des clous dorés. */
const BLADE_WIDTH = 2.1;
const CHEVRON_SLANT = 0.55;
const GOLD_NAIL_SPACING = 4;
const REDWOOD_BEAM = '#74402a';
/** Caissons : longueur d'un caisson et largeur de ses poutres. */
const CRIB_LENGTH = { quay: 10.5, pier: 9 };
const CRIB_BEAM_WIDTH = 1.9;
const CRIB_BEAM = '#96703f';

/** Un rondin en travers du quai : bouts arrondis, dos éclairé, fentes, parfois une branche coupée. */
function drawLog(strip: QuayStrip, start: number, end: number) {
  const { pen, width } = strip,
    middle = (start + end) / 2,
    half = (end - start) / 2 - 0.08,
    top = pen.jitter(0.9),
    bottom = width + 0.5 + pen.jitter(1.2),
    color = strip.pickTone(['#a87d50', '#96703f', '#b68d61', '#8d6a49']),
    landEnd = [
      [-half, top + 0.7],
      [-half * 0.5, top + 0.1],
      [half * 0.5, top + 0.1],
      [half, top + 0.7],
    ],
    waterEnd = [
      [half, bottom - 0.8],
      [half * 0.5, bottom],
      [-half * 0.5, bottom],
      [-half, bottom - 0.8],
    ],
    outline = [...landEnd, ...waterEnd].map(([along, across]) => strip.pointAt(middle + along, across));
  strip.piece(outline, color, { outline: 0.4, shade: 0.3, highlight: 0 });
  const lit = middle - half * 0.45,
    shaded = middle + half * 0.62;
  strip.line(
    [lit, 1.6 + pen.random() * 2, lit, width - 2 - pen.random() * 4],
    0.6,
    fadeColor(shadeColor(color, 0.35), 0.6),
  );
  strip.line([shaded, 1, shaded, width - 1], 0.55, fadeColor(shadeColor(color, -0.4), 0.55));
  for (let i = 0; i < LOG_CRACKS; i++) {
    const along = middle + pen.jitter(half),
      across = 1.5 + pen.random() * (width - 5);
    strip.line([along, across, along + pen.jitter(0.4), across + 1 + pen.random() * 2.2], 0.2, pen.tones.hatch);
  }
  if (pen.random() < LOG_KNOT_CHANCE)
    pen.ring(...strip.pointAt(middle + 0.2, 3 + pen.random() * (width - 6)), 0.5, 0.24);
}

/** Corde torsadée qui lie les rondins, à cette distance du bord côté terre. */
function layRope(strip: QuayStrip, across: number) {
  const rope = strip.tone('#d3ba86');
  for (let along = 0.3; along < strip.length - 0.4; along += ROPE_STRAND_SPACING) {
    strip.line([along, across + 0.75, along + 1.1, across - 0.75], 0.95);
    strip.line([along + 0.05, across + 0.62, along + 1.05, across - 0.62], 0.62, rope);
  }
}

/** Rondins en travers, liés par deux cordes. */
export const LOG_QUAY: QuayDesign = {
  color: '#a97f52',
  isStone: false,
  hasLooseEdges: true,
  drawSurface(strip) {
    strip.fillGround('#46331f');
    for (let along = 0; along < strip.length; ) {
      const end = Math.min(strip.length, along + LOG_WIDTH[0] + strip.pen.random() * LOG_WIDTH[1]);
      if (end - along > THINNEST_LOG) drawLog(strip, along, end);
      along = end;
    }
    const inset = strip.isPier ? 2 : 2.5;
    for (const across of [inset, strip.width - inset]) layRope(strip, across);
  },
  drawFittings: (strip) => drawMooringPosts(strip, '#80603c', strip.width / 2 - 1.5, 1),
};

/** Un rang de lames inclinées, dans un sens ou dans l'autre. */
function layChevronRow(strip: QuayStrip, start: number, height: number, leansBack: boolean) {
  const { pen, length } = strip,
    slant = height * CHEVRON_SLANT,
    [topShift, bottomShift] = leansBack ? [slant, 0] : [0, slant],
    inStrip = (along: number) => Math.max(0, Math.min(length, along));
  for (let along = -height; along < length; along += BLADE_WIDTH) {
    if (along + Math.max(topShift, bottomShift) + BLADE_WIDTH <= 0) continue;
    const corners: Point[] = [
      [along + topShift, start + 0.05],
      [along + topShift + BLADE_WIDTH - 0.14, start + 0.05],
      [along + bottomShift + BLADE_WIDTH - 0.14, start + height - 0.05],
      [along + bottomShift, start + height - 0.05],
    ];
    strip.piece(
      corners.map(([cornerAlong, across]) => strip.pointAt(inStrip(cornerAlong), across)),
      strip.pickTone(['#a35d3c', '#91502f', '#b06c49', '#864a31']),
      { outline: 0.26, variation: 0.08 },
    );
    const grainStart = inStrip(along + topShift + BLADE_WIDTH / 2),
      grainEnd = inStrip(along + (topShift + bottomShift) / 2 + BLADE_WIDTH / 2);
    strip.line([grainStart, start + 0.5, grainEnd, start + height * 0.55], 0.2, pen.tones.hatch);
  }
}

/** Clous dorés sur les poutres de rive. */
function addGoldNails(strip: QuayStrip) {
  const { pen, width } = strip,
    gold = goldTones(pen.tones)[1];
  for (let along = 2; along < strip.length - 1; along += GOLD_NAIL_SPACING)
    for (const across of strip.isPier ? [0.75, width - 0.9] : [width - 0.9]) {
      const [x, y] = strip.pointAt(along, across);
      pen.fillDisc(x, y, 0.42, gold);
      pen.ring(x, y, 0.42, 0.18);
    }
}

/** Lames de bois rouge en chevrons, clous dorés. */
export const REDWOOD_QUAY: QuayDesign = {
  color: '#9a5638',
  isStone: false,
  drawSurface(strip) {
    strip.fillGround('#43210f');
    const start = strip.isPier ? 1.5 : 0.1,
      rows = strip.isPier ? 2 : 3,
      height = (strip.width - 1.7 - start) / rows;
    for (let row = 0; row < rows; row++) layChevronRow(strip, start + row * height, height, row % 2 === 1);
    for (let row = 1; row < rows; row++) strip.longLine(start + row * height, 0.5);
    if (strip.isPier) layBeam(strip, 0, 1.5, REDWOOD_BEAM);
    layBeam(strip, strip.width - 1.8, strip.width, REDWOOD_BEAM);
    layEndBeam(strip, REDWOOD_BEAM);
    addGoldNails(strip);
  },
  drawFittings: (strip) => drawMooringPosts(strip, REDWOOD_BEAM, 3.4),
};

/** Traverses d'un caisson à l'autre, en travers du quai. */
function layCrossBeams(strip: QuayStrip, spacing: number) {
  const { pen, width } = strip;
  for (let along = 0; along < strip.length; along += spacing) {
    const beam = strip.outlineOf([along, -0.1, Math.min(strip.length, along + CRIB_BEAM_WIDTH), width + 0.7], 0.1);
    strip.piece(beam, strip.tone('#a87d50'), { outline: 0.42, variation: 0.08 });
    for (const grain of [0.6, 1.2])
      strip.line(
        [along + grain, 1 + pen.random() * 2, along + grain, width - 1 - pen.random() * 4],
        0.2,
        pen.tones.hatch,
      );
  }
}

/** Charpente de caissons remplis de pierres. */
export const CRIB_QUAY: QuayDesign = {
  color: '#96703f',
  isStone: false,
  drawSurface(strip) {
    const { pen, width, isPier } = strip,
      spacing = isPier ? CRIB_LENGTH.pier : CRIB_LENGTH.quay,
      lastBeam = width - CRIB_BEAM_WIDTH,
      beams = isPier ? [0, lastBeam] : [0, lastBeam / 2, lastBeam];
    strip.fillGround('#5d5444');
    layRoundStones(strip, 0.5, width - 0.5, ['#aaa394', '#959085', '#b8ab95', '#8c8b84', '#a39680'], {
      size: 2.7,
      irregularity: 0.5,
      gap: 0.06,
      outline: 0.3,
    });
    layCrossBeams(strip, spacing);
    for (const beam of beams) layBeam(strip, beam, beam + CRIB_BEAM_WIDTH, CRIB_BEAM, spacing * 2);
    for (let along = CRIB_BEAM_WIDTH / 2; along < strip.length; along += spacing)
      for (const beam of beams) {
        const [x, y] = strip.pointAt(along, beam + CRIB_BEAM_WIDTH / 2);
        pen.fillDisc(x, y, 0.38, pen.tones.ink);
        pen.fillDisc(x - 0.1, y - 0.1, 0.17, 'rgba(255,255,255,.5)');
      }
    layEndBeam(strip, CRIB_BEAM);
  },
  drawFittings: (strip) => drawMooringPosts(strip, '#80573a', 1.1),
};
