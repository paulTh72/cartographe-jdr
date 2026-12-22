/**
 * stilt-layouts
 * Mises en page du repaire sur pilotis : des cabanes reliées par des passerelles, des vigies et des barques.
 */
import { type Point, readPoints } from '../../ships/ship-surfaces.js';
import { drawFlag } from '../buildings/round-towers.js';
import {
  drawDeck,
  drawFootbridge,
  drawHut,
  drawLookout,
  drawRowboat,
  drawSeaShadow,
  type HutLook,
} from '../buildings/stilts.js';
import { drawPalisade } from '../buildings/walls.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementDrawing, SettlementPen } from '../tools/settlement-pen.js';
import { HILL_DEPTH } from './layout-tools.js';
import { surfaceBetween } from '../tools/textures.js';

const { wood, brown, blackFlag } = SETTLEMENT_COLORS;

/** Modèles de cabanes : dimensions (largeur, mur, toit) et réglages. */
const HUT_MODELS: [[number, number, number], HutLook][] = [
  [[17, 11, 9], { isThatched: true }],
  [[14, 13, 10], { kind: 'gable' }],
  [[18, 10, 9], {}],
  [[13, 13, 10], { kind: 'gable', isThatched: true }],
  [[19, 10, 9], { hasChimney: true }],
];
/** Distance entre le pied d'une vigie et le sol où elle est posée, avant la mise à l'échelle. */
const LOOKOUT_FOOT = 14;
const PALISADE_HEIGHT = 12;
/** Grandes villes : pilotis courts au premier plan, longs derrière. */
const BACK_LEGS = 11;
const LARGE_TOWN_HUTS =
  '-72,-24 -52,-19 -24,-20 0,-18 22,-20 54,-22 -78,-8 -56,-4 -32,-7 -8,-4 16,-6 40,-5 64,-8 -62,9 -38,10 18,11 42,9';
const CAPITAL_HUTS =
  '-86,-30 -66,-28 -34,-30 -10,-26 14,-29 30,-30 64,-30 80,-26 -94,-13 -72,-11 -48,-14 -24,-11 0,-9 24,-13 46,-10 ' +
  '70,-12 -82,5 -58,7 -34,4 22,6 46,4 68,6 -46,19 30,20';

/** Range une cabane du modèle `index`, avec des pilotis de longueur `legs`. */
function addHut(pen: SettlementPen, x: number, y: number, index: number, legs = 10) {
  const [size, look] = HUT_MODELS[index % HUT_MODELS.length];
  pen.addPart(y, () => drawHut(pen, x, y, size, { legs, ...look }));
}

/** Range des cabanes, des modèles pris tour à tour ; `frontLegs` sert au premier plan. */
function addHuts(pen: SettlementPen, points: string, frontLegs: number) {
  readPoints(points).forEach(([x, y], i) => addHut(pen, x, y, i, y > 0 ? frontLegs : BACK_LEGS));
}

/** Range une passerelle, juste derrière son bout le plus proche si `depth` n'est pas donné. */
function addBridge(pen: SettlementPen, from: Point, to: Point, depth = Math.max(from[1], to[1]) - 0.5) {
  pen.addPart(depth, () => drawFootbridge(pen, from, to));
}

/** Range une vigie dont le pied est en (x, y). */
function addLookout(pen: SettlementPen, x: number, y: number, scale: number) {
  pen.addPart(y, () => pen.drawAt(x, y + LOOKOUT_FOOT * scale, scale, drawLookout));
}

/** Range la grande salle du capitaine, sous son pavillon noir. */
function addGreatHall(pen: SettlementPen, y: number, scale: number, legs: number) {
  pen.addPart(y, () =>
    pen.drawAt(0, y, scale, () => {
      drawHut(pen, -16, 0, [26, 17, 13], { kind: 'gable', legs, depth: 17 });
      drawHut(pen, -24, 5, [12, 9, 7], { legs: legs - 4, isThatched: true });
      drawFlag(pen, -3, -30, 11, blackFlag);
    }),
  );
}

/** Range l'ombre du repaire sur la mer. */
function addSea(pen: SettlementPen, radius: number) {
  pen.addPart(HILL_DEPTH, () => drawSeaShadow(pen, radius));
}

/** Range des barques devant tout le reste. */
function addBoats(pen: SettlementPen, depth: number, points: string) {
  pen.addPart(depth, () => {
    for (const [x, y] of readPoints(points)) drawRowboat(pen, x, y);
  });
}

/** Hameau : trois cabanes. */
export const drawStiltHamlet: SettlementDrawing = (pen) => {
  addSea(pen, 36);
  addHut(pen, -29, -5, 0, 8);
  addHut(pen, -3, -13, 1, 13);
  addHut(pen, 8, 2, 2, 7);
  addBridge(pen, [-7, -3], [5, 3]);
  addBoats(pen, 8, '-14,10');
};

