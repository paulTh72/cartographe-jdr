/**
 * painted-crafts
 * Style DnD peint : l'objet de chaque enseigne d'artisan (forgeron, cuir, bottier, boucher, armurier, tailleur,
 * écurie, charpentier et tonnelier).
 */
import { BONE, GOLD, toned } from '../../heraldry/tools/heraldry-colors.js';
import { circlePoints } from '../../heraldry/tools/heraldry-shapes.js';
import { drawAnvil, drawSword, drawHorseshoe } from '../objects/forge-objects.js';
import { drawBoot, drawBarrel } from '../objects/shop-objects.js';
import { sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const PAINTED_CRAFTS: Record<string, TradeDrawing> = {
  /** Une épée rougeoyante sur l'enclume. */
  e_forgeron(pen) {
    pen.placeAt(0, 10, 0.95, () => drawAnvil(pen, '#a9b4c4'));
    drawSword(pen, -3, -9, 0.86, Math.PI / 2 - 0.06, '#ff9a3c');
    pen.stroke('-2,-9 20,-10.4', 2, 1, '#fff0a0');
  },
  /** Un gant à manchette dorée. */
  e_cuir(pen) {
    pen.piece(
      '-12,27 -13,8 -20,-2 -22,-10 -16,-11 -11,-3 | -11,-3 -12,-20 -8,-23 -5,-20 -4,-6 | -4,-6 -3,-25 1,-28 4,-24 4,-6 | 4,-6 7,-23 11,-24 13,-20 11,-4 | 11,-4 16,-15 20,-14 20,-10 14,8 13,27',
      '#c0713a',
      { hatches: 4 },
    );
    pen.piece('-16,12 0,15 17,12 | 17,12 20,26 | 20,26 0,29 -19,26 | -19,26 -16,12', GOLD, { outline: 2.1 });
    pen.bead(0, 20.5, 2.88, toned(GOLD, 0.35), 1.3);
    for (const seam of ['-8,-13 -5,-13', '0,-16 3,-16', '7,-14 11,-14']) pen.stroke(seam, 1.4, 0.8);
    pen.disc(1, 3, 5, '#e09a58', { outline: 1.6 });
  },
  /** Une botte verte à revers doré. */
  e_bottier(pen) {
    pen.placeAt(2, 2, 0.92, () => {
      drawBoot(pen, '#4fa06a', GOLD);
      pen.piece('-17,-28 11,-28 | 11,-28 8,-18 -3,-14 -14,-18 | -14,-18 -17,-28', GOLD, { outline: 2 });
    });
    for (const y of [-9, -3, 3]) pen.stroke(`4,${y} 9,${y - 1}`, 1.7, 1, '#ffe08a');
  },
  /** Une côte de bœuf. */
  e_boucher(pen) {
    pen.piece('-27,-2 -20,-17 0,-22 20,-15 27,2 18,16 4,14 -6,20 -20,16 -27,-2', '#ffe6d0', { outline: 2.3 });
    pen.piece('-22,-2 -16,-13 0,-17 16,-11 21,2 15,10 3,8 -7,14 -17,11 -22,-2', '#e0484c', { hatches: 3 });
    pen.ring(circlePoints(5, -4, 6.4), circlePoints(5, -4, 3), BONE, 1.8, 1.4);
    pen.stroke('-16,0 -9,-6 -3,-5', 2.2, 1, '#ffd0c0');
    pen.stroke('-10,7 -4,3 0,5', 2.2, 1, '#ffd0c0');
    for (const side of [-1, 1])
      pen.piece(sided('8,24 15,18 24,19 | 24,19 18,26 8,24', side), '#6fbf58', { outline: 1.6 });
  },
  /** Une cuirasse dorée. */
  e_armurier(pen) {
    for (const side of [-1, 1]) {
      pen.piece(sided('14,-24 26,-20 28,-6 | 28,-6 21,-3 16,-9', side), '#f0c860', { outline: 2.1 });
      pen.stroke(sided('17,-17 24,-13 27,-8', side), 1.4, 0.7);
    }
    pen.symmetricPiece('0,-17 7,-19 10,-25 18,-22 | 18,-22 17,-4 19,6 13,18 | 13,18 6,24 0,27', GOLD, { hatches: 3 });
    pen.stroke('0,-15 0,24', 1.6);
    for (const side of [-1, 1]) pen.stroke(sided('2,4 9,6 16,-1', side), 1.8);
    for (const y of [12, 18]) pen.stroke(`-13,${y} 0,${y + 4} 13,${y}`, 1.5);
    pen.bead(0, -6, 3.6, toned(GOLD, 0.35), 1.3);
  },
  /** Une robe. */
  e_tailleur(pen) {
    pen.piece(
      '-9,-24 -4,-19 0,-17 4,-19 9,-24 | 9,-24 12,-12 7,-2 | 7,-2 18,12 25,26 | 25,26 12,28 0,26 -12,28 -25,26 | -25,26 -18,12 -7,-2 | -7,-2 -12,-12 -9,-24',
      '#4f8fe0',
      { hatches: 3 },
    );
    pen.piece('-3,0 3,0 9,26 -9,26', '#f4ecff', { outline: 1.6 });
    pen.strip('-8,-2 0,0 8,-2', 4, GOLD, { outline: 1.7 });
    for (const side of [-1, 1]) {
      pen.stroke(sided('8,4 14,24', side), 1.4, 0.7);
      pen.piece(sided('9,-23 18,-19 20,-8 | 20,-8 13,-9 11,-15', side), '#77b0f4', { outline: 1.9 });
    }
    pen.bead(0, -9, 2.16, toned(GOLD, 0.35), 1.3);
  },
  /** Un fer à cheval doré, avec des ailes. */
  e_ecurie(pen) {
    for (const side of [-1, 1])
      for (const [feather] of [
        ['15,8 25,7 32,-1 | 32,-1 24,0 15,2'],
        ['16,3 26,-1 32,-11 | 32,-11 24,-8 15,-4'],
        ['16,-2 25,-10 28,-22 | 28,-22 19,-15 13,-8'],
      ])
        pen.piece(sided(feather, side), '#fff8ea', { outline: 1.8 });
    drawHorseshoe(pen, GOLD, 1, 0.84);
    pen.bead(0, 21, 2.88, toned(GOLD, 0.35), 1.3);
  },
  /** Un rabot et son copeau. */
  e_charpentier(pen) {
    pen.piece('-27,6 -20,2 20,2 27,8 | 27,8 27,18 | 27,18 -27,18 | -27,18 -27,6', '#c97a3c', { hatches: 3 });
    pen.piece('-20,3 -23,-7 -16,-15 -9,-12 | -9,-12 -13,-4 -9,3', GOLD, { outline: 2 });
    pen.piece('-1,4 5,-17 | 5,-17 11,-15 | 11,-15 6,4', '#bcd0e4', { outline: 2 });
    pen.piece('11,3 17,-7 | 17,-7 21,-4 | 21,-4 17,4', GOLD, { outline: 1.8 });
    pen.strip('6,-8 15,-19 26,-15 23,-7 18,-11', [2, 4], '#ffe0a0', { outline: 1.7 });
    pen.box(0, 22, 58, 5, '#ffe0a0', { outline: 1.8 });
    pen.bead(-14, 11, 2.16, toned(GOLD, 0.35), 1.3);
  },
  /** Un tonneau de vin et sa grappe. */
  e_tonnelier(pen) {
    drawBarrel(pen, '#c97a3c', GOLD);
    pen.strip('0,3 0,12', 6, GOLD, { outline: 1.8 });
    pen.strip('-5,1 5,1', 3.4, GOLD, { outline: 1.6 });
    pen.piece('0,14 -3,20 0,23 3,20 0,14', '#b0304c', { outline: 1.4 });
    pen.piece('-3,-24 -14,-29 -20,-22 -8,-20', '#7fc858', { outline: 1.7 });
    for (const [x, y] of [
      [2, -20],
      [8, -20],
      [5, -14],
      [12, -15],
      [9, -9],
    ])
      pen.disc(x, y, 4, '#8e4fc0', { outline: 1.6 });
  },
};
