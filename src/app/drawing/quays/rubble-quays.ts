/**
 * rubble-quays
 * Les quais de pierre rustiques : galets moussus, et vieux quai ébréché.
 */
import { regularPolygon } from '../plazas/plaza-geometry.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { QuayDesign } from './quay-design.js';
import { drawMooringPost, drawStoneBollard, mooringSpots } from './quay-fittings.js';
import { addMoss, layCoping, layEdges, layFlagstones, layRoundStones } from './quay-paving.js';
import type { QuayStrip } from './quay-strip.js';

const COBBLE_GROUND = '#75705a';
/** Un poteau sur trois a un cordage. */
const ROPE_EVERY = 3;
/** Brèches du vieux quai : distance à chaque bout (là où ne débouche aucune jetée) et longueur. */
const BREACH_FROM_END = 10;
const FIRST_BREACH_LENGTH = 4.6;
const LAST_BREACH_LENGTH = 6;
/** Un quai plus court n'a pas de brèche. */
const SHORTEST_BREACHED_QUAY = 60;
/** Pierres tombées dans une brèche : décalage depuis le fond de la brèche, et rayon. */
const FALLEN_STONES = [
  [1.6, 2.2, 0.9],
  [-0.4, 3.6, 1.2],
  [1, 5.2, 0.7],
];
/** Longueur de quai par fissure, et par touffe d'herbe. */
const CRACK_SPACING = 7;
const GRASS_SPACING = 5;

/** Galets serrés, gros galets au bord de l'eau, mousse. */
export const COBBLE_QUAY: QuayDesign = {
  color: '#a39a87',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround(COBBLE_GROUND);
    layRoundStones(strip, 0, strip.width, ['#b3aa96', '#9d9686', '#bfae90', '#a1a49c', '#8f897c', '#b59f86'], {
      size: 3.1,
      irregularity: 0.5,
      gap: 0.12,
      outline: 0.3,
    });
    layEdges(strip, strip.isPier ? 2.6 : 3.8, (start, end) => {
      strip.fillArea([0, start, strip.length, end], strip.tone(COBBLE_GROUND));
      layRoundStones(strip, start, end, ['#bdb4a0', '#a9a291', '#b0ada0'], {
        size: 5,
        irregularity: 0.4,
        gap: 0.1,
        outline: 0.42,
      });
    });
    addMoss(strip, 0.32, '#7f9450');
  },
  drawFittings(strip) {
    mooringSpots(strip).forEach((along, i) => {
      const across = strip.isPier ? strip.width / 2 : strip.width - 1.9;
      drawMooringPost(strip, strip.pointAt(along, across), '#7a5838', !strip.isPier && i % ROPE_EVERY === 0);
    });
  },
};

/** Fissures en zigzag, chacune avec une petite branche. */
function addCracks(strip: QuayStrip) {
  const { pen } = strip;
  for (let i = 0; i < strip.length / CRACK_SPACING; i++) {
    const along = 2 + pen.random() * (strip.length - 5),
      across = 2 + pen.random() * (strip.width - 5),
      zigzag = [
        [0, 0],
        [1.1, 1.3],
        [1, 2.4],
        [2.3, 3.6],
      ].map(([forward, down]) => strip.pointAt(along + forward, across + down));
    pen.curve(zigzag, 0.34);
    strip.line([along + 1.1, across + 1.3, along + 2.6, across + 1.1], 0.24);
  }
}

/** Touffes d'herbe poussées dans les joints. */
function addGrass(strip: QuayStrip) {
  const { pen } = strip;
  for (let i = 0; i < strip.length / GRASS_SPACING; i++) {
    const [x, y] = strip.pointAt(pen.random() * strip.length, pen.random() * strip.width);
    pen.grassTuft(x, y + 1.2, 1.5, 0.4);
  }
}

/** Une brèche dans le bord : on voit l'eau, et des pierres y sont tombées. */
function drawBreach(strip: QuayStrip, along: number, length: number) {
  const { pen, width } = strip,
    outline: Point[] = [
      [0, 2],
      [0.4, -1.4],
      [length * 0.35, -2.8],
      [length * 0.7, -1.9],
      [length, 2],
    ].map(([forward, beyond]) => strip.pointAt(along + forward, width + beyond));
  pen.fillPolygon(outline, strip.waterColor);
  pen.curve(outline, 0.75, pen.tones.ink, 0.5);
  for (const [forward, down, radius] of FALLEN_STONES) {
    const [x, y] = strip.pointAt(along + forward + length * 0.2, width - 2.8 + down);
    strip.piece(regularPolygon(x, y, radius, 6, pen.random() * 3), strip.tone('#a6a693'), { outline: 0.3 });
  }
}

/** Vieilles dalles disjointes, fissurées et moussues, au bord ébréché. */
export const RUINED_QUAY: QuayDesign = {
  color: '#a8a690',
  isStone: true,
  drawSurface(strip) {
    strip.fillGround('#7c8160');
    const [start, end] = layCoping(strip, strip.isPier ? 2.8 : 4.2, 8, ['#bcb8a4', '#acab98', '#b5ad96']);
    layFlagstones(strip, start, end, ['#b6b19c', '#a6a693', '#aea58e', '#9ea08f'], {
      size: 6,
      irregularity: 0.5,
      gap: 0.42,
      outline: 0.3,
    });
    addCracks(strip);
    addMoss(strip, 0.75, '#7d9a4c');
    addGrass(strip);
  },
  drawFittings(strip) {
    if (!strip.isPier && strip.length > SHORTEST_BREACHED_QUAY) {
      drawBreach(strip, BREACH_FROM_END, FIRST_BREACH_LENGTH);
      drawBreach(strip, strip.length - BREACH_FROM_END - LAST_BREACH_LENGTH, LAST_BREACH_LENGTH);
    }
    for (const along of strip.isPier ? [] : mooringSpots(strip))
      drawStoneBollard(strip, strip.pointAt(along, strip.width - 2), '#b6b19c');
  },
};
