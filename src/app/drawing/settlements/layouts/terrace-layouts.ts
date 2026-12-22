/**
 * terrace-layouts
 * Mises en page de la cité en terrasses : des étages demi-ronds, une cascade au milieu et le palais au sommet.
 */
import { drawCypress, drawLeafyTree } from '../buildings/greenery.js';
import { drawGroundShadow, drawPool, drawWaterfall } from '../buildings/ground.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawTerrace, drawTerracePalace } from '../buildings/terraces.js';
import { PAINTED_FAMILIES } from '../families/painted-families.js';
import { type PointList, readPoints } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';

const { white, copper, gold } = SETTLEMENT_COLORS;
const { drawHouse, drawTower } = PAINTED_FAMILIES.terraces;
/** Profondeurs du premier étage et des suivants. */
const LOWEST_TERRACE_DEPTH = -90;
/** Milieu des cascades. */
const FALL_X = 2;

/** Pose des maisons tout de suite, l'une après l'autre ; la première a le modèle `firstIndex`. */
function drawHouses(pen: SettlementPen, points: PointList, firstIndex = 0) {
  readPoints(points).forEach(([x, y], i) => drawHouse(pen, x, y, i + firstIndex));
}

/** Range des maisons parmi les éléments du lieu. */
function addHouses(pen: SettlementPen, points: PointList, firstIndex = 0) {
  readPoints(points).forEach(([x, y], i) => pen.addPart(y, () => drawHouse(pen, x, y, i + firstIndex)));
}

/** Hameau : une seule terrasse. */
export const drawTerraceHamlet: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 1, 3, 34, 8);
  pen.addPart(LOWEST_TERRACE_DEPTH, () => drawTerrace(pen, -6, 30, 7, 6));
  addHouses(pen, '-22,-11 -3,-15 9,-7');
  pen.addPart(6, () => {
    drawCypress(pen, -31, 8, 13);
    drawCypress(pen, 33, 6, 15);
    drawPool(pen, 6, 8);
    drawWaterfall(pen, FALL_X, 3, 7, 4);
  });
};

/** Village : une terrasse et une tour sur son socle. */
export const drawTerraceVillage: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 1, 4, 50, 10);
  pen.addPart(LOWEST_TERRACE_DEPTH, () => drawTerrace(pen, -6, 48, 11, 8));
  pen.addPart(-19, () => {
    drawTerrace(pen, -17, 21, 5, 8);
    pen.drawAt(1, -24, 0.7, () =>
      drawRoundTower(pen, 0, 0, 6, 24, { wall: white, roof: copper, roofHeight: 17, flag: gold }),
    );
  });
  addHouses(pen, '-42,-13');
  addHouses(pen, '28,-13', 2);
  addHouses(pen, '-29,-5 -14,-3 16,-5', 1);
  pen.addPart(7, () => {
    drawWaterfall(pen, FALL_X, 5, 9, 4.4);
    drawPool(pen, 8, 9);
    drawCypress(pen, -48, 8, 14);
    drawCypress(pen, 46, 9, 15);
    drawCypress(pen, 40, -4, 11);
  });
};

/** Petite ville : deux terrasses et le palais. */
export const drawTerraceSmallTown: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 1, 4, 60, 11);
  pen.addPart(LOWEST_TERRACE_DEPTH, () => drawTerrace(pen, -8, 57, 13, 9));
  addHouses(pen, '-49,-18 -34,-18 24,-18 38,-18');
  pen.addPart(-17, () => {
    drawTerrace(pen, -22, 30, 7, 10);
    pen.drawAt(1, -28, 0.8, drawTerracePalace);
  });
  addHouses(pen, '-46,-10 -31,-6 -15,-4 13,-4 28,-6 42,-10', 1);
  pen.addPart(7, () => {
    drawWaterfall(pen, FALL_X, 6, 10, 5);
    drawPool(pen, 9, 11);
    drawCypress(pen, -56, 8, 14);
    drawLeafyTree(pen, 55, 9, 4.6);
    drawCypress(pen, 48, 10, 13);
  });
};

