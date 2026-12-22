/**
 * watercolor-families
 * Les trois architectures de l'aquarelle : ville close de tuiles, ville perchée, ville marchande à colombages.
 */
import { type CastleLook, castleDrawing, keepDrawing, towerDrawing } from '../buildings/castles.js';
import { drawHaystack, drawWell } from '../buildings/small-props.js';
import { drawTownBelfry } from '../buildings/western-landmarks.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import {
  chapel,
  greatChurch,
  type HouseModel,
  landmark,
  pitchedHouses,
  plantLeafyTree,
  type SettlementFamily,
} from './settlement-family.js';

const { red, darkRed, slate, blue, brown, cream, ochre, stone, gold, grass } = SETTLEMENT_COLORS;

const TILED_HOUSES: HouseModel[] = [
  ['eave', 14, 9, 8],
  ['gable', 11, 11, 8, { depth: 9, timber: true }],
  ['eave', 13, 9, 8, { roof: darkRed, wall: cream }],
  ['gable', 10, 10, 8, { depth: 9, wall: ochre }],
  ['eave', 13, 8, 8, { roof: brown }],
];
const TIMBER_HOUSES: HouseModel[] = [
  ['gable', 12, 17, 11, { depth: 11 }],
  ['eave', 15, 11, 10, { roof: darkRed }],
  ['gable', 12, 15, 11, { depth: 11, roof: darkRed, lit: true }],
  ['gable', 12, 18, 11, { depth: 11, roof: slate }],
  ['eave', 14, 10, 10, { roof: brown }],
];
const TILED_FORTRESS: CastleLook = { wall: stone, roof: red, flag: red, tower: 'cone' };
const SLATE_FORTRESS: CastleLook = { ...TILED_FORTRESS, roof: slate };

const WALLED: SettlementFamily = {
  arrangement: 0,
  drawHouse: pitchedHouses({ roof: red }, TILED_HOUSES),
  drawTree: plantLeafyTree,
  props: [drawHaystack, drawWell],
  landmarks: {
    village: landmark(chapel({ roof: darkRed })),
    town: landmark(greatChurch({ roof: darkRed, towerHeight: 25, spireHeight: 21 })),
    city: landmark(greatChurch({ roof: darkRed, towerHeight: 34, spireHeight: 27 })),
    capital: landmark(castleDrawing({ ...SLATE_FORTRESS, keep: 'square', flag: blue }, 0), 1.06),
  },
  drawCastle: castleDrawing({ ...TILED_FORTRESS, keep: 'square' }, 0),
  drawTower: towerDrawing('cone', TILED_FORTRESS),
  wallColor: stone,
  townFence: 'wall',
};

const HILLTOP: SettlementFamily = {
  arrangement: 1,
  drawHouse: pitchedHouses({ roof: red }, TILED_HOUSES.slice().reverse()),
  drawTree: plantLeafyTree,
  props: [drawWell, drawHaystack],
  landmarks: {
    village: landmark(keepDrawing('cone', SLATE_FORTRESS, 5, 20)),
    town: landmark(castleDrawing(SLATE_FORTRESS, 1), 0.62),
    city: landmark(castleDrawing({ ...SLATE_FORTRESS, keep: 'square' }, 1)),
    capital: landmark(castleDrawing({ ...SLATE_FORTRESS, keep: 'square', hasHall: true }, 2), 1.06),
  },
  drawCastle: castleDrawing(SLATE_FORTRESS, 1),
  drawTower: towerDrawing('cone', SLATE_FORTRESS),
  wallColor: stone,
  townFence: 'palisade',
  hillColor: grass,
};

const MARKET: SettlementFamily = {
  arrangement: 2,
  drawHouse: pitchedHouses({ timber: true, roof: red }, TIMBER_HOUSES),
  drawTree: plantLeafyTree,
  props: [drawWell, drawHaystack],
  landmarks: {
    village: landmark((pen) => drawTownBelfry(pen, -4.2, 0, 0.6)),
    town: landmark((pen) => drawTownBelfry(pen, -5.95, 0, 0.85)),
    city: landmark((pen) => drawTownBelfry(pen, -8.4, 0, 1.2)),
    capital: landmark(castleDrawing({ ...SLATE_FORTRESS, tower: 'spire', wall: cream, flag: gold }, 0), 1.06),
  },
  drawCastle: castleDrawing({ ...TILED_FORTRESS, tower: 'spire', wall: cream, hasHall: true }, 2),
  drawTower: towerDrawing('spire', SLATE_FORTRESS),
  wallColor: stone,
  hasStalls: true,
};

/** Dans l'ordre du bouton « Aspect ». */
export const WATERCOLOR_FAMILIES = [WALLED, HILLTOP, MARKET];
