/**
 * ink-crafts
 * Style DnD encre : l'objet de chaque enseigne d'artisan (forgeron, cuir, bottier, boucher, armurier, tailleur,
 * écurie, charpentier et tonnelier).
 */
import { BONE, IRON, STEEL, WOOD, LEATHER, CORD, RED, HIDE, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { drawHorseHead } from '../../heraldry/emblems/horses.js';
import { drawAnvil } from '../objects/forge-objects.js';
import { sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const INK_CRAFTS: Record<string, TradeDrawing> = {
  /** L'enclume devant les flammes de la forge. */
  e_forgeron(pen) {
    pen.piece(
      '0,8 -17,3 -22,-9 -18,-19 | -18,-19 -13,-13 -10,-15 -9,-24 -3,-31 | -3,-31 2,-22 6,-19 11,-25 | 11,-25 13,-15 18,-14 | 18,-14 20,-4 15,4 0,8',
      HIDE,
      { outline: 2.2, hatches: 4 },
    );
    pen.piece('0,4 -9,0 -10,-8 -5,-12 -2,-19 | -2,-19 4,-11 9,-8 9,0 0,4', BONE, { outline: 1.6 });
    pen.placeAt(0, 11, 0.98, () => drawAnvil(pen, BONE));
  },
  /** Une armure de cuir cloutée et lacée. */
  e_cuir(pen) {
    for (const side of [-1, 1]) {
      pen.piece(sided('13,-23 23,-18 27,-6 | 27,-6 17,-4 13,-10', side), toned(LEATHER, 0.35), { outline: 2.1 });
      pen.stroke(sided('15,-15 24,-11', side), 1.4, 0.8);
    }
    pen.piece(
      '-8,-24 -5,-18 0,-16 5,-18 8,-24 | 8,-24 15,-23 | 15,-23 14,-8 16,8 | 16,8 20,26 | 20,26 7,28 0,22 -7,28 -20,26 | -20,26 -16,8 | -16,8 -14,-8 -15,-23 | -15,-23 -8,-24',
      HIDE,
      { hatches: 7 },
    );
    pen.stroke('0,-16 0,6', 1.7);
    for (const y of [-11, -5, 1]) {
      pen.stroke(`-4,${y} 4,${y + 3}`, 1.5);
      pen.stroke(`4,${y} -4,${y + 3}`, 1.5);
    }
    for (const side of [-1, 1])
      for (const [x, y] of [
        [9, -15],
        [9, -6],
        [10, 2],
        [7, 18],
        [14, 20],
      ])
        pen.bead(side * x, y, 1.6, BONE, 1);
    pen.strip('-16.5,9 0,11 16.5,9', 5, LEATHER, { outline: 1.9 });
    pen.box(0, 10.4, 8, 8, BONE, { outline: 1.8 });
  },
  /** Une botte d'aventurier, lacée, au bout ferré. */
  e_bottier(pen) {
    pen.placeAt(-3, 1, 1, () => {
      pen.piece('-15,-27 8,-27 | 8,-27 7,-5 10,3 21,7 28,13 28,20 | 28,20 -16,20 | -16,20 -17,6 -14,-8 -15,-27', HIDE, {
        hatches: 9,
      });
      pen.piece('-17,-29 10,-29 | 10,-29 10,-21 | 10,-21 -3,-19.6 -17,-21 | -17,-21 -17,-29', LEATHER, {
        outline: 2.1,
      });
      pen.piece('14,20 14,10 17,5.6 | 17,5.6 25,9 29,14 29,20 | 29,20 14,20', STEEL, { outline: 2 });
      for (const [x, y] of [
        [18, 11],
        [18, 16.4],
      ])
        pen.bead(x, y, 1.2, INK, 0);
      pen.piece('-17,20 30,20 | 30,20 30,27 5,27 | 5,27 4,24 -3,24 -4,28 | -4,28 -17,28 | -17,28 -17,20', LEATHER, {
        outline: 2,
      });
      for (const x of [10, 16, 22]) pen.stroke(`${x},23.6 ${x},27`, 1.5);
      for (const y of [-15, -9, -3]) {
        pen.stroke(`-2,${y + 1.6} 7,${y - 1.6}`, 2);
        pen.stroke(`-2,${y - 1.6} 7,${y + 1.6}`, 2);
      }
      pen.strip('-17,8 -4,10 9,3', 5, LEATHER, { outline: 1.8 });
      pen.box(-3, 9.4, 7.4, 8, BONE, { outline: 1.8 });
      pen.stroke('-10,-17 -11,-2', 1.3, 0.6);
    });
  },
  /** Un cuissot et son os. */
  e_boucher(pen) {
    pen.strip('2,-4 19,-21', 6, BONE, { outline: 2.1 });
    for (const [x, y] of [
      [17, -25],
      [24, -19],
    ])
      pen.disc(x, y, 4.8, BONE, { outline: 2 });
    pen.piece('8,-15 14,-8 15,4 8,16 -4,23 -17,22 -24,13 -22,1 -12,-9 0,-15 8,-15', toned(RED, 0.3), { hatches: 9 });
    pen.disc(-11, 10, 8.6, BONE, { outline: 1.9 });
    pen.disc(-11, 10, 3.4, toned(RED, 0.1), { outline: 1.6 });
    pen.stroke('2,-9 -8,-4 -15,2', 1.6, 0.7);
  },
  /** Un heaume à visière et à plumet. */
  e_armurier(pen) {
    pen.piece('4,-20 -4,-27 -15,-27 -24,-19 -27,-5 | -27,-5 -20,-9 -18,-3 | -18,-3 -13,-12 -4,-15 4,-17', HIDE, {
      outline: 2.1,
    });
    pen.stroke('-22,-12 -14,-21 -4,-22', 1.4, 0.8);
    pen.piece(
      '-12,24 -15,6 -13,-10 -4,-21 6,-21 15,-14 18,-4 | 18,-4 17,8 | 17,8 9,20 11,26 | 11,26 0,28 -12,24',
      BONE,
      { hatches: 9 },
    );
    pen.piece('-3,-10 10,-10 17,-7 | 17,-7 28,4 | 28,4 17,14 5,16 | 5,16 -3,6 -3,-10', STEEL, { outline: 2.2 });
    pen.piece('5,-4 19,-1 | 19,-1 18,2 | 18,2 5,-.5 | 5,-.5 5,-4', INK, { outline: 1, isMatte: true });
    for (const [x, y] of [
      [9, 6],
      [14, 7],
      [19, 6],
      [10, 11],
      [15, 11],
    ])
      pen.bead(x, y, 1.3, INK, 0);
    pen.disc(-3, -2, 3.8, IRON, { outline: 1.8 });
    pen.stroke('-12,17 0,21 10,20', 1.6);
  },
  /** Une cape à capuche. */
  e_tailleur(pen) {
    pen.piece(
      '0,-29 9,-24 13,-14 11,-6 | 11,-6 20,4 25,26 | 25,26 14,24 7,28 0,25 -7,28 -14,24 -25,26 | -25,26 -20,4 -11,-6 | -11,-6 -13,-14 -9,-24 0,-29',
      BONE,
      { hatches: 9 },
    );
    pen.piece('0,-22 6,-17 7,-9 0,-4 -7,-9 -6,-17 0,-22', INK, { outline: 1.8, isMatte: true });
    pen.piece('-12,-7 0,-1 12,-7 | 12,-7 13,0 | 13,0 0,6 -13,0 | -13,0 -12,-7', HIDE, { outline: 2 });
    pen.disc(0, 2, 4, IRON, { outline: 1.8 });
    pen.stroke('0,6 0,25', 1.9);
    pen.stroke('-9,6 -13,23', 1.5, 0.8);
    pen.stroke('9,6 13,23', 1.5, 0.8);
  },
  /** Une tête de cheval. */
  e_ecurie(pen) {
    pen.pen.paleness = 0.25;
    pen.placeAt(0, 0, 0.92, () => drawHorseHead(pen, '#c9a47c', '#4a3228'));
    pen.pen.paleness = 0;
  },
  /** Une scie à arc qui entame une bûche. */
  e_charpentier(pen) {
    pen.placeAt(1, -1, 0.94, () => {
      pen.piece('-27,8 21,7 | 21,7 21,25 | 21,25 -27,25', WOOD, { hatches: 7 });
      pen.disc(21, 16, 6.4, BONE, { outline: 2.1 }, 9.4);
      pen.disc(21, 16, 2.8, BONE, { outline: 1.3 }, 4.4);
      pen.stroke('-23,14 -10,13 -2,14.4', 1.4, 0.8);
      pen.stroke('-20,20 -4,19 12,20.4', 1.4, 0.8);
      pen.strip('-23,0 -25,-14 -17,-25 0,-28 17,-25 25,-14 23,0', 5, HIDE, { outline: 2.1 });
      const teeth = [];
      for (let i = 0; i < 9; i++) teeth.push([22 - i * 4.9, 3], [19.6 - i * 4.9, 8.2]);
      pen.piece([[-22, -4.4], [22, -4.4], ...teeth, [-22, 3]], STEEL, { outline: 2 });
      for (const x of [-23, 23]) pen.bead(x, -1, 2.6, IRON, 1.6);
    });
  },
  /** Un seau cerclé. */
  e_tonnelier(pen) {
    pen.strip('-19,-9 -15,-25 0,-29 15,-25 19,-9', 3.2, CORD, { outline: 1.8 });
    pen.symmetricPiece('0,-9 21,-9 | 21,-9 16,25 | 16,25 0,27', HIDE, { hatches: 6 });
    pen.disc(0, -9, 21, toned(WOOD, -0.3), { outline: 2.1 }, 5);
    for (const x of [-10, -3, 4, 11]) pen.stroke(`${x * 1.2},-3 ${x * 0.9},25`, 1.5, 0.8);
    for (const y of [2, 17]) {
      const halfWidth = y < 9 ? 19.6 : 17.4;
      pen.strip(`${-halfWidth},${y} 0,${y + 3} ${halfWidth},${y}`, 4, toned(WOOD, 0.1), { outline: 1.7 });
    }
  },
};
