/**
 * windmills
 * Les cinq modèles de moulin à vent, vus du dessus. L'axe des ailes est au centre, et tout tient dans un cercle de 17.
 */
import type { TradeHouseBuilder } from '../trade-house-builder.js';

/** Les ailes sont en croix de Saint-André : le toit et l'entrée se voient entre elles. */
const DIAGONAL = Math.PI / 4;
const QUARTER_TURN = Math.PI / 2;

/** Moulin-tour : une tour de pierre ronde, et la poutre de queue derrière. */
export function buildTowerMill(mill: TradeHouseBuilder) {
  const [cap] = mill.look.millRoofs;
  mill
    .paving(0, 11.6, 5.6, 6)
    .sacks([
      [-4.3, 12.2],
      [-4.7, 14.6],
      [4.1, 14.4],
    ])
    .millTower(9.6, 2)
    .tailPole(-QUARTER_TURN, 16.2)
    .millCap(7.4, 12, cap)
    .latticeSails(DIAGONAL + 0.12);
}

/** Moulin à pivot : une cabane de bois sur sa croisée de poutres, toile à demi roulée. */
export function buildPostMill(mill: TradeHouseBuilder) {
  const [, main] = mill.look.millRoofs;
  mill
    .earth(0, 0, 17, 17)
    .trestle(22)
    .woodenStairs(0, 7.6, 15.6)
    .tailPole(QUARTER_TURN, 16.2)
    .roof(0, 0, 16.4, 12.6, main, QUARTER_TURN)
    .sacks([
      [4.6, 13],
      [-4.6, 13.4],
    ])
    .latticeSails(DIAGONAL - 0.1, { width: 4.2, isFurled: true });
}

/** Moulin à galerie : un toit à huit pans au milieu d'une galerie de planches, ailes à bandes de couleur. */
export function buildGalleryMill(mill: TradeHouseBuilder) {
  const [, , cap] = mill.look.millRoofs;
  mill
    .woodenStairs(0, 9.7, 16.7)
    .gallery(12)
    .sacks([
      [9.4, 1.4],
      [9.3, -1.6],
    ])
    .barrel(-9.6, 0.6, 1.15)
    .millCap(7.6, 8, cap, 4)
    .latticeSails(DIAGONAL + 0.2, { width: 4, hasStripes: true });
}

/** Moulin à six voiles : une tour basse coiffée de chaume, et des voiles triangulaires sur des perches. */
export function buildJibMill(mill: TradeHouseBuilder) {
  const [, , , cap] = mill.look.millRoofs;
  mill
    .millTower(9.4, 1)
    .millCap(8, 12, cap)
    .sacks([
      [6.2, 10.9],
      [8.6, 9.6],
      [8.1, 11.9],
    ])
    .jibSails(0.2, 6);
}

/** Moulin du meunier : la tour touche sa maison, une charrette et des sacs attendent à côté. */
export function buildMillerHouse(mill: TradeHouseBuilder) {
  const [cap, , main] = mill.look.millRoofs;
  mill
    .earth(0, 4, 26, 16)
    .hayCart(-11.4, 0.6, QUARTER_TURN)
    .roof(0, 8.6, 25, 9.6, main)
    .dormers([-7.2, 7.2], 11)
    .chimney(9.8, 7)
    .sacks([
      [11.4, 1.8],
      [13.4, 0.2],
      [11.6, -1],
    ])
    .millTower(7.8, 1)
    .millCap(6.4, 12, cap)
    .latticeSails(DIAGONAL + 0.06, { width: 4.2 });
}
