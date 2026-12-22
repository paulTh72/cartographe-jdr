/**
 * small-layouts
 * Mises en page des petits lieux : hameau, village, château et tour.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawGroundShadow, drawMound, drawPath, drawRiver } from '../buildings/ground.js';
import { drawHouse } from '../buildings/houses.js';
import { drawRoundTower } from '../buildings/round-towers.js';
import { drawFence, drawField, drawStall, drawStoneBridge } from '../buildings/small-props.js';
import { drawSquareTower } from '../buildings/square-towers.js';
import type { SettlementFamily } from '../families/settlement-family.js';
import { drawDoor } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { addHill, addLandmark, groundOf, HILL_DEPTH, PATH_DEPTH, RIVER_DEPTH } from './layout-tools.js';
import { addRampart } from './rampart.js';

/** Pieds des maisons, selon la disposition de l'architecture. */
const HAMLET_HOUSES = ['-25,-5 -3,-13 7,3', '-20,-12 4,-6 -16,5', '-27,1 -7,-11 9,-3'];
const VILLAGE_HOUSES = [
  '-41,-9 -24,-17 16,-18 32,-9 -30,3 17,4',
  '-36,-14 15,-14 34,-6 -45,-1 -26,3 9,5',
  '-40,-13 -22,-19 17,-12 34,-3 -38,3 -15,7',
];
const VILLAGE_HILL = { radius: 56, height: 13, top: -20 };
const CASTLE_HILL = { radius: 50, height: 6, top: -22 };
const TOWER_MOUND = '-25,6 -19,0 -10,-6 0,-8 10,-6 19,0 25,6 12,10 0,11 -12,10 -25,6';
const TOWER_FLAGS = [SETTLEMENT_COLORS.red, undefined, SETTLEMENT_COLORS.gold];
/** Place du petit élément du hameau (puits, meule…) selon la disposition. */
const HAMLET_PROP_X = [-14, 12, -9];

/** Hameau : trois maisons, un champ et un puits, une meule ou une barque. */
export function drawHamlet(pen: SettlementPen, family: SettlementFamily) {
  const { arrangement, drawTree } = family,
    isTurned = arrangement === 1;
  drawGroundShadow(pen, 1, 2, 34, 8);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 6, 44));
  else pen.addPart(-40, () => drawField(pen, isTurned ? 12 : -14, isTurned ? 10 : 12, 18, 8));
  readPoints(HAMLET_HOUSES[arrangement]).forEach(([x, y], i) =>
    pen.addPart(y, () => family.drawHouse(pen, x, y, i + arrangement)),
  );
  pen.addPart(arrangement === 0 ? 4 : 6, () => family.props[0](pen, HAMLET_PROP_X[arrangement], 7, 1));
  pen.addPart(-14, () => drawTree(pen, isTurned ? 26 : 25, -9, 1));
  pen.addPart(5, () => drawTree(pen, -31, arrangement === 2 ? 8 : 6, 2));
  if (!isTurned) pen.addPart(8, () => drawFence(pen, 14, 9, 4));
}

/** Village : six maisons autour d'un petit monument. */
export function drawVillage(pen: SettlementPen, family: SettlementFamily) {
  const { arrangement, drawTree } = family,
    { radius, height, top } = VILLAGE_HILL,
    ground = groundOf(family.hillColor ? height : 0, radius);
  drawGroundShadow(pen, 1, 3, 52, 10);
  if (family.hillColor) addHill(pen, family, radius, height, top);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 8, 60));
  pen.addPart(PATH_DEPTH, () =>
    drawPath(
      pen,
      [
        [2, ground(0, -14)],
        [-3, -4],
        [4, 4],
        [-3, 14],
      ],
      9,
    ),
  );
  addLandmark(pen, -18, 0, ground(0, -16), family.landmarks.village);
  readPoints(VILLAGE_HOUSES[arrangement]).forEach(([x, y], i) =>
    pen.addPart(y, () => family.drawHouse(pen, x, ground(x + 6, y), i + arrangement)),
  );
  pen.addPart(7, () => {
    family.props[1](pen, arrangement === 2 ? 14 : -8, 8, 1);
    drawTree(pen, 50, 4, 1);
    drawTree(pen, -50, 6, 2);
  });
  pen.addPart(-17, () => drawTree(pen, 43, -14, 3));
  if (family.hasStalls) pen.addPart(8, () => drawStall(pen, -7, 10, SETTLEMENT_COLORS.red));
}

/** Château seul sur son terrain. */
export function drawCastleSite(pen: SettlementPen, family: SettlementFamily) {
  const { drawTree, hillColor } = family;
  drawGroundShadow(pen, 1, 4, 48, 10);
  if (hillColor) addHill(pen, family, CASTLE_HILL.radius, CASTLE_HILL.height, CASTLE_HILL.top);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 5, 54));
  if (family.hasBastions) {
    pen.addPart(-9, () => pen.drawAt(0, -12, 1, drawBastionKeep));
    addRampart(pen, family, { radiusX: 48, radiusY: 16, centerY: -10 }, 9);
  } else addLandmark(pen, -5, 0, hillColor ? -8 : 0, { draw: family.drawCastle, scale: 1.12 });
  if (family.hasRiver) pen.addPart(1, () => drawStoneBridge(pen, -8, 3, 10, 26));
  else if (!family.hasBastions) pen.addPart(PATH_DEPTH, () => drawPath(pen, '0,-4 4,6 -3,14', 11));
  pen.addPart(9, () => {
    drawTree(pen, -41, 7, 1);
    drawTree(pen, 43, 6, 2);
    drawTree(pen, -34, 10, 3);
  });
}

/** Donjon et logis d'un fort à bastions. */
function drawBastionKeep(pen: SettlementPen) {
  const { cream, darkRed, blackFlag } = SETTLEMENT_COLORS;
  drawSquareTower(pen, -12, 0, 19, 30, { depth: 12, windows: 2, flag: blackFlag });
  drawRoundTower(pen, 20, 2, 5.4, 26, { roof: darkRed, roofHeight: 13 });
  drawHouse(pen, ['eave', -34, 3, 17, 10, 8, { wall: cream, roof: darkRed }]);
}

/** Tour isolée, avec ses arbres ou ses rochers. */
export function drawTowerSite(pen: SettlementPen, family: SettlementFamily) {
  const { arrangement, drawTree, hillColor } = family;
  drawGroundShadow(pen, 1, 2, 20, 6);
  if (hillColor) pen.addPart(HILL_DEPTH, () => drawMound(pen, TOWER_MOUND, hillColor, { tufts: 7 }));
  pen.addPart(-2, () => family.drawTower(pen, 0, 0, 8, 44, TOWER_FLAGS[arrangement]));
  pen.addPart(-1, () => drawDoor(pen, -2.2, 1.4, 4.6, 7.4));
  pen.addPart(4, () => {
    drawTree(pen, 16, 3, 1);
    if (arrangement !== 1) return drawTree(pen, -15, 4, 2);
    drawBoulder(pen, [-14, 3], 3.4);
    drawBoulder(pen, [-10, 5], 2.4);
  });
}

/** Rocher arrondi. */
function drawBoulder(pen: SettlementPen, center: Point, radius: number) {
  const outline = smoothCurve(pointsAround(center, '-1,0 -0.6,-1 0.4,-1.1 1,0 -1,0', radius), 4);
  pen.face(outline, SETTLEMENT_COLORS.rock);
  pen.line(outline, 1, 1, 1);
}
