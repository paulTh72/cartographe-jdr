/**
 * pirate-cities
 * Les trois villes du style pirate : ville coloniale, repaire sur pilotis, port à bastions.
 */
import { drawBastionFace, drawWatchTurret } from '../buildings/bastions.js';
import { drawPalm } from '../buildings/greenery.js';
import { drawGroundShadow, drawPath } from '../buildings/ground.js';
import { addHouses, type HouseRow } from '../buildings/houses.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawSquareTower } from '../buildings/square-towers.js';
import { drawFootbridge, drawHut, drawLookout, drawRowboat, drawSeaShadow } from '../buildings/stilts.js';
import { drawMission } from '../buildings/western-landmarks.js';
import { drawPortal } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { pointsAround, readPoints } from '../../ships/ship-surfaces.js';

const { red, darkRed, cream, earth, blackFlag } = SETTLEMENT_COLORS;

const COLONIAL_CITY_HOUSES: HouseRow[] = [
  ['eave', -50, -17, 16, 10, 7, { roof: darkRed }],
  ['eave', 32, -18, 15, 10, 7, { depth: 7 }],
  ['eave', -31, -8, 15, 14, 7, { floors: 2 }],
  ['eave', 14, -8, 16, 14, 7, { floors: 2, roof: darkRed }],
  ['eave', -56, 2, 15, 8, 7],
  ['eave', 38, 1, 14, 8, 7, { depth: 7 }],
  ['eave', 17, -27, 14, 9, 7, { roof: darkRed }],
  ['eave', -38, -26, 14, 9, 7],
  ['eave', -30, 4, 14, 8, 7],
  ['eave', 14, 5, 15, 8, 7],
];
const BASTION_CITY_HOUSES: HouseRow[] = [
  ['eave', -44, -22, 15, 10, 8, { arched: true }],
  ['gable', -23, -22, 11, 12, 10, { depth: 9 }],
  ['eave', 8, -21, 15, 10, 8],
  ['gable', 34, -20, 10, 10, 9, { depth: 8 }],
];
const BASTION_GROUND = '-56,-20 -32,-8 -2,-11 30,-8 56,-20 20,-24 -20,-24';
const CANNONBALLS = '14,11 18,11 16,8';
const CANNONBALL_GLINT = '#8a8278';

/** Ville coloniale : la mission, des maisons à arcades et des palmiers. */
const drawColonialCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 58, 11);
  pen.addPart(-45, () => drawMission(pen));
  addHouses(pen, { wall: cream, roof: red, hasChimney: false, arched: true }, COLONIAL_CITY_HOUSES);
  pen.addPart(3, () => {
    drawPath(pen, '-4,-22 -6,-8 0,3 -6,13', 14);
    drawPalm(pen, -43, 11, 22, -5);
    drawPalm(pen, -37, 12, 15, 4);
    drawPalm(pen, 38, 10, 22, 5);
  });
};

/** Repaire sur pilotis : cabanes, passerelles, vigie et pavillon noir. */
const drawStiltCity: SettlementDrawing = (pen) => {
  pen.addPart(-99, () => drawSeaShadow(pen, 64));
  pen.addPart(-40, () => {
    drawHut(pen, -44, -21, [17, 11, 9], { isThatched: true, legs: 14 });
    drawHut(pen, 27, -23, [13, 14, 11], { isThatched: true, legs: 15, kind: 'gable' });
  });
  pen.addPart(-30, () => drawLookout(pen));
  pen.addPart(-20, () => {
    drawFootbridge(pen, [-24, -19], [-10, -14]);
    drawFootbridge(pen, [11, -14], [22, -19]);
    drawHut(pen, -14, -12, [19, 13, 10], { kind: 'gable', legs: 12, depth: 11 });
  });
  pen.addPart(-5, () => {
    drawHut(pen, -52, -1, [18, 10, 9], { legs: 9 });
    drawHut(pen, 24, 2, [22, 9, 8], { legs: 8, hasChimney: true });
    drawFootbridge(pen, [-30, 0], [-17, -4]);
    drawFootbridge(pen, [9, -4], [21, 2]);
  });
  pen.addPart(6, () => drawRowboat(pen, -4, 9));
};

/** Port fortifié : donjon, bastions à canons et boulets sur le quai. */
const drawBastionCity: SettlementDrawing = (pen) => {
  drawGroundShadow(pen, 2, 4, 62, 12);
  pen.addPart(-50, () => {
    drawSquareTower(pen, -8, -30, 16, 32, { depth: 11, flag: blackFlag });
    drawRoundTower(pen, 26, -27, 5.6, 30, { roof: darkRed, roofHeight: 14, slits: 2 });
  });
  addHouses(pen, { wall: cream, roof: darkRed, hasChimney: false }, BASTION_CITY_HOUSES);
  pen.addPart(-4, () => drawBastions(pen));
  pen.addPart(9, () => {
    drawPalm(pen, -48, 9, 21, -5);
    drawPalm(pen, 47, 9, 20, 5);
    drawPalm(pen, -42, 10, 14, 3);
    for (const [x, y] of readPoints(CANNONBALLS)) {
      pen.dot([x, y], 2.1, pen.style.ink);
      pen.dot([x - 0.4, y - 0.4], 0.8, pen.color(CANNONBALL_GLINT));
    }
  });
};

/** Terre-plein, deux bastions en pointe, leurs échauguettes et la porte. */
function drawBastions(pen: SettlementPen) {
  pen.fill(readPoints(BASTION_GROUND), pen.color(earth));
  for (let i = 0; i < 14; i++) {
    const x = pen.random(-44, 44);
    pen.line(pointsAround([x, pen.random(-19, -14)], '-2,0 0,0.5 2,0'), 0.5, 0.5, 2);
  }
  drawBastionFace(pen, [-56, -5], [-33, 8], 14, 0);
  drawBastionFace(pen, [-33, 8], [-8, -1], 14, 0.25);
  drawBastionFace(pen, [8, -1], [31, 8], 14, 0.05);
  drawBastionFace(pen, [31, 8], [56, -5], 14, 0.45);
  for (const x of [-33, 31]) drawWatchTurret(pen, x, -5, 3.4, 7);
  drawSquareTower(pen, -9, 0, 18, 20, { depth: 5, windows: 0 });
  drawPortal(pen, 0, 0, 9, 13);
  drawPath(pen, '0,1 2,6 -2,13', 11);
}

/** Les villes pirates, par architecture. */
export const PIRATE_CITIES = { colonial: drawColonialCity, stilts: drawStiltCity, bastions: drawBastionCity };
