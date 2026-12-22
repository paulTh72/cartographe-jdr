/**
 * galley
 * La galère : coque longue et basse, éperon doré, deux voiles latines rayées, tendelet de poupe et seize rames.
 * Ordre du dessin : eau, gréement et voiles, tendelet, éperon, coque, écume, apostis, rameurs et rames.
 */
import { drawLantern, drawOars, drawPlainHull, drawStraightRailing } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawShrouds } from './rigging.js';
import { paintStripes } from './sail-emblems.js';
import { drawFlag, drawLateenSail, lateenCorners } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { panel, pointsAround, type Surface } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red, blue, gold } = SHIP_MATERIALS;
/** Mâts : place et hauteur. */
const MASTS = [
  { x: -8, height: 54 },
  { x: 21, height: 47 },
];
/** Voiles latines : point d'amure, pic et point d'écoute. */
const SAILS = [lateenCorners('10,-17 -29,-66 -29,-19'), lateenCorners('43,-15 5,-57 7,-18')];
const OAR_COUNT = 16;
/** Écart entre deux rames. */
const OAR_SPACING = 3.7;

/** Dessine la galère. */
export function drawGalley(pen: ShipPen) {
  drawWaterUnderShip(pen, -46, 48);
  drawRig(pen);
  drawSternAwning(pen);
  pen.shape('40,-9.8 52,-9.6 63,-7.4 52,-6.4 41,-4.6', gold, { steps: 2 });
  for (const x of [46, 50, 54]) pen.inkLine(pointsAround([x, 0], '0,-9.4 0.4,-8 0,-5.9'), 0.5, 0.9, 4);
  drawPlainHull(pen, {
    top: '-50,-19 -40,-12.6 -20,-9 5,-8 28,-8.6 45,-11',
    bottom: '-40,0 -15,1.2 15,1.2 42,0',
    bowBulge: 1.5,
    sternBulge: 3,
    color: wood,
    planks: 6,
    joints: 14,
    wales: [
      [0.02, 0.13, gold],
      [0.22, 0.1, red],
    ],
  });
  paintSurface(pen, panel('33,-16.5 44,-16.5 44,-9 32.4,-8.4'), lightWood, {
    seams: { axis: 'v', count: 4, alpha: 0.6 },
    hatchAxis: 'v',
    hatchCount: 14,
  });
  drawStraightRailing(pen, [33, -16.5], [44, -16.5], 2.4);
  drawFoam(pen, -41, 44);
  drawRowers(pen);
}

/** Cordages, pont derrière les rameurs, mâts, voiles et flammes. */
function drawRig(pen: ShipPen) {
  pen.rope([-8, -52], [-38, -12]);
  pen.rope([21, -46], [55, -9]);
  paintSurface(pen, panel('-31,-13 31,-12 31,-5 -31,-6'), darkWood, { shade: 1.4 });
  for (const { x, height } of MASTS) {
    pen.pole([x, -8], [x, -height], 2, 1.2);
    drawShrouds(pen, [x, -height + 3], [x - 7, x - 4, x + 5], -11, 7);
  }
  for (const corners of SAILS)
    drawLateenSail(pen, corners, sail, { belly: 3.5, emblem: (cloth) => paintStripes(pen, cloth, blue, 5) });
  for (const { x, height } of MASTS) drawFlag(pen, [x, -height - 4], 14, 3.4, red, { tip: 0.15 });
}

/** Tendelet rayé qui abrite la poupe, à bord festonné, et sa lanterne. */
function drawSternAwning(pen: ShipPen) {
  for (const x of [-46, -39, -31]) pen.pole([x, -13], [x + 0.5, -24], 0.8, 0.8, gold);
  const awning: Surface = (u, v) => {
    const vault = Math.sin(Math.PI * (0.12 + 0.8 * u)) * 6 * (1 - v),
      scallop = v > 0.9 ? Math.abs(Math.sin(u * 19)) * 1.4 : 0;
    return [-49 + 21 * u, -25 - vault + scallop + 1.5 * v];
  };
  paintSurface(pen, awning, red, {
    seams: { axis: 'u', count: 7, alpha: 0.6 },
    hatchAxis: 'u',
    paintInside: () => paintStripes(pen, awning, '#f0e2bd', 4),
  });
  drawLantern(pen, [-49, -22], 0.8);
}

/** Apostis (la longue poutre qui porte les rames), dos des rameurs et rames. */
function drawRowers(pen: ShipPen) {
  paintSurface(pen, panel('-31,-13.6 30,-12.2 30,-9.6 -31,-10.8'), lightWood, {
    seams: { axis: 'v', count: 2, alpha: 0.6, joints: 5 },
    outline: 0.8,
  });
  for (let i = 0; i < OAR_COUNT; i++) {
    const back = pointsAround([OAR_SPACING * i, 0.07 * i], '-28.6,-15.3 -26.8,-15.3 -26.6,-13 -28.8,-13');
    pen.shape(back, i % 2 ? blue : '#e8d5a4', { outline: 0.7, steps: 2 });
  }
  const oarsX = Array.from({ length: OAR_COUNT }, (_, i) => -27.6 + OAR_SPACING * i);
  drawOars(pen, oarsX, -10.6, 6, -8);
}
