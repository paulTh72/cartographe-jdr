/**
 * city-bridge-designs
 * Les ponts en bon état des plans de ville. À leur longueur normale, ils font 36 unités de long et portent une rue de 12
 * de large ; plus longs ou plus courts (`halfLength`), ils gagnent ou perdent des piles, des maisons ou des lanternes.
 */
import { type BridgeBay, bridgeBays, evenSpots, xInBay } from './bridge-layout.js';
import { type CityBridgeBuilder, HALF_WIDTH, NORMAL_HALF_LENGTH } from './city-bridge-builder.js';

/** Longueur de pont que couvre un groupe de six maisons, et bouts de pont laissés libres, les deux ensemble. */
const HOUSE_GROUP_LENGTH = 30;
const FREE_ENDS_LENGTH = 6;
/** Longueur de toit pour un lanterneau et ses deux lucarnes. */
const COVERED_BAY_LENGTH = 36;
/** Pont-levis : début des culées, première pile et écart des piles sous des culées longues. */
const LANDING_START = 10;
const FIRST_LANDING_PIER = 18;
const LANDING_PIER_SPACING = 13;
/** Rambardes des culées longues : elles commencent après le contrepoids. */
const LANDING_RAIL_START = 19;
const LANDING_HALF_WIDTH = 7;

/** Pont de bois : pieux battus dans l'eau, planches en travers et rambardes. */
export function buildWoodenBridge(bridge: CityBridgeBuilder) {
  const { halfLength } = bridge;
  bridge
    .piles(evenSpots(halfLength - 7.5, 10.5), HALF_WIDTH)
    .plankDeck(0, halfLength * 2, HALF_WIDTH * 2)
    .handrails(HALF_WIDTH - 0.5, 0.7 - halfLength, halfLength - 0.7);
}

/** Pont de pierre : des piles à éperons, chaussée pavée et parapets évasés. */
export function buildStoneBridge(bridge: CityBridgeBuilder) {
  const piers = evenSpots(bridge.halfLength - 11.5, 13);
  bridge
    .piers(piers, HALF_WIDTH, 4.4)
    .stoneDeck(bridge.halfLength, HALF_WIDTH)
    .lanterns(piers, HALF_WIDTH - 0.6);
}

/** Pont habité : des maisons de chaque côté de la rue, en surplomb sur l'eau. */
export function buildInhabitedBridge(bridge: CityBridgeBuilder) {
  const { halfLength } = bridge,
    groups = bridgeBays(halfLength * 2 - FREE_ENDS_LENGTH, HOUSE_GROUP_LENGTH);
  bridge.piers(evenSpots(halfLength - 11, 14), HALF_WIDTH + 1, 4.4);
  for (const group of groups)
    bridge.brackets(
      [-12.6, -10.6, -3.4, 3.4, 10.6, 12.6].map((x) => xInBay(group, x)),
      HALF_WIDTH,
      HALF_WIDTH + 4.4,
    );
  bridge.stoneDeck(halfLength, HALF_WIDTH);
  for (const group of groups) addHouseGroup(bridge, group);
}

/** Six maisons, trois de chaque côté de la rue, avec leurs cheminées et ce qui traîne devant. */
function addHouseGroup(bridge: CityBridgeBuilder, group: BridgeBay) {
  const [mainRoof, secondRoof, thirdRoof] = bridge.look.tavernRoofs,
    { stretch, side } = group,
    at = (x: number) => xInBay(group, x);
  bridge
    .roof(at(-10), side * -6.4, 8.4 * stretch, 7, mainRoof)
    .roof(at(-2.6), side * -6.6, 6.2, 6.6 * stretch, secondRoof, Math.PI / 2)
    .roof(at(9), side * -6.3, 10 * stretch, 6.8, thirdRoof)
    .roof(at(-9), side * 6.4, 10 * stretch, 6.8, secondRoof)
    .roof(at(3), side * 6.6, 6.2, 6.8 * stretch, mainRoof, Math.PI / 2)
    .roof(at(10.4), side * 6.3, 7.6 * stretch, 7, thirdRoof)
    .chimney(at(-12.4), side * -7.8)
    .chimney(at(11.6), side * -7.6, 2)
    .chimney(at(-6.4), side * 7.8)
    .chimney(at(12), side * 7.8)
    .barrel(at(-2.6), side * 5, 0.95)
    .barrel(at(-1), side * 5.3, 0.8)
    .crate(at(2.2), side * -4.6);
}

