/**
 * ink-goods
 * Style DnD encre : l'objet de chaque enseigne de commerce (magasin, herboriste, taverne, auberge, alchimiste,
 * boulanger, orfèvre, changeur, libraire, poissonnier et mage).
 */
import {
  BONE,
  IRON,
  STEEL,
  WOOD,
  LEATHER,
  CORD,
  LEAF,
  RED,
  HIDE,
  INK,
  toned,
} from '../../heraldry/tools/heraldry-colors.js';
import { straightPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawFish } from '../objects/shop-objects.js';
import { placed, sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const INK_GOODS: Record<string, TradeDrawing> = {
  /** Un panier garni. */
  e_magasin(pen) {
    pen.strip('-19,0 -15,-22 0,-27 15,-22 19,0', 4, WOOD);
    pen.strip('-13,0 -6,-19', 4.6, WOOD, { outline: 1.9 });
    pen.piece('-8,-17 -9,-23 -4,-29 | -4,-29 -1,-22 -4,-17 -8,-17', BONE, { outline: 1.7 });
    pen.disc(2, -4, 7.4, BONE, { outline: 2 });
    pen.disc(12, -3, 7, HIDE, { outline: 2 });
    pen.symmetricPiece('0,0 24,0 | 24,0 18,25 | 18,25 0,26', HIDE, { hatches: 4 });
    for (const y of [8, 16]) pen.stroke(`-21,${y} 0,${y + 1.6} 21,${y}`, 1.5, 0.85);
    for (let row = 0; row < 3; row++)
      for (let x = -16; x < 19; x += 8)
        pen.stroke(
          `${(x + (row % 2) * 4) * (1 - row * 0.09)},${2 + row * 8} ${(x + (row % 2) * 4) * (0.97 - row * 0.09)},${8 + row * 8}`,
          1.5,
          0.85,
        );
    pen.strip('-25,1 0,3 25,1', 4.4, CORD, { outline: 1.8 });
  },
  /** Une mandragore. */
  e_herboriste(pen) {
    for (const [angle, scale] of [
      [-1.05, 0.84],
      [1.05, 0.84],
      [-0.42, 1],
      [0.42, 1],
    ]) {
      pen.piece(placed('0,0 -6,-8 -5,-17 1,-24 | 1,-24 6,-15 6,-7 0,0', 0, -7, scale, angle), LEAF, { outline: 2 });
      pen.stroke(placed('0,-3 1,-18', 0, -7, scale, angle), 1.2, 0.8);
    }
    pen.piece(
      '-7,-9 0,-11 7,-9 10,-2 9,5 | 9,5 17,1 23,4 | 23,4 17,8 10,13 | 10,13 9,19 14,29 | 14,29 6,25 0,19 | 0,19 -5,25 -13,29 | -13,29 -9,19 -10,13 | -10,13 -17,10 -23,13 | -23,13 -18,5 -9,4 | -9,4 -10,-2 -7,-9',
      BONE,
      { hatches: 7 },
    );
    for (const side of [-1, 1]) pen.disc(side * 4, -1, 1.9, INK, { outline: 0 });
    pen.piece('-3.4,5 0,3.6 3.4,5 2,9 -2,9 -3.4,5', INK, { outline: 0, isMatte: true });
    pen.stroke('-7,14 -2,15.4', 1.3, 0.8);
    pen.stroke('3,17 7,15', 1.3, 0.8);
  },
  /** Une chope de bois qui déborde. */
  e_taverne(pen) {
    pen.strip('13,-7 26,-8 26,14 13,15', 6, WOOD, { outline: 2.1 });
    pen.symmetricPiece('0,-13 14,-13 | 14,-13 18,25 | 18,25 0,28', HIDE, { hatches: 6 });
    for (const x of [-9, -3, 3, 9]) pen.stroke(`${x * 0.9},-12 ${x * 1.22},26`, 1.5, 0.85);
    for (const [y, halfWidth] of [
      [-3, 15.6],
      [17, 17.6],
    ])
      pen.strip(`${-halfWidth},${y} 0,${y + 2.4} ${halfWidth},${y}`, 4.4, IRON, { outline: 1.8 });
    pen.piece(
      '-17,-10 -21,-17 -15,-23 -9,-21 -4,-28 5,-26 8,-22 16,-22 18,-13 12,-8 9,0 4,-1 3,-8 -8,-7 -17,-10',
      BONE,
      { outline: 2.1 },
    );
  },
  /** Un lit au couvre-lit à carreaux. */
  e_auberge(pen) {
    pen.piece('-28,23 -28,-14 | -28,-14 -25,-18 -22,-14 | -22,-14 -22,23', WOOD, { outline: 2.1 });
    pen.piece('22,23 22,-1 | 22,-1 25,-5 28,-1 | 28,-1 28,23', WOOD, { outline: 2.1 });
    pen.piece('-22,-10 -16,-13 -12,-8 | -12,-8 -12,8 | -12,8 -22,8', WOOD, { outline: 1.8 });
    pen.box(0, 13.5, 45, 8, WOOD, { hatches: 3 });
    pen.piece('-22,9 -21,1 21,1 22,9', BONE, { outline: 2 });
    pen.piece('-20,2 -21,-6 -14,-9 -6,-7 -5,2 -20,2', '#ffffff', { outline: 2 });
    pen.piece('-7,11 -6,-3 6,-7 22,-3 | 22,-3 22,12 | 22,12 -7,12', HIDE, { hatches: 5 });
    pen.piece('-7,4 -6.4,-3 -1,-5.4 | -1,-5.4 -1,12 | -1,12 -7,12 | -7,12 -7,4', BONE, { outline: 1.7 });
    pen.stroke('5,-5 5,11', 1.6, 0.8);
    pen.stroke('13,-5 13,11', 1.6, 0.8);
    pen.stroke('0,3 21,3', 1.6, 0.8);
  },
  /** Un chaudron qui bout. */
  e_alchimiste(pen) {
    for (const x of [-13, 13]) pen.strip(`${x},20 ${x * 1.4},28`, 5, IRON, { outline: 1.8 });
    pen.symmetricPiece('0,-6 19,-6 | 19,-6 25,6 19,19 0,24', toned(IRON, 0.35), { hatches: 12 });
    pen.disc(0, -7, 21, BONE, { outline: 2.2 }, 5.4);
    pen.disc(0, -7, 16, LEAF, { outline: 1.4 }, 3);
    for (const [x, y, radius] of [
      [-7, -13, 4.4],
      [4, -17, 5.4],
      [10, -10, 3],
      [-2, -25, 3],
    ])
      pen.disc(x, y, radius, BONE, { outline: 1.6 });
    pen.stroke('-19,3 0,8 19,3', 1.7, 0.8);
    pen.strip('9,-8 21,-27', 3.6, WOOD, { outline: 1.8 });
  },
  /** Une grosse miche. */
  e_boulanger(pen) {
    pen.piece('-29,13 -28,-2 -18,-15 0,-20 18,-15 28,-2 29,13 | 29,13 22,20 0,22 -22,20 -29,13', HIDE, { hatches: 12 });
    for (const [x, scale] of [
      [-15, 0.8],
      [-3, 1],
      [10, 0.9],
    ])
      pen.piece(placed('-4,9 -5,0 0,-9 6,-14 | 6,-14 5,-4 1,5 -4,9', x, -1, scale), BONE, {
        outline: 1.8,
        isMatte: true,
      });
    pen.stroke('-26,12 -12,16 4,17 20,15', 1.4, 0.6);
    for (const [x, y] of [
      [-21, 7],
      [-9, 11],
      [3, 11],
      [14, 9],
      [21, 3],
      [-22, 0],
    ])
      pen.bead(x, y, 0.9, INK, 0);
  },
  /** Une gemme taillée. */
  e_orfevre(pen) {
    const outline = straightPath('-14,-22 14,-22 27,-7 0,27 -27,-7');
    pen.piece(outline, HIDE, { outline: 2.6, hatches: 6 });
    pen.flatFill(straightPath('-14,-22 0,-22 -10,-7 -27,-7'), BONE);
    pen.flatFill(straightPath('0,-22 14,-22 10,-7 -10,-7'), toned(HIDE, 0.45));
    pen.flatFill(straightPath('14,-22 27,-7 10,-7'), toned(HIDE, -0.12));
    pen.flatFill(straightPath('-27,-7 -10,-7 0,27'), toned(HIDE, 0.35));
    pen.flatFill(straightPath('-10,-7 10,-7 0,27'), BONE);
    pen.flatFill(straightPath('10,-7 27,-7 0,27'), toned(HIDE, -0.3));
    for (const edge of [
      '-27,-7 27,-7',
      '-14,-22 -10,-7',
      '0,-22 -10,-7',
      '0,-22 10,-7',
      '14,-22 10,-7',
      '-10,-7 0,27',
      '10,-7 0,27',
    ])
      pen.stroke(straightPath(edge), 1.8, 0.9);
    pen.stroke('-4,-2 -1,9', 1.4, 0.5);
    pen.outline(outline, 2.6);
  },
  /** Une bourse et des pièces. */
  e_changeur(pen) {
    pen.piece('-6,-15 -20,-1 -22,14 -13,22 9,22 17,13 14,-2 2,-15', HIDE, { hatches: 7 });
    pen.piece('-6,-15 -12,-26 -4,-23 1,-27 6,-23 10,-25 2,-15', HIDE, { outline: 2 });
    pen.strip('-8,-15 -2,-13 4,-15', 3.4, LEATHER, { outline: 1.6 });
    pen.disc(-5, 5, 6.4, BONE, { outline: 1.8 });
    pen.disc(-5, 5, 2.4, INK, { outline: 0 });
    for (const [x, y] of [
      [12, 20],
      [21, 24],
      [20, 14],
    ])
      pen.disc(x, y, 6.4, BONE, { outline: 1.9 });
    for (const [x, y] of [
      [12, 20],
      [21, 24],
      [20, 14],
    ])
      pen.stroke(`${x - 2.4},${y + 2} ${x + 2.4},${y - 2}`, 1.6);
    pen.disc(-19, 23, 6, BONE, { outline: 1.9 });
  },
  /** Un parchemin scellé. */
  e_libraire(pen) {
    pen.piece('-17,-20 17,-20 | 17,-20 15,0 17,20 | 17,20 -17,20 | -17,20 -15,0 -17,-20', BONE, { hatches: 5 });
    for (const y of [-22, 22]) {
      pen.strip(`-21,${y} 21,${y}`, 7, HIDE, { outline: 2.1 });
      for (const side of [-1, 1]) pen.disc(side * 23, y, 4.6, WOOD, { outline: 1.9 });
    }
    for (const [y, lineEnd] of [
      [-12, 10],
      [-6, 11],
      [0, 9],
      [6, 3],
      [12, 1],
    ])
      pen.stroke(
        `-11,${y} ${-11 + (lineEnd + 11) * 0.3},${y - 1.4} ${-11 + (lineEnd + 11) * 0.65},${y + 1.2} ${lineEnd},${y - 0.4}`,
        1.8,
        0.95,
      );
    pen.strip('7,12 5,21', 3, RED, { outline: 1.4 });
    pen.strip('11,12 13,21', 3, RED, { outline: 1.4 });
    pen.disc(9, 10, 5.6, RED, { outline: 1.9 });
    pen.disc(9, 10, 2, BONE, { outline: 1 });
  },
  /** Trois poissons à sécher. */
  e_poissonnier(pen) {
    for (const x of [-22, 22]) pen.strip(`${x},27 ${x},-24`, 4.2, WOOD, { outline: 1.9 });
    pen.strip('-28,-19 28,-19', 4.2, WOOD, { outline: 1.9 });
    for (const x of [-12, 0, 12]) {
      pen.strip(`${x},-20 ${x},-12`, 1.8, CORD, { outline: 1.1 });
      pen.placeAt(x, 5, 0.62, () => drawFish(pen, x ? BONE : STEEL, 0, 0, 1, -Math.PI / 2));
    }
  },
  /** Un vieux mage barbu. */
  e_mage(pen) {
    pen.piece('-13,-4 -16,7 -12,19 -4,26 1,31 5,25 13,18 16,7 13,-4', BONE, { hatches: 7 });
    pen.piece('-10,-5 10,-5 9,5 0,8 -9,5 -10,-5', HIDE, { outline: 1.7 });
    for (const side of [-1, 1]) {
      pen.piece(sided('1,8 6,4.6 13,8 16,13 8,13 1,8', side), BONE, { outline: 1.8 });
      pen.piece(sided('2,-1 9,-4 10,-1 3,1', side), BONE, { outline: 1.2, isMatte: true });
      pen.disc(side * 5, 2.4, 1.6, INK, { outline: 0 });
    }
    pen.piece('-2,1 0,0 2,1 3,6 0,8 -3,6 -2,1', HIDE, { outline: 1.6 });
    pen.stroke('-6,16 -3,24', 1.4, 0.7);
    pen.stroke('5,16 3,23', 1.4, 0.7);
    pen.piece('-12,-7 -8,-20 1,-31 16,-28 20,-19 | 20,-19 12,-22 9,-19 12,-7', LEATHER, { hatches: 5 });
    pen.piece('-25,-3 -13,-9 0,-7 13,-9 25,-3 | 25,-3 12,-2 0,1 -12,-2 -25,-3', LEATHER, { outline: 2.2 });
    pen.stroke('-11,-12 0,-10 11,-12', 2);
  },
};
