/**
 * painted-families
 * Les quatre architectures du style peint : cité blanche aux toits bleus, cité des dômes, cité en terrasses et cité
 * du désert. Les lieux en terrasses ont leurs propres mises en page (`layouts/terrace-layouts.ts`).
 */
import {
  type CastleLook,
  castleDrawing,
  type FortressColors,
  keepDrawing,
  towerDrawing,
} from '../buildings/castles.js';
import { drawDesertPalace, drawFlatHouse, drawHangingGreens, drawWindTower } from '../buildings/eastern.js';
import { drawDomedHouse, drawMinaret, drawMosque } from '../buildings/mosque.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawHaystack, drawWell } from '../buildings/small-props.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing } from '../tools/settlement-pen.js';
import {
  flatHouses,
  type HouseModel,
  landmark,
  type Landmark,
  pitchedHouses,
  plantCypress,
  plantPalm,
  type SettlementFamily,
} from './settlement-family.js';

const { white, blue, teal, copper, red, gold, sand, darkSand, clay, ivory, darkIvory, paleGold } = SETTLEMENT_COLORS;

const BLUE_HOUSES: HouseModel[] = [
  ['eave', 14, 9, 8],
  ['gable', 11, 12, 9, { depth: 9 }],
  ['eave', 13, 9, 8, { roof: teal }],
  ['gable', 11, 10, 9, { depth: 9 }],
];
const COPPER_HOUSES: HouseModel[] = [
  ['eave', 13, 8, 7],
  ['gable', 10, 10, 8, { depth: 8 }],
  ['eave', 12, 8, 7, { roof: red }],
  ['gable', 10, 9, 8, { depth: 8 }],
];
const WHITE_FORTRESS: CastleLook = { wall: white, roof: blue, flag: gold, tower: 'cone' };
const COPPER_FORTRESS: CastleLook = { wall: white, roof: copper, flag: gold, tower: 'cone', keep: 'square' };
const GOLDEN_FORTRESS: FortressColors = { wall: paleGold, roof: gold, flag: red, arched: false };
const DESERT_FORTRESS: FortressColors = { wall: darkSand, roof: red, flag: red, arched: false };
const DESERT_WALL = '#ecd0a0';
/** Flèches du palais blanc : x, y, rayon et hauteur, du fond vers l'avant. */
const PALACE_SPIRES = [
  [-25, -20, 5, 36],
  [26, -20, 5, 32],
  [-13, -19, 5.4, 47],
  [14, -19, 5.4, 43],
  [0, -14, 7.8, 52],
];

/** Palais de la cité blanche : cinq flèches bleues derrière une courtine. */
const drawWhitePalace: SettlementDrawing = (pen) => {
  for (const [x, y, radius, height] of PALACE_SPIRES) {
    const flag = x ? undefined : gold;
    drawRoundTower(pen, x, y, radius, height, { wall: white, roof: blue, roofHeight: radius * 3, slits: 2, flag });
  }
  castleDrawing({ ...WHITE_FORTRESS, isFrontOnly: true }, 1)(pen);
};

/** Mosquée posée comme un monument, avec un ou deux minarets. */
function mosqueLandmark(minarets: 1 | 2, scale: number): Landmark {
  return landmark((pen) => pen.drawAt(-4, 20, 1, () => drawMosque(pen, minarets)), scale);
}

/** Petite mosquée de village : une maison à coupole et son minaret. */
const drawVillageMosque: SettlementDrawing = (pen) => {
  drawMinaret(pen, -15, -2, 40);
  drawDomedHouse(pen, -9, 0, 16, 11, { dome: gold });
};

/** Château à coupole de la cité des dômes. */
const drawDomedCastle: SettlementDrawing = (pen) => {
  drawDomedHouse(pen, -14, -16, 24, 27, { dome: gold });
  castleDrawing({ ...GOLDEN_FORTRESS, tower: 'square', isKeepless: true }, 0)(pen);
};

