/**
 * mines
 * Les cinq mines de la carte du monde : galerie boisée, chevalement, porte naine, carrière en gradins et roue à eau.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawGroundShadow } from '../settlements/buildings/ground.js';
import { drawHouse } from '../settlements/buildings/houses.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { rectangle } from '../settlements/tools/shapes.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';
import { drawBarrel, drawCrate, drawFlame, drawLadder, drawSmoke } from './camp-props.js';
import {
  drawBeam,
  drawCrane,
  drawFlume,
  drawHeadframe,
  drawMineCart,
  drawRails,
  drawSpill,
  drawSpoilHeap,
  drawTimberPortal,
  drawWaterWheel,
} from './mine-gear.js';
import { drawBoulder, drawCaveMouth, drawCrag, drawScree } from './rocks.js';
import type { WildPlaceLook } from './wild-place-looks.js';

/** Minerais : or, cuivre, fer et cristal. */
const GOLD_ORE = '#e3b23e';
const COPPER_ORE = '#c9784a';
const IRON_ORE = '#8e8580';
const CRYSTAL_ORE = '#7cc3cf';
const CARVED_STONE = '#c6bca8';
const QUARRY_STONE = '#d6c8aa';
const RUNE_COLOR = '#4a3f38';

/** Galerie au flanc d'une colline : portail de bois, rails et wagonnet chargé d'or. */
export function drawAditMine(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 3, 50, 9);
  look.drawTree(pen, -34, -10, 20);
  drawCrag(pen, {
    outline: '-42,3 -39,-9 -31,-17 -27,-29 -17,-37 -10,-46 2,-49 13,-43 19,-34 28,-28 33,-16 40,-8 43,3',
    ridges: [
      '-27,-29 -26,-21 -32,-11 -31,-3',
      '-10,-46 -9,-39 -14,-33',
      '13,-43 11,-37 18,-28 17,-15 21,-4',
      '28,-28 27,-18 33,-9 32,-2',
    ],
  });
  drawCaveMouth(pen, '-12,3 -12,-19 -9,-22 9,-22 12,-19 12,3');
  drawTimberPortal(pen, 0, 3, 25, 25);
  drawRails(pen, '0,1 1,4 6,9 14,12 25,14', 7, 11);
  drawLantern(pen, 10, -18);
  drawMineCart(pen, 14, 13, 11, GOLD_ORE);
  drawSpoilHeap(pen, -25, 7, 13, GOLD_ORE);
  drawBoulder(pen, 30, 5, 5);
  drawScree(pen, -4, 6, 14, 3);
}

/** Lanterne pendue à une poutre. */
function drawLantern(pen: SettlementPen, x: number, y: number) {
  pen.segment([x, y - 3], [x, y], 0.6);
  pen.outlinedFace(pointsAround([x, y], '-1.6,0 -1.9,4 1.9,4 1.6,0'), '#ffd773', 0.8, { shade: 0.2 });
  pen.segment([x - 2, y], [x + 2, y], 1.1);
}

/** Puits à chevalement : la grande molette, la cabane du treuil et les terrils. */
export function drawShaftMine(pen: SettlementPen) {
  drawGroundShadow(pen, 2, 2, 46, 9);
  drawSpoilHeap(pen, -27, 0, 16, COPPER_ORE);
  drawSmoke(pen, 31, -28, 16);
  const shaft = rectangle(-15, 3, 24, 5);
  drawHeadframe(pen, -3, 2, 46);
  pen.rope([3, -51], [26, -17], 0, 0.8);
  drawHouse(pen, [
    'eave',
    15,
    1,
    17,
    10,
    9,
    { roofing: 'plank', roof: SETTLEMENT_COLORS.brown, wall: SETTLEMENT_COLORS.hutWall, hasChimney: true, depth: 9 },
  ]);
  pen.outlinedFace(shaft, SETTLEMENT_COLORS.wood, 1.1, { shade: 0.5 });
  for (let i = 1; i < 6; i++) pen.segment([-15 + i * 4, -1.6], [-15 + i * 4, 2.6], 0.5, 0.8);
  drawRails(pen, '0,5 -7,8 -18,10.5 -34,12', 8, 9);
  drawMineCart(pen, -20, 11, 9, COPPER_ORE);
  drawBarrel(pen, 15, 6, 7);
  drawCrate(pen, 21, 7, 7);
  drawScree(pen, 2, 8, 14, 4);
}

