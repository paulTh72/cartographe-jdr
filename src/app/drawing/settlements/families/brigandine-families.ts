/**
 * brigandine-families
 * Les trois architectures de la brigandine : place forte carrée, ville sous l'éperon, cité dans son enceinte ronde.
 */
import { type CastleLook, castleDrawing, keepDrawing, towerDrawing } from '../buildings/castles.js';
import { drawHaystack, drawWell } from '../buildings/small-props.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import {
  greatChurch,
  type HouseModel,
  landmark,
  pitchedHouses,
  plantLeafyTree,
  type SettlementFamily,
} from './settlement-family.js';

const { slate, darkSlate, cream, stone, darkWood, rock } = SETTLEMENT_COLORS;

const SLATE_HOUSES: HouseModel[] = [
  ['eave', 13, 9, 8],
  ['gable', 10, 11, 9, { depth: 9 }],
  ['eave', 14, 8, 8, { roof: slate }],
  ['gable', 11, 10, 8, { depth: 9, roof: slate }],
];
const FORTRESS: CastleLook = { wall: stone, roof: darkSlate, flag: darkWood, tower: 'square' };
const CRAG_FORTRESS: CastleLook = { ...FORTRESS, tower: 'round', keep: 'spire' };
const squareKeep = landmark(keepDrawing('square', FORTRESS, 8, 32));

const STRONGHOLD: SettlementFamily = {
  arrangement: 0,
  drawHouse: pitchedHouses({ wall: cream, roof: darkSlate }, SLATE_HOUSES),
  drawTree: plantLeafyTree,
  props: [drawHaystack, drawWell],
  landmarks: {
    village: landmark(keepDrawing('square', FORTRESS, 5, 21)),
    town: squareKeep,
    city: landmark(castleDrawing(FORTRESS, 1)),
    capital: landmark(castleDrawing(FORTRESS, 0), 1.06),
  },
  capitalSides: [landmark(squareKeep.draw, 0.8), landmark(squareKeep.draw, 0.8)],
  drawCastle: castleDrawing(FORTRESS, 0),
  drawTower: towerDrawing('square', FORTRESS),
  wallColor: stone,
  townFence: 'palisade',
};

const CRAG: SettlementFamily = {
  arrangement: 1,
  drawHouse: pitchedHouses({ wall: cream, roof: darkSlate }, SLATE_HOUSES.slice().reverse()),
  drawTree: plantLeafyTree,
  props: [drawWell, drawHaystack],
  landmarks: {
    village: landmark(keepDrawing('spire', FORTRESS, 4.6, 19)),
    town: landmark(castleDrawing(CRAG_FORTRESS, 1), 0.62),
    city: landmark(castleDrawing(CRAG_FORTRESS, 2)),
    capital: landmark(castleDrawing({ ...CRAG_FORTRESS, tower: 'cone' }, 0), 0.92),
  },
  drawCastle: castleDrawing(CRAG_FORTRESS, 1),
  drawTower: towerDrawing('round', FORTRESS),
  wallColor: stone,
  townFence: 'palisade',
  hillColor: rock,
  isRocky: true,
};

const RINGED: SettlementFamily = {
  arrangement: 2,
  drawHouse: pitchedHouses({ wall: cream, roof: slate }, SLATE_HOUSES),
  drawTree: plantLeafyTree,
  props: [drawHaystack, drawWell],
  landmarks: {
    village: landmark(keepDrawing('round', FORTRESS, 5.4, 20)),
    town: landmark(greatChurch({ spire: darkSlate, roof: slate, towerHeight: 24, spireHeight: 19 })),
    city: landmark(greatChurch({ spire: darkSlate, roof: slate, towerHeight: 33, spireHeight: 26 })),
    capital: landmark(castleDrawing({ ...FORTRESS, tower: 'round' }, 2), 1.06),
  },
  drawCastle: castleDrawing({ ...FORTRESS, tower: 'round' }, 2),
  drawTower: towerDrawing('round', FORTRESS),
  wallColor: stone,
  townFence: 'wall',
  hasRingWall: true,
};

/** Dans l'ordre du bouton « Aspect ». */
export const BRIGANDINE_FAMILIES = [STRONGHOLD, CRAG, RINGED];
