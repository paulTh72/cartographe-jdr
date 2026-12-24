/**
 * watercolor-crafts
 * Style aquarelle : l'objet de chaque enseigne d'artisan (forgeron, cuir, bottier, boucher, armurier, tailleur,
 * écurie, charpentier et tonnelier).
 */
import { BONE, GOLD, IRON, STEEL, WOOD, LEATHER, RED, HIDE, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { boxPoints, circlePoints, smoothPath, symmetricPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawStitches } from '../../heraldry/tools/trimmings.js';
import { drawAnvil, drawHammer, drawSword, drawHorseshoe } from '../objects/forge-objects.js';
import { drawBoot, drawBarrel } from '../objects/shop-objects.js';
import { sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const WATERCOLOR_CRAFTS: Record<string, TradeDrawing> = {
  /** Un marteau posé sur l'enclume. */
  e_forgeron(pen) {
    pen.placeAt(1, 6, 0.98, () => drawAnvil(pen));
    drawHammer(pen, 3, -10, 0.8, -1.15);
  },
  /** Une peau tendue, piquée tout autour. */
  e_cuir(pen) {
    pen.symmetricPiece(
      '0,-20 6,-26 10,-18 22,-22 | 22,-22 25,-14 16,-8 15,4 24,14 | 24,14 19,22 10,17 4,20 0,28',
      HIDE,
      { hatches: 7 },
    );
    drawStitches(pen, symmetricPath('0,-14 12,-10 10,4 12,11 0,17'), 0, 5);
    pen.stroke('-3,-8 2,0 -1,8', 1.2, 0.5);
  },
  /** Une botte à revers. */
  e_bottier(pen) {
    drawBoot(pen, '#c08a54', toned(LEATHER, -0.2));
    pen.piece('-16,-27 10,-27 | 10,-27 10,-18 | 10,-18 -3,-16 -16,-18 | -16,-18 -16,-27', toned('#c08a54', 0.35), {
      outline: 2,
    });
    for (const y of [-10, -4, 2]) pen.stroke(`1,${y} 8,${y - 1}`, 1.7);
    pen.stroke('-13,12 -4,14 -2,21', 1.2, 0.6);
  },
  /** Un hachoir. */
  e_boucher(pen) {
    pen.piece('-26,-17 9,-19 | 9,-19 10,9 | 10,9 -8,14 -26,10 | -26,10 -26,-17', STEEL, { hatches: 5 });
    pen.stroke('-25,5 -8,9 9,4', 1.3, 0.6);
    pen.disc(-19, -11, 2.8, INK, { outline: 0 });
    pen.piece('9,-16 27,-19 29,-12 25,-7 9,-6', WOOD, { outline: 2.1 });
    for (const x of [15, 22]) pen.bead(x, -12.4, 1.5, BONE, 0.8);
  },
  /** Un écu écartelé devant une épée. */
  e_armurier(pen) {
    drawSword(pen, 0, 0, 0.98, 0.75);
    pen.piece(symmetricPath('0,-19 9,-21 19,-18 | 19,-18 19,2 11,16 0,23'), BONE, { hatches: 4 });
    pen.clipTo(symmetricPath('0,-17.5 9,-19 17.6,-16.6 | 17.6,-16.6 17.6,2 10,15 0,21'), () => {
      pen.flatFill(boxPoints(9, -9, 18, 20), RED);
      pen.flatFill(boxPoints(-9, 11, 18, 20), RED);
    });
    pen.stroke('0,-19 0,22', 1.8);
    pen.stroke('-18,1 18,1', 1.8);
  },
  /** Des ciseaux. */
  e_tailleur(pen) {
    for (const side of [1, -1]) {
      pen.piece(sided('-3,7 14,-28 | 14,-28 17,-19 4,9', side), STEEL, { outline: 2.1 });
      pen.ring(circlePoints(-9 * side, 17, 9.4, 36, 8), circlePoints(-9 * side, 17, 4.8, 30, 4), GOLD, 2, 1.6);
    }
    pen.disc(0, 3, 2.4, INK, { outline: 0 });
  },
  /** Un fer à cheval. */
  e_ecurie(pen) {
    drawHorseshoe(pen, STEEL, 0, 0.98);
  },
  /** Une scie et un marteau. */
  e_charpentier(pen) {
    pen.piece('-27,14 14,-17 | 14,-17 23,-5 | 23,-5 -23,19 | -23,19 -27,14', STEEL, { hatches: 3 });
    for (let i = 0; i < 9; i++)
      pen.stroke(
        `${-20 + i * 4.9},${18 - i * 2.6} ${-17 + i * 4.9},${20.5 - i * 2.6} ${-15.4 + i * 4.9},${15.6 - i * 2.6}`,
        1.7,
        1,
      );
    pen.ring(
      smoothPath('11,-19 20,-28 29,-20 28,-7 21,-1 11,-19'),
      smoothPath('17,-18 21,-22 25,-17 23,-9 17,-18'),
      WOOD,
      2.1,
      1.6,
    );
    drawHammer(pen, -8, -13, 0.66, -0.35);
  },
  /** Un tonneau. */
  e_tonnelier(pen) {
    drawBarrel(pen, '#d9a866', IRON);
  },
};
