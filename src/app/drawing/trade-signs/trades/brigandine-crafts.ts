/**
 * brigandine-crafts
 * Style Brigandine : l'objet de chaque enseigne d'artisan (forgeron, cuir, bottier, boucher, armurier, tailleur,
 * écurie, charpentier et tonnelier).
 */
import { BONE, GOLD, IRON, STEEL, WOOD, LEATHER, INK, toned } from '../../heraldry/tools/heraldry-colors.js';
import { boxPoints, circlePoints, straightPath } from '../../heraldry/tools/heraldry-shapes.js';
import { drawAnvil, drawHorseshoe } from '../objects/forge-objects.js';
import { drawBoot } from '../objects/shop-objects.js';
import { type Path, placed, sided, type TradeDrawing } from '../tools/trade-pen.js';

/** Le dessin de chaque métier, par clé d'enseigne. */
export const BRIGANDINE_CRAFTS: Record<string, TradeDrawing> = {
  /** Une épée plantée dans l'enclume. */
  e_forgeron(pen) {
    pen.placeAt(0, 11, 0.98, () => drawAnvil(pen, BONE));
    pen.piece('-4,3 -4,-11 | -4,-11 4,-11 | 4,-11 4,3', STEEL, { outline: 2 });
    pen.stroke('0,-10 0,2', 1.3);
    pen.piece('-15,-15 0,-13 15,-15 | 15,-15 15,-9.5 | 15,-9.5 0,-8 -15,-9.5 | -15,-9.5 -15,-15', IRON, { outline: 2 });
    pen.strip('0,-14 0,-25', 5, LEATHER, { outline: 1.8 });
    pen.disc(0, -27.5, 4.4, BONE, { outline: 2 });
  },
  /** Une ceinture et sa boucle. */
  e_cuir(pen) {
    pen.strip('-28,0 28,0', 17, toned(LEATHER, 0.4), { outline: 2.3 });
    pen.stroke('-27,-5 27,-5', 1.1, 0.7);
    pen.stroke('-27,5 27,5', 1.1, 0.7);
    for (const x of [15, 22]) pen.bead(x, 0, 2, INK, 0);
    pen.ring(boxPoints(-4, 0, 31, 38), boxPoints(-4, 0, 17, 24), STEEL, 2.4, 2);
    pen.strip('-18,0 7,0', 4.6, BONE, { outline: 1.9 });
    for (const [x, y] of [
      [-15, -14.5],
      [7, -14.5],
      [-15, 14.5],
      [7, 14.5],
    ])
      pen.bead(x, y, 1.5, INK, 0);
  },
  /** Une botte à deux sangles. */
  e_bottier(pen) {
    pen.placeAt(-3, 0, 1, () => {
      drawBoot(pen, toned(LEATHER, 0.62), IRON);
      pen.piece('-17,-29 -4,-26 11,-29 | 11,-29 9,-19 | 9,-19 -4,-16 -16,-19 | -16,-19 -17,-29', STEEL, {
        outline: 2.1,
      });
      for (const y of [-9, 3]) {
        pen.strip(`-15,${y} -3,${y + 2} 9,${y}`, 5, IRON, { outline: 1.8 });
        pen.box(2, y + 1.4, 7, 7.4, BONE, { outline: 1.7 });
      }
      pen.stroke('9,8 15,13 24,14', 1.6, 0.8);
    });
  },
  /** Un hachoir et un couteau croisés. */
  e_boucher(pen) {
    const drawBlade = (side: number, blade: string, hatches: number) => {
      const tilted = (path: Path) => sided(placed(path, 0, 0, 1, 0.72), side);
      pen.piece(tilted(blade), STEEL, { hatches });
      pen.piece(tilted(straightPath('-3.6,8 3.6,8 4.4,27 -4.4,27')), WOOD, { outline: 2 });
      for (const rivet of ['0,14', '0,21']) {
        const [[x, y]] = tilted(rivet);
        pen.bead(x, y, 1.4, BONE, 0.7);
      }
    };
    drawBlade(1, '-3,8 -5,-10 0,-31 | 0,-31 5,-16 4,8', 3);
    drawBlade(-1, '-3,8 -4,-28 | -4,-28 14,-28 | 14,-28 15,-2 4,2 | 4,2 4,8', 5);
  },
  /** Un grand heaume. */
  e_armurier(pen) {
    pen.symmetricPiece('0,-27 13,-24 19,-12 19,4 | 19,4 16,24 | 16,24 0,28', STEEL, { hatches: 12 });
    pen.piece('-19,-7 -3,-5 | -3,-5 -3,-1 | -3,-1 -18,-2', INK, { outline: 1.2, isMatte: true });
    pen.piece('19,-7 3,-5 | 3,-5 3,-1 | 3,-1 18,-2', INK, { outline: 1.2, isMatte: true });
    pen.strip('0,-26 0,27', 4, GOLD, { outline: 1.7 });
    pen.strip('-19,-11 0,-9 19,-11', 3.4, GOLD, { outline: 1.6 });
    for (const x of [-13, -8, 8, 13]) for (const y of [7, 13, 19]) pen.bead(x * 0.95, y, 1.3, INK, 0);
  },
  /** Une bobine, une aiguille et son fil. */
  e_tailleur(pen) {
    pen.symmetricPiece('0,-24 17,-24 | 17,-24 17,-17 | 17,-17 0,-17', IRON, { outline: 2 });
    pen.symmetricPiece('0,17 17,17 | 17,17 17,24 | 17,24 0,24', IRON, { outline: 2 });
    pen.symmetricPiece('0,-17 11,-17 13,0 11,17 0,17', BONE);
    for (let y = -13; y < 16; y += 4.4) pen.stroke(`-12,${y + 1.5} 0,${y + 0.5} 12,${y - 1.5}`, 1.5, 0.85);
    pen.piece(placed('-1.8,-28 0,-31 1.8,-28 1,28 0,32 -1,28', 2, 0, 0.94, 0.72), STEEL, { outline: 1.9 });
    pen.stroke(placed('0,-28 0,-23', 2, 0, 0.94, 0.72), 1.6);
    pen.strip('20,-20 27,-8 22,4 26,14', 1.6, BONE, { outline: 1.2 });
  },
  /** Un fer à cheval. */
  e_ecurie(pen) {
    drawHorseshoe(pen, STEEL, -1, 0.96);
    pen.stroke('-14,-19 -15.4,-6 -13,7 -6,15', 1.4, 0.55);
  },
  /** Un compas et une équerre. */
  e_charpentier(pen) {
    pen.placeAt(3, -3, 0.84, () => {
      for (const side of [-1, 1])
        pen.piece(sided('-1,-20 4,-21 19,25 | 19,25 16,27 -1,-20', side), STEEL, { outline: 2.1 });
      pen.disc(0, -22, 5.4, IRON, { outline: 2 });
      pen.strip('-13,5 0,1 13,5', 3.4, GOLD, { outline: 1.7 });
      pen.piece('-27,-14 -21,-14 | -21,-14 -21,18 | -21,18 -8,18 | -8,18 -8,24 | -8,24 -27,24 | -27,24 -27,-14', BONE, {
        outline: 2,
      });
      for (const y of [-8, -2, 4, 10]) pen.stroke(`-27,${y} -24,${y}`, 1.3);
    });
  },
  /** Un fond de tonneau cerclé de fer. */
  e_tonnelier(pen) {
    pen.disc(0, 0, 26, IRON, { hatches: 6 });
    pen.disc(0, 0, 20.5, toned(WOOD, 0.45), { outline: 2 });
    pen.clipTo(circlePoints(0, 0, 20.5), () => {
      for (const x of [-13, -5, 4, 12]) pen.stroke(`${x},-21 ${x + 0.6},21`, 1.7);
    });
    pen.strip('-19,-1 19,-1', 7, toned(WOOD, 0.6), { outline: 1.9 });
    for (const x of [-12, 12]) pen.bead(x, -1, 1.6, INK, 0);
    pen.disc(0, 12, 3, INK, { outline: 1.2 });
    for (let i = 0; i < 8; i++) pen.bead(Math.cos(i * 0.785) * 23.2, Math.sin(i * 0.785) * 23.2, 1.5, BONE, 0.8);
  },
};
