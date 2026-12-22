/**
 * stone-quays
 * Les quais de pierre taillée : pierre grise, calcaire blond, pavés de basalte, brique.
 */
import type { QuayDesign } from './quay-design.js';
import { drawIronBollard, drawRopeCoil, drawStairs, drawStoneBollard, mooringSpots } from './quay-fittings.js';
import { addChips, layCoping, layCourses, layFlagstones } from './quay-paving.js';
import type { QuayStrip, StripArea } from './quay-strip.js';

/** Largeur d'une brique (sa longueur est le double) et joint entre deux briques. */
const BRICK_WIDTH = 1.62;
const BRICK_GAP = 0.1;
const BRICK_COLORS = ['#b5654a', '#a65740', '#c27658', '#9c5344', '#b86f55'];
/** Une brique coupée plus fine n'est pas dessinée. */
const THINNEST_BRICK = 0.4;

/** Bittes de fer le long de l'eau, à `inset` du bord (au milieu d'une jetée). */
function drawIronBollards(strip: QuayStrip, inset: number) {
  for (const along of mooringSpots(strip))
    drawIronBollard(strip, strip.pointAt(along, strip.isPier ? strip.width / 2 : strip.width - inset));
}

/** Grands blocs de pierre grise en rangs, avec un escalier vers l'eau. */
export const ASHLAR_QUAY: QuayDesign = {
  color: '#bfb8a8',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround('#85796a');
    const [start, end] = layCoping(strip, strip.isPier ? 2.4 : 3.6, 9, ['#d3ccbb', '#c9c2b2']);
    layCourses(strip, start, end, ['#c3bcac', '#b3ad9f', '#cbc3b0', '#aaa79d'], {
      rowHeight: 3.7,
      pieceLength: 7.6,
      outline: 0.27,
    });
    addChips(strip, 0.35);
  },
  drawFittings(strip) {
    drawStairs(strip, '#cbc3b0');
    drawIronBollards(strip, 1.9);
  },
};

/** Dalles irrégulières de calcaire blond. */
export const LIMESTONE_QUAY: QuayDesign = {
  color: '#d9bf86',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround('#a98c5c');
    const [start, end] = layCoping(strip, strip.isPier ? 2.2 : 3.2, 7.4, ['#ead6a4', '#e2cb94']);
    layFlagstones(strip, start, end, ['#dfc58d', '#d3b67b', '#e6d09c', '#cdb083'], {
      size: 5.4,
      irregularity: 0.62,
      gap: 0.24,
      outline: 0.27,
    });
    addChips(strip, 0.3);
  },
  drawFittings(strip) {
    mooringSpots(strip).forEach((along, i) => {
      const across = strip.isPier ? strip.width / 2 : strip.width - 1.8;
      drawStoneBollard(strip, strip.pointAt(along, across), '#e6cf99');
      if (!strip.isPier && i % 3 === 0) drawRopeCoil(strip, strip.pointAt(along - 5, strip.width - 5.4));
    });
  },
};

/** Petits pavés de basalte sombre, bordure de granit clair. */
export const BASALT_QUAY: QuayDesign = {
  color: '#6d757b',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround('#40474c');
    const [start, end] = layCoping(strip, strip.isPier ? 2 : 2.8, 8, ['#b9bfc0', '#adb4b6']);
    layCourses(strip, start, end, ['#6f787e', '#616a71', '#7b8387', '#69717a', '#7a7a78'], {
      rowHeight: 1.95,
      pieceLength: 2.5,
      gap: 0.1,
      outline: 0.22,
    });
  },
  drawFittings(strip) {
    drawStairs(strip, '#aab1b3');
    drawIronBollards(strip, 1.5);
  },
};

/** Les deux briques d'un carreau : couchées ou debout, une fois sur deux. */
function brickPair(along: number, across: number, isUpright: boolean): StripArea[] {
  const long = 2 * BRICK_WIDTH;
  return [0, BRICK_WIDTH].map((shift) =>
    isUpright
      ? [along + shift, across, along + shift + BRICK_WIDTH, across + long]
      : [along, across + shift, along + long, across + shift + BRICK_WIDTH],
  );
}

/** Briques posées par deux, en damier. */
function layBricks(strip: QuayStrip, start: number, end: number) {
  const tile = 2 * BRICK_WIDTH;
  for (let column = 0; column * tile < strip.length; column++)
    for (let row = 0; start + row * tile < end - THINNEST_BRICK; row++)
      for (const brick of brickPair(column * tile, start + row * tile, (column + row) % 2 === 0)) {
        const alongEnd = Math.min(strip.length, brick[2]) - BRICK_GAP,
          acrossEnd = Math.min(end, brick[3]) - BRICK_GAP,
          area: StripArea = [brick[0] + BRICK_GAP, brick[1] + BRICK_GAP, alongEnd, acrossEnd];
        if (area[2] - area[0] > THINNEST_BRICK && area[3] - area[1] > THINNEST_BRICK)
          strip.piece(strip.outlineOf(area, 0.1), strip.pickTone(BRICK_COLORS), { outline: 0.22 });
      }
}

/** Briques rouges, bordure de pierre claire. */
export const BRICK_QUAY: QuayDesign = {
  color: '#b0654c',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround('#d3c0a4');
    layBricks(strip, ...layCoping(strip, strip.isPier ? 2.2 : 3.2, 8.4, ['#ded2b8', '#d2c5aa']));
  },
  drawFittings: (strip) => drawIronBollards(strip, 1.6),
};
