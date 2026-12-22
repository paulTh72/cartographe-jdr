/**
 * watercolor-cities
 * Les trois villes de l'aquarelle, dessinées une par une : ville close, ville perchée, ville marchande.
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { drawLeafyTree, drawTuft } from '../buildings/greenery.js';
import { drawGroundShadow, drawMound, drawPath } from '../buildings/ground.js';
import { addHouses, type HouseRow } from '../buildings/houses.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawStall } from '../buildings/small-props.js';
import { drawChurch, drawSquareTower } from '../buildings/square-towers.js';
import { drawWall } from '../buildings/walls.js';
import { drawTownBelfry } from '../buildings/western-landmarks.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { rectangle } from '../tools/shapes.js';
import { drawTiles, surfaceBetween } from '../tools/textures.js';

const { red, darkRed, slate, blue, brown, cream, ochre, stone, wood, beam, grass, darkGreen } = SETTLEMENT_COLORS;

const WALLED_CITY_HOUSES: HouseRow[] = [
  ['eave', -40, -33, 14, 9, 8, { roof: darkRed }],
  ['gable', -23, -34, 10, 11, 8, { depth: 9, timber: true }],
  ['gable', 24, -34, 10, 10, 8, { depth: 10, roof: brown }],
  ['eave', -31, -23, 13, 9, 8, { timber: true }],
  ['gable', -12, -25, 11, 12, 9, { depth: 9, wall: ochre }],
  ['eave', 6, -25, 13, 9, 8, { roof: darkRed, wall: cream }],
  ['eave', 27, -22, 11, 8, 8, { depth: 7 }],
  ['eave', -18, -14, 13, 8, 8, { roof: brown, wall: cream }],
  ['gable', 7, -14, 11, 10, 8, { depth: 9, timber: true }],
  ['gable', -40, -14, 10, 8, 7, { depth: 8, wall: cream }],
  ['eave', 28, -12, 11, 7, 7, { depth: 7, roof: brown }],
  ['eave', -6, -8, 12, 7, 7, { hasChimney: false }],
];
const HILLTOP_CITY_HOUSES: HouseRow[] = [
  ['gable', -36, -22, 10, 9, 8, { depth: 8 }],
  ['eave', -23, -24, 12, 8, 7, { wall: cream, roof: darkRed }],
  ['eave', 20, -23, 12, 8, 7, { depth: 7 }],
  ['gable', -4, -23, 9, 9, 8, { depth: 8, timber: true }],
  ['eave', -48, -8, 13, 8, 8, { roof: brown }],
  ['eave', -14, -9, 12, 9, 8, { timber: true }],
  ['gable', 22, -9, 11, 10, 8, { depth: 9, wall: ochre }],
  ['eave', 39, -5, 11, 7, 7, { depth: 7, roof: darkRed }],
  ['gable', -34, 0, 11, 9, 8, { depth: 9, timber: true }],
  ['eave', -14, 6, 13, 8, 8, { roof: darkRed, wall: cream }],
  ['eave', 22, 6, 14, 8, 8],
];
const HILLTOP_MOUND =
  '-60,6 -52,-6 -40,-14 -30,-30 -17,-42 0,-47 17,-43 29,-30 41,-15 53,-6 60,6 30,11 0,12 -30,11 -60,6';
const MARKET_CITY_HOUSES: HouseRow[] = [
  ['gable', -36, -22, 12, 18, 11, { depth: 11, roof: darkRed }],
  ['gable', 15, -22, 12, 19, 11, { depth: 12, roof: slate }],
  ['gable', -53, -8, 13, 14, 11, { depth: 12, roof: brown }],
  ['gable', -26, -9, 13, 19, 12, { depth: 12, roof: red, lit: true }],
  ['gable', 6, -9, 13, 17, 12, { depth: 12, roof: darkRed, lit: true }],
  ['eave', 32, -8, 16, 12, 11, { depth: 9, roof: red }],
];

/** Ville close : clocher, toits de tuiles serrés et rempart arrondi. */
const drawWalledCity: SettlementDrawing = (pen) => {
  const towerLook = { roof: red, roofHeight: 16 };
  drawGroundShadow(pen, 2, 3, 62, 12);
  pen.addPart(-41, () => drawChurch(pen, -9, -41, { roof: darkRed, towerHeight: 27, spireHeight: 24, naveWidth: 18 }));
  addHouses(pen, { roof: red }, WALLED_CITY_HOUSES);
  pen.addPart(-7, () => drawWall(pen, '-49,-14 -41,-5 -24,1 -6,3', 11));
  pen.addPart(-6.5, () => drawWall(pen, '6,3 24,1 41,-5 49,-14', 11, { dark: 0.2 }));
  for (const x of [-49, 49]) pen.addPart(-6, () => drawRoundTower(pen, x, -12, 6.2, 22, towerLook));
  pen.addPart(4, () => drawWalledCityGate(pen));
  pen.addPart(8, () => {
    drawLeafyTree(pen, -32, 7, 5);
    drawLeafyTree(pen, -39, 4, 4, darkGreen);
    drawLeafyTree(pen, 36, 5, 4.6, darkGreen);
    drawTuft(pen, -20, 9);
    drawTuft(pen, 24, 9);
    drawTuft(pen, 46, 3);
  });
};

