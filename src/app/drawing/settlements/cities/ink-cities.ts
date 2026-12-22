/**
 * ink-cities
 * Les trois villes du style à l'encre : ville aux clochers, ville au pont, ville haute à la cathédrale.
 */
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawLeafyTree, drawTuft } from '../buildings/greenery.js';
import { drawGroundShadow, drawMound, drawRipple } from '../buildings/ground.js';
import { addHouses, type HouseRow } from '../buildings/houses.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawChurch, drawSquareTower } from '../buildings/square-towers.js';
import { drawGate, drawWall } from '../buildings/walls.js';
import { drawCathedral } from '../buildings/western-landmarks.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { drawMasonry, patchOf, surfaceBetween } from '../tools/textures.js';

const { red, darkRed, darkSlate, cream, stone, grass, river, earth, opening } = SETTLEMENT_COLORS;

const PLAIN_HOUSES = { wall: cream, roof: darkRed, hasChimney: false };
const STEEPLE_CITY_HOUSES: HouseRow[] = [
  ['gable', -47, -18, 11, 13, 11, { depth: 10 }],
  ['gable', -24, -20, 12, 15, 12, { depth: 10, stepped: true }],
  ['gable', 10, -20, 11, 14, 11, { depth: 11 }],
  ['eave', 33, -17, 13, 10, 10],
  ['eave', -37, -8, 15, 10, 10, { timber: true }],
  ['gable', -13, -9, 12, 15, 12, { depth: 10, timber: true }],
  ['gable', 12, -8, 12, 13, 11, { depth: 11, stepped: true }],
  ['eave', -54, 1, 14, 9, 9, { hasChimney: true }],
  ['gable', -26, 3, 12, 12, 11, { depth: 11 }],
  ['eave', -1, 4, 15, 10, 9, { hasChimney: true }],
  ['gable', 29, 3, 12, 12, 11, { depth: 11, timber: true }],
];
const BRIDGE_CITY_HOUSES: HouseRow[] = [
  ['eave', -48, -22, 13, 9, 8],
  ['gable', -16, -22, 11, 12, 10, { depth: 9, stepped: true }],
  ['gable', 32, -22, 11, 11, 9, { depth: 9 }],
  ['eave', -35, -14, 14, 9, 8, { timber: true }],
  ['gable', 2, -15, 11, 12, 10, { depth: 9 }],
  ['eave', 20, -14, 13, 9, 8, { hasChimney: true }],
];
const RIVER_FAR_BANK = '-74,4 -40,-1 -10,2 20,1 46,-4 76,-2';
const RIVER_NEAR_BANK = '76,9 44,9 14,14 -20,14 -74,17';
const RIVER_HALF_WIDTH = 68;
/** Pont : les quatre coins de sa chaussée. */
const DECK: [Point, Point, Point, Point] = [
  [1, -1],
  [15, -1],
  [-24, 17],
  [-38, 17],
];
const BRIDGE_ARCH = '-0.1,1 -0.09,0.66 -0.04,0.46 0.03,0.46 0.09,0.68 0.1,1';
const CATHEDRAL_CITY_HOUSES: HouseRow[] = [
  ['eave', -43, -9, 13, 8, 8],
  ['gable', -26, -8, 10, 10, 9, { depth: 8, stepped: true }],
  ['eave', -11, -6, 13, 8, 8, { timber: true }],
  ['gable', 9, -7, 10, 10, 9, { depth: 8 }],
  ['eave', 26, -9, 13, 8, 8],
];
const CATHEDRAL_MOUND = '-54,4 -46,-10 -34,-24 -20,-34 0,-38 22,-34 36,-24 48,-10 56,4 0,10 -54,4';

/** Silhouette serrée de pignons et de flèches. */
const drawSteepleCity: SettlementDrawing = (pen) => {
  const steeple = { wall: cream, top: 'spire', hasBelfry: true } as const;
  drawGroundShadow(pen, 2, 4, 58, 10);
  pen.addPart(-60, () => {
    drawSquareTower(pen, -34, -27, 9, 34, { ...steeple, depth: 6, roofHeight: 24, hasCross: true, windows: 1 });
    drawSquareTower(pen, -6, -30, 12, 40, { ...steeple, wall: stone, depth: 8, roofHeight: 27, hasCross: true });
    drawSquareTower(pen, 24, -27, 10, 30, { ...steeple, depth: 7, roofHeight: 20, windows: 1 });
  });
  addHouses(pen, PLAIN_HOUSES, STEEPLE_CITY_HOUSES);
  pen.addPart(5, () => {
    drawLeafyTree(pen, -58, 5, 4);
    drawLeafyTree(pen, 56, 4, 4.4);
    for (const x of [-34, 20, 48]) drawTuft(pen, x, 8);
  });
};