/** Village : six cabanes autour d'une vigie. */
export const drawStiltVillage: SettlementDrawing = (pen) => {
  addSea(pen, 52);
  addHut(pen, -42, -14, 3);
  addHut(pen, 24, -15, 0);
  addLookout(pen, 0, -16, 0.6);
  addHut(pen, -14, -8, 1);
  addHut(pen, -46, 2, 2, 7);
  addHut(pen, -20, 6, 0, 6);
  addHut(pen, 19, 2, 4, 7);
  addBridge(pen, [-24, -11], [-17, -7]);
  addBridge(pen, [12, -9], [22, -12]);
  addBridge(pen, [-22, 4], [-19, 7]);
  addBridge(pen, [7, 7], [16, 4]);
  addBoats(pen, 9, '8,15');
};

/** Petite ville : une douzaine de cabanes. */
export const drawStiltSmallTown: SettlementDrawing = (pen) => {
  addSea(pen, 64);
  addHut(pen, -54, -20, 0, 12);
  addHut(pen, -30, -25, 1, 14);
  addHut(pen, 21, -26, 3, 14);
  addHut(pen, 40, -19, 2, 12);
  addLookout(pen, 0, -22, 0.85);
  addHut(pen, -58, -4, 1);
  addHut(pen, -34, -8, 2);
  addHut(pen, -7, -9, 1, 12);
  addHut(pen, 19, -8, 4);
  addHut(pen, 46, -3, 3);
  addHut(pen, -44, 8, 4, 6);
  addHut(pen, -14, 11, 2, 5);
  addHut(pen, 22, 9, 0, 6);
  addBridge(pen, [-15, -7], [-9, -6]);
  addBridge(pen, [14, -8], [18, -6]);
  addBridge(pen, [-20, 10], [-16, 12]);
  addBridge(pen, [12, 13], [20, 11]);
  addBoats(pen, 12, '5,20 -58,13');
};

/** Grande ville : la salle du capitaine entre deux vigies. */
export const drawStiltLargeTown: SettlementDrawing = (pen) => {
  addSea(pen, 84);
  addGreatHall(pen, -34, 1.1, 16);
  addLookout(pen, -36, -34, 0.95);
  addLookout(pen, 40, -34, 0.95);
  addHuts(pen, LARGE_TOWN_HUTS, 6);
  addBridge(pen, [-12, -4], [-10, -3]);
  addBridge(pen, [-16, 12], [15, 13], 11.5);
  addBridge(pen, [-42, 0], [-34, -4]);
  addBridge(pen, [34, -3], [39, -3]);
  addBoats(pen, 14, '-2,21 68,15 -76,14');
};

/** Capitale : quatre rangs de cabanes et trois vigies. */
export const drawStiltCapital: SettlementDrawing = (pen) => {
  addSea(pen, 98);
  addGreatHall(pen, -40, 1.35, 14);
  addLookout(pen, -48, -42, 1.05);
  addLookout(pen, 52, -42, 1.05);
  addLookout(pen, 30, -54, 0.8);
  addHuts(pen, CAPITAL_HUTS, 7);
  addBridge(pen, [-10, 7], [20, 8], 6.5);
  addBridge(pen, [-26, 22], [28, 23], 19.5);
  addBridge(pen, [-52, -9], [-48, -10]);
  addBoats(pen, 22, '0,30 74,20 -78,20 4,15');
};

/** Château : un fort de pieux sur un grand plancher, entre deux vigies. */
export const drawStiltCastle: SettlementDrawing = (pen) => {
  addSea(pen, 52);
  pen.addPart(-20, () => {
    drawDeck(pen, -42, -8, 78, 14);
    drawPalisade(pen, '-31,-13 0,-13 46,-13', PALISADE_HEIGHT);
    drawHut(pen, -14, -13, [25, 20, 13], { kind: 'gable', legs: 3, depth: 16, roof: brown });
    drawFlag(pen, -1.5, -47, 12, blackFlag);
  });
  addLookout(pen, -30, -11, 0.72);
  addLookout(pen, 36, -13, 0.72);
  pen.addPart(-6, () => drawFortFront(pen));
  addBoats(pen, 8, '26,13');
};

/** Palissade avant du fort, son portique et sa rampe. */
function drawFortFront(pen: SettlementPen) {
  drawPalisade(pen, '-41,-7 -24,-7 -8,-7', PALISADE_HEIGHT);
  drawPalisade(pen, '8,-7 22,-7 36,-7', PALISADE_HEIGHT);
  for (const x of [-7, 7]) pen.segment([x, -7], [x, -25], 3.4);
  pen.segment([-9, -23], [9, -23], 3.2);
  const ramp = readPoints('-6,-7 6,-7 0,12 -12,12'),
    at = surfaceBetween(ramp[0], ramp[1], ramp[2], ramp[3]);
  pen.face(ramp, wood);
  for (let i = 1; i < 8; i++) pen.segment(at(0, i / 8), at(1, i / 8), 0.6, 0.9);
  pen.outline(ramp, 1);
}

/** Tour : une vigie seule, les pieds dans l'eau. */
export const drawStiltTower: SettlementDrawing = (pen) => {
  addSea(pen, 22);
  addLookout(pen, 0, 4, 0.95);
  pen.addPart(5, () => {
    for (const [x, y] of readPoints('-9,4.5 9,4.5 -5,3.4 13,3.4'))
      pen.line(
        [
          [x - 3, y],
          [x, y + 0.8],
          [x + 3, y],
        ],
        0.7,
        0.8,
        3,
      );
    drawRowboat(pen, 11, 11);
  });
};
