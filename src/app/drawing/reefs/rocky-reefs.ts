/**
 * rocky-reefs
 * Les récifs de roche : les écueils noirs et l'arche percée.
 */
import { drawFlyingGull } from '../seamarks/surf.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, readPoints } from '../ships/ship-surfaces.js';
import { drawReefBoulder, drawReefRock, type ReefRock } from './reef-rocks.js';
import { blob, closedCurve } from './reef-shapes.js';
import type { ReefTones } from './reef-tones.js';
import { drawFoam, drawRipples, drawShoal } from './reef-water.js';

const BLACK_ROCK = '#5e5957';
const LIMESTONE = '#c2ac8a';
const SHADED_LIMESTONE = '#9a8769';

/** Les dents des écueils, du fond vers l'avant. */
const BLACK_TEETH: Omit<ReefRock, 'color'>[] = [
  { outline: '-14,-3 -11,-17 -7,-24 -4,-35 -1,-27 3,-18 7,-3', ridges: ['-4,-35 -3.5,-22 -5,-12 -4,-4'], foam: 0 },
  { outline: '12,-2 15,-13 19,-20 21,-28 25,-17 29,-12 33,-2', ridges: ['21,-28 20.5,-17 22,-9 21,-3'], foam: 2.2 },
  { outline: '-34,2 -31,-9 -27,-15 -25,-22 -21,-13 -17,-9 -13,2', ridges: ['-25,-22 -24.5,-13 -26,-6 -25,1'] },
  {
    outline: '-9,5 -5,-11 -1,-18 3,-27 6,-20 9,-9 13,-4 15,5',
    ridges: ['3,-27 2,-15 4,-6 2,3', '6,-20 8,-10 7,-3'],
    foam: 4,
  },
  { outline: '19,7 22,-2 26,-6 28,-13 32,-5 36,-1 39,7', ridges: ['28,-13 27.5,-5 29,1 28,6'], foam: 3.8 },
];

/** Écueils noirs : des dents de roche dans l'écume. */
export function drawBlackTeeth(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [0, 3], radiusX: 50, radiusY: 14, unevenness: 0.12 }), 0.55);
  drawRipples(pen, [
    [-46, -4, 5],
    [46, -5, 5],
    [-30, 18, 6],
    [30, 18, 6],
  ]);
  for (const tooth of BLACK_TEETH) drawReefRock(pen, { ...tooth, color: BLACK_ROCK });
  drawReefBoulder(pen, [-22, 9], 4, BLACK_ROCK, 2);
  drawReefBoulder(pen, [-43, 5], 3, BLACK_ROCK);
  drawReefBoulder(pen, [44, 3], 2.8, BLACK_ROCK);
}

const ARCH_CREST = '-31,-4 -27,-14 -24,-19 -20,-29 -12,-35 -4,-34 4,-37 13,-33 19,-26 21,-17 25,-8';
const ARCH: ReefRock = {
  outline: `-33,6 ${ARCH_CREST} 27,6`,
  ridges: [
    '-20,-29 -22,-17 -20,-7 -22,4',
    '-12,-35 -15,-25 -14,-16 -17,-5',
    '4,-37 5,-30 3,-23',
    '13,-33 15,-21 14,-9 17,3',
  ],
  color: LIMESTONE,
  foam: 0,
  wetHeight: 8,
};
const NEEDLE: ReefRock = {
  outline: '32,7 34,-6 36,-14 39,-19 42,-10 44,-3 46,7',
  ridges: ['39,-19 38,-9 40,-2 39,5'],
  color: LIMESTONE,
  foam: 2.6,
};
/** Ouverture, un peu plus basse que la ligne d'eau, et l'épaisseur visible à droite et au plafond. */
const OPENING = '-11,14 -12,2 -11,-10 -6,-18 1,-20 7,-15 10,-6 11,3 12,14';
const THICKNESS_OUTER = '-9,-15 -6,-18 1,-20 7,-15 10,-6 11,3 12,9';
const THICKNESS_INNER = '7,9 6.4,2 5,-7 2,-13.5 -3,-16';
/** Lits de la roche : leurs hauteurs, de part et d'autre de l'ouverture. */
const STRATA_HEIGHTS = [-27, -21, -14, -8, -2];
const STRATA_SPANS = [
  [-30, -13],
  [12, 25],
];
/** Le contour de l'ouverture s'arrête à la ligne d'eau. */
const WATERLINE = 8;
/** Cadre plus grand que le dessin, pour n'en exclure que l'ouverture. */
const CLIP_EXTENT = 99;

