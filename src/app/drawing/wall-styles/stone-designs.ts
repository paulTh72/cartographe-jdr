/**
 * stone-designs
 * Les six murailles de pierre : pierre taillée, pierre brute, calcaire blond, basalte, brique, vieille muraille.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { addChips, layCourses, layFlagstones, layRoundStones } from '../quays/quay-paving.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { stoneWallDesign } from './stone-wall.js';

/** Longueur de mur par fissure, et touffes de mousse par unité de longueur. */
const CRACK_SPACING = 11;
const MOSS_DENSITY = 0.32;
/** Petites touches qui font une touffe de mousse. */
const MOSS_DABS = 6;
const MOSS_COLOR = '#7d9a4c';
/** Zigzag d'une fissure : décalages le long du mur et en travers. */
const CRACK_ZIGZAG = [
  [0, 0],
  [1.1, 1.2],
  [0.9, 2.3],
  [2.2, 3.4],
];

/** Fissures en zigzag, chacune avec une petite branche. */
function addCracks(strip: QuayStrip) {
  const { pen } = strip;
  for (let i = 0; i < strip.length / CRACK_SPACING; i++) {
    const along = 2 + pen.random() * (strip.length - 5),
      across = 1 + pen.random() * (strip.width - 5);
    pen.curve(
      CRACK_ZIGZAG.map(([forward, down]) => strip.pointAt(along + forward, across + down)),
      0.36,
    );
    strip.line([along + 1.1, across + 1.2, along + 2.6, across + 1], 0.24);
  }
}

/** Touffes de mousse semées sur toute la largeur. */
function growMoss(strip: QuayStrip) {
  const { pen } = strip,
    moss = strip.tone(MOSS_COLOR);
  for (let i = 0; i < strip.length * MOSS_DENSITY; i++) {
    const [x, y] = strip.pointAt(pen.random() * strip.length, pen.random() * strip.width);
    for (let dab = 0; dab < MOSS_DABS; dab++)
      pen.fillDisc(
        x + pen.jitter(2),
        y + pen.jitter(1.6),
        0.3 + pen.random() * 0.5,
        fadeColor(shadeColor(moss, pen.jitter(0.2)), 0.75),
      );
  }
}

/** Grands blocs gris bien taillés. */
export const ASHLAR_WALL = stoneWallDesign({
  ground: '#7f776a',
  parapetColors: ['#cfc9bb', '#c2bcae', '#d6cfbf'],
  towerShape: 'round',
  merlon: { shape: 'square', length: 3.9, depth: 3.2, gap: 1.9, colors: ['#dcd6c8', '#d0cabc'], hasJoint: true },
  pave(strip, start, end) {
    layCourses(strip, start, end, ['#c6c0b2', '#b6b1a5', '#cec7b7', '#adaaa1'], {
      rowHeight: 3.1,
      pieceLength: 6.4,
      outline: 0.28,
    });
    addChips(strip, 0.25);
  },
});

/** Moellons de toutes les teintes, à peine dégrossis. */
export const RUBBLE_WALL = stoneWallDesign({
  ground: '#665d50',
  parapetColors: ['#a2988a', '#8f887d', '#ada08b'],
  towerShape: 'round',
  merlon: { shape: 'rough', length: 3.7, depth: 3.3, gap: 1.9, colors: ['#b5ab9a', '#a39b8e', '#bcaa90'] },
  pave: (strip, start, end) =>
    layRoundStones(strip, start, end, ['#a59b8b', '#8e877b', '#b2a48d', '#979a94', '#857d71', '#a88f76'], {
      size: 3.3,
      irregularity: 0.6,
      gap: 0.1,
      outline: 0.34,
    }),
});

/** Dalles blondes, larges créneaux, tours carrées. */
export const LIMESTONE_WALL = stoneWallDesign({
  ground: '#a08352',
  parapetColors: ['#e6d09c', '#dcc48c', '#eedba9'],
  towerShape: 'square',
  merlon: { shape: 'square', length: 5.6, depth: 3, gap: 2.2, colors: ['#efdcae', '#e6cf99'], hasJoint: true },
  pave(strip, start, end) {
    layFlagstones(strip, start, end, ['#dfc58d', '#d3b67b', '#e6d09c', '#cdb083'], {
      size: 4.6,
      irregularity: 0.62,
      gap: 0.2,
      outline: 0.28,
    });
    addChips(strip, 0.2);
  },
});

/** Petits blocs sombres, créneaux en pointe, tours à huit pans. */
export const BASALT_WALL = stoneWallDesign({
  ground: '#33393e',
  parapetColors: ['#646d74', '#596169', '#737b80'],
  towerShape: 'octagon',
  merlon: { shape: 'pointed', length: 3.3, depth: 2.9, gap: 1.5, colors: ['#7d868c', '#6c757c'] },
  pave: (strip, start, end) =>
    layCourses(strip, start, end, ['#6f787e', '#616a71', '#7b8387', '#69717a', '#74746f'], {
      rowHeight: 2,
      pieceLength: 2.9,
      gap: 0.1,
      outline: 0.24,
    }),
});

/** Briques rouges, parapet et dessus des créneaux en pierre claire. */
export const BRICK_WALL = stoneWallDesign({
  ground: '#cdb999',
  parapetColors: ['#e0d4ba', '#d4c7ac'],
  towerShape: 'round',
  merlon: { shape: 'square', length: 3.6, depth: 3, gap: 1.8, colors: ['#b9684d', '#aa5a43'], capColor: '#e4d9bf' },
  pave: (strip, start, end) =>
    layCourses(strip, start, end, ['#b5654a', '#a65740', '#c27658', '#9c5344', '#b86f55'], {
      rowHeight: 1.6,
      pieceLength: 3.1,
      gap: 0.1,
      outline: 0.23,
    }),
});

/** Vieilles dalles fissurées et moussues, créneaux tombés par endroits. */
export const MOSSY_WALL = stoneWallDesign({
  ground: '#6f7356',
  parapetColors: ['#a9a894', '#9b9c88', '#b1a992'],
  towerShape: 'round',
  isOld: true,
  merlon: { shape: 'rough', length: 3.9, depth: 3.2, gap: 2, colors: ['#bcb8a4', '#a8a894'] },
  pave(strip, start, end) {
    layFlagstones(strip, start, end, ['#b6b19c', '#a6a693', '#aea58e', '#9ea08f'], {
      size: 3.7,
      irregularity: 0.7,
      gap: 0.26,
      outline: 0.32,
    });
    addCracks(strip);
  },
  overgrow: growMoss,
});
