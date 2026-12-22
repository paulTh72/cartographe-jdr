/**
 * main-streets
 * Les cinq modèles de rue des plans de ville (#170) : pavés cintrés, voie dallée, galets et chapes, briques en
 * chevrons, chaussée de rondins.
 */
import { shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import { addChips, addMoss, layCourses, layFlagstones, layRoundStones } from '../quays/quay-paving.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import type { StreetDesign } from './street-design.js';
import { drawRut, drawWornVerge, fillBetween, growTufts, unevenEdge } from './street-ground.js';
import { layCrossCourses, layHerringbone, layKerbs } from './street-paving.js';

/** Largeur des bordures de pierre : la chaussée commence juste après. */
const KERB_WIDTH = 1.7;
/** Largeur des gros galets de rive, et des chapes où roulent les charrettes. */
const EDGE_COBBLE_WIDTH = 2.4;
const SLAB_WIDTH = 2.5;
/** Dans une rue étroite, une bordure ou une chape prend au plus cette part de la largeur. */
const WIDEST_BORDER = 0.15;
/** Place des deux traces de roues, en part de la largeur de la rue. */
const WHEEL_TRACKS = [0.32, 0.68];
/** Un pavage de brique est coupé par une bande de pierre tous les BAND_SPACING, large de BAND_WIDTH. */
const BAND_SPACING = 34;
const BAND_WIDTH = 2;
/** Rondins : diamètre moyen, variation, et de combien leurs bouts dépassent. */
const LOG_WIDTH = 2.9;
const LOG_WIDTH_SPREAD = 0.8;
const LOG_END_SPREAD = 1.5;

/** Largeur d'une bordure ou d'une chape, réduite dans une rue étroite. */
const borderWidth = (strip: QuayStrip, wanted: number) => Math.min(wanted, strip.width * WIDEST_BORDER);

/** Place de la chaussée entre deux bordures de pierre. */
function roadway(strip: QuayStrip): [number, number] {
  const kerbWidth = borderWidth(strip, KERB_WIDTH);
  return [kerbWidth, strip.width - kerbWidth];
}

function fillRoadway(strip: QuayStrip, color: string) {
  const [start, end] = roadway(strip);
  strip.fillArea([0, start, strip.length, end], strip.tone(color));
}

/** Bas-côtés usés, puis bordure de pierre. */
function drawKerbedUnderside(strip: QuayStrip, pieceLength: number, colors: string[]) {
  drawWornVerge(strip);
  layKerbs(strip, borderWidth(strip, KERB_WIDTH), pieceLength, colors);
}

/** Pavés de grès en rangs cintrés, bordure claire, passage des roues un peu usé. */
export const ARCHED_SETTS_STREET: StreetDesign = {
  drawUnderside: (strip) => drawKerbedUnderside(strip, 6.5, ['#d6cfbf', '#cbc3b2', '#c1baab']),
  drawSurface(strip) {
    fillRoadway(strip, '#857b6b');
    layCrossCourses(strip, roadway(strip), ['#bdb3a1', '#aca392', '#c8bda8', '#a39d92', '#b8a78f'], {
      rowDepth: 2.3,
      stoneWidth: 2.7,
      arch: 2.6,
      gap: 0.1,
      outline: 0.17,
      variation: 0.12,
    });
    for (const share of WHEEL_TRACKS) drawRut(strip, strip.width * share, 1.9, strip.tone('#6d6353'), 0.16);
  },
};

/** Grandes dalles emboîtées, creusées par les roues, entre de grosses pierres de rive. */
export const FLAGGED_STREET: StreetDesign = {
  drawUnderside: (strip) => drawKerbedUnderside(strip, 3.6, ['#b9b3a6', '#a9a599', '#c4bcaa']),
  drawSurface(strip) {
    fillRoadway(strip, '#6f695e');
    layFlagstones(strip, ...roadway(strip), ['#c9c1ae', '#b6b0a2', '#d2c8b2', '#aaa69b'], {
      size: 5.6,
      irregularity: 0.7,
      gap: 0.22,
      outline: 0.3,
    });
    addChips(strip, 0.4);
    for (const share of WHEEL_TRACKS) {
      drawRut(strip, strip.width * share, 1.7, strip.tone('#5f584c'), 0.42);
      drawRut(strip, strip.width * share + 0.9, 0.5, strip.tone('#f1ead9'), 0.4);
    }
  },
};

/** Galets de rivière, et deux chapes de dalles plates où roulent les charrettes. */
export const COBBLED_STREET: StreetDesign = {
  drawUnderside(strip) {
    drawWornVerge(strip);
    const edgeWidth = borderWidth(strip, EDGE_COBBLE_WIDTH);
    for (const start of [0, strip.width - edgeWidth])
      layRoundStones(strip, start, start + edgeWidth, ['#b8ae99', '#a39c8b', '#c4b69b'], {
        size: 2.8,
        irregularity: 0.3,
        gap: 0.06,
        outline: 0.28,
      });
  },
  drawSurface(strip) {
    fillRoadway(strip, '#7c705b');
    layRoundStones(strip, ...roadway(strip), ['#b9a98d', '#a39a87', '#c9b795', '#9aa09a', '#ad9478'], {
      size: 2.15,
      irregularity: 0.5,
      gap: 0.08,
      outline: 0.2,
    });
    for (const share of WHEEL_TRACKS) {
      const slabWidth = borderWidth(strip, SLAB_WIDTH),
        start = strip.width * share - slabWidth / 2;
      strip.fillArea([0, start, strip.length, start + slabWidth], strip.tone('#7c705b'));
      layCourses(strip, start, start + slabWidth, ['#dcd2bc', '#cfc6b2', '#d6c8aa'], {
        rowHeight: slabWidth,
        pieceLength: 5.6,
        gap: 0.12,
        outline: 0.28,
      });
    }
    addMoss(strip, 0.12, '#86954f');
  },
};

/** Briques en chevrons entre deux bordures claires, coupées de loin en loin par une bande de pierre. */
export const BRICK_STREET: StreetDesign = {
  drawUnderside: (strip) => drawKerbedUnderside(strip, 7.5, ['#e0d4ba', '#d5c8ac']),
  drawSurface(strip) {
    fillRoadway(strip, '#d2bd9c');
    layHerringbone(strip, roadway(strip), ['#b86b50', '#a95b43', '#c57d5f', '#9f5644', '#bd755a'], 1.55);
    const [start, end] = roadway(strip);
    for (let along = BAND_SPACING / 2; along < strip.length - BAND_WIDTH; along += BAND_SPACING)
      for (let i = 0; i < 4; i++) {
        const size = (end - start) / 4,
          across = start + i * size,
          area = strip.outlineOf([along, across + 0.05, along + BAND_WIDTH, across + size - 0.05], 0.12);
        strip.piece(area, strip.pickTone(['#e0d4ba', '#d2c5a9']), { outline: 0.3 });
      }
  },
};

/** Un rondin en travers de la rue : écorce, veines, et le bois clair de ses deux bouts. */
function drawLog(strip: QuayStrip, along: number, width: number) {
  const { pen } = strip,
    start = 0.6 + pen.jitter(LOG_END_SPREAD),
    end = strip.width - 0.6 + pen.jitter(LOG_END_SPREAD),
    lean = pen.jitter(0.7),
    corners = [
      strip.pointAt(along + lean, start),
      strip.pointAt(along - lean, end),
      strip.pointAt(along + width - lean, end),
      strip.pointAt(along + width + lean, start),
    ];
  pen.castShadow(polygonShape(corners), 0.6);
  const color = strip.pickTone(['#bb9468', '#ab8359', '#c5a074', '#a17d58', '#b39a78']);
  strip.piece(corners, color, { outline: 0.27, variation: 0.12, shade: 0.36, highlight: 0.8 });
  for (let i = 0; i < 4; i++) {
    const from = start + 1 + pen.random() * (end - start - 5),
      forward = along + width * (0.25 + pen.random() * 0.5);
    strip.line([forward, from, forward, from + 2 + pen.random() * 3.5], 0.2, pen.tones.hatch);
  }
  for (const across of [start + 0.35, end - 0.35])
    strip.line([along + 0.4, across, along + width - 0.4, across], 0.6, shadeColor(color, 0.3));
}

/** Rondins posés en travers de la boue, aux bouts inégaux. */
export const LOG_STREET: StreetDesign = {
  drawUnderside(strip) {
    drawWornVerge(strip);
    const mud = strip.tone('#86694a');
    fillBetween(strip, unevenEdge(strip, 0.2, 1), unevenEdge(strip, strip.width - 0.2, 1), mud);
    growTufts(strip, -0.4, 11, 2);
    growTufts(strip, strip.width + 0.4, 11, 2);
  },
  drawSurface(strip) {
    const { pen } = strip;
    strip.fillArea([0, 1.5, strip.length, strip.width - 1.5], strip.tone('#80664a'));
    for (let along = 0; along < strip.length - 1; ) {
      const width = Math.min(strip.length - along, LOG_WIDTH + pen.jitter(LOG_WIDTH_SPREAD));
      drawLog(strip, along, width - 0.15);
      along += width;
    }
    for (const share of WHEEL_TRACKS) drawRut(strip, strip.width * share, 1.8, strip.tone('#6b5238'), 0.3);
  },
};