/** Porte naine : deux gardiens de pierre, un linteau gravé de runes et des braseros. */
export function drawDwarvenMine(pen: SettlementPen) {
  drawGroundShadow(pen, 2, 3, 52, 9);
  drawCrag(pen, {
    outline: '-44,3 -41,-15 -35,-24 -33,-40 -24,-48 -14,-52 -6,-63 6,-61 12,-53 25,-49 32,-38 35,-22 42,-12 45,3',
    ridges: [
      '-33,-40 -31,-28 -37,-16 -36,-4',
      '-14,-52 -18,-46 -25,-40',
      '6,-61 5,-55 11,-50',
      '32,-38 29,-28 36,-15 34,-3',
    ],
  });
  pen.outlinedFace('-17,2 -17,-37 -11,-45 11,-45 17,-37 17,2', CARVED_STONE, 1.4, { shade: 0.5 });
  pen.outlinedFace('-13,2 -13,-32 -8,-38 8,-38 13,-32 13,2', CARVED_STONE, 1, { dark: 0.35, shade: 0.4 });
  drawCaveMouth(pen, readableMouth());
  drawRunes(pen);
  pen.outlinedFace('0,-53 -5,-47 0,-40 5,-47', CRYSTAL_ORE, 1.1, { shade: 0.6 });
  pen.line('0,-53 -0.6,-46 0,-40', 0.6, 0.8, 1);
  for (const x of [-25, 25]) drawStoneGuardian(pen, x, 4);
  drawRails(pen, '0,2 0,6 -2,14', 7, 12);
  for (const x of [-14, 14]) drawBrazier(pen, x, 8);
  drawScree(pen, -36, 5, 6, 3);
  drawScree(pen, 37, 5, 6, 3);
}

/** Ouverture à pans coupés de la porte naine : peu de points, pour garder ses angles. */
function readableMouth(): Point[] {
  return pointsAround([0, 0], '-9,3 -9,-14 -9,-27 -5,-32 0,-32.4 5,-32 9,-27 9,-14 9,3');
}

/** Runes gravées de part et d'autre de la porte. */
function drawRunes(pen: SettlementPen) {
  const runes = ['0,0 0,-3 1.4,-2', '0,0 0,-3 1.3,-1.4 0,-1.2', '0,-3 1.4,-1.5 0,0', '0.7,0 0.7,-3 -0.3,-1.8'];
  for (const x of [-15.8, 14.4])
    runes.forEach((rune, i) =>
      pen.taperedLine(pointsAround([x, -5 - i * 7.4], rune), 1, pen.color(RUNE_COLOR), 0.8, 1),
    );
}

/** Gardien nain taillé dans la pierre, appuyé sur sa hache. */
function drawStoneGuardian(pen: SettlementPen, x: number, y: number) {
  const at = (points: string) => pointsAround([x, y], points);
  pen.outlinedFace(rectangle(x - 7, y, 14, 5), CARVED_STONE, 1.1, { shade: 0.6 });
  pen.outlinedFace(at('-5.6,-5 -6.6,-19 -4,-23 4,-23 6.6,-19 5.6,-5'), CARVED_STONE, 1.2, { shade: 0.8 });
  const beard = smoothCurve(at('-3.4,-25 -4,-18 -1.6,-12.5 0,-9.5 1.6,-12.5 4,-18 3.4,-25'), 4);
  pen.outlinedFace(at('-3.4,-24 -3.6,-29 3.6,-29 3.4,-24'), CARVED_STONE, 0.9, { shade: 0.6 });
  pen.face(beard, CARVED_STONE, { shade: 0.5 });
  pen.line(beard, 0.95, 1, 1);
  for (const strand of ['-1.8,-22 -1.6,-17 -0.6,-13', '0,-22 0,-12', '1.8,-22 1.7,-17 0.7,-13'])
    pen.line(at(strand), 0.5, 0.75, 3);
  pen.outlinedFace(at('-4.6,-28 -3.4,-33 0,-35.5 3.4,-33 4.6,-28'), CARVED_STONE, 1.1, { shade: 0.8 });
  pen.line(at('0,-35 0,-28.4'), 0.7, 0.9, 1);
  for (const side of [-1.5, 1.5]) pen.dot([x + side, y - 26.4], 0.6);
  drawBeam(pen, [x, y - 5], [x, y - 13], 1.3, CARVED_STONE);
  pen.outlinedFace(at('-0.8,-5.5 -4.8,-4.6 -5,-10 -0.8,-8.8 0.8,-8.8 5,-10 4.8,-4.6 0.8,-5.5'), CARVED_STONE, 0.95, {
    shade: 0.6,
  });
}

/** Brasero de fer sur trois pieds. */
function drawBrazier(pen: SettlementPen, x: number, y: number) {
  for (const reach of [-2.4, 0, 2.4]) pen.segment([x + reach * 0.5, y - 6], [x + reach, y], 1);
  drawFlame(pen, x, y - 7, 8);
  pen.outlinedFace(pointsAround([x, y], '-3.4,-8 -2.2,-5 2.2,-5 3.4,-8'), '#6d6a68', 0.95, { shade: 0.7 });
}

