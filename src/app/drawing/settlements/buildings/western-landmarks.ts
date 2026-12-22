/**
 * western-landmarks
 * Grands monuments d'Occident : la cathédrale à deux flèches, la mission coloniale à clocher-mur et le beffroi.
 */
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { drawDoor, drawPortal, drawWindow } from '../tools/openings.js';
import { SETTLEMENT_COLORS } from '../tools/settlement-colors.js';
import type { SettlementPen } from '../tools/settlement-pen.js';
import { drawMasonry, surfaceBetween } from '../tools/textures.js';
import { drawHouse } from './houses.js';
import { drawCone, drawCross } from './round-towers.js';
import { drawRoseWindow, drawSquareTower, type SquareTowerLook } from './square-towers.js';

const { cream: CREAM, stone: STONE, slate: SLATE, darkSlate: DARK_SLATE } = SETTLEMENT_COLORS;

/** Tours jumelles de la cathédrale. */
const CATHEDRAL_TOWER: SquareTowerLook = {
  depth: 5,
  wall: CREAM,
  top: 'spire',
  roofHeight: 22,
  hasBelfry: true,
  windows: 1,
  hasCross: true,
  hasStones: false,
};
/** Façade à volutes de la mission, de gauche à droite. */
const MISSION_FRONT =
  '-20,-25 -20,-46 -16,-48 -15,-52 -13,-53 -13,-65 -9,-70 -5,-72 -1,-70 3,-65 3,-53 5,-52 6,-48 10,-46 10,-25';
/** Rang du premier point de la façade dont l'épaisseur se voit, à droite. */
const MISSION_SHADED_FROM = 8;

/** Cathédrale : nef à arcs-boutants, flèche de croisée, puis façade entre deux tours. */
export function drawCathedral(pen: SettlementPen) {
  const naveLook = { depth: 12, hasChimney: false, hasDoor: false, arched: true, floors: 1 };
  drawHouse(pen, ['eave', -2, -39, 30, 20, 12, { ...naveLook, wall: CREAM, roof: SLATE }]);
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 6.4;
    pen.taperedLine(pointsAround([x, -39], '0,0 0,-17 0.4,-22'), 1.9 * pen.inkWidth, pen.style.ink, 0.8, 1);
    pen.taperedLine(pointsAround([x, -39], '0,0 0,-17 0.4,-21'), 1, pen.color(STONE), 0.8, 1);
  }
  pen.segment([17, -70], [17, -90], 2);
  drawCone(pen, 17, -69, 3.2, 20, DARK_SLATE);
  drawCross(pen, 17, -89);
  drawSquareTower(pen, -19, -38, 9, 36, CATHEDRAL_TOWER);
  drawHouse(pen, ['gable', -10, -38, 10, 24, 8, { depth: 3, wall: CREAM, roof: SLATE, hasDoor: false, floors: 1 }]);
  drawRoseWindow(pen, [-5, -56], 3.3, 2.6, SETTLEMENT_COLORS.glass, 4);
  drawSquareTower(pen, 0, -38, 9, 36, CATHEDRAL_TOWER);
  drawDoor(pen, -5, -38, 5, 9);
}

/** Mission coloniale : nef basse derrière un clocher-mur à deux cloches. */
export function drawMission(pen: SettlementPen) {
  const front = readPoints(MISSION_FRONT),
    thickness = front.map(([x, y]): Point => [x + 3.4, y - 1.2]),
    naveLook = { depth: 11, hasChimney: false, hasDoor: false, arched: true, floors: 1 };
  drawHouse(pen, ['eave', -4, -26, 26, 16, 10, { ...naveLook, wall: CREAM, roof: SETTLEMENT_COLORS.red }]);
  pen.fill(thickness, pen.color(SETTLEMENT_COLORS.darkStone));
  pen.line(thickness.slice(MISSION_SHADED_FROM), 1.1, 1, 1);
  pen.outlinedFace(front, CREAM, 1.2, {
    shade: 0.6,
    drawTexture: () => drawMasonry(pen, surfaceBetween([-20, -72], [10, -72], [10, -25], [-20, -25]), 13, 8, 0.16),
  });
  for (const x of [-9, -1]) {
    drawWindow(pen, x, -56, 4, 7, { arched: true });
    const bell = pointsAround([x, -57.2], '-1.6,0 -0.9,-3.2 0,-4 0.9,-3.2 1.6,0');
    pen.fill(bell, pen.color(SETTLEMENT_COLORS.gold));
  }
  pen.segment([-14, -53.5], [4, -53.5], 1.2);
  pen.segment([-20, -46], [10, -46], 1);
  drawCross(pen, -5, -72);
  pen.dot([-5, -40.5], 3, pen.style.ink);
  pen.dot([-5, -40.5], 2.2, pen.color(SETTLEMENT_COLORS.glass));
  drawPortal(pen, -5, -25, 7, 11);
}

/** Beffroi à horloge, à l'échelle `scale`, son coin avant gauche en (x, y). */
export function drawTownBelfry(pen: SettlementPen, x: number, y: number, scale: number) {
  drawSquareTower(pen, x, y, 12 * scale, 40 * scale, {
    depth: 8 * scale,
    top: 'spire',
    roof: SLATE,
    roofHeight: 24 * scale,
    hasClock: true,
    windows: 1,
    flag: SETTLEMENT_COLORS.gold,
  });
}
