/**
 * forges
 * Les cinq modèles de forge, vus du dessus. Chacun tient dans la place que lui réserve la génération
 * (city-building-footprints) : x de -12 à 12, y de -9 à 9.
 */
import type { TradeHouseBuilder } from '../trade-house-builder.js';

const QUARTER_TURN = Math.PI / 2;

/** Au foyer ouvert : on travaille devant la maison, à la vue des passants. */
export function buildOpenHearthForge(forge: TradeHouseBuilder) {
  const [main] = forge.look.forgeRoofs;
  forge
    .earth(0, 5, 23.6, 8)
    .roof(0, -3.6, 24, 10.8, main)
    .bigChimney(-7.6, -4.4, 4.4)
    .smoke(-7, -5.6, 0.85)
    .bellows(-8.8, 5.5, 0)
    .hearth(-3.8, 5.5, 4.6, 4.2)
    .anvil(1.6, 5.9, -0.12)
    .barrel(4.9, 3.5, 1.1)
    .weaponRack(8.4, 6.2, 6);
}

/** Forge dans la cour : un atelier dallé à côté d'une maison de pierre. */
export function buildCourtyardForge(forge: TradeHouseBuilder) {
  const [, main] = forge.look.forgeRoofs;
  forge
    .paving(5.8, 0, 12.2, 17.6)
    .roof(-6.2, 0, 17.6, 11.4, main, QUARTER_TURN)
    .chimney(-8.6, -5.4)
    .hearth(4.4, -4.6, 6.4, 6)
    .coal(10, -5.6, 1.8)
    .smoke(5.4, -5.8, 0.75)
    .bellows(9, -1.9, Math.PI + 0.35)
    .anvil(3.4, 2.3, 0.15)
    .trough(9.6, 2.4, 3.8, 5)
    .grindstone(2.6, 6.7, 0.1)
    .ingots(9.4, 7);
}

/** Haut fourneau : une tour de pierre où fond le minerai. */
export function buildBlastFurnaceForge(forge: TradeHouseBuilder) {
  const [, , main] = forge.look.forgeRoofs;
  forge
    .earth(6.2, 0, 11.4, 17.6)
    .roof(-4.4, -1.6, 15.2, 14.6, main)
    .patch(-1.8, 1.9, -0.1, main)
    .dormers([-7.6], 2.8)
    .chimney(-8.6, -5)
    .blastFurnace(6.7, -2.6, 5.2)
    .smoke(6.4, -3.6, 0.72)
    .coal(10, 5.4, 1.9)
    .anvil(3.8, 6, -0.1)
    .ingots(-1.8, 7.5)
    .barrel(-5.2, 7.4, 1)
    .crate(-8.4, 7.4);
}

/** Maréchal-ferrant : le travail où l'on ferre les chevaux, et l'enseigne au fer à cheval. */
export function buildFarrier(forge: TradeHouseBuilder) {
  forge
    .earth(0, 5, 23.6, 8)
    .roof(0, -3.4, 24, 11.2, forge.look.farrierRoof)
    .bigChimney(7.8, -5, 3.6)
    .smoke(8.3, -6, 0.5)
    .shoeingFrame(-6.2, 5.3, 7.4)
    .sign(0.8, 1.6, 'horseshoe')
    .anvil(5.4, 6.2, 0.1)
    .trough(10, 5, 2.8, 5.4);
}

/** Grande forge : deux cheminées aux coins, et un appentis devant. */
export function buildGreatForge(forge: TradeHouseBuilder) {
  const [accent, main] = forge.look.forgeRoofs;
  forge
    .earth(0, 6.4, 23.6, 5)
    .roof(0, -2.4, 24, 13, main)
    .leanTo(-5.6, 5.9, 11.6, 4.6, accent)
    .bigChimney(-8, -5, 3.8)
    .bigChimney(8, -5, 3.8)
    .smoke(-7.4, -6, 0.62)
    .smoke(8.3, -6, 0.5)
    .dormers([-7.6, 7.6], 1.2)
    .anvil(4.4, 6.4, -0.1)
    .coal(9.6, 6.7, 1.6);
}
