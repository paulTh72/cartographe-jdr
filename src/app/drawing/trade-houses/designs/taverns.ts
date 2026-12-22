/**
 * taverns
 * Les cinq modèles de taverne, vus du dessus. Chacun tient dans la place que lui réserve la génération
 * (city-building-footprints) : x de -15 à 15, y de -10 à 12.
 */
import type { TradeHouseBuilder } from '../trade-house-builder.js';

const QUARTER_TURN = Math.PI / 2;

/** À la terrasse : une longue maison, et toute la façade occupée par les tables. */
export function buildTerraceTavern(tavern: TradeHouseBuilder) {
  const [main] = tavern.look.tavernRoofs;
  tavern
    .terrace(0, 8, 29, 8)
    .roof(0, -3.2, 30, 13.6, main)
    .patch(-2.4, -6.9, 0.12, main)
    .patch(5.1, 0, -0.1, main)
    .dormers([-9.5, 9.5], 0.9)
    .chimney(-8, -6.6, 2)
    .chimney(8.5, -6.6)
    .roundTable(-9.6, 8.1, 1.6)
    .roundTable(-2.6, 8.4, 1.6, 0.2)
    .awning(9, 5.3, 10, 3.8)
    .barrel(5.4, 10.6, 1.1)
    .longTable(10.2, 9.7, 5)
    .sign(2.6, 3.4);
}

/** Relais aux chevaux : deux corps en équerre autour d'une cour, avec abreuvoir et charrette. */
export function buildCoachingInn(tavern: TradeHouseBuilder) {
  const [, , main] = tavern.look.tavernRoofs;
  tavern
    .earth(4.6, 6.6, 20.4, 10.6)
    .roof(0, -4, 30, 12, main)
    .wing(-9.4, 6.4, 11, 10.6, main)
    .chimney(-10.6, -5.4)
    .chimney(9.4, -6.4, 2)
    .trough(11.4, 3.8, 5.8, 2.8)
    .hayCart(7, 8.8, 0.12)
    .barrel(-2.6, 3.6, 1)
    .barrel(-0.4, 3.8, 1.1)
    .crate(-2.2, 10.6)
    .sign(2.4, 1.8);
}

/** À la tourelle : un porche en avancée, et une tour ronde au coin. */
export function buildTurretTavern(tavern: TradeHouseBuilder) {
  const [accent, main] = tavern.look.tavernRoofs;
  tavern
    .terrace(3, 8.6, 12, 6)
    .bush(-12.4, 7.2, 1.6)
    .roof(-1.8, -2.4, 26, 15, main)
    .wing(-6.2, 7, 9, 7.4, main)
    .dormers([4], 2.1)
    .chimney(-10, -5.8, 2)
    .tower(10.2, 2.8, 4.6, accent)
    .roundTable(5.2, 9, 1.4)
    .sign(0.2, 4.4);
}

/** Brasserie : deux cuves de cuivre sur le côté, une cheminée qui fume, et les fûts devant la porte. */
export function buildBrewery(tavern: TradeHouseBuilder) {
  const [main] = tavern.look.tavernRoofs;
  tavern
    .deck(10.8, -1.2, 8.2, 17.4)
    .roof(-4.2, -2.2, 21.4, 15.4, main)
    .patch(2.4, -6, -0.1, main)
    .bigChimney(-10.4, -5.6, 3.6)
    .smoke(-10, -6.6, 0.72)
    .dormers([-9, 1.6], 2.4)
    .brewingVat(10.8, -5.4, 3.6)
    .brewingVat(10.8, 2.7, 3.3)
    .kegs([-12.2, -8.6, -5], 7.7)
    .kegs([-10.4, -6.8], 10.4)
    .longTable(8.4, 9.6, 6.4)
    .sign(-0.6, 5.4);
}

/** Au grand tonneau : un tonneau géant accolé à la maison, et une tablée sous la vigne. */
export function buildGiantBarrelTavern(tavern: TradeHouseBuilder) {
  const [, , main] = tavern.look.tavernRoofs;
  tavern
    .earth(-4.4, 7.7, 20.6, 8)
    .longTable(-10.4, 8.2, 5, QUARTER_TURN)
    .longTable(-4.6, 8.2, 5, QUARTER_TURN)
    .roof(-4.8, -3.4, 20.4, 13.2, main)
    .dormers([-10.4], 0.6)
    .chimney(-11, -7)
    .chimney(2.4, -7)
    .trellis(-10, 6.9, 8.6, 6.8)
    .giantBarrel(10, 1, 20.6, 9.6)
    .sign(0.6, 3.2)
    .barrel(3.4, 10.4);
}
