/**
 * fishing-boat
 * La barque de pêche : voile à livarde, pêcheur au large chapeau, aviron et filet à flotteurs.
 * Ordre du dessin : eau, intérieur, voile, pêcheur, coque, écume, puis aviron et filet par-dessus bord.
 */
import { drawPlainHull } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawFlag, drawSail } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { panel, partOf, pointsAround, smoothLine, surfaceBetween } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red, blue } = SHIP_MATERIALS;
const NEAR_GUNWALE = '-20,-10 -12,-7.4 0,-6.2 12,-7.6 21,-11.6';
const FAR_GUNWALE = '-20,-10 -11,-9.6 0,-9 12,-10 21,-11.6';
/** Places des bancs, de la poupe à la proue. */
const BENCHES_X = [-9, 1, 10];
const FLOATS_X = [9.6, 12.4, 15.2];

/** Dessine la barque de pêche. */
export function drawFishingBoat(pen: ShipPen) {
  drawWaterUnderShip(pen, -19, 19);
  paintSurface(pen, surfaceBetween(smoothLine(FAR_GUNWALE), smoothLine(NEAR_GUNWALE)), darkWood, {
    seams: { axis: 'u', count: 14, alpha: 0.5 },
    shade: 1.6,
    undersideShade: 1.4,
  });
  for (const x of BENCHES_X)
    paintSurface(pen, panel(pointsAround([x, 0], '0,-9.3 2.6,-9.4 3.4,-6.6 0.4,-6.4')), lightWood, { outline: 0.6 });
  drawSpritsail(pen);
  drawFisher(pen);
  drawPlainHull(pen, {
    top: NEAR_GUNWALE,
    bottom: '-15,0 -6,1 5,1 16.5,0',
    bowBulge: 1.8,
    sternBulge: 1,
    color: wood,
    planks: 5,
    joints: 6,
    wales: [
      [0, 0.15, lightWood],
      [0.3, 0.1, blue],
    ],
  });
  drawFoam(pen, -15, 17, 0.5);
  pen.pole([0.6, -11], [-13, 1.5], 0.8, 0.7, lightWood);
  pen.shape('-11.2,-1 -12.4,2.4 -15.4,4.6 -15.6,2.6 -13,-0.6', '#d9bd8c');
  drawNet(pen);
}

/** Petit mât, voile tendue par une livarde en travers, et fanion. */
function drawSpritsail(pen: ShipPen) {
  pen.pole([5, -5], [5, -33], 1.3, 0.8);
  drawSail(pen, panel('5.4,-31 17.5,-34 19,-13 5.4,-11.5', 1.6, 1.6), sail, {
    cloths: 5,
    folds: 3,
    reefs: [0.72],
    emblem: (cloth) => paintSurface(pen, partOf(cloth, 0, 0.3, 1, 0.13), blue, { outline: 0.35 }),
  });
  pen.pole([5, -13], [18.2, -35], 0.75, 0.5);
  pen.rope([19, -13], [-3, -7.4], 0.8);
  pen.rope([5, -32], [20.4, -11.6]);
  drawFlag(pen, [5, -36], 6, 2.4, red, { wave: 0.6 });
}

/** Pêcheur assis à l'arrière, la main sur l'aviron. */
function drawFisher(pen: ShipPen) {
  pen.shape('-9.6,-6 -9.4,-12 -7.4,-15.4 -4.6,-15.4 -3,-12 -2.6,-6', '#5c7a68');
  pen.inkLine('-6.4,-14.6 -6.8,-10.6 -6.4,-7', 0.4, 0.6, 5);
  pen.inkLine('-4.6,-13.4 -4.5,-10', 0.35, 0.5);
  pen.shape('-7.8,-15.4 -7.6,-18 -4.2,-18 -4.2,-15.4 -6,-14.6', '#e0b48c');
  pen.shape('-10.4,-16.8 -7.8,-18 -6.6,-20.6 -5,-20.4 -4,-18 -1.6,-17 -6,-16', '#d2aa5e');
  pen.inkLine('-7.7,-17.9 -5.8,-17.5 -4.1,-17.9', 0.45, 0.8, 4);
  pen.shape('-5.2,-13.4 -2,-11.6 1.2,-11.4 1.2,-10 -2.6,-9.8 -5.6,-11', '#6b8a76');
}

/** Filet qui pend à l'avant, avec ses flotteurs. */
function drawNet(pen: ShipPen) {
  for (let i = 0; i < 6; i++)
    pen.inkLine(`${9 + i * 1.5},-8 ${8.4 + i * 1.5},-5 ${9.2 + i * 1.3},${-2.8 + (i % 2)}`, 0.3, 0.8, 4);
  for (let i = 0; i < 4; i++) pen.inkLine(pointsAround([0, i * 1.3], '8.6,-7 12,-6 17,-7.4'), 0.28, 0.7, 4);
  for (const x of FLOATS_X) pen.shape(pointsAround([x, -3], '-0.9,0 0,-0.9 0.9,0 0,0.9'), '#d98a4a', { outline: 0.7 });
}