/** Grande ville : trois terrasses et trois cascades. */
export const drawTerraceLargeTown: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 1, 6, 86, 15);
  pen.addPart(LOWEST_TERRACE_DEPTH, () => drawTerrace(pen, -10, 82, 19, 11));
  addHouses(pen, '-74,-23 -58,-23 46,-23 62,-23');
  pen.addPart(-22, () => {
    drawTerrace(pen, -26, 54, 12, 12);
    drawHouses(pen, '-48,-40 -34,-40 24,-40 38,-40');
    drawTerrace(pen, -46, 27, 6, 11);
    pen.drawAt(0, -53, 1, drawTerracePalace);
    drawHouses(pen, '-44,-31 -29,-29 19,-29 34,-31', 2);
  });
  addHouses(pen, '-68,-11 -52,-7 -36,-5 -20,-5 14,-5 30,-5 46,-7 60,-11', 1);
  pen.addPart(9, () => {
    drawWaterfall(pen, FALL_X, -38, 11, 5);
    drawWaterfall(pen, FALL_X, -13, 12, 6.4);
    drawWaterfall(pen, FALL_X, 10, 12, 8);
    drawPool(pen, 13, 15);
    drawCypress(pen, -22, -20, 12);
    drawCypress(pen, 18, -20, 13);
    drawTower(pen, -82, -4, 5.6, 20);
    drawTower(pen, 85, -4, 5.6, 20);
    drawCypress(pen, -64, 14, 15);
    drawLeafyTree(pen, -54, 16, 5);
    drawCypress(pen, 62, 15, 14);
  });
};

/** Capitale : quatre terrasses, quatre cascades et le palais agrandi. */
export const drawTerraceCapital: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 1, 8, 100, 17);
  pen.addPart(LOWEST_TERRACE_DEPTH, () => drawTerrace(pen, -8, 97, 24, 13));
  addHouses(pen, '-88,-25 -72,-25 58,-25 74,-25');
  pen.addPart(-24, () => {
    drawTerrace(pen, -30, 70, 16, 13);
    drawHouses(pen, '-64,-46 -49,-46 37,-46 52,-46');
    drawTerrace(pen, -51, 44, 10, 13);
    drawHouses(pen, '-39,-66 27,-66');
    drawTerrace(pen, -72, 25, 6, 11);
    pen.drawAt(-1, -79, 1.25, drawTerracePalace);
    drawHouses(pen, '-38,-57 -24,-55 13,-55 28,-57', 1);
    drawHouses(pen, '-60,-34 -44,-30 -28,-30 17,-30 33,-30 49,-34', 2);
  });
  addHouses(pen, '-82,-9 -66,-6.6 -50,-4.2 -34,-1.8 -18,0.6 13,0.6 29,-1.8 45,-4.2 61,-6.6 76,-9', 1);
  pen.addPart(16, () => drawCapitalFront(pen));
};

/** Devant de la capitale : cascades, bassin, tours et arbres. */
function drawCapitalFront(pen: SettlementPen) {
  drawWaterfall(pen, FALL_X, -66, 11, 5);
  drawWaterfall(pen, FALL_X, -41, 13, 6);
  drawWaterfall(pen, FALL_X, -14, 14, 7.4);
  drawWaterfall(pen, FALL_X, 16, 14, 9);
  drawPool(pen, 19, 18);
  drawTower(pen, -97, -2, 6.4, 25, gold);
  drawTower(pen, 100, -2, 6.4, 25, gold);
  drawTower(pen, -58, 14, 5.6, 21);
  drawTower(pen, 62, 14, 5.6, 21);
  drawCypress(pen, -20, -22, 13);
  drawCypress(pen, 18, -23, 12);
  drawCypress(pen, -80, 16, 15);
  drawCypress(pen, 82, 16, 16);
  drawLeafyTree(pen, -40, 21, 5);
  drawLeafyTree(pen, 42, 21, 5);
}