/** Palais de petite ville du désert : une tour à vent et deux terrasses. */
const drawWindTowerHouse: SettlementDrawing = (pen) => {
  drawWindTower(pen, -16, -3, 8, 34, red);
  drawFlatHouse(pen, [-7, 0, 20, 15, { depth: 11, hasDoor: true, wall: darkSand }]);
  drawHangingGreens(pen, -6, -15.5, 19);
  drawFlatHouse(pen, [0, -16, 12, 11, { depth: 7, wall: clay }]);
};

/** Palais du désert, ramené au point où l'on pose un monument. */
const drawCenteredDesertPalace: SettlementDrawing = (pen) => pen.drawAt(1, 30, 1, drawDesertPalace);

/** Château du désert, sa terrasse plantée derrière la courtine. */
const drawDesertCastle: SettlementDrawing = (pen) => {
  drawFlatHouse(pen, [-14, -16, 24, 25, { depth: 13, wall: clay }]);
  drawHangingGreens(pen, -13, -41.5, 23);
  castleDrawing({ ...DESERT_FORTRESS, tower: 'square', isKeepless: true }, 0)(pen);
};

const WHITE_CITY: SettlementFamily = {
  arrangement: 0,
  drawHouse: pitchedHouses({ wall: white, roof: blue, arched: true }, BLUE_HOUSES),
  drawTree: plantCypress,
  props: [drawWell, drawHaystack],
  landmarks: {
    village: landmark(keepDrawing('cone', WHITE_FORTRESS, 4.8, 20)),
    town: landmark(castleDrawing(WHITE_FORTRESS, 1), 0.62),
    city: landmark(castleDrawing(WHITE_FORTRESS, 0)),
    capital: landmark(drawWhitePalace),
  },
  drawCastle: castleDrawing(WHITE_FORTRESS, 2),
  drawTower: towerDrawing('cone', WHITE_FORTRESS),
  wallColor: white,
  townFence: 'wall',
};

const DOMES: SettlementFamily = {
  arrangement: 1,
  drawHouse: flatHouses([ivory, darkIvory, DESERT_WALL]),
  drawTree: plantPalm,
  props: [drawWell, plantPalm],
  landmarks: {
    village: landmark(drawVillageMosque),
    town: mosqueLandmark(1, 0.62),
    city: mosqueLandmark(2, 1),
    capital: mosqueLandmark(2, 1.14),
  },
  capitalSides: [],
  drawCastle: drawDomedCastle,
  drawTower: towerDrawing('square', GOLDEN_FORTRESS),
  wallColor: paleGold,
  townFence: 'wall',
};

/** Seuls ses maisons, son château et sa tour servent : le reste est en terrasses. */
const TERRACES: SettlementFamily = {
  ...WHITE_CITY,
  arrangement: 2,
  drawHouse: pitchedHouses({ wall: white, roof: copper, arched: true }, COPPER_HOUSES),
  drawCastle: castleDrawing(COPPER_FORTRESS, 0),
  drawTower: towerDrawing('cone', COPPER_FORTRESS),
};

const DESERT: SettlementFamily = {
  arrangement: 0,
  drawHouse: flatHouses([sand, darkSand, clay]),
  drawTree: plantPalm,
  props: [plantPalm, drawWell],
  landmarks: {
    village: landmark((pen) => drawWindTower(pen, -5, 0, 8, 27, red)),
    town: landmark(drawWindTowerHouse),
    city: landmark(drawCenteredDesertPalace, 0.95),
    capital: landmark(drawCenteredDesertPalace, 1.14),
  },
  drawCastle: drawDesertCastle,
  drawTower: towerDrawing('square', DESERT_FORTRESS),
  wallColor: DESERT_WALL,
  townFence: 'wall',
};

/** Dans l'ordre du bouton « Aspect » ; les terrasses se dessinent à part. */
export const PAINTED_FAMILIES = { whiteCity: WHITE_CITY, domes: DOMES, terraces: TERRACES, desert: DESERT };