/** Arche percée : on voit la mer au travers. */
export function drawPiercedArch(pen: SettlementPen, tones: ReefTones) {
  drawShoal(pen, tones, blob(pen, { center: [-1, 3], radiusX: 51, radiusY: 14, unevenness: 0.12 }), 0.75);
  drawRipples(pen, [
    [-47, -4, 5],
    [47, -4, 5],
    [-26, 18, 6],
    [36, 17, 5],
  ]);
  const opening = closedCurve(OPENING, 6);
  pen.clipTo(opening, () => drawArchThickness(pen));
  drawOutside(pen, opening, () => {
    drawReefRock(pen, ARCH);
    pen.clipTo(readPoints(`-33,8 ${ARCH_CREST} 27,8`), () => drawStrata(pen));
  });
  pen.line(
    opening.filter(([, y]) => y < WATERLINE),
    1.3,
    1,
    1,
  );
  drawFoam(pen, '-36,4 -28,8 -17,8 -10,5', 3.4);
  drawFoam(pen, '9,5 14,8 22,8 30,4', 3.2);
  drawReefRock(pen, NEEDLE);
  drawReefBoulder(pen, [-42, 6], 3.6, LIMESTONE);
  drawReefBoulder(pen, [4, 12], 2.6, LIMESTONE, 1.3);
  drawFlyingGull(pen, -31, -36, 3.4);
  drawFlyingGull(pen, 27, -38, 3);
  drawFlyingGull(pen, 33, -32, 2.2);
}

/** Le dedans de l'ouverture, à l'ombre, avec ses hachures. */
function drawArchThickness(pen: SettlementPen) {
  const inner = smoothCurve(readPoints(THICKNESS_INNER), 6),
    band = [...smoothCurve(readPoints(THICKNESS_OUTER), 6), ...inner];
  pen.fill(band, pen.color(SHADED_LIMESTONE));
  pen.fill(band, pen.shadeColor(1.6));
  pen.line(inner, 0.7, 0.8, 1);
  for (let i = 0; i < 9; i++) {
    const y = -14 + i * 2.1,
      hatch: Point[] = [
        [5 + i * 0.35, y + 1],
        [7.5 + i * 0.2, y + 0.4],
        [11, y - 0.6],
      ];
    pen.line(hatch, 0.45, 0.7, 3);
  }
}

/** Dessine partout sauf dans l'ouverture. */
function drawOutside(pen: SettlementPen, opening: Point[], draw: () => void) {
  const { context } = pen,
    extent = CLIP_EXTENT;
  context.save();
  pen.trace([
    [
      [-extent, -extent],
      [extent, -extent],
      [extent, extent],
      [-extent, extent],
    ],
    opening,
  ]);
  context.clip('evenodd');
  draw();
  context.restore();
}

/** Lits de la roche. */
function drawStrata(pen: SettlementPen) {
  for (const height of STRATA_HEIGHTS)
    for (const [left, right] of STRATA_SPANS) {
      const layer: Point[] = [
        [left + pen.random(-1, 4), height + pen.random(-1, 1)],
        [(left + right) / 2, height + pen.random(-1.2, 0.6)],
        [right - pen.random(0, 4), height + pen.random(-1, 1)],
      ];
      pen.line(layer, 0.5, 0.55, 5);
    }
}
