/**
 * forge-objects
 * Les objets de fer communs à plusieurs enseignes : enclume, marteau, épée, sabre et fer à cheval.
 */
import { GOLD, INK, IRON, LEATHER, STEEL, WOOD } from '../../heraldry/tools/heraldry-colors.js';
import { placed, sided, type TradePen } from '../tools/trade-pen.js';

/** Trous des clous d'un fer à cheval. */
const NAIL_HOLES = ['-18,-10', '-17.6,3', '-11.5,15', '18,-10', '17.6,3', '11.5,15'];

/** Dessine une enclume. */
export function drawAnvil(pen: TradePen, color = STEEL) {
  pen.piece(
    '-29,-4 -17,-7 -13,-9 | -13,-9 22,-9 | 22,-9 23,-2 | 23,-2 10,1 7,8 | 7,8 9,14 16,18 | 16,18 16,24 -16,24 | -16,24 -16,18 | -16,18 -9,14 -7,8 | -7,8 -9,3 -20,2 -29,-4',
    color,
    { hatches: 7 },
  );
  pen.stroke('-12,-5 20,-5', 1.2, 0.6);
  pen.stroke('-13,20 13,20', 1, 0.5);
}

/** Dessine un marteau. */
export function drawHammer(pen: TradePen, x: number, y: number, scale: number, angle: number) {
  const tilted = (path: string) => placed(path, x, y, scale, angle);
  pen.piece(tilted('-2.4,-6 2.4,-6 2.8,26 -2.8,26'), WOOD, { outline: 2 });
  pen.piece(tilted('-13,-15 11,-15 | 11,-15 14,-12 14,-7 11,-4 | 11,-4 -13,-4 | -13,-4 -13,-15'), IRON, { hatches: 3 });
  pen.stroke(tilted('-8,-14 -8,-5'), 1.2, 0.7);
}

/** Dessine une épée, pointe en haut. */
export function drawSword(pen: TradePen, x: number, y: number, scale: number, angle: number, bladeColor = STEEL) {
  const tilted = (path: string) => placed(path, x, y, scale, angle),
    [[pommelX, pommelY]] = tilted('0,30');
  pen.piece(tilted('-3.4,14 -3.2,-24 | -3.2,-24 0,-33 | 0,-33 3.2,-24 | 3.2,-24 3.4,14'), bladeColor, { outline: 2 });
  pen.stroke(tilted('0,-24 0,10'), 1.1, 0.6);
  pen.piece(tilted('-11,12 0,14 11,12 | 11,12 11,17 | 11,17 0,18.5 -11,17 | -11,17 -11,12'), GOLD, { outline: 1.7 });
  pen.strip(tilted('0,18 0,27'), 4, LEATHER, { outline: 1.6 });
  pen.disc(pommelX, pommelY, 3.6 * scale, GOLD, { outline: 1.6 });
}

/** Dessine un sabre penché vers la droite, ou vers la gauche (`side` à -1). */
export function drawSabre(pen: TradePen, side: number, scale: number, angle: number) {
  const tilted = (path: string) => sided(placed(path, 0, 0, scale, angle), side);
  pen.piece(tilted('-3,16 -5,0 -3,-16 6,-33 | 6,-33 5,-14 4,0 4,16'), STEEL, { outline: 2 });
  pen.stroke(tilted('0,12 -1,0 1,-16'), 1.1, 0.6);
  pen.strip(tilted('0,17 0,28'), 4.4, LEATHER, { outline: 1.6 });
  pen.strip(tilted('-7,16 6,16 10,22 3,29'), 3, GOLD, { outline: 1.6 });
}

/** Dessine un fer à cheval, ouvert vers le haut. */
export function drawHorseshoe(pen: TradePen, color: string, y: number, scale: number) {
  pen.strip(
    placed('-15,-24 -19,-8 -18,8 -10,20 0,24 10,20 18,8 19,-8 15,-24', 0, y, scale),
    (share) => (9 + 3 * Math.sin(share * Math.PI)) * scale,
    color,
    { outline: 2.3, hatches: 5 },
  );
  for (const hole of NAIL_HOLES) {
    const [[holeX, holeY]] = placed(hole, 0, y, scale);
    pen.bead(holeX, holeY, 1.8 * scale, INK, 0);
  }
}
