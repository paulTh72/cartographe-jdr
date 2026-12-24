/**
 * painted-goods
 * Style DnD peint : l'objet de chaque enseigne de commerce (magasin, herboriste, taverne, auberge, alchimiste,
 * boulanger, orfèvre, changeur, libraire, poissonnier et mage).
 */
import { BONE, GOLD, RED, toned } from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints, smoothPath, symmetricPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawFish, drawCoinPile } from '../objects/shop-objects.js';
import { placed, sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const PAINTED_GOODS: Record<string, TradeDrawing> = {
  /** Un sac à dos et sa couverture roulée. */
  e_magasin(pen) {
    pen.strip('-22,-17 22,-17', 12, '#4f8fb0', { outline: 2.2 });
    for (const x of [-22, 22]) {
      pen.disc(x, -17, 5.8, '#8cc4dc', { outline: 1.8 });
      pen.stroke(`${x - 2},-17 ${x + 1},-19 ${x + 2},-16`, 1.2);
    }
    pen.symmetricPiece('0,-13 17,-12 21,4 20,25 | 20,25 0,27', '#b5713a', { hatches: 4 });
    pen.symmetricPiece('0,-12 17,-12 | 17,-12 15,2 0,8', '#cf8c4c');
    pen.box(-10, -14, 4, 16, GOLD, { outline: 1.6 });
    pen.box(10, -14, 4, 16, GOLD, { outline: 1.6 });
    pen.box(0, 17, 22, 12, '#cf8c4c', { outline: 2 });
    pen.disc(0, 7, 3.4, GOLD, { outline: 1.7 });
  },
  /** Une fleur en pot. */
  e_herboriste(pen) {
    pen.strip('0,8 -2,-4 0,-14', 3, '#5fa04a', { outline: 1.7 });
    for (const side of [-1, 1]) {
      pen.piece(sided('0,6 10,-6 22,-4 | 22,-4 16,6 0,8', side), '#6fbf58', { outline: 2 });
      pen.stroke(sided('3,5 17,-2', side), 1.1, 0.6);
    }
    for (let i = 0; i < 5; i++)
      pen.piece(
        placed('0,0 -6,-7 -4,-14 0,-16 4,-14 6,-7 0,0', 0, -13, 0.92, i * 1.257),
        i % 2 ? '#c78af0' : '#e0a8ff',
        { outline: 1.8 },
      );
    pen.disc(0, -13, 4, '#ffe27a', { outline: 1.6 });
    pen.symmetricPiece('0,8 16,8 | 16,8 12,27 | 12,27 0,28', '#d0713c', { hatches: 3 });
    pen.box(0, 9, 38, 7, '#e58a50', { outline: 2 });
  },
  /** Un calice doré. */
  e_taverne(pen) {
    pen.symmetricPiece('0,-25 18,-25 | 18,-25 18,-10 9,1 3,4 | 3,4 3,16 14,22 14,27 | 14,27 0,27', GOLD, {
      hatches: 3,
    });
    pen.disc(0, -25, 18, '#b0304c', { outline: 2 }, 4);
    pen.bead(0, -10, 3.6, toned(GOLD, 0.35), 1.3);
    for (const side of [-1, 1]) {
      pen.bead(side * 11, -11, 2.02, toned(GOLD, 0.35), 1.3);
      pen.strip(sided('18,-20 28,-17 23,-4 12,-3', side), 3, GOLD, { outline: 1.7 });
    }
    pen.disc(0, 9, 5, toned(GOLD, 0.2), { outline: 1.8 }, 3.4);
  },
  /** Un lit à baldaquin. */
  e_auberge(pen) {
    for (const side of [-1, 1]) pen.box(side * 24, 2, 4, 48, GOLD, { outline: 1.9 });
    pen.box(0, 17, 46, 9, GOLD, { outline: 2 });
    pen.piece('-22,13 -21,2 -8,1 -6,13', '#ffffff', { outline: 2 });
    pen.piece('-9,13 -7,0 22,1 | 22,1 22,13', '#8e4fc0', { outline: 2.1 });
    pen.stroke('-4,6 6,3 20,5', 1.5, 0.7);
    pen.piece(
      '-29,-26 0,-30 29,-26 | 29,-26 27,-13 | 27,-13 20,-9 14,-15 7,-10 0,-16 -7,-10 -14,-15 -20,-9 -27,-13 | -27,-13 -29,-26',
      '#d8405a',
      { hatches: 2 },
    );
    pen.stroke('-14,-26 -14,-16', 1.4, 0.7);
    pen.stroke('0,-28 0,-17', 1.4, 0.7);
    pen.stroke('14,-26 14,-16', 1.4, 0.7);
  },
  /** Une fiole ronde à deux couleurs. */
  e_alchimiste(pen) {
    pen.symmetricPiece('0,-21 5.5,-20 | 5.5,-20 6,-9 | 6,-9 17,0 21,12 13,24 0,27', '#f0e0fa', { hatches: 2 });
    pen.clipTo(symmetricPath('0,-6 15,1 19.4,12 12,22.6 0,25.4'), () => {
      pen.flatFill(smoothPath('-24,5 -9,1 7,6 24,3 | 24,3 24,30 -24,30'), '#b850d8');
      pen.faded(0.7, () => pen.flatFill(smoothPath('-24,16 -8,11 8,18 24,13 | 24,13 24,30 -24,30'), '#f078d0'));
      pen.stroke('-22,5 -9,1 7,6 22,3', 1.6);
    });
    for (const [x, y, radius] of [
      [-6, 12, 2.6],
      [6, 18, 2.2],
      [9, 10, 1.6],
    ])
      pen.disc(x, y, radius, '#ffd8ff', { outline: 1.1 });
    pen.strip('-8,-11 0,-9 8,-11', 4, GOLD, { outline: 1.7 });
    pen.disc(0, -24, 5.4, GOLD, { outline: 2 });
  },
  /** Un croissant. */
  e_boulanger(pen) {
    pen.piece('-27,13 -25,-3 -12,-15 0,-18 12,-15 25,-3 27,13 | 27,13 20,14 13,5 0,2 -13,5 -20,14 -27,13', '#e8a545', {
      hatches: 2,
    });
    for (const fold of ['-19,12 -20,1 -15,-11', '-10,4 -11,-8 -6,-17', '10,4 11,-8 6,-17', '19,12 20,1 15,-11'])
      pen.stroke(fold, 2);
    pen.faded(0.6, () => pen.stroke('-7,-12 0,-14 6,-12', 3, 1, '#fff0b8'));
  },
  /** Une couronne à perles. */
  e_orfevre(pen) {
    pen.piece('-24,16 -28,-12 | -28,-12 -13,3 | -13,3 0,-24 | 0,-24 13,3 | 13,3 28,-12 | 28,-12 24,16', GOLD, {
      hatches: 3,
    });
    pen.piece('-25,12 0,16 25,12 | 25,12 24,23 | 24,23 0,27 -24,23 | -24,23 -25,12', toned(GOLD, 0.25), {
      outline: 2.1,
    });
    for (const [x, y] of [
      [-28, -14],
      [0, -25],
      [28, -14],
    ])
      pen.bead(x, y, 3.8, BONE, 1.7);
    for (const x of [-16, -8, 0, 8, 16]) pen.bead(x, 19.4 - Math.abs(x) * 0.09, 1.9, BONE, 1.1);
    pen.stroke('0,-14 -4,4 0,8 4,4 0,-14', 1.3, 0.7);
  },
  /** Une grande pièce au soleil. */
  e_changeur(pen) {
    drawCoinPile(pen, -15, 24, 3, 9);
    drawCoinPile(pen, 15, 24, 4, 9);
    pen.disc(0, -3, 20, GOLD, { hatches: 2 });
    pen.outline(circlePoints(0, -3, 15.5, 40), 1.4);
    for (let i = 0; i < 8; i++)
      pen.piece(placed('-2.6,-7 0,-13 2.6,-7', 0, -3, 1, i * 0.785), '#fff0b0', { outline: 1.2, isMatte: true });
    pen.disc(0, -3, 6.6, '#fff0b0', { outline: 1.6 });
  },
  /** Un grimoire ouvert et son signet. */
  e_libraire(pen) {
    for (const side of [-1, 1]) {
      pen.piece(sided('0,4 28,-3 | 28,-3 28,21 | 28,21 0,26', side), '#8a3fb0', { outline: 2.2 });
      pen.piece(sided('0,-1 10,-8 25,-6 | 25,-6 25,16 | 25,16 10,14 0,21', side), '#fff3cc', { outline: 1.9 });
      for (const y of [2, 7]) pen.stroke(sided(`5,${y + 1} 13,${y - 3} 21,${y - 2}`, side), 1.5, 0.8);
    }
    pen.piece('-2.6,-3 2.6,-3 | 2.6,-3 3,27 | 3,27 0,23 -3,27 | -3,27 -2.6,-3', RED, { outline: 1.6 });
  },
  /** Un poisson orange et ses bulles. */
  e_poissonnier(pen) {
    drawFish(pen, '#ff9040', 0, 0, 1.05, -0.35, '#ffd05a');
    for (const [x, y, radius] of [
      [-20, -17, 3],
      [-13, -24, 2.2],
      [22, 17, 2.6],
    ])
      pen.disc(x, y, radius, '#d8f4ff', { outline: 1.4 });
    pen.stroke('-14,24 0,20 14,24 22,22', 2, 1, '#bfeaff');
  },
  /** Une boule de cristal. */
  e_mage(pen) {
    pen.piece('-15,17 0,20 15,17 | 15,17 20,28 | 20,28 -20,28 | -20,28 -15,17', GOLD, { outline: 2.1 });
    pen.disc(0, -3, 22, '#6fa8f0', { outline: 2.4 });
    pen.clipTo(circlePoints(0, -3, 21), () => {
      pen.faded(0.8, () => {
        pen.flatFill(smoothPath('-21,3 -10,-6 0,3 10,-4 22,4 | 22,4 20,20 -20,20'), '#a860e8');
        pen.flatFill(smoothPath('-18,11 -6,3 6,11 18,8 | 18,8 10,22 -10,22'), '#f0a8ff');
      });
      pen.stroke('-15,0 -4,-9 6,-5 5,3 -2,3 -1,-2', 2.2, 1, '#f4e0ff');
      pen.stroke('1,11 10,3 17,5', 2, 1, '#f4e0ff');
    });
    pen.disc(-10, -14, 4, '#ffffff', { outline: 0 }, 2.8);
  },
};
