/**
 * goods
 * Les cinq tas de marchandises d'un plan de ville : caisses, tonneaux et denrées. Chacun tient dans un rayon d'environ
 * neuf unités autour du centre.
 */
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import { movedPoints } from '../hand-shapes.js';
import { addBigSack, addRopeCoil, addTarp, drawEyelet, drawRope } from '../pieces/goods-wrapping.js';
import { addBeam, addLyingCask, addStandingCask, addWedge } from '../pieces/casks.js';
import { addCrate, addLooseLid, addOpenCrate } from '../pieces/crates.js';
import type { TradeHouseBuilder } from '../trade-house-builder.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

const UPRIGHT = Math.PI / 2;

/** Contour de la bâche, et ses œillets. */
const TARP_OUTLINE: Point[] = [
  [-5.4, -5.4],
  [-2, -6.5],
  [1.5, -6.1],
  [5.1, -6.4],
  [5.5, -2.6],
  [5.1, 0.5],
  [5.8, 3.6],
  [2.3, 4.4],
  [-0.8, 5.5],
  [-4, 4.7],
  [-4.7, 1.4],
  [-4.3, -2],
];
const TARP_EYELETS: Point[] = [
  [-4.7, -4.8],
  [4.4, -5.7],
  [-3.6, 4.1],
  [4.9, 3.1],
];

/** Des caisses, dont une posée sur les autres, et une corde lovée. */
export function buildStackedCrates({ scene }: TradeHouseBuilder) {
  addCrate(scene, { x: -4, y: -3.4, width: 7, height: 6.2, angle: -0.06 }, 'brace', 2.2);
  addCrate(scene, { x: 3.7, y: -3.7, width: 6, height: 6, angle: 0.12 }, 'bars', 2.2, -0.06);
  addCrate(scene, { x: -2.9, y: 4, width: 6.4, height: 5.4, angle: 0.1 }, 'iron', 2);
  addCrate(scene, { x: -0.6, y: -1.4, width: 5.4, height: 4.6, angle: 0.42 }, 'rope', 2.2, 0.12);
  addCrate(scene, { x: 4.6, y: 3.1, width: 3.8, height: 3.8, angle: -0.35 }, 'brace', 1.5, 0.06);
  addRopeCoil(scene, 2.2, 7, 1.75);
}

/** Des tonneaux debout, un plein d'eau, un autre couché. */
export function buildBarrels({ scene }: TradeHouseBuilder) {
  addStandingCask(scene, { x: -4.4, y: -4.1, radius: 3.2 });
  addStandingCask(scene, { x: 2.2, y: -4.8, radius: 3.1, turn: 1.2 });
  addStandingCask(scene, { x: -1.2, y: 1.1, radius: 3.2, turn: -0.5 });
  addStandingCask(scene, { x: -6.4, y: 2.4, radius: 2.2, filling: 'water', rise: 1.5 });
  addStandingCask(scene, { x: 6.6, y: -0.4, radius: 2.1, turn: 0.8, rise: 1.5 });
  addLyingCask(scene, { x: 4, y: 5.1, length: 6.6, width: 4.2, angle: -0.22 }, 1.5);
}

/** Des fûts couchés sur deux poutres, deux autres par-dessus, tenus par une corde. */
export function buildCaskStack({ scene }: TradeHouseBuilder) {
  const beams = [-3.4, 3.2];
  for (const y of beams) addBeam(scene, [-8.6, y], [8.6, y], 0.9);
  for (const x of [-5.3, 0, 5.3])
    addLyingCask(scene, { x, y: 0, length: 10.4, width: 5.1, angle: UPRIGHT }, 1.7, x ? 0 : -0.04);
  for (const x of [-8.35, 8.35]) for (const y of beams) addWedge(scene, x, y);
  addLyingCask(scene, { x: -2.65, y: -0.15, length: 8.3, width: 4.7, angle: UPRIGHT + 0.015 }, 2.2, 0.1);
  addLyingCask(scene, { x: 2.65, y: 0.15, length: 8.3, width: 4.7, angle: UPRIGHT - 0.02 }, 2.2, 0.06);
  addStandingCask(scene, { x: -6.6, y: 7, radius: 1.6, filling: 'grain', rise: 1 });
  scene.addDetail(() => drawRope(scene.pen, [-7.7, -0.1], [7.7, 0.1], 0.42));
}

/** Des caisses ouvertes sur leurs denrées, un tonneau de pommes et des sacs. */
export function buildProvisions({ scene }: TradeHouseBuilder) {
  addOpenCrate(scene, { x: -4.2, y: -4, width: 7.4, height: 5.8, angle: -0.07 }, 'apples', 1.8);
  addOpenCrate(scene, { x: 3.9, y: -3.8, width: 6.8, height: 5.4, angle: 0.1 }, 'fish', 1.8);
  addOpenCrate(scene, { x: -3.4, y: 3.5, width: 6.6, height: 4.8, angle: 0.09 }, 'bottles', 1.6);
  addStandingCask(scene, { x: 3, y: 3.2, radius: 2.5, filling: 'apples', rise: 1.8 });
  addBigSack(scene, 7, 2.4, 1.2, 1.2);
  addBigSack(scene, 6.5, 5.8, 0.35, 1.3);
  addLooseLid(scene, { x: 0.6, y: 7.3, width: 5.6, height: 2.9, angle: -0.13 });
}

/** Un tas caché sous une bâche ficelée, d'où dépassent deux caisses et deux tonneaux. */
export function buildCoveredGoods({ scene }: TradeHouseBuilder) {
  addCrate(scene, { x: -5.2, y: -3.9, width: 5.6, height: 5.6, angle: -0.05 }, 'brace', 2);
  addCrate(scene, { x: 5.8, y: 3.7, width: 4.6, height: 4.8, angle: 0.12 }, 'bars', 2, 0.05);
  addStandingCask(scene, { x: -5.2, y: 4.6, radius: 2.6, turn: 0.2 });
  addStandingCask(scene, { x: 6.3, y: -3.8, radius: 2.3, turn: 1 });
  addTarp(scene, TARP_OUTLINE, [
    movedPoints(boxPoints(0, 0, 3.7, 3.6), -1.8, -2.6, 0.05),
    roundPoints(2.9, -2.7, 1.8, 7, 0.3),
    movedPoints(boxPoints(0, 0, 4.2, 2.8), 0.2, 2, -0.12),
  ]);
  scene.addDetail(() => drawTarpRopes(scene));
}

/** Les deux cordes de la bâche, leur nœud et ses bouts, puis les œillets. */
function drawTarpRopes({ pen, look }: TradeHouseScene) {
  drawRope(pen, [-4.5, -0.4], [5.3, -0.7], 0.4);
  drawRope(pen, [0.6, -6.2], [0.9, 4.9], 0.4);
  pen.disc(0.75, -0.55, 0.7, pen.ink(), 12);
  pen.disc(0.7, -0.6, 0.48, shiftTone(look.straw, 0.2), 10);
  drawRope(pen, [1.1, -0.2], [2.2, 0.9], 0.3);
  drawRope(pen, [0.5, 0], [0.1, 1.3], 0.3);
  for (const [x, y] of TARP_EYELETS) drawEyelet(pen, x, y);
}
