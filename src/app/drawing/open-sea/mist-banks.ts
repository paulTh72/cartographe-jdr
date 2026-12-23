/**
 * mist-banks
 * Les quatre bancs de brume : nappes couchées, mur de brume, navire perdu et brume sur les récifs. La brume cache le
 * pied de ce qu'elle entoure, et son propre pied se perd dans la mer.
 */
import { drawSurf } from '../seamarks/surf.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { drawCog } from '../ships/cog.js';
import { DARK_ROCK_COLOR, drawCrag } from '../wild-places/rocks.js';
import { drawMistBank } from './billows.js';

const MIST_WHITE = '#f4f8f8';
const MIST_GREY = '#d3dee2';
/** Navire perdu : échelle, et opacité de sa silhouette dans la brume. */
const LOST_SHIP_SCALE = 0.56;
const LOST_SHIP_ALPHA = 0.62;

/** Bancs écrits « x,y,demi-largeur,hauteur,festons », de l'arrière vers l'avant. */
function drawBanks(pen: SettlementPen, written: string, hexColor: string) {
  for (const bank of written.split(' ')) {
    const [x, y, halfWidth, height, lobes] = bank.split(',').map(Number);
    drawMistBank(pen, { x, y, halfWidth, height, lobes }, hexColor);
  }
}

/** Nappes basses couchées sur l'eau, l'une devant l'autre. */
export function drawMistSheets(pen: SettlementPen) {
  drawBanks(pen, '16,-25,25,5,5 -18,-18,29,6,6', MIST_GREY);
  drawBanks(pen, '19,-9,32,6.4,6 -14,1,36,7,7 18,10,30,6,6', MIST_WHITE);
}

/** Haut mur de brume qui avance, tout en volutes. */
export function drawMistWall(pen: SettlementPen) {
  drawBanks(pen, '3,-25,33,19,6', MIST_GREY);
  drawBanks(pen, '-2,-9,40,16,7', MIST_WHITE);
  drawBanks(pen, '3,7,44,12,9', MIST_WHITE);
}

/** Navire égaré, dont on ne devine que la silhouette pâle. */
export function drawLostShip(pen: SettlementPen) {
  drawBanks(pen, '-35,-15,18,7,4 34,-18,18,7,4', MIST_GREY);
  pen.context.save();
  pen.drawFaded(() => pen.drawAt(0, -1, LOST_SHIP_SCALE, drawCog), {
    from: [0, -62],
    to: [0, 6],
    stops: [
      [0, LOST_SHIP_ALPHA],
      [0.65, LOST_SHIP_ALPHA],
      [1, 0.2],
    ],
  });
  pen.context.restore();
  drawBanks(pen, '-23,3,27,7,5 24,4,26,7,5 1,11,36,7.4,7', MIST_WHITE);
}

/** Récifs pointus à demi noyés dans la brume. */
export function drawMistyReef(pen: SettlementPen) {
  drawBanks(pen, '-32,-16,20,7,4 31,-18,20,7,4', MIST_GREY);
  for (const [outline, ridge] of [
    ['-37,3 -35,-10 -31,-17 -28,-31 -23,-20 -18,-11 -14,3', '-28,-31 -27,-18 -30,-8 -27,0'],
    ['20,3 23,-9 28,-15 32,-25 37,-14 42,-6 45,3', '32,-25 32,-13 35,-3'],
  ])
    drawCrag(pen, { outline, ridges: [ridge], color: DARK_ROCK_COLOR }, 0);
  drawCrag(
    pen,
    {
      outline: '-14,5 -10,-12 -4,-23 -3,-38 4,-51 10,-36 12,-24 18,-13 22,5',
      ridges: ['4,-51 3,-34 7,-21 4,-6', '12,-24 11,-13 14,-2'],
      color: DARK_ROCK_COLOR,
    },
    0,
  );
  drawSurf(pen, -14, 22, 4);
  drawBanks(pen, '-26,5,26,7.4,5 27,6,25,7,5 0,13,33,7,6', MIST_WHITE);
}
