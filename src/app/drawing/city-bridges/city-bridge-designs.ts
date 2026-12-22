/**
 * city-bridge-designs
 * Les huit modèles de pont des plans de ville. Tous font 36 unités de long et portent une rue de 12 de large, comme
 * l'ancien pont de bois : ils se remplacent sans rien déplacer.
 */
import type { CityBridgeBuilder } from './city-bridge-builder.js';
import type { MakeshiftPlank } from './pieces/bridge-decay.js';

/** Demi-longueur d'un pont, et demi-largeur de son tablier. */
const HALF_LENGTH = 18;
const HALF_WIDTH = 6;

/** Pont de bois : pieux battus dans l'eau, planches en travers et rambardes. */
export function buildWoodenBridge(bridge: CityBridgeBuilder) {
  bridge
    .piles([-10.5, 0, 10.5], HALF_WIDTH)
    .plankDeck(0, HALF_LENGTH * 2, HALF_WIDTH * 2)
    .handrails(HALF_WIDTH - 0.5, 0.7 - HALF_LENGTH, HALF_LENGTH - 0.7);
}

/** Pont de pierre : deux piles à éperons, chaussée pavée et parapets évasés. */
export function buildStoneBridge(bridge: CityBridgeBuilder) {
  bridge
    .piers([-6.5, 6.5], HALF_WIDTH, 4.4)
    .stoneDeck(HALF_LENGTH, HALF_WIDTH)
    .lanterns([-6.5, 6.5], HALF_WIDTH - 0.6);
}

/** Pont habité : des maisons de chaque côté de la rue, en surplomb sur l'eau. */
export function buildInhabitedBridge(bridge: CityBridgeBuilder) {
  const [mainRoof, secondRoof, thirdRoof] = bridge.look.tavernRoofs;
  bridge
    .piers([-7, 7], HALF_WIDTH + 1, 4.4)
    .brackets([-12.6, -10.6, -3.4, 3.4, 10.6, 12.6], HALF_WIDTH, HALF_WIDTH + 4.4)
    .stoneDeck(HALF_LENGTH, HALF_WIDTH)
    .roof(-10, -6.4, 8.4, 7, mainRoof)
    .roof(-2.6, -6.6, 6.2, 6.6, secondRoof, Math.PI / 2)
    .roof(9, -6.3, 10, 6.8, thirdRoof)
    .roof(-9, 6.4, 10, 6.8, secondRoof)
    .roof(3, 6.6, 6.2, 6.8, mainRoof, Math.PI / 2)
    .roof(10.4, 6.3, 7.6, 7, thirdRoof)
    .chimney(-12.4, -7.8)
    .chimney(11.6, -7.6, 2)
    .chimney(-6.4, 7.8)
    .chimney(12, 7.8)
    .barrel(-2.6, 5, 0.95)
    .barrel(-1, 5.3, 0.8)
    .crate(2.2, -4.6);
}

/** Pont couvert : un long toit au-dessus des planches, percé de lucarnes, avec un lanterneau au milieu. */
export function buildCoveredBridge(bridge: CityBridgeBuilder) {
  const coveredRoof = bridge.look.barnRoofs[2];
  bridge
    .piers([-7, 7], HALF_WIDTH, 4)
    .plankDeck(0, HALF_LENGTH * 2, HALF_WIDTH * 2)
    .handrails(HALF_WIDTH - 0.5, 0.7 - HALF_LENGTH, HALF_LENGTH - 0.7)
    .roof(0, 0, 27, 13.4, coveredRoof)
    .dormers([-8.4, 8.4], 4)
    .patch(-8.6, -3.4, 0.15, coveredRoof)
    .roofLantern(0, 0, 3, bridge.look.tavernRoofs[1]);
}

/** Pont fortifié : une tour crénelée à chaque bout, l'une d'elles coiffée d'un toit pointu. */
export function buildFortifiedBridge(bridge: CityBridgeBuilder) {
  bridge
    .piers([-10, 0, 10], HALF_WIDTH, 5)
    .stoneDeck(HALF_LENGTH, HALF_WIDTH)
    .bridgeTower(-10, 8.6, 15.5)
    .bridgeTower(10, 8.6, 15.5)
    .roofLantern(-10, 0, 4, bridge.look.tavernRoofs[1])
    .pennant(9, 0.8);
}

/** Pont-levis : deux culées pavées, et deux tabliers de bois tenus par des chaînes. */
export function buildDrawbridge(bridge: CityBridgeBuilder) {
  bridge
    .landing(-14, 8, 14)
    .landing(14, 8, 14)
    .plankDeck(-5.1, 9.8, 11)
    .plankDeck(5.1, 9.8, 11)
    .ironStraps([-7.4, -1.1, 1.1, 7.4], 5.6);
  for (const side of [-1, 1])
    bridge.liftingFrame({
      postX: side * 10.6,
      tipX: side * 4.6,
      weightX: side * 16,
      halfSpread: 2.7,
      hookX: side * 1.1,
      hookY: 5,
    });
}

/** Pierres tombées à l'eau : place et rayon. */
const FALLEN_STONES: [x: number, y: number, radius: number][] = [
  [-2.4, 8.4, 1.3],
  [0.2, 9.4, 0.9],
  [2, 7.9, 1.1],
  [1.2, -8.6, 1.2],
  [-1.4, -7.8, 0.8],
];

