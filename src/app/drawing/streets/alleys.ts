/**
 * alleys
 * Les cinq modèles de ruelle des plans de ville (#170) : terre à ornières, pavés à rigole, dalles dans l'herbe,
 * gravier, plancher de bois.
 */
import { blendColors, fadeColor } from '../plazas/plaza-colors.js';
import { insetCell, stoneCells } from '../quays/stone-cells.js';
import { layCourses } from '../quays/quay-paving.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { drawPlank, nailPlank } from '../quays/wood-pieces.js';
import type { StreetDesign } from './street-design.js';
import {
  drawBrokenEdge,
  drawRut,
  drawWornVerge,
  fillBetween,
  growTufts,
  strewGravel,
  unevenEdge,
} from './street-ground.js';
import { layCrossCourses } from './street-paving.js';

/** Largeur du contour d'une ruelle de terre. */
const EDGE_OUTLINE = 0.75;
/** Largeur de la rigole au milieu des pavés. */
const GUTTER_WIDTH = 1.5;
/** Teintes des grains de gravier, et jusqu'où ils roulent hors de la ruelle. */
const GRAVEL_COLORS = ['#f0e6cd', '#c9b892', '#e4d6b4', '#b3a68c', '#a99f8e'];
const GRAVEL_SPILL = 1.6;
/** Une planche : largeur moyenne et variation, et part des planches manquantes. */
const PLANK_WIDTH = 2;
const PLANK_WIDTH_SPREAD = 0.6;
const MISSING_PLANK_CHANCE = 0.05;

/** Deux bords irréguliers et leur contour, sous la terre d'une ruelle. */
function outlineLooseEdges(strip: QuayStrip, inset: number, unevenness: number) {
  drawWornVerge(strip);
  drawBrokenEdge(strip, unevenEdge(strip, inset, unevenness), EDGE_OUTLINE * 0.8);
  drawBrokenEdge(strip, unevenEdge(strip, strip.width - inset, unevenness), EDGE_OUTLINE * 1.2);
}

/** Terre battue : deux ornières, et une bande d'herbe au milieu. */
export const RUTTED_ALLEY: StreetDesign = {
  drawUnderside: (strip) => outlineLooseEdges(strip, 0.4, 0.6),
  drawSurface(strip) {
    const { width } = strip;
    fillBetween(strip, unevenEdge(strip, 0.7, 0.6), unevenEdge(strip, width - 0.7, 0.6), strip.tone('#cdb083'));
    drawRut(strip, width / 2, 2, strip.tone('#a9a266'), 0.4);
    for (const share of [0.25, 0.75]) {
      drawRut(strip, width * share, 1.7, strip.tone('#94754a'), 0.6);
      drawRut(strip, width * share + 0.55, 0.45, strip.tone('#ecd9b0'), 0.7);
    }
    strewGravel(strip, 0.9, width - 0.9, 0.05, ['#e2d2ad', '#b59c73']);
    growTufts(strip, width / 2, 5, 1.7, 1.2);
    growTufts(strip, 0.2, 13, 2);
    growTufts(strip, width - 0.2, 13, 2);
  },
};

/** Petits pavés usés, en pente vers une rigole de pierres creuses au milieu. */
export const GUTTER_ALLEY: StreetDesign = {
  drawUnderside(strip) {
    drawWornVerge(strip);
    drawBrokenEdge(strip, unevenEdge(strip, 0.2, 0.15), 0.4);
    drawBrokenEdge(strip, unevenEdge(strip, strip.width - 0.2, 0.15), 0.6);
  },
  drawSurface(strip) {
    const { pen, width, length } = strip,
      start = (width - GUTTER_WIDTH) / 2,
      end = start + GUTTER_WIDTH;
    strip.fillArea([0, 0.3, length, width - 0.3], strip.tone('#7a7060'));
    for (const side of [
      [0.4, start],
      [end, width - 0.4],
    ] as [number, number][])
      layCrossCourses(strip, side, ['#b7ab97', '#a69c8b', '#c4b69c', '#9c968a'], {
        rowDepth: 1.9,
        stoneWidth: 1.9,
        arch: 0,
        gap: 0.08,
        outline: 0.15,
      });
    layCourses(strip, start, end, ['#8f8778', '#857e72', '#9a9080'], {
      rowHeight: GUTTER_WIDTH,
      pieceLength: 3.4,
      gap: 0.08,
      outline: 0.26,
    });
    // le filet d'eau, coupé par endroits
    drawRut(strip, width / 2, 0.85, pen.tones.water[1], 0.75);
  },
};

