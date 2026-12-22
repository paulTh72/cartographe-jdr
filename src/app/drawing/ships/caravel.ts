/**
 * caravel
 * La caravelle : trois mâts à voiles latines, la plus grande frappée d'une croix, et un château arrière.
 * Ordre du dessin : eau, gréement, voiles, flammes, château, coque, ancre, écume.
 */
import { drawLantern, drawPlainHull, drawSquareWindows, drawStraightRailing } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawShrouds } from './rigging.js';
import { paintCross } from './sail-emblems.js';
import { drawFlag, drawLateenSail, lateenCorners } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { panel, pointsAround } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red, blue, gold, iron } = SHIP_MATERIALS;
/** Mâts : place, hauteur, bas des haubans et couleur de la flamme. */
const MASTS = [
  { x: -29, height: 46, shroudsY: -24, flag: blue },
  { x: -8, height: 68, shroudsY: -11, flag: red },
  { x: 18, height: 57, shroudsY: -11, flag: blue },
];
/** Dalots le long de la coque. */
const SCUPPERS = [0.32, 0.44, 0.56, 0.68];

/** Dessine la caravelle. */
export function drawCaravel(pen: ShipPen) {
  drawWaterUnderShip(pen, -35, 36);
  drawRig(pen);
  const castle = panel('-42,-28 -16,-23.6 -16,-11 -39,-12');
  paintSurface(pen, castle, lightWood, {
    seams: { axis: 'v', count: 6, alpha: 0.6, joints: 6 },
    hatchAxis: 'v',
  });
  drawSquareWindows(pen, castle, [0.12, 0.32, 0.52]);
  drawStraightRailing(pen, [-42, -28], [-16, -23.6], 2.8);
  drawLantern(pen, [-42.6, -28], 0.9);
  const hull = drawPlainHull(pen, {
    top: '-39,-17 -22,-13.4 -2,-11.6 18,-13.6 39,-20',
    bottom: '-29,0 -10,1.1 10,1.1 28,0',
    bowBulge: 3.4,
    sternBulge: 2.4,
    color: wood,
    planks: 8,
    joints: 14,
    wales: [
      [0, 0.1, gold],
      [0.24, 0.08, darkWood],
      [0.5, 0.08, darkWood],
    ],
  });
  for (const u of SCUPPERS)
    pen.shape(pointsAround(hull(u, 0.17), '-0.8,-0.8 0.8,-0.8 0.8,0.8 -0.8,0.8'), '#2c2320', { steps: 1 });
  pen.shape('34.5,-14.5 36.6,-14.5 36.4,-9.6 39,-10.4 35.6,-7.6 32.4,-10 34.8,-9.6', iron, { steps: 1 });
  drawFoam(pen, -30, 30);
}

/** Beaupré, étais, mâts et leurs trois voiles, de la poupe à la proue. */
function drawRig(pen: ShipPen) {
  pen.pole([36, -18], [55, -29], 1.7, 0.9);
  pen.rope([18, -55], [54, -28.5]);
  pen.rope([-8, -66], [18, -40]);
  pen.rope([-29, -44], [-44, -28]);
  for (const { x, height, shroudsY } of MASTS) {
    pen.pole([x, -9], [x, -height], 2.1, 1.1);
    drawShrouds(pen, [x, -height + 4], [x - 7, x - 3.6, x + 4.6], shroudsY, 8);
  }
  drawLateenSail(pen, lateenCorners('-15,-25 -44,-56 -44,-29'), sail, { belly: 2.4 });
  drawLateenSail(pen, lateenCorners('18,-20 -28,-84 -24,-26'), sail, {
    belly: 4.4,
    cloths: 10,
    emblem: () => paintCross(pen, (u, v) => [-20 + 19 * u + 1.5 * Math.sin(3 * v), -56 + 21 * v], red),
  });
  drawLateenSail(pen, lateenCorners('45,-24 4,-72 8,-22'), sail, { belly: 4, cloths: 9 });
  for (const { x, height, flag } of MASTS) drawFlag(pen, [x, -height - 3], 11, 3.2, flag, { tip: 0.1 });
}
