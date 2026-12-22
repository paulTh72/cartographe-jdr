/**
 * painted-cities
 * Les quatre villes du style peint : cité blanche, cité des dômes, cité en terrasses, cité du désert.
 */
import { pointsAround } from '../../ships/ship-surfaces.js';
import { drawDesertPalace, drawFlatHouse, drawPointedArch, type FlatHouseRow } from '../buildings/eastern.js';
import { drawCypress, drawLeafyTree, drawPalm } from '../buildings/greenery.js';
import { drawGroundShadow, drawPath, drawPool, drawWaterfall } from '../buildings/ground.js';
import { addHouses, drawHouse, type HouseRow } from '../buildings/houses.js';
import { drawDomedHouse, drawMosque } from '../buildings/mosque.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawSquareTower } from '../buildings/square-towers.js';
import { drawTerrace, drawTerracePalace } from '../buildings/terraces.js';
import { drawWall } from '../buildings/walls.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { rectangle } from '../tools/shapes.js';

const { white, blue, teal, copper, red, gold, sand, darkSand, clay, ivory, darkIvory, paleGold, pool, darkGreen } =
  SETTLEMENT_COLORS;

const WHITE_PATH = '#e6d3a4';
const SAND_PATH = '#ead4a0';
const BLUE_TOWER = { wall: white, roof: blue };
const WHITE_CITY_HOUSES: HouseRow[] = [
  ['eave', -41, -22, 14, 9, 8],
  ['gable', -22, -22, 11, 12, 9, { depth: 9 }],
  ['gable', 8, -22, 11, 12, 9, { depth: 9 }],
  ['eave', 27, -22, 12, 9, 8, { depth: 8 }],
  ['eave', -30, -12, 14, 9, 8, { roof: teal }],
  ['gable', -7, -13, 11, 11, 9, { depth: 9 }],
  ['eave', 15, -12, 13, 9, 8, { roof: teal }],
];
/** Les cinq flèches de la cité blanche : x, y, rayon, hauteur et hauteur du toit, du fond vers l'avant. */
const WHITE_CITY_SPIRES = [
  [-17, -34, 5.6, 34, 24],
  [18, -34, 5.6, 28, 22],
  [0, -34, 8.4, 41, 25],
  [9, -31, 4, 26, 17],
  [-9, -31, 4, 30, 18],
];
/** Au-dessus de ce rayon, une flèche a deux rangs de meurtrières. */
const TWO_SLITS_ABOVE = 5;
const DOME_CITY_HOUSES: FlatHouseRow[] = [
  [-37, -11, 14, 10, { hasDoor: true, awning: red, wall: ivory }],
  [19, -10, 15, 10, { hasDoor: true, awning: blue, wall: darkIvory }],
  [-19, -8, 11, 8, { wall: darkIvory }],
  [6, -8, 10, 8, { wall: ivory }],
];
const DESERT_CITY_HOUSES: FlatHouseRow[] = [
  [-47, -21, 14, 13, { wall: darkSand }],
  [32, -21, 13, 14, { wall: clay }],
  [-33, -13, 15, 12, { hasDoor: true, awning: red }],
  [-12, -14, 13, 15, { wall: clay, lit: true }],
  [6, -13, 14, 11, { hasDoor: true, awning: teal }],
  [25, -11, 14, 10, { wall: darkSand, hasDoor: true }],
];
const COPPER_HOUSES = { wall: white, roof: copper, hasChimney: false, arched: true };
const TERRACE_CITY_HOUSES: HouseRow[] = [
  ['eave', -52, -19, 13, 8, 7],
  ['eave', 38, -19, 12, 8, 7, { depth: 7 }],
  ['gable', -43, -10, 10, 9, 8, { depth: 8 }],
  ['eave', -27, -6, 13, 8, 7, { roof: red }],
  ['gable', 22, -6, 10, 10, 8, { depth: 8 }],
  ['eave', 38, -9, 11, 8, 7, { depth: 7, roof: red }],
];

/** Cité blanche aux flèches bleues. */
const drawWhiteCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 60, 12);
  pen.addPart(-60, () => {
    for (const [x, y, radius, height, roofHeight] of WHITE_CITY_SPIRES) {
      const slits = radius > TWO_SLITS_ABOVE ? 2 : 1,
        flag = x ? undefined : gold;
      drawRoundTower(pen, x, y, radius, height, { ...BLUE_TOWER, roofHeight, slits, flag });
    }
  });
  addHouses(pen, { ...BLUE_TOWER, hasChimney: false, arched: true }, WHITE_CITY_HOUSES);
  pen.addPart(-5, () => {
    drawWall(pen, '-50,-10 -38,-2 -10,4', 11, { color: white });
    drawWall(pen, '10,4 38,-2 50,-10', 11, { color: white, dark: 0.2 });
  });
  pen.addPart(-4, () => {
    for (const x of [-50, 50]) drawRoundTower(pen, x, -8, 6, 23, { ...BLUE_TOWER, roofHeight: 17 });
    for (const x of [-29, 29]) drawRoundTower(pen, x, 2, 4.8, 18, { ...BLUE_TOWER, roofHeight: 14 });
  });
  pen.addPart(6, () => {
    drawPath(pen, '0,5 2,9 -3,15', 13, WHITE_PATH);
    drawSquareTower(pen, -9, 6, 18, 20, { depth: 6, wall: white, windows: 0 });
    drawPortal(pen, 0, 6, 9, 13);
    drawCypress(pen, -40, 7, 15);
    drawCypress(pen, -45, 5, 12);
    drawCypress(pen, 41, 7, 14);
  });
};