/** Carrière en gradins : échelles d'un étage à l'autre, grue et blocs taillés. */
export function drawQuarryMine(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 3, 50, 9);
  look.drawTree(pen, 33, -36, 15);
  const steps = [
    {
      outline: '-30,-28 -28,-43 -18,-48 0,-46 14,-49 34,-42 38,-28',
      ridges: ['-18,-48 -17,-40 -20,-31', '0,-46 2,-38 -1,-30', '14,-49 15,-40 12,-31', '27,-45 28,-37 26,-30'],
    },
    {
      outline: '-37,-13 -35,-27 -22,-31 -4,-28 14,-32 34,-29 41,-25 42,-13',
      ridges: ['-22,-31 -21,-23 -24,-15', '-4,-28 -2,-22 -5,-14', '14,-32 16,-24 13,-15', '31,-29 32,-22 30,-15'],
    },
    {
      outline: '-43,3 -41,-12 -26,-16 -8,-13 10,-17 30,-14 44,-11 46,3',
      ridges: ['-26,-16 -25,-8 -28,1', '-8,-13 -6,-7 -9,1', '10,-17 12,-8 9,1', '30,-14 31,-7 29,1'],
    },
  ];
  steps.forEach((step, i) => {
    drawCrag(pen, { ...step, color: QUARRY_STONE }, i === 2 ? 3 : 0);
    drawLedge(pen, step.outline);
  });
  drawLadder(pen, [-14, 2], [-12, -15], 4.4);
  drawLadder(pen, [21, -13], [20, -31], 4.2);
  drawLadder(pen, [-9, -28], [-8, -47], 3.8);
  drawCrane(pen, 2, -15, 21, 15);
  drawCutStones(pen, 24, 8);
  drawMineCart(pen, -27, 10, 10, IRON_ORE);
  drawSpoilHeap(pen, 1, 9, 9, IRON_ORE, QUARRY_STONE);
}

/** Dessus éclairé d'un gradin. */
function drawLedge(pen: SettlementPen, outline: string) {
  const top = pointsAround([0, 0], outline).slice(1, -1);
  pen.fill(
    [...top.map(([x, y]): Point => [x, y + 0.7]), ...top.map(([x, y]): Point => [x - 0.6, y + 3.6]).reverse()],
    pen.light(0.5),
  );
  pen.line(
    top.map(([x, y]): Point => [x - 0.6, y + 3.8]),
    0.55,
    0.6,
    1,
  );
}

/** Blocs équarris, empilés. */
function drawCutStones(pen: SettlementPen, x: number, y: number) {
  for (const [dx, dy, size] of [
    [8, 0, 7],
    [0, 0, 7.4],
    [4.4, -5.4, 6.4],
  ]) {
    const at = (points: string) => pointsAround([x + dx, y + dy], points, size);
    pen.outlinedFace(at('1,0 1.35,-0.18 1.35,-0.9 1,-0.72'), QUARRY_STONE, 0.9, { dark: 0.6, shade: 0.2 });
    pen.outlinedFace(at('0,-0.72 0.35,-0.9 1.35,-0.9 1,-0.72'), QUARRY_STONE, 0.9, { shade: 0.1 });
    pen.outlinedFace(at('0,0 0,-0.72 1,-0.72 1,0'), QUARRY_STONE, 1, { shade: 0.5 });
    for (const notch of ['0.2,-0.5 0.3,-0.3', '0.5,-0.55 0.58,-0.36', '0.72,-0.4 0.8,-0.2'])
      pen.line(at(notch), 0.5, 0.65, 1);
  }
}

/** Mine à la roue à eau : la goulotte verse sur la roue, qui entraîne le bocard sous son toit. */
export function drawWaterWheelMine(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 2, 3, 50, 9);
  drawCrag(pen, {
    outline: '-43,3 -41,-14 -34,-24 -31,-38 -21,-47 -9,-45 -1,-36 9,-33 17,-24 27,-19 33,-8 36,3',
    ridges: ['-31,-38 -30,-27 -35,-14 -33,-3', '-9,-45 -11,-37 -4,-27 -6,-14 -3,-4', '9,-33 8,-24 14,-14 12,-4'],
  });
  look.drawTree(pen, 1, -33, 14);
  drawCaveMouth(pen, '-29,3 -29,-14 -26,-17 -13,-17 -10,-14 -10,3');
  drawTimberPortal(pen, -19.5, 3, 20, 20);
  drawHouse(pen, [
    'gable',
    1,
    3,
    15,
    14,
    10,
    { roofing: 'plank', roof: SETTLEMENT_COLORS.brown, wall: SETTLEMENT_COLORS.hutWall, depth: 11, lit: true },
  ]);
  drawFlume(pen, [16, -36], [33, -32], -14);
  drawWaterWheel(pen, 34, -9, 18);
  drawSpill(pen, [33, -33], [41, -24], 2.6);
  drawStream(pen);
  drawRails(pen, '-19,2 -18,5 -13,9.5 -1,12', 7, 9);
  drawMineCart(pen, -11, 11, 9, CRYSTAL_ORE);
  drawSpoilHeap(pen, -34, 8, 9, CRYSTAL_ORE);
}

/** Ruisseau sous la roue, qui s'éloigne vers nous. */
function drawStream(pen: SettlementPen) {
  const bank = smoothCurve(pointsAround([0, 0], '20,8 28,5 40,5 49,8 44,12 33,13.5 24,12 20,8'), 5);
  pen.fill(bank, pen.color(SETTLEMENT_COLORS.pool));
  pen.line(bank, 0.95, 1, 1);
  for (const ripple of ['26,8.6 30,7.8 34,8.6', '34,11 38,10.2 42,11', '36,7.4 39,6.8 43,7.6'])
    pen.line(ripple, 0.6, 0.7, 4);
}
