/**
 * pirate-families
 * Deux architectures du style pirate : ville coloniale et port à bastions. La troisième, le repaire sur pilotis, a ses
 * propres mises en page (`layouts/stilt-layouts.ts`).
 */
import { type CastleLook, castleDrawing, keepDrawing, towerDrawing } from '../buildings/castles.js';
import { drawHaystack, drawWell } from '../buildings/small-props.js';
import { drawMission } from '../buildings/western-landmarks.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing } from '../tools/settlement-pen.js';
import { type HouseModel, landmark, pitchedHouses, plantPalm, type SettlementFamily } from './settlement-family.js';

const { red, darkRed, cream, stone, blackFlag } = SETTLEMENT_COLORS;

const COLONIAL_HOUSES: HouseModel[] = [
  ['eave', 15, 9, 7],
  ['eave', 15, 14, 7, { floors: 2, roof: darkRed }],
  ['eave', 14, 8, 7, { roof: darkRed }],
  ['eave', 16, 10, 7],
];
const HARBOR_HOUSES: HouseModel[] = [
  ['eave', 15, 10, 8, { arched: true }],
  ['gable', 11, 12, 10, { depth: 9 }],
  ['eave', 14, 9, 8],
  ['gable', 10, 10, 9, { depth: 8 }],
];
const HARBOR_FORTRESS: CastleLook = { wall: stone, roof: darkRed, flag: blackFlag, tower: 'cone', keep: 'square' };
const COLONIAL_FORTRESS: CastleLook = { ...HARBOR_FORTRESS, tower: 'round', wall: cream, flag: red };

/** La mission, ramenée au point où l'on pose un monument. */
const drawCenteredMission: SettlementDrawing = (pen) => pen.drawAt(5, 25, 1, drawMission);

const COLONIAL: SettlementFamily = {
  arrangement: 0,
  drawHouse: pitchedHouses({ wall: cream, roof: red, arched: true }, COLONIAL_HOUSES),
  drawTree: plantPalm,
  props: [drawWell, plantPalm],
  landmarks: {
    village: landmark(drawCenteredMission, 0.62),
    town: landmark(drawCenteredMission, 0.85),
    city: landmark(drawCenteredMission, 1.15),
    capital: landmark(castleDrawing({ ...COLONIAL_FORTRESS, hasHall: true }, 0), 1.06),
  },
  capitalSides: [landmark(drawCenteredMission, 0.8), landmark(drawCenteredMission, 0.62)],
  drawCastle: castleDrawing(COLONIAL_FORTRESS, 2),
  drawTower: towerDrawing('round', COLONIAL_FORTRESS),
  wallColor: cream,
};

const BASTIONS: SettlementFamily = {
  arrangement: 2,
  drawHouse: pitchedHouses({ wall: cream, roof: darkRed }, HARBOR_HOUSES),
  drawTree: plantPalm,
  props: [plantPalm, drawHaystack],
  landmarks: {
    village: landmark(keepDrawing('square', HARBOR_FORTRESS, 5, 21)),
    town: landmark(keepDrawing('square', HARBOR_FORTRESS, 8, 30)),
    city: landmark(castleDrawing(HARBOR_FORTRESS, 2)),
    capital: landmark(castleDrawing(HARBOR_FORTRESS, 0), 1.06),
  },
  drawCastle: castleDrawing(HARBOR_FORTRESS, 2),
  drawTower: towerDrawing('square', HARBOR_FORTRESS),
  wallColor: stone,
  townFence: 'palisade',
  hasBastions: true,
};

/** Les architectures pirates posées sur la terre ferme. */
export const PIRATE_FAMILIES = { colonial: COLONIAL, bastions: BASTIONS };
