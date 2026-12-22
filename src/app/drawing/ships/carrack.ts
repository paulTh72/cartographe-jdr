/**
 * carrack
 * La caraque : une immense voile au soleil, un haut château arrière, un pont avant bas et des écus au bastingage.
 * Ordre du dessin : eau, cordages, artimon, misaine, grand mât, étages, coque, écus, ancre, écume.
 */
import { drawArchedWindows, drawBalustrade, drawLongHull, drawStorey, drawWaistBulwark, topOf } from './castles.js';
import { drawRudder } from './hull-parts.js';
import { paintSurface } from './paint-surface.js';
import { drawCrowsNest, drawMast, drawShrouds, drawStays } from './rigging.js';
import { paintSun } from './sail-emblems.js';
import { drawFlag, drawLateenSail, drawSailStack, drawSquareSail, lateenCorners } from './sails.js';
import type { ShipPen } from './ship-pen.js';
import { partOf, pointsAround, type ShipLine, smoothLine, type Surface } from './ship-surfaces.js';
import { SHIP_MATERIALS } from './ship-tones.js';
import { drawFoam, drawWaterUnderShip } from './ship-water.js';

const { wood, darkWood, lightWood, sail, red, blue, gold, iron } = SHIP_MATERIALS;
const HONEY_WOOD = '#b98a55';
const WINDOW_LIGHT = '#f3cf6a';
const DECK = '-45,-19.4 -30,-16.6 -10,-14.4 12,-14 28,-15.6 43,-19';
/** Porques : les pièces verticales qui renforcent la coque. */
const RIDERS = [0.2, 0.31, 0.42, 0.53, 0.64, 0.75];
const COATS_OF_ARMS = [red, '#eadfc0', blue, red, '#eadfc0', blue];
/** Javelots dressés dans la hune : décalage du pied et de la pointe. */
const TOP_SPEARS = [
  [-3.4, -5],
  [-1.6, -2],
  [2, 3],
  [3.6, 5.6],
];

/** Dessine la caraque. */
export function drawCarrack(pen: ShipPen) {
  drawWaterUnderShip(pen, -42, 41);
  pen.pole([38, -21], [65, -38], 1.7, 0.8);
  drawStays(pen, ['23,-68 64,-37.4', '-4,-86 23,-50', '-4,-84 -46,-46']);
  drawMizzenAndForemast(pen);
  drawMainmast(pen);
  drawRudder(pen, [-42.2, -15], darkWood);
  const bulwark = drawCastles(pen),
    colors = { wood, trim: lightWood, dark: darkWood };
  const hull = drawLongHull(
    pen,
    {
      top: DECK,
      bottom: '-38,0 -14,1.2 12,1.2 33,0',
      bowBulge: 3.6,
      sternBulge: 1.2,
      planks: 10,
      wales: [0.24, 0.44, 0.64],
    },
    colors,
  );
  for (const u of RIDERS) drawRider(pen, hull, u);
  drawCoatsOfArms(pen, bulwark);
  pen.shape('38.4,-17 39.8,-17 39.6,-9 42.2,-11.4 40,-6.8 36,-8.8 38.4,-9', iron, { steps: 1, outline: 0.8 });
  drawFoam(pen, -39, 36);
}

/** Artimon à voile latine derrière, misaine à voile carrée devant. */
function drawMizzenAndForemast(pen: ShipPen) {
  const pennant = { tip: 0.1, wave: 1.1 };
  drawMast(pen, -31, -26, -66, 2);
  drawShrouds(pen, [-31, -58], [-38, -35, -26], -25, 6);
  drawLateenSail(pen, lateenCorners('-15,-36 -46,-74 -47,-47'), sail, { belly: 2.4, cloths: 7 });
  drawFlag(pen, [-31, -70], 10, 3, blue, pennant);
  drawMast(pen, 23, -14, -72, 2);
  drawShrouds(pen, [23, -62], [16, 19, 27], -11, 7);
  drawSailStack(
    pen,
    24,
    [
      [-60, 8.8],
      [-31, 11.6],
    ],
    sail,
  );
  drawCrowsNest(pen, [23, -62.4], 2.6);
  drawFlag(pen, [23, -76], 11, 3.2, blue, pennant);
}

