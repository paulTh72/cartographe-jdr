/**
 * pirate-ship
 * Le navire pirate : coque fine et basse, deux mâts inclinés, voiles noires déchirées et rapiécées, tête de mort.
 * Ordre du dessin : eau, beaupré, focs, grand mât, misaine, pavillons, étages, coque, canons, tableau, écume.
 */
import {
  drawArchedWindows,
  drawBalustrade,
  drawBeakhead,
  drawLongHull,
  drawSternTransom,
  drawStorey,
  drawWaistBulwark,
  topOf,
} from './castles.js';
import { drawGunPorts, drawLantern, drawRudder, drawWale } from './hull-parts.js';
import { drawCrowsNest, drawMast, drawShrouds, drawStays } from './rigging.js';
import { paintPatch, paintSkull } from './sail-emblems.js';
import { drawFlag, drawJib, drawSail, drawSailStack } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { panel, partOf, type Point, smoothLine, type Surface } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const BLACK_CLOTH = '#4a4449';
const BLACK_FLAG = '#29242a';
const BONE_COLOR = '#f0e6cd';
const PATCH_COLOR = '#7a5b4d';
const BLOOD_RED = '#8c332a';
const COLORS = { wood: '#6b4631', castle: '#7d5439', trim: '#b08a45', dark: '#3a2822', light: '#f0a848' };
const DECK = '-46,-14.8 -28,-12.8 -6,-11.4 16,-11.2 42,-13.8';
const GUNS = [0.27, 0.37, 0.47, 0.57, 0.67, 0.77];

/** Dessine le navire pirate. */
export function drawPirateShip(pen: ShipPen) {
  drawWaterUnderShip(pen, -42, 41);
  pen.pole([36, -17], [68, -37], 1.9, 0.7);
  drawStays(pen, ['12,-92 67,-36.6', '-19,-86 15,-56', '-19,-62 16,-14']);
  drawJib(
    pen,
    [
      [15, -78],
      [65, -36],
      [36, -31],
    ],
    BLACK_CLOTH,
  );
  drawJib(
    pen,
    [
      [16, -58],
      [52, -28.6],
      [30, -21],
    ],
    BLACK_CLOTH,
  );
  drawMainmast(pen);
  drawForemast(pen);
  drawFlag(pen, [-20, -101], 16, 8.4, BLACK_FLAG, {
    tip: 0.85,
    wave: 1.4,
    emblem: (flag) => paintSkull(pen, partOf(flag, 0.12, 0, 0.62, 1), BONE_COLOR, 0.92),
  });
  pen.pole([-20, -90], [-20, -102], 0.9, 0.7);
  drawFlag(pen, [12, -99], 13, 2.6, SHIP_MATERIALS.red, { tip: 0.1, wave: 1.1 });
  drawBody(pen);
  drawFoam(pen, -38, 37, 1.2);
}

/** Bas d'une voile usée : dents inégales, plus creuses quand `wear` augmente. */
function wornEdge(wear: number): string {
  return (
    `1,1 0.94,0.95 0.89,1 0.8,${0.93 - wear} 0.74,1 0.6,0.97 0.55,${0.9 - wear} 0.5,1 ` +
    '0.36,0.96 0.3,0.9 0.25,1 0.12,0.95 0.07,1 0,0.97'
  );
}

/** Grand mât incliné vers l'arrière : brigantine à tête de mort, entre sa corne et son gui, et hunier. */
function drawMainmast(pen: ShipPen) {
  drawMast(pen, -15, -8, -92, 2.6, -5);
  drawShrouds(pen, [-18, -60], [-23, -20, -10], -7.5, 9);
  const skullPlace: Surface = (x, y) => [-45 + 27 * x + 2 * Math.sin(3 * y), -56 + 27 * y + (x - 0.5) * 2];
  drawSail(pen, panel('-46,-72 -17.4,-58 -15.4,-19 -54,-27', 3.4, 2.2), BLACK_CLOTH, {
    cloths: 9,
    lowerEdge: wornEdge(0.03),
    emblem: () => paintSkull(pen, skullPlace, BONE_COLOR),
  });
  pen.pole([-14, -57], [-49, -74], 1.4, 0.9);
  pen.pole([-13, -17.6], [-57, -26.4], 1.6, 1);
  drawSailStack(
    pen,
    -18.4,
    [
      [-84, 7],
      [-64, 11],
    ],
    BLACK_CLOTH,
    () => ({ lowerEdge: wornEdge(0.05) }),
  );
}

/** Misaine : trois voiles carrées usées, la plus basse rapiécée. */
function drawForemast(pen: ShipPen) {
  const patches = (cloth: Surface) => {
    paintPatch(pen, partOf(cloth, 0.18, 0.5, 0.2, 0.2), PATCH_COLOR);
    paintPatch(pen, partOf(cloth, 0.66, 0.22, 0.16, 0.16), PATCH_COLOR);
  };
  drawMast(pen, 15, -8, -96, 2.4, -3);
  drawShrouds(pen, [13, -56], [8, 11, 20], -7.5, 8);
  drawSailStack(
    pen,
    13.6,
    [
      [-89, 5.6],
      [-77, 8.6],
      [-55, 13],
      [-24, 15.6],
    ],
    BLACK_CLOTH,
    (level) => ({ lowerEdge: wornEdge(level % 2 ? 0.07 : 0.04), emblem: level === 2 ? patches : undefined }),
  );
  drawCrowsNest(pen, [14, -55.4], 3);
}

/** Gouvernail, rebord, étage arrière, poulaine, coque à bande rouge, canons et tableau arrière. */
function drawBody(pen: ShipPen) {
  const deck = smoothLine(DECK),
    { castle, trim, dark, light } = COLORS;
  drawRudder(pen, [-44.4, -10], dark);
  drawWaistBulwark(pen, deck, castle, { from: 0.325, to: 1, heights: [3.8, 4.4], bowRake: 0.6, trim });
  const cabin = drawStorey(pen, deck, castle, {
    from: 0,
    to: 0.33,
    heights: [8.8, 7.6],
    sternRake: -2,
    trim,
    planks: 4,
  });
  const windows = { positions: [0.36, 0.54, 0.72], top: 0.32, bottom: 0.8, width: 0.07 };
  drawArchedWindows(pen, cabin, windows, light, trim);
  drawBalustrade(pen, topOf(cabin), trim, { height: 2.3, count: 11 });
  drawBeakhead(pen, [42.4, -12.6], COLORS);
  const hullShape = { top: DECK, bottom: '-40,0 -14,1.2 12,1.2 36,0', bowBulge: 3.6, sternBulge: 0.8 },
    hull = drawLongHull(pen, { ...hullShape, planks: 7, wales: [0.42] }, COLORS);
  drawWale(pen, hull, [0.1, 0.22, BLOOD_RED]);
  drawGunPorts(pen, hull, GUNS, 0.13, BLOOD_RED);
  const corner: Point[] = [cabin(0, 0), deck(0), hull(0, 0.55)];
  drawSternTransom(pen, { corner, widths: [8, 7.6, 4], bands: [[0.38, 0.06]], windowRows: [[0.12, 0.2]] }, COLORS);
  drawLantern(pen, [corner[0][0] - 5, corner[0][1] - 2], 1.05, light);
}
