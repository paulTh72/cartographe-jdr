/**
 * town-layouts
 * Mises en page des villes : petite ville, grande ville et capitale. Chacune range ses maisons autour du monument de
 * l'architecture, puis ferme le devant (mur, palissade, étals ou grande enceinte).
 */
import type { Point } from '../../ships/ship-surfaces.js';
import { drawGroundShadow, drawPath, drawRiver } from '../buildings/ground.js';
import { drawStall, drawStoneBridge, drawWell } from '../buildings/small-props.js';
import { drawGate, drawPalisade, drawWall } from '../buildings/walls.js';
import { type Landmark, landmark, type SettlementFamily } from '../families/settlement-family.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { ellipseArc } from '../tools/shapes.js';
import {
  addHill,
  addHouseRows,
  addLandmark,
  type ClearZone,
  type GroundHeight,
  groundOf,
  PATH_DEPTH,
  RIVER_DEPTH,
} from './layout-tools.js';
import { addRampart } from './rampart.js';

const { PI } = Math;
const { red, blue, wood } = SETTLEMENT_COLORS;

/** Mur bas d'une petite ville. */
const TOWN_WALL_CENTER: Point = [0, -10];
const TOWN_WALL_RADII: Point = [56, 16];
const TOWN_WALL_HEIGHT = 7;
/** Une capitale de plaine domine un peu ses faubourgs. */
const CAPITAL_PLAIN_HEIGHT = 8;
/** Distance entre le palais et les deux monuments qui l'encadrent. */
const CAPITAL_SIDE_X = 54;
const CAPITAL_SIDE_SCALE = 0.8;
const CAPITAL_SIDE_ZONES: ClearZone[] = [
  { x: -CAPITAL_SIDE_X, halfWidth: 13, bottom: -20 },
  { x: CAPITAL_SIDE_X, halfWidth: 15, bottom: -20 },
];

/** Petite ville : trois rangées de maisons autour d'un monument. */
export function drawSmallTown(pen: SettlementPen, family: SettlementFamily) {
  const height = family.hillColor ? 16 : 0,
    ground = groundOf(height, 66),
    pathX = family.arrangement === 1 ? 6 : -2;
  drawGroundShadow(pen, 1, 3, 60, 11);
  if (height) addHill(pen, family, 64, height, -34);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 9, 72));
  pen.addPart(PATH_DEPTH - 10, () =>
    drawPath(
      pen,
      [
        [2, ground(0, -24)],
        [-4, -10],
        [4, 0],
        [-3, 14],
      ],
      10,
    ),
  );
  addLandmark(pen, -26, 0, ground(0, -24), family.landmarks.town);
  addHouseRows(pen, family, [-31, -19, -7], { radiusX: 54, radiusY: 24, centerY: -14 }, ground, [
    { x: 0, halfWidth: 19, bottom: -20 },
    { x: pathX, halfWidth: 9, bottom: 0 },
  ]);
  if (family.townFence === 'wall') pen.addPart(2, () => drawTownWall(pen, family));
  else if (family.townFence === 'palisade') pen.addPart(2, () => drawTownPalisade(pen));
  else pen.addPart(3, () => drawOpenFront(pen, family));
  pen.addPart(9, () => {
    family.drawTree(pen, -60, 5, 1);
    family.drawTree(pen, 61, 5, 2);
  });
}

/** Mur bas, une tour à chaque bout et une porte au milieu. */
function drawTownWall(pen: SettlementPen, { wallColor: color, drawTower }: SettlementFamily) {
  const arc = (from: number, to: number) => ellipseArc(TOWN_WALL_CENTER, TOWN_WALL_RADII, from, to);
  drawWall(pen, arc(PI, 0.55 * PI), TOWN_WALL_HEIGHT, { color });
  drawWall(pen, arc(0.45 * PI, 0), TOWN_WALL_HEIGHT, { color, dark: 0.2 });
  for (const x of [-56, 56]) drawTower(pen, x, -8, 4.6, 15);
  drawGate(pen, -2, 7, 14, 14, color);
}

/** Palissade et son portique de bois. */
function drawTownPalisade(pen: SettlementPen) {
  const arc = (from: number, to: number) => ellipseArc([0, -9], [57, 16], from, to);
  drawPalisade(pen, arc(PI, 0.55 * PI));
  drawPalisade(pen, arc(0.45 * PI, 0));
  for (const x of [-9, 9]) pen.post([x, 8], [x, -9], 4, 2.4, wood, 0.95);
  pen.post([-11, -7], [11, -7], 4, 2.4, wood, 0.95);
}