/** Ville au pont : la porte donne sur la rivière et son pont de pierre. */
const drawBridgeCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, -2, 0, 60, 13);
  pen.addPart(-50, () =>
    drawRoundTower(pen, -26, -30, 8, 34, { roof: darkSlate, roofHeight: 24, slits: 2, flag: red }),
  );
  pen.addPart(-49, () => drawChurch(pen, 4, -31, { naveWidth: 18, towerHeight: 25, spireHeight: 21 }));
  addHouses(pen, PLAIN_HOUSES, BRIDGE_CITY_HOUSES);
  pen.addPart(-8, () => {
    drawWall(pen, '-54,-14 -40,-7 -20,-4 0,-3', 11);
    drawWall(pen, '20,-5 28,-6 42,-9 54,-16', 11, { dark: 0.2 });
    drawRoundTower(pen, -54, -12, 5.6, 21, { top: 'crenel', merlons: 4 });
    drawRoundTower(pen, 54, -13, 5.6, 21, { top: 'crenel', merlons: 4 });
  });
  pen.addPart(-3, () =>
    pen.drawFaded(() => drawCityRiver(pen), {
      from: [-RIVER_HALF_WIDTH, 0],
      to: [RIVER_HALF_WIDTH, 0],
      stops: [
        [0, 0],
        [0.2, 1],
        [0.8, 1],
        [1, 0],
      ],
    }),
  );
  pen.addPart(-2, () => {
    drawCityBridge(pen);
    drawSquareTower(pen, -1, -1, 18, 23, { depth: 8, windows: 0, flag: red });
    drawPortal(pen, 8, -1, 8.4, 13);
  });
};

/** Rivière au pied de la ville, et ses rides. */
function drawCityRiver(pen: SettlementPen) {
  const farBank = readPoints(RIVER_FAR_BANK),
    nearBank = readPoints(RIVER_NEAR_BANK);
  pen.fill([...farBank, ...nearBank], pen.color(river));
  pen.line(farBank, 1);
  pen.line(nearBank, 0.9, 0.8);
  for (let i = 0; i < 34; i++) {
    const x = pen.random(-66, 66);
    drawRipple(pen, x, pen.random(4, 12) - Math.max(0, x) * 0.07, 0.55);
  }
}

/** Pont de pierre à trois arches. */
function drawCityBridge(pen: SettlementPen) {
  const [startLeft, startRight, endRight, endLeft] = DECK,
    deck = surfaceBetween(...DECK),
    side = surfaceBetween(
      [startRight[0], startRight[1] - 3],
      [endRight[0], endRight[1] - 3],
      [endRight[0], endRight[1] + 3],
      [startRight[0], startRight[1] + 8],
    );
  const parapet: [Point, Point, Point, Point] = [
    [startLeft[0], startLeft[1] - 3],
    [endLeft[0], endLeft[1] - 3],
    endLeft,
    startLeft,
  ];
  const stones = (at: typeof side, rows: number, columns: number, density: number) => () =>
    drawMasonry(pen, at, rows, columns, density);
  pen.face(DECK, earth, { shade: 0.2 });
  for (let i = 1; i < 12; i++)
    pen.line([deck(0.08, i / 12), deck(0.5, i / 12 + 0.01), deck(0.92, i / 12)], 0.5, 0.5, 2);
  const parapetStones = stones(surfaceBetween(...parapet), 1, 9, 0.8);
  pen.outlinedFace(parapet, stone, 1, { dark: 0.15, shade: 0.2, drawTexture: parapetStones });
  pen.face(patchOf(side, 0, 0, 1, 1), stone, { dark: 0.2, shade: 0.3, drawTexture: stones(side, 4, 11, 0.7) });
  for (const center of [0.22, 0.5, 0.78]) {
    const arch = pointsAround([center, 0], BRIDGE_ARCH).map(([u, v]) => side(u, v));
    pen.fill(arch, pen.color(opening));
    pen.line(arch, 1);
  }
  pen.outline(patchOf(side, 0, 0, 1, 1), 1.2);
  pen.segment(side(0, 0.3), side(1, 0.3), 0.7, 0.8);
}

/** Ville haute : deux enceintes en gradins et une cathédrale. */
const drawCathedralCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 5, 60, 11);
  pen.addPart(-90, () => drawMound(pen, CATHEDRAL_MOUND, grass, { tufts: 14 }));
  pen.addPart(-60, () => drawCathedral(pen));
  pen.addPart(-50, () => {
    drawWall(pen, '-32,-29 -18,-23 2,-21 24,-23 38,-29', 9);
    for (const x of [-32, 38]) drawRoundTower(pen, x, -27, 4.6, 16, { roof: darkSlate, roofHeight: 13 });
  });
  addHouses(pen, PLAIN_HOUSES, CATHEDRAL_CITY_HOUSES);
  pen.addPart(0, () => {
    drawWall(pen, '-53,-4 -36,4 -10,8', 10);
    drawWall(pen, '10,8 38,4 55,-4', 10, { dark: 0.2 });
    for (const x of [-53, 55]) drawRoundTower(pen, x, -2, 5.4, 19, { roof: darkSlate, roofHeight: 14 });
    drawGate(pen, -1, 10, 17, 19);
  });
};

/** Dans l'ordre du bouton « Aspect ». */
export const INK_CITIES = [drawSteepleCity, drawBridgeCity, drawCathedralCity];
