/**
 * brigandine-goods
 * Style Brigandine : l'objet de chaque enseigne de commerce (magasin, herboriste, taverne, auberge, alchimiste,
 * boulanger, orfèvre, changeur, libraire, poissonnier et mage).
 */
import { BONE, IRON, STEEL, WOOD, LEATHER, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints, straightPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawFish, drawWheatEar, drawCoinPile } from '../objects/shop-objects.js';
import { drawSparkle } from '../objects/stars.js';
import { sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Croûte dorée du pain. */
const CRUST = '#d9a05a';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const BRIGANDINE_GOODS: Record<string, TradeDrawing> = {
  /** Un coffre ferré. */
  e_magasin(pen) {
    pen.symmetricPiece('0,-20 16,-19 24,-10 25,-2 | 25,-2 0,-2', toned(WOOD, 0.35), { hatches: 4 });
    pen.box(0, 10.5, 50, 25, toned(WOOD, 0.35), { hatches: 6 });
    for (const x of [-17, 17]) {
      pen.box(x, 10.5, 7, 25, IRON, { outline: 1.8 });
      pen.piece(sided(straightPath('13.5,-18 20.5,-15 20.5,-2 13.5,-2'), Math.sign(x)), IRON, { outline: 1.8 });
    }
    pen.box(0, -1, 50, 5, IRON, { outline: 1.8 });
    pen.box(0, 3, 12, 14, STEEL, { outline: 2 });
    pen.disc(0, 1.5, 2.4, INK, { outline: 0 });
    pen.stroke('0,2 0,7', 2.4, 1);
  },
  /** Un mortier et son pilon. */
  e_herboriste(pen) {
    pen.strip('5,4 18,-25', [8, 5], STEEL, { outline: 2.1 });
    pen.piece('-8,-2 -20,-10 -17,-24 | -17,-24 -5,-18 -3,-4', BONE, { outline: 2 });
    pen.stroke('-15,-20 -7,-5', 1.2, 0.7);
    pen.symmetricPiece('0,-3 24,-3 | 24,-3 22,9 11,17 | 11,17 13,25 0,26', toned(IRON, 0.45), { hatches: 7 });
    pen.piece('-26,-6 0,-4 26,-6 | 26,-6 26,0 0,2 -26,0 | -26,0 -26,-6', STEEL, { outline: 2 });
  },
  /** Un pichet d'étain à couvercle. */
  e_taverne(pen) {
    pen.strip('11,-12 25,-11 24,10 13,14', 4.6, IRON, { outline: 2 });
    pen.piece('-13,-14 12,-14 | 12,-14 16,21 | 16,21 19,26 -20,26 -17,21 | -17,21 -13,-14', STEEL, { hatches: 9 });
    pen.symmetricPiece('0,-24 9,-21 15,-14 | 15,-14 0,-13', STEEL);
    pen.disc(0, -26, 3.4, IRON, { outline: 1.8 });
    pen.strip('12,-15 19,-20', 3.6, IRON, { outline: 1.7 });
    for (const y of [-5, 17]) pen.stroke(`-15,${y} 0,${y + 1.4} 14,${y}`, 1.9);
    pen.symmetricPiece('0,1 6,2 5,9 0,13', IRON, { outline: 1.7 });
  },
  /** Un lit à montants pointus. */
  e_auberge(pen) {
    pen.piece('-28,24 -28,-12 -22,-26 -16,-12 | -16,-12 -16,24', IRON);
    pen.piece('18,24 18,-4 22,-14 28,-4 | 28,-4 28,24', IRON);
    pen.box(1, 13, 36, 10, toned(IRON, -0.1), { outline: 2 });
    pen.piece('-16,8 -15,-2 -4,-3 -2,8', '#ffffff', { outline: 2 });
    pen.piece('-4,9 -2,-3 18,-3 | 18,-3 18,9 -4,9', BONE, { hatches: 6 });
    pen.stroke('7,-2 7,8', 2.4);
    pen.stroke('0,2.6 15,2.6', 2.2);
    pen.stroke('-22,-12 -22,-2', 2);
  },
  /** Un alambic sur sa flamme. */
  e_alchimiste(pen) {
    pen.disc(19, 16, 8.4, BONE, { outline: 2.1 });
    pen.piece('14,17 19,15.6 24.6,17 22,22 16,22 14,17', IRON, { outline: 0, isMatte: true });
    pen.disc(-9, 2, 14.5, STEEL, { hatches: 6 });
    pen.piece('-15,-9 -14,-20 -5,-26 6,-22 22,5 | 22,5 16,8 1,-13 -3,-9', STEEL, { outline: 2.1 });
    pen.strip('-16,-10 -9,-8.4 -2,-10', 4, IRON, { outline: 1.7 });
    pen.stroke('-22,3 -9,6 4,3', 1.7);
    pen.stroke('-17,-5 -20,1', 1.7, 1, '#ffffff');
    for (const x of [-19, 1]) pen.strip(`${x},14 ${x + (x < 0 ? -3 : 3)},28`, 3, IRON, { outline: 1.7 });
    pen.piece('-9,28 -15,26 -14,20 -10,17 -9,13 | -9,13 -5,18 -3,22 -4,26 -9,28', BONE, { outline: 1.8 });
  },
  /** Une miche en croix et deux épis. */
  e_boulanger(pen) {
    drawWheatEar(pen, -14, -3, 0.92, -0.42, BONE);
    drawWheatEar(pen, 14, -3, 0.92, 0.42, BONE);
    pen.disc(0, 10, 20, toned(CRUST, 0.3), { hatches: 9 }, 15);
    pen.piece('-3,-1 0,-3 3,-1 3,20 0,22 -3,20 -3,-1', BONE, { outline: 1.7 });
    pen.piece('-14,8 -15,10.5 -14,13 14,13 15,10.5 14,8 -14,8', BONE, { outline: 1.7 });
    pen.box(0, 10.5, 4.6, 3.6, BONE, { outline: 0 });
  },
  /** Une chevalière. */
  e_orfevre(pen) {
    pen.ring(circlePoints(0, 10, 17, 50), circlePoints(0, 12, 10.5, 50), STEEL, 2.3, 1.9);
    pen.piece(straightPath('-17,-23 -13,-28 13,-28 17,-23 17,-7 13,-3 -13,-3 -17,-7 -17,-23'), STEEL, { hatches: 3 });
    pen.piece(straightPath('-12,-22 12,-22 12,-9 -12,-9 -12,-22'), toned(IRON, -0.35), { outline: 1.7 });
    pen.strip('0,-20 0,-11', 3.4, BONE, { outline: 1 });
    pen.strip('-6,-16 6,-16', 3.4, BONE, { outline: 1 });
  },
  /** Une balance. */
  e_changeur(pen) {
    pen.strip('0,-27 0,22', 4, IRON, { outline: 2 });
    pen.strip('-23,-17 0,-20 23,-17', 3.8, STEEL, { outline: 1.9 });
    pen.disc(0, -26, 3.4, STEEL, { outline: 1.8 });
    pen.symmetricPiece('0,19 8,20 13,27 | 13,27 0,27', IRON, { outline: 2 });
    for (const side of [-1, 1]) {
      const x = side * 21,
        y = side < 0 ? 7 : 3;
      pen.stroke(`${x},-17 ${x - 9},${y}`, 1.5);
      pen.stroke(`${x},-17 ${x + 9},${y}`, 1.5);
      if (side < 0) {
        drawCoinPile(pen, x, y - 1, 2, 6, BONE);
      }
      pen.piece(
        `${x - 11},${y} ${x + 11},${y} | ${x + 11},${y} ${x + 6},${y + 8} ${x - 6},${y + 8} ${x - 11},${y}`,
        STEEL,
        { outline: 2 },
      );
    }
  },
  /** Un livre fermé à fermoirs. */
  e_libraire(pen) {
    pen.piece('-19,-26 15,-26 | 15,-26 19,-22 19,26 | 19,26 -15,26 -19,22 -19,-26', toned(LEATHER, 0.2), {
      hatches: 8,
    });
    pen.piece('-15,20 19,20 | 19,20 19,26 -14,26 -15,20', BONE, { outline: 1.7 });
    pen.stroke('-13,23 18,23', 1, 0.7);
    for (const y of [-16, 10]) {
      pen.strip(`4,${y} 22,${y}`, 5, STEEL, { outline: 1.8 });
      pen.bead(21, y, 2.4, STEEL, 1.2);
    }
    pen.stroke('-13,-25 -13,19', 2);
    pen.piece(straightPath('3,-11 8,-3 3,5 -2,-3 3,-11'), STEEL, { outline: 1.9 });
  },
  /** Deux poissons tête-bêche. */
  e_poissonnier(pen) {
    drawFish(pen, BONE, 0, -9, 0.9, 0);
    drawFish(pen, STEEL, 0, 12, 0.9, Math.PI);
  },
  /** Un bâton à orbe. */
  e_mage(pen) {
    pen.strip('-14,28 9,-10', [4.4, 4], WOOD, { outline: 2 });
    pen.strip('5,-4 -4,-14 2,-25', [4.4, 2.4], IRON, { outline: 1.9 });
    pen.strip('9,-8 21,-6 25,-18 19,-25', [4.4, 2.4], IRON, { outline: 1.9 });
    pen.disc(11, -16, 8.4, BONE, { outline: 2.1 });
    pen.stroke('6,-18 9,-21', 1.8, 1, '#ffffff');
    for (let i = 0; i < 3; i++) pen.stroke(`${-15 + i * 3},${20 - i * 5} ${-7 + i * 3},${23 - i * 5}`, 1.6);
    for (const [x, y] of [
      [-15, -12],
      [17, 10],
      [-20, 6],
    ])
      drawSparkle(pen, x, y, BONE);
  },
};
