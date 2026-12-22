/**
 * barns
 * Les cinq modèles de grange, vus du dessus. Chacun tient dans la place que lui réserve la génération
 * (city-building-footprints) : x de -20 à 20, y de -11 à 11, portes vers le bas.
 */
import type { TradeHouseBuilder } from '../trade-house-builder.js';

/** Grande grange : un porche au milieu, du foin plein la cour et une charrette. */
export function buildGreatBarn(barn: TradeHouseBuilder) {
  const [main] = barn.look.barnRoofs;
  barn
    .earth(0, 6.6, 39, 8.6)
    .scatteredStraw(0, 8.8, 8, 3.4)
    .roof(0, -3.1, 40, 15.6, main)
    .wing(0, 3.4, 4.6, 9.6, main)
    .barnDoor(0, 6.2, 7)
    .dormers([-12.4, 12.4], 1.7)
    .hayCart(12.4, 8, -0.08)
    .hayBales([
      [-10.4, 8.8, 0],
      [-14.2, 8.7, 0.06],
      [-12.4, 6.8, -0.05],
    ])
    .pitchfork(-17.2, 7.6, -1.2);
}

/** Fenil ouvert : la moitié du toit n'a que ses chevrons, et le foin se voit dessous. */
export function buildOpenHayLoft(barn: TradeHouseBuilder) {
  const [, main] = barn.look.barnRoofs;
  barn
    .earth(0, 6.4, 39, 9)
    .hayLoft(12.2, -2.7, 15.2, 15.6)
    .roof(-7.4, -2.7, 25.2, 16.4, main)
    .dormers([-13], 2.4)
    .barnDoor(-4.4, 5.6, 6)
    .scatteredStraw(-4.4, 8.6, 7, 3)
    .haystack(-15.4, 7.6, 3)
    .hayBales([
      [7.2, 7.8, 0.05],
      [11, 7.9, -0.04],
      [9.2, 9.6, 0],
      [15.6, 7.8, 0.5],
    ]);
}

/** Grange aux silos : deux tours à grain rondes, et des sacs devant la porte. */
export function buildSiloBarn(barn: TradeHouseBuilder) {
  const [siloRoof, , main] = barn.look.barnRoofs;
  barn
    .earth(0, 6, 39, 9.8)
    .roof(5.2, -3.1, 29.6, 15.6, main)
    .wing(9.4, 3.4, 4.4, 9.2, main)
    .barnDoor(9.4, 5.8, 6.6)
    .dormers([-1], 1.6)
    .roundTower(-14, -5, 6, siloRoof)
    .roundTower(-13, 6, 4.8, siloRoof)
    .sacks([
      [-5.4, 6.8],
      [-3, 7.4],
      [-5, 9.1],
      [-1.9, 9.3],
    ])
    .scatteredStraw(9.4, 8.9, 7, 2.6)
    .barrel(16.6, 6.9, 1.2)
    .crate(16.4, 9.4);
}

/** Bergerie : deux corps en équerre autour d'un enclos à moutons. */
export function buildSheepfold(barn: TradeHouseBuilder) {
  const { sheepfoldRoof } = barn.look;
  barn
    .earth(5.6, 4.2, 27, 12)
    .fence(5.6, 4.2, 27.6, 12.6)
    .roof(0, -5.2, 40, 11.6, sheepfoldRoof)
    .wing(-14, 4.9, 12, 10.4, sheepfoldRoof)
    .dormers([1, 11], -1.9)
    .sheep(-3.8, 3.4, 0.4)
    .sheep(-1, 7.6, -0.5)
    .sheep(4, 3.9, 2.7)
    .sheep(7.2, 7.4, 0.2, true)
    .sheep(16.2, 7.8, 3.5)
    .feedTrough(11.8, 3.7, 6)
    .hayBales([[2.6, 8.6, 0.1]]);
}

/** Grange dîmière : un long vaisseau de pierre à contreforts, deux porches et un lanternon. */
export function buildTitheBarn(barn: TradeHouseBuilder) {
  const [lanternRoof, , , main] = barn.look.barnRoofs;
  barn
    .paving(0, 6.6, 39, 8.4)
    .buttresses([-17, -12.4, -1.8, 1.8, 12.4, 17], 5.3, 3)
    .buttresses([-17, -10, -3.4, 3.4, 10, 17], -10, 2)
    .roof(0, -2.4, 40, 15.2, main)
    .wing(-7.2, 3.6, 5, 9.4, main)
    .wing(7.2, 3.6, 5, 9.4, main)
    .barnDoor(-7.2, 6.4, 6)
    .barnDoor(7.2, 6.4, 6)
    .roofLantern(0, -2.4, 2.7, lanternRoof)
    .dormers([-14.6, 14.6], 2)
    .sacks([
      [-0.9, 8.2],
      [1.4, 8.9],
      [0.6, 7],
    ])
    .barrel(16.8, 9, 1.2)
    .barrel(14.4, 9.4, 1);
}
