/**
 * galleon
 * Le galion : trois mâts chargés de voiles carrées, poupe sculptée et deux rangs de canons.
 * Ordre du dessin : eau, cordages, artimon, misaine, grand mât, civadière, corps du navire, canons, écume.
 */
import { drawGalleonBody, type GalleonColors } from './galleon-body.js';
import { drawGunPorts } from './hull-parts.js';
import { drawCrowsNest, drawMast, drawShrouds, drawStays } from './rigging.js';
import { paintCross } from './sail-emblems.js';
import { drawFlag, drawLateenSail, drawSailStack, drawSquareSail, lateenCorners, type SailLook } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import type { Surface } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { sail, red, blue } = SHIP_MATERIALS;
const COLORS: GalleonColors = {
  castle: '#b5854f',
  wood: '#8f6039',
  dark: '#5d3f2b',
  trim: '#d2a24a',
  stripe: '#3f6d8c',
  light: '#f4d27a',
};
const STAYS = [
  '21,-82 63,-37.6',
  '21,-52 52,-30.6',
  '-6,-92 21,-62',
  '-6,-60 20,-22',
  '-30,-64 -6,-30',
  '-6,-92 -48,-46',
];
/** Places des canons du rang du haut et du rang du bas, en quinconce. */
const UPPER_GUNS = [0.24, 0.34, 0.44, 0.54, 0.64, 0.74];
const LOWER_GUNS = [0.29, 0.39, 0.49, 0.59, 0.69];

/** Dessine le galion. */
export function drawGalleon(pen: ShipPen) {
  drawWaterUnderShip(pen, -42, 40);
  pen.pole([36, -20], [64, -38], 1.9, 0.8);
  drawStays(pen, STAYS);
  drawMizzenmast(pen);
  drawForemast(pen);
  drawMainmast(pen);
  drawSquareSail(pen, 55, [-31.4, 5], [-23, 6], sail, {
    belly: 2.2,
    arch: 1.2,
    cloths: 4,
    folds: 2,
    yardWidth: 0.8,
    tilt: 0.4,
  });
  const hull = drawGalleonBody(pen, COLORS);
  drawGunPorts(pen, hull, UPPER_GUNS, 0.125, COLORS.trim);
  drawGunPorts(pen, hull, LOWER_GUNS, 0.36, COLORS.trim);
  drawFoam(pen, -38, 36);
}

/** Artimon : voile latine et petit hunier. */
function drawMizzenmast(pen: ShipPen) {
  drawMast(pen, -30, -26, -72, 2);
  drawShrouds(pen, [-30, -56], [-37, -34, -26], -25, 6);
  drawLateenSail(pen, lateenCorners('-15,-34 -46,-73 -46,-46'), sail, { belly: 2.6, cloths: 7 });
  drawSailStack(
    pen,
    -29.6,
    [
      [-71, 4],
      [-60, 6],
    ],
    sail,
  );
  drawFlag(pen, [-30, -76], 9, 3, blue, { tip: 0.1, wave: 1 });
}

/** Misaine : trois voiles carrées. */
function drawForemast(pen: ShipPen) {
  drawMast(pen, 21, -10, -88, 2.3);
  drawShrouds(pen, [21, -54], [13, 16, 26], -10, 7);
  drawSailStack(
    pen,
    21.4,
    [
      [-82, 4.6],
      [-72, 7.4],
      [-53, 11.6],
      [-25, 14],
    ],
    sail,
    (level) => (level === 2 ? { reefs: [0.16] } : {}),
  );
  drawCrowsNest(pen, [21, -53.6], 2.8);
  drawFlag(pen, [21, -92], 10, 3, blue, { tip: 0.1, wave: 1 });
}

/** Grand mât : trois voiles carrées, la plus basse frappée d'une croix. */
function drawMainmast(pen: ShipPen) {
  const crossPlace: Surface = (x, y) => [-14 + 26 * x + 2.4 * Math.sin(3 * y), -56 + 29 * y - (x - 0.5) * 3];
  const looks: SailLook[] = [{}, { reefs: [0.2] }, { reefs: [0.12], emblem: () => paintCross(pen, crossPlace, red) }];
  drawMast(pen, -6, -12, -98, 2.9);
  drawShrouds(pen, [-6, -60], [-18, -15, -12, 5, 8], -10, 9);
  drawSailStack(
    pen,
    -5.4,
    [
      [-93, 5.4],
      [-81, 9],
      [-59, 14],
      [-25.5, 17],
    ],
    sail,
    (level) => looks[level],
  );
  drawCrowsNest(pen, [-6, -60], 3.4);
  drawFlag(pen, [-6, -102], 15, 3.8, red, { tip: 0.12, wave: 1.3 });
}