/** Grand mât : voile au soleil, hune garnie de javelots et longue flamme. */
function drawMainmast(pen: ShipPen) {
  drawMast(pen, -4, -12, -92, 3.1);
  drawShrouds(pen, [-4, -76], [-17, -14, -11, 7, 10], -10, 11);
  const sunPlace: Surface = (x, y) => [-13 + 31 * x - (y - 0.5) * 2, -63 + 29 * y - (x - 0.5) * 3];
  const mainSail = drawSquareSail(pen, -3.4, [-72, 18], [-26, 20.5], sail, {
    belly: 9.5,
    arch: 7,
    cloths: 10,
    folds: 6,
    yardWidth: 1.7,
    tilt: 1.6,
    reefs: [0.86],
    emblem: () => paintSun(pen, sunPlace, '#cf8f35'),
  });
  pen.rope(mainSail(0, 1), [-29, -27], 1);
  pen.rope(mainSail(1, 1), [24, -24], 1);
  for (const [footX, tipX] of TOP_SPEARS) pen.pole([-4 + footX * 0.8, -76], [-4 + tipX, -84.5], 0.45, 0.3);
  drawCrowsNest(pen, [-4, -76.5], 4.8);
  drawFlag(pen, [-4, -96], 24, 4.6, red, {
    tip: 0.08,
    wave: 1.7,
    turns: 1.6,
    emblem: (flag) => paintSurface(pen, partOf(flag, 0.02, 0.36, 0.5, 0.28), gold, { outline: 0.3 }),
  });
}

/** Les deux étages de la poupe, leurs fenêtres et leurs balustrades. */
function drawSternCastles(pen: ShipPen, deck: ShipLine) {
  const lower = drawStorey(pen, deck, HONEY_WOOD, {
    from: 0,
    to: 0.36,
    heights: [11, 10],
    sternRake: -1.4,
    trim: gold,
    planks: 5,
  });
  const upper = drawStorey(pen, topOf(lower), HONEY_WOOD, {
    from: 0,
    to: 0.56,
    heights: [7.4, 6.8],
    sternRake: -1,
    trim: red,
    planks: 3,
  });
  const lowerWindows = { positions: [0.13, 0.34, 0.55, 0.76], top: 0.34, bottom: 0.78, width: 0.07 },
    upperWindows = { positions: [0.24, 0.6], top: 0.36, bottom: 0.8, width: 0.1 };
  drawArchedWindows(pen, lower, lowerWindows, WINDOW_LIGHT, lightWood);
  drawArchedWindows(pen, upper, upperWindows, WINDOW_LIGHT, lightWood);
  drawBalustrade(pen, topOf(upper), lightWood, { height: 2.6, count: 9 });
  drawBalustrade(pen, topOf(lower), lightWood, { from: 0.6, height: 2.4, count: 6 });
}

/** Deux étages derrière, le rebord du milieu et le pont avant. Rend le rebord, qui porte les écus. */
function drawCastles(pen: ShipPen): Surface {
  const deck = smoothLine(DECK);
  drawSternCastles(pen, deck);
  const bulwark = drawWaistBulwark(pen, deck, HONEY_WOOD, {
    from: 0.355,
    to: 0.775,
    heights: [4.8, 4.2],
    trim: lightWood,
  });
  const foredeck = drawStorey(pen, deck, HONEY_WOOD, {
    from: 0.77,
    to: 1,
    heights: [7, 7.6],
    bowRake: 1.6,
    trim: red,
    planks: 4,
  });
  drawBalustrade(pen, topOf(foredeck), lightWood, { height: 2.6, count: 10 });
  return bulwark;
}

function drawRider(pen: ShipPen, hull: Surface, u: number) {
  const rider: Surface = (a, b) => {
    const [x, y] = hull(u, 0.02 + 0.74 * b);
    return [x + (a - 0.5) * 1.3, y];
  };
  paintSurface(pen, rider, darkWood, { outline: 0.5 });
}

/** Écus accrochés au rebord du milieu. */
function drawCoatsOfArms(pen: ShipPen, bulwark: Surface) {
  COATS_OF_ARMS.forEach((hexColor, i) => {
    const hook = bulwark(0.1 + i * 0.16, 0.12);
    pen.shape(pointsAround(hook, '-1.6,-3 1.6,-3 1.5,-0.6 0,1.2 -1.5,-0.6'), hexColor, { steps: 1, outline: 0.7 });
    pen.inkLine(pointsAround(hook, '0,-2.8 0,0.9'), 0.35, 0.7);
  });
}