/** Planches de la réparation : deux poutres dans la longueur, puis les planches en travers, dont une clouée de biais. */
const REPAIR_PLANKS: MakeshiftPlank[] = [
  [0.2, -3.6, 15, 1.1, 0.02, -0.12],
  [0.4, 3.4, 15.5, 1.1, -0.03, -0.12],
  [-4.4, 0.2, 11.4, 1.7, 1.62, 0.12],
  [-2.4, -0.2, 11.8, 1.6, 1.5, 0.3],
  [-0.3, 0.6, 10.2, 1.5, 1.66, 0.04],
  [3.2, 0, 11.6, 1.7, 1.52, 0.2],
  [5.3, -0.3, 10.8, 1.6, 1.64, 0.08],
  [1.6, -1.7, 9.4, 1.5, 0.24, 0.42],
  [11.6, 2.2, 6, 1.5, -0.35, 0.24],
];

/** Pont de pierre délabré : un vieux pont de pierre rompu au milieu, réparé avec des planches dépareillées. */
export function buildRundownStoneBridge(bridge: CityBridgeBuilder) {
  bridge
    .rubble(FALLEN_STONES)
    .piers([-7.5, 7.5], HALF_WIDTH, 4.4)
    .brokenDeck({ bankX: -HALF_LENGTH, breakX: -4.6, halfWidth: HALF_WIDTH })
    .brokenDeck({ bankX: HALF_LENGTH, breakX: 5, halfWidth: HALF_WIDTH })
    .makeshiftPlanks(REPAIR_PLANKS)
    .looseParapet(0.7 - HALF_WIDTH, [
      [-16.7, 2.4],
      [-14.2, 2.3],
      [-11.7, 2.4],
      [-7, 2.2],
      [9, 2.3],
      [11.5, 2.4],
      [16.6, 2.5],
    ])
    .looseParapet(HALF_WIDTH - 0.7, [
      [-16.6, 2.5],
      [-11.4, 2.3],
      [-8.9, 2.4],
      [7.2, 2.2],
      [14, 2.4],
      [16.6, 2.4],
    ])
    .moss([
      [-9.3, -5, 1.4],
      [-14, 4.8, 1.6],
      [10.4, 5.1, 1.5],
      [14.1, -5, 1.3],
      [-12.4, -0.6, 0.9],
    ]);
}

/** Planches tombées, qui flottent sous le pont. */
const FLOATING_PLANKS: MakeshiftPlank[] = [
  [-6.2, 9.4, 6, 1.3, 0.5, -0.06],
  [5.6, -9.2, 5.2, 1.3, -0.4, 0.02],
];

/** Les trois poutres qui portent le tablier : on les voit là où il manque des planches. */
const DECK_BEAMS: MakeshiftPlank[] = [
  [0, -4.2, 35, 1.3, 0.008, -0.16],
  [0.2, 0.2, 35, 1.3, -0.006, -0.2],
  [-0.2, 4.1, 35, 1.3, 0.004, -0.16],
];

/** Ce qui reste du tablier : planches de travers, cassées ou manquantes, et une planche neuve clouée en long. */
const WORN_PLANKS: MakeshiftPlank[] = [
  [-17.1, 0.1, 12.4, 1.7, 1.56, 0.1],
  [-15.3, -0.2, 12, 1.6, 1.6, 0.2],
  [-13.6, 0.3, 12.5, 1.6, 1.55, 0.04],
  [-11.8, 0, 11.8, 1.7, 1.62, 0.16],
  [-9.9, -2.6, 6.8, 1.6, 1.5, 0.08],
  [-6.6, 0.2, 12.3, 1.7, 1.52, 0.24],
  [-4.8, -0.2, 12, 1.6, 1.6, 0.06],
  [-2.8, 0.4, 12.6, 1.6, 1.68, 0.14],
  [1.7, 0.1, 12.2, 1.7, 1.5, 0.02],
  [3.6, 2.7, 6.6, 1.6, 1.6, 0.2],
  [7, -0.2, 12.3, 1.7, 1.61, 0.12],
  [8.8, 0.2, 12, 1.6, 1.55, 0.26],
  [10.7, 0, 12.5, 1.7, 1.64, 0.05],
  [13.6, 0.1, 12.1, 1.7, 1.53, 0.18],
  [15.4, -0.1, 12.4, 1.6, 1.58, 0.08],
  [17.1, 0.1, 12, 1.6, 1.56, 0.2],
  [4.2, -1.9, 9.6, 1.6, 0.1, 0.44],
];

/** Pont de bois délabré : planches manquantes, rambardes cassées et une corde pour tout garde-corps. */
export function buildRundownWoodenBridge(bridge: CityBridgeBuilder) {
  const railY = HALF_WIDTH - 0.5;
  bridge
    .makeshiftPlanks(FLOATING_PLANKS)
    .piles([-10.5, 0.6, 10.2], HALF_WIDTH)
    .makeshiftPlanks(DECK_BEAMS)
    .makeshiftPlanks(WORN_PLANKS)
    .handrail(-railY, 0.7 - HALF_LENGTH, -7)
    .slackRope([-7, -railY], [6.6, -railY], -1.6)
    .handrail(-railY, 6.6, HALF_LENGTH - 0.7)
    .handrail(railY, 0.7 - HALF_LENGTH, -12)
    .makeshiftPlanks([[-8.6, 6.5, 7, 0.9, 0.32, 0.3]])
    .handrail(railY, 1.4, 11.6)
    .moss([
      [-14.6, 5, 1.3],
      [12.4, -4.9, 1.4],
      [15.6, 4.9, 1.2],
    ]);
}
