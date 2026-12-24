/**
 * pirate-crafts
 * Style pirate : l'objet de chaque enseigne d'artisan (forgeron, cuir, bottier, boucher, armurier, tailleur,
 * écurie, charpentier et tonnelier).
 */
import { BONE, GOLD, IRON, STEEL, WOOD, LEATHER, CORD, RED, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { boxPoints, circlePoints, smoothPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawStitches } from '../../heraldry/tools/trimmings.js';
import { drawAnvil, drawSabre, drawHorseshoe } from '../objects/forge-objects.js';
import { drawBoot, drawBarrel, drawSkullFace } from '../objects/shop-objects.js';
import { placed, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const PIRATE_CRAFTS: Record<string, TradeDrawing> = {
  /** Une ancre forgée sur l'enclume. */
  e_forgeron(pen) {
    pen.placeAt(0, 14, 0.84, () => drawAnvil(pen));
    pen.strip('0,-21 0,3', 4.6, IRON, { outline: 2 });
    pen.strip('-8,-17 8,-17', 4, WOOD, { outline: 1.8 });
    pen.ring(circlePoints(0, -26, 4.8), circlePoints(0, -26, 2), IRON, 1.9, 1.3);
    pen.piece('-17,-8 -10,-7 | -10,-7 -9,-1 0,1 9,-1 10,-7 | 10,-7 17,-8 | 17,-8 14,3 0,7 -14,3 -17,-8', IRON, {
      outline: 2.1,
    });
  },
  /** Un tricorne à plume. */
  e_cuir(pen) {
    pen.piece('-15,4 -14,-12 -6,-19 6,-19 14,-12 15,4', toned(LEATHER, 0.3), { hatches: 5 });
    pen.strip('-14.6,-1 0,-4 14.6,-1', 4.6, BONE, { outline: 1.8 });
    pen.piece(
      '-29,-4 -22,-7 -10,3 0,7 10,3 22,-7 29,-4 | 29,-4 24,11 11,18 0,20 -11,18 -24,11 -29,-4',
      toned(LEATHER, 0.46),
      { hatches: 7 },
    );
    drawStitches(pen, smoothPath('-24,0 -10,8 0,11 10,8 24,0 | 24,0 20,9 10,14 0,16 -10,14 -20,9 -24,0'), 0, 5.4);
    pen.piece('11,-3 14,-17 26,-27 | 26,-27 25,-13 17,-2 11,-3', BONE, { outline: 2 });
    pen.stroke('13,-4 24,-23', 1.2, 0.7);
  },
  /** Une botte de pirate à boucle. */
  e_bottier(pen) {
    drawBoot(pen, toned(LEATHER, 0.35), toned(LEATHER, -0.2));
    pen.piece('-21,-27 0,-23 16,-28 | 16,-28 13,-10 | 13,-10 -2,-6 -18,-9 | -18,-9 -21,-27', toned(LEATHER, 0.6), {
      outline: 2.2,
      hatches: 3,
    });
    pen.box(9, 12, 11, 10, GOLD, { outline: 2 });
    pen.box(9, 12, 4.4, 3.6, INK, { outline: 0 });
    pen.stroke('-14,8 -6,10 3,10', 1.5);
  },
  /** Un jambon pendu à son crochet. */
  e_boucher(pen) {
    pen.strip('0,-29 9,-26 8,-17 0,-15 -5,-19', [3, 2.6], STEEL, { outline: 1.9 });
    pen.piece('-3,-16 3,-16 7,-6 18,6 17,20 4,28 -11,24 -17,11 -9,-4 -3,-16', toned('#a8543c', 0.18), { hatches: 9 });
    pen.piece('-13,12 -6,5 6,8 11,18 2,24 -9,21 -13,12', BONE, { outline: 1.7 });
    pen.disc(0, 16, 4, toned(RED, 0.3), { outline: 1.5 });
    pen.stroke('-6,-4 -10,3', 1.3, 0.7);
    pen.strip('-6,-9 0,-7 6,-9', 2.6, CORD, { outline: 1.4 });
  },
  /** Deux sabres croisés sous un crâne. */
  e_armurier(pen) {
    for (const side of [1, -1]) drawSabre(pen, side, 0.98, 0.8);
    drawSkullFace(pen, 0, -18, 0.5);
  },
  /** Une marinière rapiécée. */
  e_tailleur(pen) {
    const outline = smoothPath(
      '-10,-22 10,-22 | 10,-22 27,-9 | 27,-9 21,1 14,-4 | 14,-4 15,24 | 15,24 5,22 -4,26 -15,23 | -15,23 -14,-4 | -14,-4 -21,1 -27,-9 | -27,-9 -10,-22',
    );
    pen.piece(outline, BONE);
    pen.clipTo(outline, () => {
      for (const y of [-13, -4, 5, 14, 23]) pen.flatFill(boxPoints(0, y, 60, 4.4), '#3d5c80');
    });
    pen.outline(outline, 2.3);
    pen.piece('-8,-22 0,-15 8,-22 -8,-22', INK, { outline: 1.6, isMatte: true });
    pen.piece('1,7 11,6 | 11,6 12,16 | 12,16 2,17 | 2,17 1,7', RED, { outline: 1.6 });
    for (const stitch of ['4,4 4,9', '9,4 9,8', '9,11 14,11', '4,14 4,19']) pen.stroke(stitch, 1.4);
  },
  /** Un fer à cheval rouillé, noué à une corde. */
  e_ecurie(pen) {
    pen.strip('0,-30 -2,-23 0,-16', 3, CORD, { outline: 1.5 });
    drawHorseshoe(pen, toned('#a8674a', 0.12), 2, 0.92);
    pen.strip('-20,-17 -8,-19 0,-16 9,-19 20,-17', 3.4, CORD, { outline: 1.6 });
    for (const side of [-1, 1]) pen.strip(`${side * 11},-21 ${side * 20},-14`, 3, CORD, { outline: 1.4 });
    pen.disc(0, -17, 3.6, CORD, { outline: 1.6 });
    for (const [x, y] of [
      [-13, -4],
      [14, 9],
      [-8, 18],
    ])
      pen.stroke(`${x - 2},${y} ${x + 1},${y + 3}`, 1.5);
  },
  /** Une coque en construction sous une scie. */
  e_charpentier(pen) {
    pen.piece('-27,8 -10,14 10,14 27,6 | 27,6 22,21 10,27 -12,27 -22,21 -27,8', toned(WOOD, 0.35), { hatches: 6 });
    pen.stroke('-24,15 -8,20 10,20 24,14', 1.6);
    for (const x of [-15, 0, 15]) pen.strip(`${x},14 ${x * 1.12},-4`, 3.6, toned(WOOD, 0.5), { outline: 1.7 });
    pen.piece(placed('-20,-3 15,-5 | 15,-5 15,5 | 15,5 -20,2 | -20,2 -20,-3', -2, -14, 1, -0.12), STEEL, {
      outline: 2,
    });
    for (let i = 0; i < 8; i++)
      pen.stroke(placed(`${-17 + i * 4},2.6 ${-15 + i * 4},5.6 ${-14 + i * 4},3`, -2, -14, 1, -0.12), 1.5, 1);
    pen.ring(
      placed('14,-8 25,-8 27,0 24,9 14,7 14,-8', -2, -14, 1, -0.12),
      placed('18,-3 22,-3 22,3 18,3 18,-3', -2, -14, 1, -0.12),
      WOOD,
      2,
      1.4,
    );
  },
  /** Un tonneau de rhum encordé. */
  e_tonnelier(pen) {
    drawBarrel(pen, toned(WOOD, 0.25), IRON);
    for (const x of [-10, 0, 10]) {
      pen.stroke(`${x - 3.6},-6 ${x + 3.6},5`, 3, 1);
      pen.stroke(`${x + 3.6},-6 ${x - 3.6},5`, 3, 1);
    }
    pen.strip('-27,-27 -20,-21 0,-18 20,-21 27,-27', 3, CORD, { outline: 1.6 });
  },
};
