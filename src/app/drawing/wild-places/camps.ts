/**
 * camps
 * Les cinq campements de la carte du monde : armée, caravane, chasseurs, nomades et brigands.
 * Les éléments sont rangés du fond vers l'avant : ce qui est plus bas sur le dessin passe devant.
 */
import { drawGroundShadow } from '../settlements/buildings/ground.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import {
  drawBanner,
  drawBarrel,
  drawCampfire,
  drawCookingPot,
  drawCrate,
  drawLadder,
  drawSkull,
} from './camp-props.js';
import { drawBeam } from './mine-gear.js';
import { drawBoulder } from './rocks.js';
import { drawLeanTo, drawPavilion, drawRidgeTent, drawRug, drawStakes, drawWagon, drawYurt } from './tents.js';
import type { WildPlaceLook } from './wild-place-looks.js';

const HIDE_COLOR = '#c08a5a';
const STEEL_COLOR = '#b9bcc0';
/** Hauteur du plancher de la tour de guet, et pente de ses pieds. */
const WATCH_FLOOR = 27;

/** Camp d'armée : pavillon du capitaine, tentes en rang, râtelier d'armes et palissade. */
export function drawArmyCamp(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 1, 1, 52, 13);
  drawStakes(
    pen,
    readPoints(
      '-42,-13 -38.6,-14.5 -35.2,-15.8 -31.8,-17 -28.4,-18 -25,-18.8 23,-19 26.4,-18 29.8,-17 33.2,-15.8 36.6,-14.4 40,-13',
    ),
    9,
  );
  pen.addPart(-10, () => drawBanner(pen, 15, -12, 34, look));
  pen.addPart(-9, () => drawPavilion(pen, -2, -7, 14, look));
  pen.addPart(-3, () => drawRidgeTent(pen, 25, -2, 14, look));
  pen.addPart(1, () => drawRidgeTent(pen, -33, 2, 14, look));
  pen.addPart(4, () => drawWeaponRack(pen, 21, 8));
  pen.addPart(8, () => drawCampfire(pen, 1, 10, 5));
  pen.addPart(9, () => drawBarrel(pen, -14, 10, 7));
  pen.addPart(10, () => drawCrate(pen, -23, 12, 6.5));
}

/** Arbre au bord du camp, avec son ombre et l'herbe de son pied. */
function drawCampTree(pen: SettlementPen, look: WildPlaceLook, x: number, y: number, height: number) {
  drawGroundShadow(pen, x, y, height * 0.45, 3);
  look.drawTree(pen, x, y, height);
  for (const dx of [-3, 3.5]) drawTuft(pen, x + dx, y + 0.8);
}

/** Râtelier : lances, épée et deux boucliers. */
function drawWeaponRack(pen: SettlementPen, x: number, y: number) {
  for (const dx of [1, 6, 14]) {
    pen.post([x + dx, y], [x + dx + 2, y - 17], 1.7, 0.8, SETTLEMENT_COLORS.wood);
    pen.outlinedFace(pointsAround([x + dx + 2, y - 17], '-1.2,0 0.3,-4.6 1.4,0.2'), STEEL_COLOR, 0.7, { shade: 0.5 });
  }
  drawBeam(pen, [x - 1, y - 7.5], [x + 19, y - 7.5], 1.6);
  for (const dx of [-1, 19]) drawBeam(pen, [x + dx, y + 1], [x + dx, y - 9], 1.8);
  for (const [dx, color] of [
    [5, SETTLEMENT_COLORS.red],
    [13, SETTLEMENT_COLORS.gold],
  ] as [number, string][]) {
    const shield = pointsAround([x + dx, y], '-3.2,-8 0,-8.8 3.2,-8 3,-3.4 0,0.4 -3,-3.4');
    pen.outlinedFace(shield, color, 1, { shade: 0.7 });
    pen.segment([x + dx, y - 8.4], [x + dx, y], 0.7);
    pen.segment([x + dx - 3, y - 5.4], [x + dx + 3, y - 5.4], 0.7);
  }
}

/** Caravane : deux chariots bâchés, un auvent de marchand, ses ballots et son tapis. */
export function drawCaravanCamp(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 1, 1, 52, 13);
  drawCampTree(pen, look, -8, -16, 22);
  pen.addPart(-8, () => drawWagon(pen, -35, -9, 15.5, look));
  pen.addPart(-4, () => drawLeanTo(pen, 11, -5, 19, look));
  pen.addPart(-3, () => drawCrate(pen, 15, -4, 7));
  pen.addPart(-2, () => drawBarrel(pen, 27, -2, 7.4));
  pen.addPart(5, () => drawRug(pen, 14, 7, 15, look.cloth));
  pen.addPart(6, () => drawCampfire(pen, 3, 6, 4.6));
  pen.addPart(7, () => drawBundle(pen, 35, 8, 5));
  pen.addPart(8, () => drawBundle(pen, 41, 9, 3.8));
  pen.addPart(12, () => drawWagon(pen, -28, 13, 13, { ...look, canvas: look.darkCanvas }));
}

