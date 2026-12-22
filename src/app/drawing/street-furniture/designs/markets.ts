/**
 * markets
 * Les cinq modèles d'étals de marché : trois stands côte à côte, clients vers le bas. Emprise à respecter : x ±20, y ±7.
 */
import type { FurnitureScene } from '../furniture-scene.js';
import { addAwning, addParasol, addPeakedTent } from '../pieces/market-canopies.js';
import type { MarketGoods } from '../pieces/market-goods.js';
import { addBasket, addCounter, addCushion, addLaidGoods, addMarketCart, addRug } from '../pieces/market-stalls.js';

/** Écart entre deux stands. */
const STALL_SPACING = 13.2;

/** Construit un stand pour chaque marchandise ; `rank` donne aussi sa couleur. */
function addStalls(goodsInOrder: MarketGoods[], addStall: (x: number, goods: MarketGoods, rank: number) => void) {
  goodsInOrder.forEach((goods, rank) => addStall((rank - 1) * STALL_SPACING, goods, rank));
}

/** Auvents rayés au-dessus des comptoirs. */
export function buildAwningMarket(scene: FurnitureScene) {
  addStalls(['fruits', 'fish', 'breads'], (x, goods, rank) => {
    addCounter(scene, { x, y: 3.7 }, 10.8, 3.8, goods);
    addAwning(scene, x, -2.2, 12, 7.4, rank);
  });
}

/** Parasols ; celui du milieu est tourné de l'autre côté. */
export function buildParasolMarket(scene: FurnitureScene) {
  addStalls(['cheeses', 'fruits', 'pots'], (x, goods, rank) => {
    const facing = rank === 1 ? -1 : 1,
      basketSide = rank === 0 ? -1 : 1;
    addCounter(scene, { x, y: 2.6 * facing }, 10.6, 6.4, goods);
    addBasket(scene, x + 4.7 * basketSide, -4.3 * facing, 1.35, rank);
    addParasol(scene, { x, y: -facing, angle: rank * 0.2 }, 5.3, rank);
  });
}

/** Charrettes de marchands ambulants. */
export function buildCartMarket(scene: FurnitureScene) {
  addMarketCart(scene, { x: -12, angle: 0.04 }, 9.4, 6.8, 'fruits');
  addMarketCart(scene, { x: 1.8, angle: -0.05 }, 9.4, 6.8, 'fabrics');
  addMarketCart(scene, { x: 15, angle: 0.03 }, 9.2, 6.8, 'pots');
}

/** Tentes en pointe, à fanion. */
export function buildTentMarket(scene: FurnitureScene) {
  addStalls(['weapons', 'fabrics', 'cheeses'], (x, goods, rank) => {
    addCounter(scene, { x: x - 0.6, y: 4.9 }, 8.6, 3.2, goods);
    addBasket(scene, x + 5, 4.9, 1.25, rank + 1);
    addPeakedTent(scene, x, -1.6, 9.4, rank);
  });
}

/** Marchandises posées sur des tapis. */
export function buildRugMarket(scene: FurnitureScene) {
  addStalls(['pots', 'weapons', 'cheeses'], (x, goods, rank) => {
    const cushionSide = rank === 1 ? 1 : -1;
    addRug(scene, x, 0.4, 10.4, 9.6, rank);
    addLaidGoods(scene, x, 2.4, 7.2, 3, goods);
    addCushion(scene, x + 2 * cushionSide, -2.2, (rank + 1) % 3);
    addBasket(scene, x - 2.2 * cushionSide, -2.1, 1.4, rank + 1);
  });
}
