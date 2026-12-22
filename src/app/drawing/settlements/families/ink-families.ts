/**
 * ink-families
 * Les trois architectures du style à l'encre : ville aux clochers, ville au pont, ville à la cathédrale.
 */
import { type CastleLook, castleDrawing, keepDrawing, towerDrawing } from '../buildings/castles.js';
import { drawHaystack, drawWell } from '../buildings/small-props.js';
import { drawSquareTower } from '../buildings/square-towers.js';
import { drawRowboat } from '../buildings/stilts.js';
import { drawCathedral } from '../buildings/western-landmarks.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing } from '../tools/settlement-pen.js';
import {
  chapel,
  greatChurch,
  type HouseModel,
  landmark,
  pitchedHouses,
  plantLeafyTree,
  type SettlementFamily,
} from './settlement-family.js';

const { red, darkRed, darkSlate, cream, stone, grass } = SETTLEMENT_COLORS;

const TOWN_HOUSES: HouseModel[] = [
  ['gable', 12, 13, 11, { depth: 10 }],
  ['eave', 14, 10, 9],
  ['gable', 12, 14, 11, { depth: 10, stepped: true }],
  ['eave', 13, 9, 9, { timber: true }],
  ['gable', 11, 12, 10, { depth: 10, timber: true }],
];
const SPIRED_FORTRESS: CastleLook = { wall: cream, roof: darkRed, flag: red, tower: 'spire' };
const SLATE_FORTRESS: CastleLook = { wall: stone, roof: darkSlate, flag: red, tower: 'cone' };

/** Grande église et un second clocher derrière elle. */
const drawTwinChurches: SettlementDrawing = (pen) => {
  const look = { depth: 6, wall: cream, top: 'spire', roofHeight: 22, hasBelfry: true, hasCross: true } as const;
  drawSquareTower(pen, 13, -4, 9, 30, look);
  greatChurch({ towerHeight: 40, spireHeight: 30, hasStones: true })(pen);
};

/** Grande église et la tour de guet du pont. */
const drawChurchAndTower: SettlementDrawing = (pen) => {
  towerDrawing('cone', SLATE_FORTRESS)(pen, -22, 0, 8, 36, red);
  greatChurch({ towerHeight: 28, spireHeight: 23 })(pen);
};

/** La cathédrale, ramenée au point où l'on pose un monument. */
const drawCenteredCathedral: SettlementDrawing = (pen) => pen.drawAt(5, 38, 1, drawCathedral);

const STEEPLES: SettlementFamily = {
  arrangement: 0,
  drawHouse: pitchedHouses({ wall: cream, roof: darkRed }, TOWN_HOUSES),
  drawTree: plantLeafyTree,
  props: [drawWell, drawHaystack],
  landmarks: {
    village: landmark(chapel({ towerHeight: 23, spireHeight: 21 })),
    town: landmark(greatChurch({ towerHeight: 28, spireHeight: 25 })),
    city: landmark(drawTwinChurches),
    capital: landmark(castleDrawing(SPIRED_FORTRESS, 0), 1.06),
  },
  drawCastle: castleDrawing({ ...SPIRED_FORTRESS, hasHall: true }, 1),
  drawTower: towerDrawing('spire', { ...SPIRED_FORTRESS, wall: stone }),
  wallColor: stone,
};

const BRIDGE: SettlementFamily = {
  arrangement: 1,
  drawHouse: pitchedHouses({ wall: cream, roof: darkRed }, TOWN_HOUSES.slice(1)),
  drawTree: plantLeafyTree,
  props: [drawRowboat, drawWell],
  landmarks: {
    village: landmark(chapel()),
    town: landmark(keepDrawing('cone', SLATE_FORTRESS, 7.6, 30)),
    city: landmark(drawChurchAndTower),
    capital: landmark(castleDrawing({ ...SLATE_FORTRESS, keep: 'square' }, 1), 1.06),
  },
  drawCastle: castleDrawing({ ...SLATE_FORTRESS, tower: 'round', keep: 'cone' }, 0),
  drawTower: towerDrawing('round', SLATE_FORTRESS),
  wallColor: stone,
  townFence: 'wall',
  hasRiver: true,
};

const CATHEDRAL: SettlementFamily = {
  arrangement: 2,
  drawHouse: pitchedHouses({ wall: cream, roof: darkRed }, TOWN_HOUSES.slice().reverse()),
  drawTree: plantLeafyTree,
  props: [drawHaystack, drawWell],
  landmarks: {
    village: landmark(chapel({ spire: darkSlate })),
    town: landmark(drawCenteredCathedral, 0.6),
    city: landmark(drawCenteredCathedral, 0.95),
    capital: landmark(drawCenteredCathedral, 1.08),
  },
  drawCastle: castleDrawing({ ...SLATE_FORTRESS, keep: 'spire', hasHall: true }, 2),
  drawTower: towerDrawing('cone', SLATE_FORTRESS),
  wallColor: stone,
  townFence: 'wall',
  hillColor: grass,
};

/** Dans l'ordre du bouton « Aspect ». */
export const INK_FAMILIES = [STEEPLES, BRIDGE, CATHEDRAL];
