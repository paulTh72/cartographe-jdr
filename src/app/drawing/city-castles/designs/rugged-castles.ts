/**
 * rugged-castles
 * Les châteaux rudes : la motte de terre et sa basse-cour de bois, la vieille forteresse ébréchée et le nid d'aigle.
 */
import { type Point, roundPoints } from '../../city-houses/house-pen.js';
import type { CastleBuilder } from '../castle-builder.js';
import { segment } from '../castle-geometry.js';
import type { MerlonLook } from '../pieces/battlements.js';
import type { TowerOptions } from '../pieces/towers.js';

const QUARTER_TURN = Math.PI / 2;

/** L'enceinte de la basse-cour, et le milieu de la motte. */
const BAILEY_FENCE: Point[] = [
  [-9, -9],
  [4, -23],
  [22, -21],
  [28, -5],
  [25, 16],
  [10, 25],
  [-10, 25],
  [-25, 16],
  [-27, 4],
];
const MOTTE_CENTER: Point = [-14.5, -14];

/** Motte et basse-cour : une tour de bois sur sa butte, et des bâtiments de ferme derrière une palissade. */
export function buildMotteAndBailey(castle: CastleBuilder) {
  castle
    .court(BAILEY_FENCE, 'earth')
    .path(
      [
        [0, 25],
        [1, 8],
        [9, -2],
      ],
      3.2,
    )
    .mound(roundPoints(...MOTTE_CENTER, 15.6, 16), 6.4)
    .bridge([-6.4, -6.2], [2.4, 2.4], 2.8)
    // la motte ferme deux pans de la basse-cour, la porte un troisième
    .palisade(BAILEY_FENCE, { missingSides: [0, 5, 8] })
    .palisade(segment(-10, 25, -3.4, 25), { isClosed: false })
    .palisade(segment(3.4, 25, 10, 25), { isClosed: false })
    .palisade(roundPoints(...MOTTE_CENTER, 9.4, 9, 0.95), { walkwayWidth: 1.6, missingSides: [8] })
    .platform(-15, -14.6, 9.6, { roof: 'noble', angle: 0.2, height: 9, hasFlag: true });
  buildFarmyard(castle);
}

/** Les bâtiments de la basse-cour et les plateformes de guet. */
function buildFarmyard(castle: CastleBuilder) {
  castle
    .building(13, -10, 20, 9.6, 'thatch', { angle: 0.18 })
    .chimney(15, -9.7)
    .building(17.6, 8.4, 11, 6.6, 'thatch', { angle: QUARTER_TURN - 0.3 })
    .building(-14.4, 11, 12, 6.4, 'noble', { angle: 0.5 })
    .well(5.4, 8)
    .barrel(9.4, 14.6)
    .crate(-5.4, 16.4)
    .crate(-7.4, 17.6, 0.6)
    .platform(-5, 24.6, 4.4, { height: 4 })
    .platform(5, 24.6, 4.4, { height: 4 })
    .platform(25.4, -5, 4.8, { angle: 0.2, height: 4.5 });
}

/** Vieille forteresse : son enceinte, ses créneaux bruts et ses tours à huit pans. */
const OLD_FORTRESS_WALLS: Point[] = [
  [-20, -23],
  [6, -25],
  [25, -13],
  [22, 15],
  [5.8, 23],
  [-5.8, 23],
  [-24, 14],
];
const ROUGH_MERLON: MerlonLook = { shape: 'rough', length: 1.9, depth: 1.5, gap: 1.15 };
const OLD_TOWER: Partial<TowerOptions> = { sides: 8, merlonShape: 'rough' };