/** Ballot d'étoffe ficelé. */
function drawBundle(pen: SettlementPen, x: number, y: number, size: number) {
  const outline = pointsAround([x, y], '-1,0 -1.1,-0.7 -0.7,-1.3 0,-1.4 0.7,-1.3 1.1,-0.7 1,0 0,0.15', size);
  pen.outlinedFace(outline, HIDE_COLOR, 1, { shade: 0.8 });
  pen.line(pointsAround([x, y], '-1.05,-0.6 0,-0.45 1.05,-0.6', size), 0.8, 1, 4);
  pen.line(pointsAround([x, y], '0.1,-1.4 0.2,-0.6 0.05,0.1', size), 0.8, 1, 4);
}

/** Camp de chasseurs : tente de peaux, peau tendue sur son cadre, broche et billots. */
export function drawHunterCamp(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 1, 1, 48, 12);
  drawCampTree(pen, look, -36, -9, 27);
  drawCampTree(pen, look, 43, -9, 21);
  pen.addPart(-6, () => drawRidgeTent(pen, -16, -5, 22, look, HIDE_COLOR));
  pen.addPart(-4, () => drawStretchedHide(pen, 17, -4, 19));
  pen.addPart(3, () => drawLog(pen, [-33, 6], [-20, 9]));
  pen.addPart(5, () => {
    drawCampfire(pen, 2, 7, 5);
    drawSpit(pen, 2, 8, 12);
  });
  pen.addPart(7, () => drawLog(pen, [17, 11], [30, 7]));
  pen.addPart(8, () => drawBoulder(pen, -14, 13, 3));
}

/** Peau tendue sur un cadre de perches, vue de face. */
function drawStretchedHide(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string) => pointsAround([x, y], points, size),
    hide = at(
      '0.24,-0.98 0.4,-0.86 0.6,-0.86 0.76,-0.98 0.82,-0.86 0.72,-0.7 0.7,-0.44 0.84,-0.26 0.74,-0.18 0.58,-0.3 0.5,-0.2 0.42,-0.3 0.26,-0.18 0.16,-0.26 0.3,-0.44 0.28,-0.7 0.18,-0.86',
    ),
    corners = at('0.06,-1.06 0.94,-1.06 0.94,-0.1 0.06,-0.1');
  pen.outlinedFace(hide, HIDE_COLOR, 1, {
    shade: 0.6,
    drawTexture: () => {
      for (let i = 0; i < 9; i++)
        pen.line(
          pointsAround([x + size * pen.random(0.3, 0.7), y - size * pen.random(0.35, 0.8)], '0,0 0.3,1 0,1.9'),
          0.5,
          0.6,
          2,
        );
    },
  });
  [0, 3, 7, 11].forEach((leg, i) => pen.rope(hide[leg], corners[[0, 1, 2, 3][i]], 0, 0.5));
  drawBeam(pen, at('0.06,0')[0], at('0.08,-1.14')[0], 1.6);
  drawBeam(pen, at('0.94,0')[0], at('0.92,-1.14')[0], 1.6);
  drawBeam(pen, at('-0.02,-1.06')[0], at('1.02,-1.06')[0], 1.5);
  drawBeam(pen, at('0,-0.1')[0], at('1,-0.1')[0], 1.4);
}

/** Gibier qui rôtit entre deux fourches. */
function drawSpit(pen: SettlementPen, x: number, y: number, size: number) {
  for (const side of [-0.85, 0.85]) {
    pen.post([x + side * size, y], [x + side * size, y - size * 0.85], 1.9, 0.9, SETTLEMENT_COLORS.wood);
    pen.line(pointsAround([x + side * size, y - size * 0.8], '-1.4,-2.2 0,0 1.4,-2.2'), 1.1, 1, 1);
  }
  pen.post([x - size, y - size * 0.86], [x + size, y - size * 0.86], 1.5, 0.7, SETTLEMENT_COLORS.wood);
  const roast = pointsAround(
    [x, y - size * 0.84],
    '-0.5,0.02 -0.4,-0.2 0,-0.26 0.38,-0.18 0.54,0 0.36,0.22 -0.1,0.28 -0.42,0.2',
    size,
  );
  pen.outlinedFace(roast, '#a3623c', 1, { shade: 0.8 });
  pen.line(pointsAround([x, y - size * 0.84], '-0.26,-0.14 -0.2,0 -0.28,0.16', size), 0.5, 0.7, 3);
  pen.line(pointsAround([x, y - size * 0.84], '0.1,-0.18 0.16,0 0.08,0.2', size), 0.5, 0.7, 3);
}

/** Rondin couché qui sert de banc. */
function drawLog(pen: SettlementPen, from: Point, to: Point) {
  drawBeam(pen, from, to, 3.6);
  pen.dot(from, 2.5);
  pen.dot(from, 1.9, pen.color(SETTLEMENT_COLORS.hutWall));
  pen.dot(from, 0.6, pen.ink(0.6));
}