/** Ville ouverte : quatre maisons de plus, et des étals ou un puits sur la place. */
function drawOpenFront(pen: SettlementPen, family: SettlementFamily) {
  [-42, -24, 22, 40].forEach((x, i) => family.drawHouse(pen, x, 4 + (i % 2) * 2, i + 1));
  if (!family.hasStalls) return drawWell(pen, 3, 9);
  drawStall(pen, -8, 9, red);
  drawStall(pen, 7, 11, blue);
}

/** Grande ville : cinq rangées de maisons dans une enceinte. */
export function drawLargeTown(pen: SettlementPen, family: SettlementFamily) {
  const height = family.hillColor ? 20 : 0,
    ground = groundOf(height, 92);
  drawGroundShadow(pen, 1, 6, 84, 14);
  if (height) addHill(pen, family, 88, height, -46);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 14, 91));
  addLandmark(pen, -36, 0, ground(0, -34), family.landmarks.city);
  addHouseRows(pen, family, [-45, -34, -23, -12, -1], { radiusX: 76, radiusY: 32, centerY: -18 }, ground, [
    { x: 0, halfWidth: 27, bottom: -28 },
    { x: 0, halfWidth: 5, bottom: -11 },
  ]);
  addRampart(pen, family, { radiusX: 78, radiusY: 28, centerY: -18 }, 11);
  if (family.hasRiver) pen.addPart(13, () => drawStoneBridge(pen, -8, 12, 11, 30));
  pen.addPart(12, () => drawSuburbs(pen, family));
}

/** Maisons, arbres et étals hors des murs. */
function drawSuburbs(pen: SettlementPen, family: SettlementFamily) {
  if (!family.hasBastions) {
    family.drawHouse(pen, -66, 13, 1, 0.9);
    family.drawHouse(pen, 50, 13, 2, 0.9);
  }
  family.drawTree(pen, -76, 8, 1);
  family.drawTree(pen, 78, 8, 2);
  family.drawTree(pen, -44, 15, 3);
  family.drawTree(pen, 38, 15, 1);
  if (!family.hasStalls) return;
  drawStall(pen, 14, 20, red);
  drawStall(pen, -28, 20, blue);
}

/** Capitale : palais, monuments, cinq rangées de maisons et grande enceinte à porte double. */
export function drawCapital(pen: SettlementPen, family: SettlementFamily) {
  const height = family.hillColor ? 22 : CAPITAL_PLAIN_HEIGHT,
    ground = groundOf(height, 104);
  drawGroundShadow(pen, 1, 8, 98, 16);
  if (family.hillColor) addHill(pen, family, 100, height, -52);
  if (family.hasRiver) pen.addPart(RIVER_DEPTH, () => drawRiver(pen, 18, 108));
  const avenue: Point[] = [
    [0, ground(0, -38)],
    [4, ground(0, -24)],
    [-4, -12],
    [2, 6],
    [0, 30],
  ];
  pen.addPart(PATH_DEPTH, () => drawPath(pen, avenue, 11));
  addLandmark(pen, -37, 0, ground(0, -36), family.landmarks.capital);
  if (!family.hillColor) addCapitalSides(pen, family, ground);
  addHouseRows(pen, family, [-52, -40, -28, -16, -4], { radiusX: 88, radiusY: 36, centerY: -20 }, ground, [
    { x: 0, halfWidth: 38, bottom: -29 },
    { x: 0, halfWidth: 7, bottom: -9 },
    ...(family.hillColor ? [] : CAPITAL_SIDE_ZONES),
  ]);
  addRampart(pen, family, { radiusX: 92, radiusY: 34, centerY: -20 }, 13, true);
  if (family.hasRiver) pen.addPart(18, () => drawStoneBridge(pen, -8, 17, 11, 24));
  pen.addPart(16, () => {
    family.drawTree(pen, -90, 10, 1);
    family.drawTree(pen, 92, 10, 2);
    family.drawTree(pen, -60, 17, 3);
    family.drawTree(pen, 58, 18, 1);
    family.drawTree(pen, -52, 20, 2);
  });
}

/** Les deux monuments qui encadrent le palais : par défaut, ceux du village et de la petite ville. */
function addCapitalSides(pen: SettlementPen, family: SettlementFamily, ground: GroundHeight) {
  const { village, town } = family.landmarks,
    sides: Landmark[] = family.capitalSides ?? [
      landmark(village.draw, CAPITAL_SIDE_SCALE),
      landmark(town.draw, CAPITAL_SIDE_SCALE),
    ];
  sides.forEach((side, i) => {
    const x = i ? CAPITAL_SIDE_X : -CAPITAL_SIDE_X;
    addLandmark(pen, -30, x, ground(x, -30), side);
  });
}
