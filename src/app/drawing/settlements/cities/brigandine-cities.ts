/**
 * brigandine-cities
 * Les trois villes de la brigandine : place forte aux tours carrées, ville sous l'éperon, cité dans son enceinte.
 */
import { drawGroundShadow, drawMound, drawPath } from '../buildings/ground.js';
import { addHouses, type HouseRow } from '../buildings/houses.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawChurch, drawSquareTower } from '../buildings/square-towers.js';
import { drawGate, drawWall } from '../buildings/walls.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing } from '../tools/settlement-pen.js';
import { ellipseArc, rectangle } from '../tools/shapes.js';

const { slate, darkSlate, cream, stone, darkWood, rock } = SETTLEMENT_COLORS;

const STRONGHOLD_HOUSES: HouseRow[] = [
  ['eave', -40, -18, 13, 8, 8],
  ['gable', -22, -19, 10, 10, 8, { depth: 9 }],
  ['eave', -7, -18, 13, 9, 8],
  ['gable', 14, -18, 10, 10, 8, { depth: 9 }],
  ['eave', 28, -17, 11, 8, 8, { depth: 7 }],
];
const CRAG_CITY_HOUSES: HouseRow[] = [
  ['gable', -42, -9, 11, 10, 9, { depth: 9 }],
  ['eave', 26, -9, 13, 9, 8],
  ['eave', -57, 3, 15, 9, 8],
  ['gable', -36, 5, 11, 11, 9, { depth: 9 }],
  ['eave', -20, 8, 14, 9, 8],
  ['gable', 11, 7, 11, 11, 9, { depth: 9 }],
  ['eave', 32, 5, 15, 9, 8],
];
const CRAG = '-46,8 -37,-8 -33,-28 -24,-46 -12,-53 8,-54 22,-50 29,-34 35,-14 48,8 10,11 -46,8';
const RINGED_CITY_HOUSES: HouseRow[] = [
  ['gable', -36, -27, 9, 8, 7, { depth: 8 }],
  ['eave', 24, -29, 11, 7, 7, { depth: 7 }],
  ['eave', -45, -15, 12, 7, 7, { depth: 7 }],
  ['gable', -26, -15, 9, 9, 8, { depth: 8 }],
  ['eave', 26, -17, 13, 8, 7],
  ['eave', -30, -4, 12, 8, 7, { roof: darkSlate }],
  ['gable', -11, -7, 10, 9, 8, { depth: 9 }],
  ['eave', 9, -9, 12, 8, 7, { roof: darkSlate }],
  ['gable', 28, -4, 9, 8, 7, { depth: 8 }],
];
/** Enceinte de la cité ronde, et sol à l'intérieur. */
const RING_CENTER: [number, number] = [0, -20];
const RING_RADII: [number, number] = [54, 27];
const RING_GROUND = '#d8cba6';

/** Place forte : donjon, tours carrées massives et porte double. */
const drawStronghold: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 62, 12);
  pen.addPart(-50, () => drawSquareTower(pen, -13, -34, 22, 40, { depth: 14, flag: darkWood }));
  pen.addPart(-45, () => {
    drawSquareTower(pen, -31, -30, 11, 28, { depth: 8, windows: 1 });
    drawSquareTower(pen, 20, -29, 11, 30, { depth: 8, windows: 1 });
  });
  addHouses(pen, { wall: cream, roof: darkSlate, hasChimney: false }, STRONGHOLD_HOUSES);
  pen.addPart(-5, () => {
    drawWall(pen, '-47,-3 -30,1 -10,4', 13);
    drawWall(pen, '12,4 32,1 48,-3', 13, { dark: 0.2 });
    for (const x of [-57, 41]) drawSquareTower(pen, x, -1, 13, 25, { depth: 8, windows: 1 });
  });
  pen.addPart(6, () => {
    for (const x of [-15, 5]) drawSquareTower(pen, x, 6, 11, 25, { depth: 7, windows: 1 });
    pen.outlinedFace(rectangle(-4, 6, 10, 15), stone, 1.25, { dark: 0.3 });
    drawPortal(pen, 0.6, 6, 7.6, 12);
  });
};

/** Forteresse au sommet d'un rocher, ville basse à son pied. */
const drawCragCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 6, 62, 11);
  pen.addPart(-99, () => drawMound(pen, CRAG, rock, { isRocky: true, tufts: 26 }));
  pen.addPart(-70, () => {
    drawRoundTower(pen, -17, -50, 5.6, 26, { top: 'crenel', flag: darkWood });
    drawSquareTower(pen, -7, -52, 14, 36, { depth: 9, top: 'spire', roof: darkSlate, roofHeight: 20 });
    drawRoundTower(pen, 20, -49, 5.6, 21, { roof: darkSlate, roofHeight: 16 });
    drawWall(pen, '-22,-47 -8,-42 10,-42 25,-47', 9);
    drawGate(pen, 1, -41, 11, 13);
  });
  pen.addPart(-60, () => drawPath(pen, '1,-40 9,-33 -8,-26 -13,-18 6,-12 10,-4 2,4', 7));
  addHouses(pen, { wall: cream, roof: darkSlate, hasChimney: true }, CRAG_CITY_HOUSES);
};

/** Cité vue de haut : enceinte complète autour d'une église. */
const drawRingedCity: SettlementDrawing = (pen) => {
  const { PI } = Math,
    arc = (from: number, to: number) => ellipseArc(RING_CENTER, RING_RADII, from * PI, to * PI, 6),
    pointAt = (turn: number) => arc(turn, turn)[0];
  drawGroundShadow(pen, 2, 2, 64, 26);
  pen.addPart(-99, () => {
    pen.face([...arc(0, 1.67), ...arc(1.67, 2)], RING_GROUND, { shade: 0.3 });
    drawWall(pen, arc(1, 1.5), 9, { dark: 0.45, shade: 0.2 });
    drawWall(pen, arc(1.5, 2), 9, { dark: 0.5, shade: 0.3 });
  });
  for (const [x, y] of [1.22, 1.5, 1.78].map(pointAt))
    pen.addPart(-97, () => drawRoundTower(pen, x, y + 1, 5, 18, { top: 'crenel', merlons: 4 }));
  const churchLook = { naveWidth: 20, towerHeight: 28, spireHeight: 20, spire: darkSlate, roof: slate };
  pen.addPart(-34, () => drawChurch(pen, -14, -26, churchLook));
  addHouses(pen, { wall: cream, roof: slate, hasChimney: false }, RINGED_CITY_HOUSES);
  pen.addPart(-3, () => {
    drawWall(pen, arc(1, 0.52), 11);
    drawWall(pen, arc(0.42, 0), 11, { dark: 0.2 });
  });
  [1, 0, 0.77, 0.23]
    .map(pointAt)
    .forEach(([x, y], i) =>
      pen.addPart(i < 2 ? -2 : 5, () => drawRoundTower(pen, x, y + 2, 5.6, 20, { top: 'crenel', merlons: 4 })),
    );
  pen.addPart(8, () => drawGate(pen, -1, 10, 18, 21));
};

/** Dans l'ordre du bouton « Aspect ». */
export const BRIGANDINE_CITIES = [drawStronghold, drawCragCity, drawRingedCity];