/** Camp nomade : trois yourtes autour d'un feu, une marmite et des tapis. */
export function drawNomadCamp(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 1, 1, 52, 13);
  pen.addPart(-12, () => drawBanner(pen, -14, -9, 32, look));
  pen.addPart(-9, () => drawYurt(pen, -29, -6, 12.5, look, look.secondCloth));
  pen.addPart(-8, () => drawYurt(pen, 31, -5, 12, look, look.secondCloth));
  pen.addPart(-7, () => drawYurt(pen, 1, -7, 16, look));
  pen.addPart(4, () => drawRug(pen, -26, 10, 15, look.cloth));
  pen.addPart(6, () => {
    drawCampfire(pen, 4, 9, 4.4);
    drawCookingPot(pen, 4, 9, 13);
  });
  pen.addPart(7, () => drawBundle(pen, 21, 9, 4.6));
  pen.addPart(8, () => drawBundle(pen, 27, 11, 3.6));
  pen.addPart(9, () => drawBarrel(pen, -34, 8, 6.4));
}

/** Repaire de brigands : tour de guet, palissade, auvent, butin et crâne en avertissement. */
export function drawBanditCamp(pen: SettlementPen, look: WildPlaceLook) {
  drawGroundShadow(pen, 1, 1, 52, 13);
  drawCampTree(pen, look, 38, -12, 25);
  drawCampTree(pen, look, -4, -19, 24);
  drawStakes(
    pen,
    readPoints('0,-16.8 3.4,-17 6.8,-17 10.2,-16.8 13.6,-16.4 17,-15.8 20.4,-15 23.8,-14 27.2,-12.8 30.6,-11.4'),
    13,
  );
  pen.addPart(-7, () => drawWatchtower(pen, -26, -3, look));
  pen.addPart(-3, () => drawLeanTo(pen, 3, -3, 19, look));
  pen.addPart(-2, () => drawBarrel(pen, 10, -4, 7));
  pen.addPart(3, () => drawRidgeTent(pen, 28, 5, 13, { ...look, hasPatches: true }, look.darkCanvas));
  pen.addPart(8, () => drawCampfire(pen, 5, 10, 4.8));
  pen.addPart(9, () => drawCrate(pen, -20, 11, 7.5));
  pen.addPart(10, () => drawBarrel(pen, -8, 12, 7));
  drawStakes(pen, readPoints('-45,2 -42,4 -39,5.8 -36,7.4 -33,8.8 -30,10'), 11);
  pen.addPart(13, () => {
    pen.post([16, 14], [16, 3], 2, 1, SETTLEMENT_COLORS.wood);
    drawSkull(pen, 16, 5, 2.8);
  });
}

/** Tour de guet sur pilotis : échelle, garde-corps, toit de planches et bannière. */
function drawWatchtower(pen: SettlementPen, x: number, y: number, look: WildPlaceLook) {
  const floorY = y - WATCH_FLOOR;
  drawBeam(pen, [x - 5, y - 4], [x - 3.5, floorY], 1.8, SETTLEMENT_COLORS.brown);
  drawBeam(pen, [x + 12, y - 4], [x + 10, floorY], 1.8, SETTLEMENT_COLORS.brown);
  drawBeam(pen, [x - 9, y - 1], [x + 7, floorY + 4], 1.2);
  drawBeam(pen, [x + 9, y - 1], [x - 7, floorY + 4], 1.2);
  drawBeam(pen, [x - 10, y], [x - 7.5, floorY], 2.6);
  drawBeam(pen, [x + 10, y], [x + 7.5, floorY], 2.6);
  drawLadder(pen, [x - 3, y + 2], [x - 1, floorY], 4);
  drawBanner(pen, x + 1, floorY - 17, 14, look);
  for (const dx of [-8, 8]) drawBeam(pen, [x + dx, floorY], [x + dx, floorY - 14], 1.8);
  pen.outlinedFace(pointsAround([x, floorY], '-10,0 -10,-6.4 10,-6.4 10,0'), SETTLEMENT_COLORS.wood, 1.1, {
    shade: 0.6,
  });
  for (const dx of [-7, -4, -1, 2, 5, 8]) pen.segment([x + dx, floorY - 6], [x + dx + 0.2, floorY], 0.55, 0.8);
  drawBeam(pen, [x - 11, floorY + 0.4], [x + 11, floorY + 0.4], 2);
  pen.outlinedFace(pointsAround([x, floorY], '-12,-12.5 -4,-20.5 8,-20.5 13,-12.5'), SETTLEMENT_COLORS.brown, 1.2, {
    shade: 0.7,
  });
  for (const share of [-0.7, -0.35, 0, 0.35, 0.7])
    pen.segment([x + 2 + share * 7, floorY - 20], [x + 0.5 + share * 13, floorY - 13], 0.55, 0.75);
}
