/**
 * palisade-city-bridge
 * Le pont de bois de Brigandine sur un plan de ville, fortifié : un tablier cerclé de fer entre deux palissades de
 * pieux taillés en pointe, et des croisillons de défense sur les rives.
 */
import { TAU } from '../../core/constants.js';
import { boxPoints, roundPoints, shiftTone } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';
import { pointBetween, strokeBar } from '../trade-houses/hand-shapes.js';
import { IRON } from '../trade-houses/trade-house-looks.js';
import { evenSpots } from './bridge-layout.js';
import { type CityBridgeBuilder, HALF_WIDTH } from './city-bridge-builder.js';

/** Pieux battus dans l'eau : distance du dernier au bout du pont, et écart. */
const PILE_INSET = 6;
const PILE_SPACING = 12;
/** Cerclages de fer du tablier : distance du dernier au bout du pont, écart et demi-longueur. */
const STRAP_INSET = 5;
const STRAP_SPACING = 6.5;
const STRAP_HALF_WIDTH = 5.6;
/** Palissade : distance à l'axe, écart de ses pieux, rayon du plus fin au plus gros, nombre de pans et hauteur. */
const PALISADE_Y = 6.6;
const STAKE_SPACING = 1.72;
const STAKE_RADIUS = [0.82, 0.98] as const;
const STAKE_SIDES = 7;
const PALISADE_RISE = 2.4;
/** Barres de fer qui tiennent la palissade du côté de l'eau : distance à l'axe, distance au bout, écart et longueur. */
const BAR_Y = 7.75;
const BAR_INSET = 7;
const BAR_SPACING = 11;
const BAR_HALF_LENGTH = 3.4;
/** Fer presque noir : plus clair, il se confondrait avec le bois gris. */
const DARK_IRON = shiftTone(IRON, -0.4);
/** Croisillons de défense : distance au bout du pont et à l'axe, demi-longueur, puis place et penchant des croix. */
const BARRIER_INSET = 0.6;
const BARRIER_Y = 10.2;
const BARRIER_HALF_LENGTH = 3;
const BARRIER_CROSSES = [-2, 0, 2];
const CROSS_LEAN = 0.8;
const CROSS_REACH = 1.9;

/** Pont de bois fortifié ; plus long, il gagne des pieux et des cerclages. */
export function buildPalisadeBridge(bridge: CityBridgeBuilder) {
  const { halfLength, scene } = bridge;
  bridge
    .piles(evenSpots(halfLength - PILE_INSET, PILE_SPACING), HALF_WIDTH + 0.4)
    .plankDeck(0, halfLength * 2, HALF_WIDTH * 2)
    .ironStraps(evenSpots(halfLength - STRAP_INSET, STRAP_SPACING), STRAP_HALF_WIDTH);
  for (const side of [-1, 1]) {
    scene.add({
      outlines: [boxPoints(0, side * PALISADE_Y, halfLength * 2 - 1, 1.8)],
      rise: PALISADE_RISE,
      draw: () => drawPalisade(scene.pen, side, halfLength),
    });
    for (const end of [-1, 1])
      scene.addDetail(() => drawBarrier(scene.pen, end * (halfLength - BARRIER_INSET), side * BARRIER_Y));
  }
}

/** Une palissade vue du dessus : la file des pieux, puis les barres de fer qui les tiennent. */
function drawPalisade(pen: SacredPen, side: number, halfLength: number) {
  for (const x of evenSpots(halfLength - 1, STAKE_SPACING)) drawStake(pen, x, side * PALISADE_Y);
  for (const x of evenSpots(halfLength - BAR_INSET, BAR_SPACING))
    pen.stroke([x - BAR_HALF_LENGTH, side * BAR_Y], [x + BAR_HALF_LENGTH, side * BAR_Y], 0.5, DARK_IRON, 0.01, 0.9);
}

/** Un pieu taillé en pointe : ses pans modelés par la lumière, puis ses arêtes. */
function drawStake(pen: SacredPen, x: number, y: number) {
  const tipY = y + pen.random(-0.15, 0.15),
    corners = roundPoints(x, tipY, pen.random(...STAKE_RADIUS), STAKE_SIDES, pen.random(0, TAU / STAKE_SIDES));
  pen.castShadow(corners, 0.9);
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      [middleX, middleY] = pointBetween(corner, next, 0.5),
      shadow = pen.shadowOf(middleX - x, middleY - tipY);
    pen.fill([[x, tipY], corner, next], shiftTone(pen.look.wood, 0.6 - 0.8 * shadow));
  });
  pen.outline(corners, 0.42);
  corners.forEach((corner, i) => {
    if (i % 2) pen.detail([x, tipY], corner, 0.8, 0.7);
  });
}

/** Une barrière de défense sur la rive : une poutre couchée, traversée de pieux croisés. */
function drawBarrier(pen: SacredPen, x: number, y: number) {
  const color = shiftTone(pen.look.wood, 0.3);
  strokeBar(pen, [x - BARRIER_HALF_LENGTH, y], [x + BARRIER_HALF_LENGTH, y], 0.75, color, 0.5);
  for (const cross of BARRIER_CROSSES)
    for (const lean of [-CROSS_LEAN, CROSS_LEAN])
      strokeBar(pen, [x + cross - lean, y - CROSS_REACH], [x + cross + lean, y + CROSS_REACH], 0.42, color, 0.5);
}
