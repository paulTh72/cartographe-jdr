/**
 * longship
 * Le drakkar : coque basse aux bouts relevés, tête de dragon, étambot en spirale, boucliers et avirons.
 * Ordre du dessin : eau, intérieur, gréement et voile, étambot, tête de dragon, coque, écume, avirons, boucliers.
 */
import { drawOars, drawPlainHull } from './hull-parts.js';
import { drawDragonHead } from './longship-dragon.js';
import { paintSurface } from './paint-surface.js';
import { drawStays } from './rigging.js';
import { paintStripes } from './sail-emblems.js';
import { drawFlag, drawSquareSail } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { lineOnSurface, type Point, smoothLine, surfaceBetween } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red, blue, gold } = SHIP_MATERIALS;
const NEAR_GUNWALE = '-42,-24 -34,-13 -18,-8.6 0,-7.4 18,-8.6 33,-12.6 41,-20';
const FAR_GUNWALE = '-42,-24 -33,-15.4 -17,-11.4 0,-10.4 17,-11.4 32,-15 41,-20';
const STERN_SCROLL =
  '-37,-13 -42,-19 -45,-28 -43.6,-36 -39,-39.6 -34.6,-37.4 -34.4,-33.4 -37.6,-31.8 -39.4,-33.8 -37.6,-35.2 ' +
  '-37,-36.4 -39.4,-36.8 -41,-34 -41.4,-28 -39,-21 -33.6,-14';
/** Pieds des cordages du mât, le long du plat-bord puis aux deux bouts du navire. */
const STAY_FEET = ['-24,-10', '-16,-10', '17,-10', '24,-10', '38,-18', '-41,-26'];
const OARS_X = [-22, -15, -8, -1, 6, 13, 20];
const PALE_PAINT = '#f0e6cc';
const SHIELD_COLORS = [red, gold, blue, PALE_PAINT];
const SHIELD_COUNT = 11;
const SHIELD_RADIUS = 3.1;

/** Dessine le drakkar. */
export function drawLongship(pen: ShipPen) {
  drawWaterUnderShip(pen, -36, 37);
  paintSurface(pen, surfaceBetween(smoothLine(FAR_GUNWALE), smoothLine(NEAR_GUNWALE)), darkWood, {
    seams: { axis: 'u', count: 14, alpha: 0.5 },
    shade: 1.6,
    undersideShade: 1.4,
  });
  drawRig(pen);
  pen.shape(STERN_SCROLL, lightWood);
  pen.inkLine('-39,-15 -42.8,-23 -43,-31 -41.6,-35.6 -39,-38', 0.45, 0.7, 6);
  drawDragonHead(pen);
  drawPlainHull(pen, {
    top: NEAR_GUNWALE,
    bottom: '-31,0 -12,1.2 12,1.2 32,0',
    bowBulge: 2.5,
    sternBulge: 2.5,
    color: wood,
    planks: 6,
    joints: 12,
    wales: [[0, 0.12, lightWood]],
  });
  drawFoam(pen, -32, 34);
  drawOars(pen, OARS_X, -5, 4.6, -7);
  drawShields(pen);
}

/** Mât, cordages, voile rayée et girouette dorée. */
function drawRig(pen: ShipPen) {
  pen.pole([0, -8], [0, -61], 2.2, 1.3);
  const stays = STAY_FEET.map((foot) => `0,-59 ${foot}`);
  drawStays(pen, stays, 0.36);
  const mainSail = drawSquareSail(pen, 1, [-55, 22], [-18, 21], sail, {
    belly: 6,
    arch: 4.6,
    cloths: 10,
    reefs: [0.84],
    emblem: (cloth) => paintStripes(pen, cloth, red, 5),
  });
  pen.rope(mainSail(0, 1), [-30, -14], 1);
  pen.rope(mainSail(1, 1), [31, -14], 1);
  pen.shape('0,-62 -1.6,-64 0,-66 1.6,-64', gold);
  drawFlag(pen, [0, -64], 13, 5, gold, {
    tip: 0.12,
    wave: 0.8,
    emblem: (flag) => pen.inkLine(lineOnSurface(flag, 'v', 0.5, 0.1, 0.7), 0.5),
  });
}

/** Boucliers ronds le long du plat-bord : un sur deux à quartiers, l'autre à cercle, tous avec leur umbo. */
function drawShields(pen: ShipPen) {
  const gunwale = smoothLine(NEAR_GUNWALE);
  for (let i = 0; i < SHIELD_COUNT; i++) {
    const [x, gunwaleY] = gunwale(0.17 + 0.066 * i),
      y = gunwaleY + 0.6;
    const rim = (angle: number, radius = SHIELD_RADIUS): Point => [
      x + Math.cos(angle) * radius,
      y + Math.sin(angle) * radius,
    ];
    const disc = (radius: number) => Array.from({ length: 12 }, (_, k) => rim((k * Math.PI) / 6, radius));
    pen.shape(disc(SHIELD_RADIUS), SHIELD_COLORS[i % 4]);
    if (i % 2) {
      for (const angle of [0.4, 2])
        pen.shape([[x, y], rim(angle), rim(angle + 0.5), rim(angle + 1)], PALE_PAINT, { steps: 1, outline: 0.5 });
    } else pen.shape(disc(1.9), SHIELD_COLORS[(i + 3) % 4], { outline: 0.5 });
    pen.shape(disc(0.95), '#b9b4aa', { outline: 0.7 });
  }
}
