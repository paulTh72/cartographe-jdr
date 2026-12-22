/**
 * hanging-sign
 * L'enseigne au-dessus de la porte : une potence qui sort du mur, et un panneau doré à la chope ou au fer à cheval.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { roughRound, strokeBar, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

/** Longueur de la potence, rayon du panneau et de son fond doré. */
const BRACKET_LENGTH = 3.4;
const SIGN_RADIUS = 2.05;
const GOLD_RADIUS = 1.55;
/** Ouverture du fer à cheval, de chaque côté du haut. */
const HORSESHOE_GAP = 0.62;
const HORSESHOE_POINTS = 11;

export type SignEmblem = 'mug' | 'horseshoe';

/** Ajoute une enseigne ; (x, y) est le pied de la potence, sur le mur. */
export function addHangingSign(scene: TradeHouseScene, x: number, y: number, emblem: SignEmblem) {
  const { pen } = scene,
    { wood, outlineWidth } = pen.look,
    signY = y + BRACKET_LENGTH,
    board = roundPoints(x, signY, SIGN_RADIUS, 20);
  const draw = () => {
    strokeBar(pen, [x, y], [x, signY], 0.45, shiftTone(wood, 0.25), 0.5);
    pen.fill(board, shiftTone(wood, -0.1));
    pen.outline(board, outlineWidth * 0.8);
    pen.disc(x, signY, GOLD_RADIUS, shiftTone(pen.accents.gold, 0.12));
    pen.outline(roundPoints(x, signY, GOLD_RADIUS, 18), outlineWidth * 0.3);
    if (emblem === 'mug') drawFoamingMug(pen, x, signY);
    else drawHorseshoe(pen, x, signY);
  };
  scene.add({ outlines: [board], rise: 1.6, draw });
}

function drawFoamingMug(pen: SacredPen, x: number, y: number) {
  const mug: Point[] = [
      [x - 0.75, y - 0.45],
      [x + 0.4, y - 0.45],
      [x + 0.35, y + 0.95],
      [x - 0.7, y + 0.95],
    ],
    handle: Point[] = [
      [x + 0.4, y - 0.1],
      [x + 1.05, y],
      [x + 1, y + 0.55],
      [x + 0.38, y + 0.65],
    ],
    foam = roughRound(pen, x - 0.18, y - 0.62, 0.78, 0.4, 10, 0.12);
  strokeLine(pen, handle, 0.28);
  pen.fill(mug, shiftTone(pen.look.wood, 0.05));
  pen.outline(mug, 0.26);
  for (const staveX of [x - 0.35, x + 0.03]) pen.stroke([staveX, y - 0.3], [staveX, y + 0.8], 0.13, pen.ink(0.7));
  pen.fill(foam, '#ffffff');
  pen.outline(foam, 0.2);
}

function drawHorseshoe(pen: SacredPen, x: number, y: number) {
  const shoe = Array.from({ length: HORSESHOE_POINTS }, (_, i): Point => {
    const angle = HORSESHOE_GAP - Math.PI / 2 + (i / (HORSESHOE_POINTS - 1)) * (TAU - 2 * HORSESHOE_GAP);
    return [x + Math.cos(angle) * 0.85, y + Math.sin(angle) * 0.95];
  });
  strokeLine(pen, shoe, 0.62);
  strokeLine(pen, shoe, 0.3, shiftTone(IRON, 0.35));
}