/** Dalles irrégulières, écartées, avec l'herbe qui pousse entre elles. */
export const GRASSY_FLAGS_ALLEY: StreetDesign = {
  drawUnderside(strip) {
    drawWornVerge(strip);
    const grass = fadeColor(strip.pen.tones.meadow[2], 0.45);
    fillBetween(strip, unevenEdge(strip, 0, 1), unevenEdge(strip, strip.width, 1), grass);
  },
  drawSurface(strip) {
    const { pen, width, length } = strip;
    fillBetween(
      strip,
      unevenEdge(strip, 0.8, 0.6),
      unevenEdge(strip, width - 0.8, 0.6),
      blendColors(pen.tones.meadow[2], strip.tone('#a08c62'), 0.45),
    );
    for (const cell of stoneCells([0, 0.2, length, width - 0.2], 3.9, 0.75, pen.random)) {
      const stone = insetCell(cell, 0.42 + pen.random() * 0.25).map(([along, across]) => strip.pointAt(along, across));
      strip.piece(stone, strip.pickTone(['#c6beac', '#b4ae9f', '#d0c5ae', '#a8a698']), { outline: 0.27 });
    }
    for (const across of [0.4, width / 2, width - 0.4]) growTufts(strip, across, 8, 1.5, 2);
  },
};

/** Gravier clair, sans bordure : plus fin au passage des roues, il s'éparpille dans l'herbe des deux côtés. */
export const GRAVEL_ALLEY: StreetDesign = {
  drawUnderside(strip) {
    const { width } = strip;
    drawWornVerge(strip);
    strewGravel(strip, -GRAVEL_SPILL, 0.8, 0.3, GRAVEL_COLORS);
    strewGravel(strip, width - 0.8, width + GRAVEL_SPILL, 0.3, GRAVEL_COLORS);
  },
  drawSurface(strip) {
    const { width } = strip,
      ground = strip.tone('#d0c09d');
    fillBetween(strip, unevenEdge(strip, 0.7, 0.8), unevenEdge(strip, width - 0.7, 0.8), ground);
    for (const share of [0.28, 0.72]) drawRut(strip, width * share, 1.7, strip.tone('#a8946c'), 0.45);
    strewGravel(strip, 0.5, width - 0.5, 1.1, GRAVEL_COLORS);
    // les grains repoussés par les roues font deux bourrelets sur les bords, et un au milieu
    for (const across of [1.1, width / 2, width - 1.1])
      strewGravel(strip, across - 0.7, across + 0.7, 1.2, GRAVEL_COLORS);
    growTufts(strip, 0, 14, 1.8);
    growTufts(strip, width, 14, 1.8);
  },
};

/** Planches clouées en travers sur deux poutres, au-dessus de la boue. */
export const PLANK_ALLEY: StreetDesign = {
  drawUnderside(strip) {
    const { width } = strip;
    drawWornVerge(strip);
    fillBetween(strip, unevenEdge(strip, 0.3, 0.8), unevenEdge(strip, width - 0.3, 0.8), strip.tone('#7d6346'));
    growTufts(strip, -0.2, 10, 1.9);
    growTufts(strip, width + 0.2, 10, 1.9);
  },
  drawSurface(strip) {
    const { pen, width, length } = strip;
    strip.fillArea([0, 1, length, width - 1], strip.tone('#7a6249'));
    for (const across of [1.6, width - 1.6]) strip.longLine(across, 1.1, strip.tone('#8f7050'));
    for (let along = 0; along < length - 0.8; ) {
      const plankWidth = Math.min(length - along, PLANK_WIDTH + pen.jitter(PLANK_WIDTH_SPREAD)),
        isMissing = pen.random() < MISSING_PLANK_CHANCE;
      if (!isMissing) {
        const start = 0.4 + pen.jitter(0.7),
          end = width - 0.4 + pen.jitter(0.7),
          color = strip.pickTone(['#c09a6c', '#b08a5e', '#a98b69', '#c7a679', '#9d8062']);
        drawPlank(strip, [along + 0.1, start, along + plankWidth - 0.1, end], color);
        nailPlank(strip, [along, start, along + plankWidth, end]);
      }
      along += plankWidth;
    }
  },
};
