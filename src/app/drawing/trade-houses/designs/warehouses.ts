/**
 * warehouses
 * Les cinq modèles d'entrepôt, vus du dessus. Chacun tient dans la place que lui réserve la génération : x de -23 à 23,
 * y de -12 à 13, portes vers le bas, du côté du quai.
 */
import type { HarborBuilder } from '../harbor-builder.js';

const QUARTER_TURN = Math.PI / 2;

/** Grand magasin : un long toit, deux portes et des potences qui montent les ballots au grenier. */
export function buildGreatWarehouse(warehouse: HarborBuilder) {
  const [main] = warehouse.look.warehouseRoofs;
  warehouse
    .paving(0, 7.8, 45, 9.6)
    .roof(0, -3.6, 46, 16.6, main)
    .wing(-11, 3.4, 5, 10, main)
    .wing(11, 3.4, 5, 10, main)
    .dormers([-19, -3.4, 3.4, 19], 1.6)
    .hoist(-11, 7.4)
    .hoist(11, 7.4)
    .bigCrates([
      [-1.8, 7.8, 3.4, 0.05],
      [1.9, 8, 3.2, -0.1],
      [0.1, 9.9, 3, 0.2],
    ])
    .bales([
      [-18.6, 7.6, 0.1],
      [-18, 10.6, -0.12],
    ])
    .barrel(17, 7.4, 1.3)
    .barrel(19.8, 7.8, 1.3)
    .barrel(18.3, 10.2, 1.3);
}

/** Trois nefs : trois toits côte à côte, pignons sur le quai, une grande porte sous chacun. */
export function buildThreeNaveWarehouse(warehouse: HarborBuilder) {
  const [, main] = warehouse.look.warehouseRoofs,
    naves = [-15.2, 0, 15.2];
  warehouse.paving(0, 8.6, 45, 8);
  for (const naveX of naves) warehouse.roof(naveX, -2.6, 18.6, 15, main, QUARTER_TURN);
  for (const naveX of naves) warehouse.barnDoor(naveX, 6.6, 6);
  warehouse
    .bigCrates([
      [-7.6, 9.2, 3.2, 0.08],
      [-7.4, 8.9, 2.2, 0.5],
    ])
    .amphorae([
      [7.6, 8],
      [6.5, 10],
      [8.8, 10.1],
    ])
    .ropeCoil(-20.6, 10, 1.7)
    .bales([[20, 10.4, 0.15]]);
}

/** Cour de chargement : deux ailes encadrent une cour pleine de marchandises et une charrette. */
export function buildCourtyardWarehouse(warehouse: HarborBuilder) {
  const [, , main] = warehouse.look.warehouseRoofs;
  warehouse
    .paving(0, 5.2, 24, 14)
    .roof(0, -5.6, 46, 12.8, main)
    .wing(-17, 5.4, 13.6, 12, main)
    .wing(17, 5.4, 13.6, 12, main)
    .dormers([-5.6, 5.6], -1.8)
    .barnDoor(0, 0.6, 5.6)
    .bigCrates([
      [-8.2, 3.8, 3.6, 0.04],
      [-8.4, 7.4, 3.4, -0.06],
      [-4.9, 7.8, 3, 0.12],
      [-8.2, 5.6, 2.6, 0.4],
    ])
    .hayCart(5.6, 9.2, Math.PI + 0.12)
    .bales([
      [7.2, 9.4, Math.PI / 2 + 0.12],
      [4.6, 9.1, Math.PI / 2 + 0.1],
    ])
    .sacks([
      [7.4, 3.6],
      [9.2, 5],
      [7, 5.6],
    ])
    .ropeCoil(-1, 10.2, 1.5);
}

/** Halle et dépôt : un toit d'un côté, et de l'autre un ponton de planches où les tas attendent sous leurs bâches. */
export function buildOpenDepot(warehouse: HarborBuilder) {
  const [, , , main] = warehouse.look.warehouseRoofs;
  warehouse
    .deck(11.4, 0.6, 22.6, 23.6)
    .paving(-11.4, 9, 22, 6)
    .roof(-11.4, -2.4, 23.2, 18.4, main)
    .dormers([-18, -4.8], 2.6)
    .barnDoor(-11.4, 7, 6.6)
    .tarpaulin(9.4, -6.4, 14.4, 6)
    .tarpaulin(16.6, 1.8, 8.4, 5.4)
    .bigCrates([
      [4, 1.4, 3.6, 0.05],
      [7.8, 1.8, 3.4, -0.08],
      [5.4, 5.2, 3.4, 0.12],
      [5.9, 2.2, 2.6, 0.5],
    ])
    .bales([
      [11.6, 9.8, 0.08],
      [16, 9.9, -0.06],
      [13.8, 7.6, 0.02],
    ])
    .ropeCoil(20.2, 9.6, 1.6)
    .barrel(3, 9.6, 1.3)
    .barrel(5.8, 9.9, 1.3)
    .barrel(-20.4, 9.4, 1.3);
}

/** Entrepôt des douanes : un vaisseau de pierre à contreforts, sa tour de guet et la grande balance. */
export function buildCustomsWarehouse(warehouse: HarborBuilder) {
  const [towerRoof, , , , main] = warehouse.look.warehouseRoofs;
  warehouse
    .paving(0, 7.6, 45, 9.8)
    .buttresses([-20, -13, -6, 1, 8], -11.6, 2)
    .buttresses([-21, -13.6, -2.4, 4.4], 5.6, 3)
    .roof(-3.4, -3.2, 39, 16.2, main)
    .wing(-8, 3.6, 5.4, 9.6, main)
    .barnDoor(-8, 6.6, 6.4)
    .dormers([-17.6, 1], 1.8)
    .roundTower(16, -3, 7, towerRoof)
    .weighingScale(6.4, 9, -0.08)
    .bigCrates([
      [15.2, 8.4, 3.4, 0.06],
      [18.9, 8.8, 3.2, -0.1],
      [16.9, 8.4, 2.4, 0.4],
    ])
    .amphorae([
      [-18.8, 9],
      [-16.6, 9.4],
      [-17.9, 11],
    ]);
}
