/**
 * coastal-forts
 * Les forts à canons : le fort en étoile, la batterie en demi-lune et le repaire des forbans.
 */
import { type Point, roundPoints } from '../../city-houses/house-pen.js';
import type { CastleBuilder } from '../castle-builder.js';
import { rectangleBetween, segment } from '../castle-geometry.js';

const QUARTER_TURN = Math.PI / 2;

/** Un bastion du fort en étoile, en haut à droite ; les trois autres sont les mêmes, tournés d'un quart de tour. */
const BASTION: Point[] = [
  [12.4, -19],
  [13.4, -23],
  [27.5, -27.5],
  [23, -13.4],
  [19, -12.4],
];
/** Batterie en demi-lune : hauteur du centre de l'arrondi, et nombre de canons. */
const BATTERY_Y = 1;
const BATTERY_CANNONS = 7;

/** Fort en étoile : quatre bastions pointus garnis de canons, des casernes autour de la cour. */
export function buildStarFort(castle: CastleBuilder) {
  const court = rectangleBetween(-12.4, -12.6, 12.4, 11.8),
    outer = [0, 1, 2, 3].flatMap((turns) => BASTION.map((corner) => quarterTurned(corner, turns)));
  castle
    .court(court)
    .rampart(outer, court, { shape: 'square', length: 2.6, depth: 1.8, gap: 1.3 })
    .hippedBuilding(0, -9.2, 23, 7, 'noble')
    .hippedBuilding(-9.4, 3, 14, 6.2, 'noble', QUARTER_TURN)
    .chimney(4, -9.2)
    .well(3, 1.6)
    .awning(9.6, -1, 5.6, 4.6)
    .barrel(9.6, 6)
    .barrel(11.4, 7.6)
    .crate(8.6, 9.2);
  for (const sideX of [-1, 1]) for (const sideY of [-1, 1]) armBastion(castle, sideX, sideY);
  for (const offset of [-4, 4])
    castle.cannon(-15.8, offset, Math.PI).cannon(15.8, offset, 0).cannon(offset, -16, -QUARTER_TURN);
  castle.gate(11.6, 19.8, 5.2);
  for (const sideX of [-1, 1])
    for (const sideY of [-1, 1])
      castle.spire(sideX * 23.2, sideY * 23.2, 2.6, { sides: 8, hasFlag: sideX > 0 && sideY < 0 });
}

/** Le point tourné de `turns` quarts de tour autour du centre. */
function quarterTurned([x, y]: Point, turns: number): Point {
  return turns ? quarterTurned([-y, x], turns - 1) : [x, y];
}

/** Deux canons et un tas de boulets dans un bastion. */
function armBastion(castle: CastleBuilder, sideX: number, sideY: number) {
  castle
    .cannon(sideX * 21.6, sideY * 17, sideX > 0 ? sideY * 0.12 : Math.PI - sideY * 0.12)
    .cannon(sideX * 17, sideY * 21.6, sideY * (QUARTER_TURN - sideX * 0.12))
    .cannonballs(sideX * 17.8, sideY * 17.8);
}

/** Batterie en demi-lune : des canons en éventail autour d'une tour ronde, une porte entre deux tours carrées. */
export function buildHalfMoonBattery(castle: CastleBuilder) {
  // une demi-ellipse vers le haut, fermée par un mur droit en bas
  const halfMoon = (radius: number, sides: number, bottom: number): Point[] => [
      ...roundPoints(0, BATTERY_Y, radius, sides * 2, Math.PI).slice(0, sides + 1),
      [radius, bottom],
      [-radius, bottom],
    ],
    court = halfMoon(17.6, 12, 14.4),
    fanPoint = (share: number, radius: number): [number, number, number] => {
      const angle = Math.PI * (1 + share);
      return [Math.cos(angle) * radius, BATTERY_Y + Math.sin(angle) * radius, angle];
    };
  castle
    .court(court, 'earth')
    .rampart(halfMoon(28.6, 14, 20), court, { shape: 'square', length: 3.1, depth: 1.8, gap: 1.5 });
  for (let rank = 0; rank < BATTERY_CANNONS; rank++) castle.cannon(...fanPoint((rank + 0.5) / BATTERY_CANNONS, 22.4));
  for (let rank = 1; rank < BATTERY_CANNONS; rank++) {
    const [x, y] = fanPoint(rank / BATTERY_CANNONS, 20.4);
    castle.cannonballs(x, y);
  }
  castle
    .hippedBuilding(-10.6, 5, 14, 7.4, 'noble', QUARTER_TURN)
    .hippedBuilding(10.6, 5, 14, 7.4, 'noble', QUARTER_TURN)
    .chimney(-10.6, 2)
    .chimney(10.6, 8)
    .well(0, 8.6)
    .barrel(-3.6, -12.6)
    .barrel(-1.6, -13.4)
    .crate(2.4, -12.8)
    .bush(-14, -6, 1.5)
    .bush(14, -6, 1.5)
    .tower(0, -3.4, 8.2, { roof: 'noble', height: 10, hasFlag: true, crownWidth: 2.4 })
    .tower(-27, 19, 5.4)
    .tower(27, 19, 5.4)
    .gate(14.2, 22.4, 5)
    .keep(-6.6, 18.4, 6.4, 8, { height: 5 })
    .keep(6.6, 18.4, 6.4, 8, { height: 5 });
}

/** Repaire des forbans : une palissade, des canons, et une coque retournée pour grande salle. */
export function buildPirateDen(castle: CastleBuilder) {
  castle
    .court(PIRATE_DEN_FENCE, 'earth')
    .path(
      [
        [0, 25],
        [0, 10],
        [-5, 3],
      ],
      3.4,
    )
    .palisade(PIRATE_DEN_FENCE, { missingSides: [5] })
    .palisade(segment(-12, 25, -3.8, 25), { isClosed: false })
    .palisade(segment(3.8, 25, 12, 25), { isClosed: false })
    .shipHull(1, -9.4, 37, 14.4, -0.13)
    .building(-15.4, 8, 12, 7, 'common', { angle: 1.1 })
    .hippedBuilding(16.6, 7.6, 11, 7.4, 'thatch', -1.15)
    .awning(4.4, 3.6, 6.6, 4.8)
    .well(-3.6, 8.6)
    .barrel(8.8, 15)
    .barrel(10.8, 14)
    .crate(6.4, 17)
    .crate(-7.4, 16.8, 0.5)
    .crate(-9.2, 14.8, 0.1)
    .cannonballs(-20, -9.4);
  guardPirateDen(castle);
}

/** Les canons et les plateformes de guet du repaire. */
function guardPirateDen(castle: CastleBuilder) {
  castle
    .cannon(-22, -3, Math.PI + 0.1)
    .cannon(22.4, -4, -0.05)
    .cannon(-3.4, 20.6, QUARTER_TURN)
    .cannon(3.6, 20.6, QUARTER_TURN)
    .platform(-20.6, -19, 8, { angle: 0.4, height: 8, hasFlag: true })
    .platform(25.4, -10, 6.6, { angle: -0.3, roof: 'thatch' })
    .platform(-5.4, 25, 4.6)
    .platform(5.4, 25, 4.6)
    .platform(25, 8.6, 5, { angle: 0.3 })
    .platform(-25.6, 8, 5, { angle: -0.3 });
}

const PIRATE_DEN_FENCE: Point[] = [
  [-22, -20],
  [-5, -27],
  [14, -25],
  [27, -11],
  [26, 9],
  [12, 25],
  [-12, 25],
  [-27, 8],
];
