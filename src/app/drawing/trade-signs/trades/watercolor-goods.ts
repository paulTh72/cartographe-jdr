/**
 * watercolor-goods
 * Style aquarelle : l'objet de chaque enseigne de commerce (magasin, herboriste, taverne, auberge, alchimiste,
 * boulanger, orfèvre, changeur, libraire, poissonnier et mage).
 */
import { BONE, GOLD, WOOD, LEAF, RED, HIDE, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints, smoothPath, straightPath, symmetricPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawFish, drawCoin, drawCoinPile } from '../objects/shop-objects.js';
import { drawStar } from '../objects/stars.js';
import { placed, sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Croûte dorée du pain. */
const CRUST = '#d9a05a';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const WATERCOLOR_GOODS: Record<string, TradeDrawing> = {
  /** Un sac noué. */
  e_magasin(pen) {
    pen.piece('-7,-14 -20,0 -21,16 -12,25 12,25 21,16 20,0 7,-14', HIDE, { hatches: 9 });
    pen.piece('-7,-14 -13,-25 -4,-22 2,-26 7,-22 14,-24 7,-14', toned(HIDE, 0.2));
    pen.strip('-9,-14 0,-11.5 9,-14', 4, RED, { outline: 1.7 });
    pen.strip('5,-12 10,-6 9,1', 2.6, RED, { outline: 1.5 });
    pen.stroke('-4,-8 -9,3 -8,14', 1.3, 0.6);
    pen.stroke('4,-6 8,8', 1.2, 0.5);
  },
  /** Une branche feuillue. */
  e_herboriste(pen) {
    pen.strip('0,27 -1,6 1,-10', 2.8, LEAF, { outline: 1.8 });
    for (const [x, y, angle, scale] of [
      [0, 14, -1.05, 0.95],
      [0, 14, 1.05, 0.95],
      [0, 3, -0.85, 0.85],
      [0, 3, 0.85, 0.85],
      [1, -7, 0, 0.95],
    ]) {
      pen.piece(placed('0,0 -8,-9 -5,-19 0,-24 | 0,-24 6,-18 8,-8 0,0', x, y, scale, angle), '#cfe0a0', { outline: 2 });
      pen.stroke(placed('0,-2 0,-18', x, y, scale, angle), 1.1, 0.7);
    }
  },
  /** Une chope de bière. */
  e_taverne(pen) {
    pen.strip('11,-9 24,-9 25,12 11,15', 5.6, '#e8c26a', { outline: 2 });
    pen.piece('-17,-14 12,-14 | 12,-14 13,25 | 13,25 -2,27 -18,25 | -18,25 -17,-14', '#e8b850', { hatches: 4 });
    for (const x of [-10, -2, 6]) pen.stroke(`${x},-4 ${x},21`, 1.6, 0.7);
    pen.piece(
      '-20,-12 -23,-19 -16,-24 -10,-22 -5,-29 4,-27 7,-23 15,-23 16,-14 10,-9 7,-3 3,-10 -8,-8 -14,-10 -20,-12',
      '#fff8e4',
      { outline: 2.1 },
    );
  },
  /** Un lit et sa couverture rouge. */
  e_auberge(pen) {
    pen.box(-25, 2, 6, 40, WOOD);
    pen.box(25, 9, 6, 26, WOOD);
    pen.box(0, 13, 46, 9, WOOD);
    pen.piece('-22,8 -20,-2 22,-1 22,8', BONE, { outline: 2 });
    pen.piece('-22,-1 -20,-10 -8,-10 -5,-1', '#ffffff', { outline: 2 });
    pen.piece('-6,9 -5,-4 8,-8 22,-4 | 22,-4 22,11 | 22,11 -6,11', RED, { hatches: 4 });
    pen.stroke('-3,0 10,-3 21,0', 1.3, 0.6);
  },
  /** Un ballon de verre. */
  e_alchimiste(pen) {
    pen.symmetricPiece('0,-21 5,-21 | 5,-21 5,-7 | 5,-7 17,1 20,12 13,24 0,27', '#e6efe4', { hatches: 3 });
    pen.clipTo(symmetricPath('0,-5 16,2 18.4,12 12,22.6 0,25.6'), () => {
      pen.flatFill(smoothPath('-22,9 -8,6 6,11 22,8 | 22,8 22,30 -22,30'), '#74c08c');
      pen.stroke('-20,9 -8,6 6,11 20,8', 1.6);
    });
    for (const [x, y, radius] of [
      [-5, 15, 2.6],
      [5, 19, 2],
      [1, 1, 2],
    ])
      pen.disc(x, y, radius, '#d6f2cc', { outline: 1.2 });
    pen.box(0, -24, 14, 7, WOOD, { outline: 2 });
  },
  /** Un pain long. */
  e_boulanger(pen) {
    pen.piece('-28,9 -24,-5 -8,-13 12,-14 26,-6 28,6 18,14 -14,17 -28,9', CRUST, { hatches: 5 });
    for (const x of [-14, -3, 8, 18]) {
      pen.piece(
        `${x - 3},${7 - x * 0.1} ${x - 2},-1 ${x + 4},${-8 - x * 0.02} ${x + 3},0 ${x - 3},${7 - x * 0.1}`,
        BONE,
        { outline: 1.6, isMatte: true },
      );
    }
  },
  /** Une bague et son diamant. */
  e_orfevre(pen) {
    pen.ring(circlePoints(0, 8, 18, 50), circlePoints(0, 8, 12, 50), GOLD, 2.3, 1.9);
    pen.piece('-9,-8 9,-8 6,-13 -6,-13', GOLD, { outline: 1.8 });
    pen.piece('-13,-21 -7,-28 | -7,-28 7,-28 | 7,-28 13,-21 | 13,-21 0,-9 | 0,-9 -13,-21', '#a8dcec', { outline: 2.1 });
    pen.stroke('-13,-21 13,-21', 1.3);
    pen.stroke(straightPath('-5,-21 0,-10 5,-21 0,-28 -5,-21'), 1.1, 0.8);
  },
  /** Des piles de pièces. */
  e_changeur(pen) {
    drawCoinPile(pen, -10, 22, 7, 13);
    drawCoinPile(pen, 14, 23, 3, 11);
    drawCoin(pen, 14, -4, 12);
  },
  /** Un livre ouvert et une plume. */
  e_libraire(pen) {
    for (const side of [-1, 1]) {
      pen.piece(sided('0,-7 10,-13 27,-10 | 27,-10 27,17 | 27,17 10,14 0,20', side), BONE, {
        hatches: side > 0 ? 4 : 0,
      });
      for (const y of [-4, 2, 8]) pen.stroke(sided(`5,${y} 13,${y - 3} 23,${y - 1.5}`, side), 1.5, 0.75);
    }
    pen.stroke('0,-7 0,20', 2);
    pen.piece('4,2 8,-12 20,-27 26,-28 | 26,-28 22,-14 8,0 4,2', '#ffffff', { outline: 1.9 });
    pen.stroke('5,1 22,-23', 1.2, 0.8);
    pen.strip('5,1 0,8', 1.8, INK, { outline: 0 });
  },
  /** Un poisson au-dessus de l'eau. */
  e_poissonnier(pen) {
    drawFish(pen, '#c4dbe2', 0, -2, 1.02, -0.12);
    pen.stroke('-22,20 -12,17 -4,20 5,17 14,20 22,17', 2, 0.9, '#ffffff');
  },
  /** Un chapeau étoilé. */
  e_mage(pen) {
    pen.piece('-14,13 -9,-7 -2,-20 12,-28 | 12,-28 8,-18 11,-6 15,13', '#6d86c4', { hatches: 5 });
    pen.piece('-28,18 -14,11 0,14 14,11 28,18 14,25 0,26 -14,25 -28,18', '#6d86c4', { outline: 2.2 });
    pen.piece('-14,7 0,10 14,7 | 14,7 15,13 0,16 -15,13 | -15,13 -14,7', GOLD, { outline: 1.7 });
    drawStar(pen, -1, -4, 5.6, '#ffe9a0');
    drawStar(pen, -20, -16, 5, '#ffe9a0', 0.2);
    drawStar(pen, 21, -9, 4, '#ffe9a0', -0.2);
  },
};