/** Porte entre deux tours rondes. */
function drawWalledCityGate(pen: SettlementPen) {
  drawPath(pen, '0,4 3,8 -3,14', 11);
  for (const x of [-9, 9]) drawRoundTower(pen, x, 4, 5.4, 19, { roof: red, roofHeight: 15 });
  pen.outlinedFace(rectangle(-4.6, 5, 9.2, 15), stone);
  drawPortal(pen, 0, 5, 7, 11);
}

/** Ville perchée : les maisons montent vers le château. */
const drawHilltopCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 6, 62, 11);
  pen.addPart(-99, () => drawMound(pen, HILLTOP_MOUND, grass, { tufts: 26 }));
  pen.addPart(-98, () => drawPath(pen, '2,-40 22,-32 14,-22 -14,-19 -22,-10 2,-3 14,3 8,13', 8));
  pen.addPart(-60, () => {
    drawRoundTower(pen, 12, -46, 5.4, 28, { roofHeight: 18, flag: red });
    drawSquareTower(pen, -9, -42, 14, 27, { depth: 9, windows: 2, flag: red });
    drawRoundTower(pen, -14, -41, 4.8, 21, { roofHeight: 15 });
    drawWall(pen, '-18,-40 -4,-35 12,-36 21,-40', 8);
    drawRoundTower(pen, 21, -39, 4.2, 14, { roofHeight: 12 });
  });
  addHouses(pen, { roof: red }, HILLTOP_CITY_HOUSES);
  pen.addPart(7, () => {
    drawLeafyTree(pen, -51, 5, 4.6, darkGreen);
    drawLeafyTree(pen, -44, 7, 4);
    drawLeafyTree(pen, 46, 7, 4.8);
    drawLeafyTree(pen, -29, -13, 3.2, darkGreen);
    drawLeafyTree(pen, 41, -16, 3.6, darkGreen);
  });
};

/** Ville marchande : hautes maisons à colombages et beffroi, sans rempart. */
const drawMarketCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 60, 11);
  pen.addPart(-30, () => drawTownBelfry(pen, -7, -26, 1.1));
  addHouses(pen, { timber: true }, MARKET_CITY_HOUSES);
  pen.addPart(-15, () => drawPath(pen, '8,-18 2,-6 3,4 -6,14', 15));
  pen.addPart(2, () => drawMarketHall(pen));
  pen.addPart(6, () => {
    drawStall(pen, 17, 7, red);
    drawStall(pen, 32, 7, blue);
    drawLeafyTree(pen, 52, 5, 5.4);
    drawLeafyTree(pen, -55, 6, 4.6, darkGreen);
    drawTuft(pen, -12, 10);
    drawTuft(pen, 12, 10);
  });
};

/** Halle ouverte, sur ses piliers de bois. */
function drawMarketHall(pen: SettlementPen) {
  const roof: [Point, Point, Point, Point] = [
    [-39, -16],
    [-23, -16],
    [-18, -5],
    [-44, -5],
  ];
  for (const x of [-40, -31, -22])
    pen.taperedLine(
      [
        [x, 5],
        [x, -5],
      ],
      2 * pen.inkWidth,
      pen.color(beam),
      0.9,
      1,
    );
  pen.fill(rectangle(-41, 4, 20, 9), pen.shadeColor(2));
  for (const x of [-41, -34.5, -28, -21.5]) pen.post([x, 5], [x, -6], 2.3, 1.3, wood);
  pen.outlinedFace(roof, brown, 1.3, { drawTexture: () => drawTiles(pen, surfaceBetween(...roof), 4, 9) });
}

/** Dans l'ordre du bouton « Aspect ». */
export const WATERCOLOR_CITIES = [drawWalledCity, drawHilltopCity, drawMarketCity];