/** Cité des dômes : la grande mosquée au milieu de maisons à toit plat. */
const drawDomeCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 60, 12);
  pen.addPart(-62, () => drawMosque(pen, 2));
  pen.addPart(-20, () => drawDomedHouse(pen, -49, -20, 13, 11, { dome: teal, wall: darkIvory, hasDoor: false }));
  pen.addPart(-19, () => drawDomedHouse(pen, 34, -19, 13, 11, { dome: teal, hasDoor: false }));
  for (const row of DOME_CITY_HOUSES) pen.addPart(row[1], () => drawFlatHouse(pen, row));
  pen.addPart(-4, () => {
    drawWall(pen, '-53,-10 -38,-1 -9,4.3', 10, { color: paleGold });
    drawWall(pen, '12,4 38,-1 53,-10', 10, { color: paleGold, dark: 0.2 });
    drawCornerTowers(pen, paleGold, 19);
  });
  pen.addPart(6, () => {
    drawPath(pen, '0,5 2,9 -3,15', 12, SAND_PATH);
    drawSquareTower(pen, -10, 6, 19, 17, { depth: 6, wall: darkIvory, windows: 0 });
    drawPointedArch(pen, -0.5, 6, 10, 13, { fill: teal });
    drawPortal(pen, -0.5, 6, 7, 10);
    drawPalm(pen, -36, 8, 18, -4);
    drawPalm(pen, -30, 9, 13, 3);
    drawPalm(pen, 38, 7, 17, 4);
  });
};

/** Tours carrées aux deux bouts d'un rempart d'argile. */
function drawCornerTowers(pen: SettlementPen, wall: string, height: number) {
  for (const x of [-59, 46]) drawSquareTower(pen, x, -7, 11, height, { depth: 6, wall, windows: 1, arched: false });
}

/** Cité du désert : palais à terrasses plantées, tours à vent et toiles tendues. */
const drawDesertCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 60, 12);
  pen.addPart(-60, () => drawDesertPalace(pen));
  for (const row of DESERT_CITY_HOUSES) pen.addPart(row[1], () => drawFlatHouse(pen, row));
  pen.addPart(-4, () => {
    drawWall(pen, '-53,-10 -38,-1 -12,4', 11, { color: sand });
    drawWall(pen, '12,4 38,-1 53,-10', 11, { color: sand, dark: 0.2 });
    drawCornerTowers(pen, sand, 21);
  });
  pen.addPart(6, () => {
    drawPath(pen, '-1,5 2,9 -3,15', 13, SAND_PATH);
    drawDesertGate(pen);
    drawPalm(pen, -36, 8, 19, -4);
    drawPalm(pen, -30, 9, 14, 3);
    drawPalm(pen, 39, 7, 18, 4);
  });
};

/** Porte du désert, entre deux tours tendues de bannières rouges. */
function drawDesertGate(pen: SettlementPen) {
  for (const x of [-15, 6]) drawSquareTower(pen, x, 6, 9, 23, { depth: 6, wall: darkSand, windows: 1, arched: false });
  pen.outlinedFace(rectangle(-6, 6, 12, 15), sand);
  drawPortal(pen, 0, 6, 8, 11);
  for (const x of [-10.5, 10.5]) {
    const banner = pointsAround([x, -4], '-1.8,0 1.8,0 1.8,6 0,4.4 -1.8,6');
    pen.fill(banner, pen.color(red));
    pen.outline(banner, 0.7);
  }
}

/** Cité en terrasses : trois étages et une cascade. */
const drawTerraceCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 5, 62, 13);
  pen.addPart(-90, () => drawTerrace(pen, -10, 58, 14, 12));
  addHouses(pen, COPPER_HOUSES, TERRACE_CITY_HOUSES);
  pen.addPart(-18.5, () => drawTerrace(pen, -24, 37, 9, 13));
  pen.addPart(-18, () => {
    drawHouse(pen, ['eave', -32, -34, 12, 8, 7], { ...COPPER_HOUSES, arched: false });
    drawHouse(pen, ['eave', 20, -34, 11, 8, 7], { ...COPPER_HOUSES, arched: false });
    drawTerrace(pen, -40, 19, 5, 10);
    pen.drawAt(3, -46, 1, drawTerracePalace);
  });
  pen.addPart(4, () => {
    drawCityWaterfalls(pen);
    drawCypress(pen, -20, -8, 14);
    drawCypress(pen, 18, -9, 13);
    drawCypress(pen, -17, -29, 11);
    drawCypress(pen, -48, 8, 14);
    drawLeafyTree(pen, -34, 10, 4.6);
    drawLeafyTree(pen, 40, 9, 5, darkGreen);
  });
};

/** Trois chutes reliées par des canaux, puis le bassin. */
function drawCityWaterfalls(pen: SettlementPen) {
  const water = pen.color(pool);
  drawWaterfall(pen, 2, -35, 10, 5);
  pen.fill(pointsAround([0, -35], '-1,0 5,0 6,7 -1.6,7'), water);
  drawWaterfall(pen, 2, -15, 13, 6.4);
  pen.fill(pointsAround([0, -15], '-1.8,0 5.8,0 7,7 -3,7'), water);
  drawWaterfall(pen, 2, 4, 12, 8);
  drawPool(pen, 7, 16);
}

/** Dans l'ordre du bouton « Aspect ». */
export const PAINTED_CITIES = {
  whiteCity: drawWhiteCity,
  domes: drawDomeCity,
  terraces: drawTerraceCity,
  desert: drawDesertCity,
};
