/**
 * city-bridge-designs
 * Les six modèles de pont des plans de ville. Tous font 36 unités de long et portent une rue de 12 de large, comme
 * l'ancien pont de bois : ils se remplacent sans rien déplacer.
 */
import type { CityBridgeBuilder } from './city-bridge-builder.js';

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