/** Pont couvert : un long toit au-dessus des planches, percé de lucarnes, avec des lanterneaux. */
export function buildCoveredBridge(bridge: CityBridgeBuilder) {
  const { halfLength, look } = bridge,
    coveredRoof = look.barnRoofs[2],
    bays = bridgeBays(halfLength * 2, COVERED_BAY_LENGTH);
  bridge
    .piers(evenSpots(halfLength - 11, 14), HALF_WIDTH, 4)
    .plankDeck(0, halfLength * 2, HALF_WIDTH * 2)
    .handrails(HALF_WIDTH - 0.5, 0.7 - halfLength, halfLength - 0.7)
    .roof(0, 0, halfLength * 2 - 9, 13.4, coveredRoof)
    .dormers(
      bays.flatMap((bay) => [xInBay(bay, -8.4), xInBay(bay, 8.4)]),
      4,
    )
    .patch(xInBay(bays[0], -8.6), -3.4, 0.15, coveredRoof);
  for (const bay of bays) bridge.roofLantern(bay.center, 0, 3, look.tavernRoofs[1]);
}

/** Pont fortifié : une tour crénelée à chaque bout, l'une d'elles coiffée d'un toit pointu. */
export function buildFortifiedBridge(bridge: CityBridgeBuilder) {
  const towerX = bridge.halfLength - 8;
  bridge
    .piers(evenSpots(towerX, 10), HALF_WIDTH, 5)
    .stoneDeck(bridge.halfLength, HALF_WIDTH)
    .bridgeTower(-towerX, 8.6, 15.5)
    .bridgeTower(towerX, 8.6, 15.5)
    .roofLantern(-towerX, 0, 4, bridge.look.tavernRoofs[1])
    .pennant(towerX - 1, 0.8);
}

/** Pont-levis : deux culées pavées, et deux tabliers de bois tenus par des chaînes. Plus long, ses culées s'allongent. */
export function buildDrawbridge(bridge: CityBridgeBuilder) {
  const { halfLength } = bridge,
    // un pont plus court que la normale resserre son mécanisme
    squeeze = Math.min(1, halfLength / NORMAL_HALF_LENGTH),
    landingStart = LANDING_START * squeeze,
    landingX = (landingStart + halfLength) / 2;
  addLandingPiers(bridge);
  bridge
    .landing(-landingX, halfLength - landingStart, LANDING_HALF_WIDTH * 2)
    .landing(landingX, halfLength - landingStart, LANDING_HALF_WIDTH * 2)
    .plankDeck(-5.1 * squeeze, 9.8 * squeeze, 11)
    .plankDeck(5.1 * squeeze, 9.8 * squeeze, 11)
    .ironStraps(
      [-7.4, -1.1, 1.1, 7.4].map((x) => x * squeeze),
      5.6,
    );
  addLandingRails(bridge);
  for (const side of [-squeeze, squeeze])
    bridge.liftingFrame({
      postX: side * 10.6,
      tipX: side * 4.6,
      weightX: side * 16,
      halfSpread: 2.7,
      hookX: side * 1.1,
      hookY: 5,
    });
}

/** Des piles sous les culées d'un pont-levis allongé. */
function addLandingPiers(bridge: CityBridgeBuilder) {
  for (let x = FIRST_LANDING_PIER; x <= bridge.halfLength - LANDING_PIER_SPACING / 2; x += LANDING_PIER_SPACING)
    bridge.piers([-x, x], LANDING_HALF_WIDTH, 4.4);
}

/** Des rambardes le long des culées d'un pont-levis allongé. */
function addLandingRails(bridge: CityBridgeBuilder) {
  const railEnd = bridge.halfLength - 0.7;
  if (railEnd - LANDING_RAIL_START < 2) return;
  bridge
    .handrails(LANDING_HALF_WIDTH - 0.6, -railEnd, -LANDING_RAIL_START)
    .handrails(LANDING_HALF_WIDTH - 0.6, LANDING_RAIL_START, railEnd);
}