/** Vieille forteresse : une enceinte irrégulière à tours octogonales, dont un pan s'est écroulé. */
export function buildOldFortress(castle: CastleBuilder) {
  buildBrokenWalls(castle);
  castle
    .building(-9.5, -13.6, 20, 8.4, 'noble', { angle: -0.08 })
    .wing(-15, -3.2, 12, 7)
    .chimney(-4, -14)
    .building(13.6, 12, 11, 6, 'common', { angle: -0.38 })
    .bush(15, -5, 2.3)
    .bush(18, -2, 1.6)
    .bush(-17.4, 9.5, 2)
    .bush(-13.5, 13, 1.4)
    .well(-2.6, 3.6)
    .barrel(6.6, 15.8)
    .tower(6.4, -1.6, 8.8, { ...OLD_TOWER, roof: 'noble', height: 9.5, hasFlag: true, crownWidth: 2.5 })
    .tower(-20, -23, 6, OLD_TOWER)
    .tower(6, -25, 5, OLD_TOWER)
    .tower(25, -13, 6, OLD_TOWER)
    .tower(22, 15, 5, OLD_TOWER)
    .tower(-24, 14, 6, OLD_TOWER)
    .gate(18.8, 25.4)
    .tower(-5.8, 21.6, 4.3, OLD_TOWER)
    .tower(5.8, 21.6, 4.3, OLD_TOWER);
}

/** L'enceinte, son pan écroulé et les pierres tombées. */
function buildBrokenWalls(castle: CastleBuilder) {
  castle
    .court(OLD_FORTRESS_WALLS, 'grass')
    .path([
      [0, 23],
      [-2, 10],
      [-7, 2],
    ])
    .wall(OLD_FORTRESS_WALLS, { merlon: ROUGH_MERLON, missingSides: [1] })
    // ce qui reste du pan écroulé, de part et d'autre de la brèche
    .wall(segment(12.5, -20.9, 6, -25), { merlon: ROUGH_MERLON, isClosed: false })
    .wall(segment(25, -13, 21, -15.6), { merlon: ROUGH_MERLON, isClosed: false })
    .rubble(17, -18, 17, 3.6)
    .rubble(20.4, -12.4, 6, 2);
}

/** Nid d'aigle : un petit château serré au sommet d'un piton rocheux. */
export function buildEagleNest(castle: CastleBuilder) {
  castle
    .mound(EAGLE_NEST_ROCK, 7.5, true)
    .court(EAGLE_NEST_WALLS)
    .path(segment(0, 17, 0, 29.5), 4.4)
    .wall(EAGLE_NEST_WALLS, { width: 4, merlon: { shape: 'pointed', length: 1.9, depth: 1.5, gap: 1.15 } })
    .building(-11.2, 0, 15, 7, 'noble', { angle: QUARTER_TURN - 0.06 })
    .chimney(-11.2, -2.4)
    .chapel(10.6, 3, 10.5, 6.4, 0.12 - QUARTER_TURN)
    .well(1.4, 8.6)
    .crate(-3.6, 11.8)
    .keep(1.4, -11.4, 13, 12, {
      roof: 'noble',
      height: 10,
      merlonShape: 'pointed',
      hasFlag: true,
      turretRadius: 2.7,
      turretRoof: 'noble',
    })
    .tower(-13, -20, 4.2, { merlonShape: 'pointed' })
    .tower(19, -10, 5, { merlonShape: 'pointed', roof: 'noble', tone: 1 })
    .tower(18, 5, 4, { merlonShape: 'pointed' })
    .tower(-18, 5, 4.4, { merlonShape: 'pointed' })
    .tower(-19, -8, 4.4, { merlonShape: 'pointed', roof: 'noble', tone: 1 })
    .gate(13.6, 19.4)
    .tower(-5.7, 17, 3.9, { merlonShape: 'pointed', roof: 'noble' })
    .tower(5.7, 17, 3.9, { merlonShape: 'pointed', roof: 'noble' });
}

/** Le bord du piton, et l'enceinte à son sommet. */
const EAGLE_NEST_ROCK: Point[] = [
  [-13, -30],
  [6, -30],
  [19, -24],
  [28, -10],
  [29, 6],
  [19, 17],
  [9, 29],
  [-7, 30],
  [-14, 20],
  [-27, 12],
  [-29, -6],
  [-23, -22],
];
const EAGLE_NEST_WALLS: Point[] = [
  [-13, -20],
  [6, -22],
  [19, -10],
  [18, 5],
  [7, 17],
  [-6, 17],
  [-18, 5],
  [-19, -8],
];
